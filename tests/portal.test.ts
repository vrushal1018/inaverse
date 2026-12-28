import test from "node:test";
import assert from "node:assert/strict";
import { fyLabel, formatNumber, gst, needsIrn, GSTIN_RE } from "../lib/invoice";
import { rupeesInWords } from "../lib/format";
import { rolesFromClaims, can } from "../lib/roles";
import { isProposalExpired } from "../lib/proposals";
import {
  capCarryForwardPL,
  computeLeavePolicyBalances,
  leaveCategoryFromSalary,
  validateLeaveRequest
} from "../lib/leave-policy";
import {
  accept,
  createDocumentShare,
  createInvoiceDraft,
  generateDailyReport,
  getDocumentShare,
  istDay,
  revokeDocumentShare,
  togglePunch,
  todayKey
} from "../lib/store";

test("Indian financial year label and invoice numbering", () => {
  assert.equal(fyLabel(new Date("2026-12-11T10:00:00+05:30")), "26-27");
  assert.equal(fyLabel(new Date("2027-02-15T10:00:00+05:30")), "26-27");
  assert.equal(fyLabel(new Date("2027-04-01T10:00:00+05:30")), "27-28");
  assert.equal(formatNumber("PROFORMA", 1, new Date("2026-12-11")), "ITF/PI/26-27/0001");
  assert.equal(formatNumber("TAX", 42, new Date("2026-12-11")), "ITF/TI/26-27/0042");
});

test("GST intra-state vs inter-state split and IRN rule", () => {
  const intra = gst(100000, "27", 18);
  assert.equal(intra.lines.length, 2);
  assert.equal(intra.lines[0].label, "CGST 9%");
  assert.equal(intra.lines[0].amount, 9000);
  assert.equal(intra.total, 118000);

  const inter = gst(100000, "29", 18);
  assert.equal(inter.lines.length, 1);
  assert.equal(inter.lines[0].label, "IGST 18%");
  assert.equal(inter.lines[0].amount, 18000);
  assert.equal(inter.total, 118000);

  assert.equal(needsIrn("PROFORMA", "27AABCU9603R1ZM"), false);
  assert.equal(needsIrn("TAX", ""), false);
  assert.equal(needsIrn("TAX", "27AABCU9603R1ZM"), true);
  assert.equal(GSTIN_RE.test("27AABCU9603R1ZM"), true);
  assert.equal(GSTIN_RE.test("INVALIDGSTIN"), false);
});

test("Rupees in words uses Indian numbering", () => {
  assert.equal(rupeesInWords(59000), "Rupees fifty-nine thousand only");
  assert.equal(rupeesInWords(1890100), "Rupees eighteen lakh ninety thousand one hundred only");
});

test("Role mapping from groups and app roles", () => {
  const staffOnly = rolesFromClaims([], []);
  assert.deepEqual(staffOnly, ["staff"]);
  assert.equal(can(staffOnly, "finance"), false);

  const fromAppRole = rolesFromClaims([], ["Finance", "ISW"]);
  assert.equal(can(fromAppRole, "finance"), true);
  assert.equal(can(fromAppRole, "isw"), true);
  assert.equal(can(fromAppRole, "admin"), false);

  const admin = rolesFromClaims([], ["admin"]);
  assert.equal(can(admin, "finance", "hr"), true);
});

test("Proposal expiry and single-acceptance lock", async () => {
  const fresh = { date: "2026-12-11", validDays: 30 };
  assert.equal(isProposalExpired(fresh, new Date("2026-12-20T12:00:00+05:30")), false);
  assert.equal(isProposalExpired(fresh, new Date("2027-01-20T12:00:00+05:30")), true);

  const slug = `test-prop-${Date.now()}`;
  const first = await accept({
    slug,
    name: "Client",
    designation: "Director",
    company: "Acme Pvt Ltd",
    email: "client@acme.in",
    mobile: "9820012345",
    at: new Date().toISOString(),
    ip: "127.0.0.1"
  });
  assert.ok(first);
  const second = await accept({ ...first!, at: new Date().toISOString() });
  assert.equal(second, null);
});

test("Invoice number series increments without reuse", async () => {
  const a = await createInvoiceDraft("PROFORMA", "fin@inatechfm.com", { client: "A" });
  const b = await createInvoiceDraft("PROFORMA", "fin@inatechfm.com", { client: "B" });
  assert.notEqual(a.number, b.number);
});

test("Attendance punch preserves multiple sessions and uses IST day key", async () => {
  const user = `staff-${Date.now()}@inatechfm.com`;
  const k = todayKey(user, new Date("2026-12-14T20:00:00Z")); // 2026-12-15 01:30 IST
  assert.equal(k, `${user}:2026-12-15`);

  const p1 = await togglePunch(user, "2026-12-14T04:00:00.000Z", { lat: 19.2, lng: 72.9 });
  assert.equal(p1.sessions.length, 1);
  assert.ok(p1.in && !p1.out);

  const p2 = await togglePunch(user, "2026-12-14T08:00:00.000Z");
  assert.equal(p2.sessions.length, 1);
  assert.ok(p2.out);

  const p3 = await togglePunch(user, "2026-12-14T09:00:00.000Z");
  assert.equal(p3.sessions.length, 2);
  assert.equal(p3.sessions[0].in, "2026-12-14T04:00:00.000Z");
  assert.equal(p3.sessions[0].out, "2026-12-14T08:00:00.000Z");
  assert.equal(p3.sessions[1].in, "2026-12-14T09:00:00.000Z");
});

test("Daily 6:10 PM report tracks still-in, checked-out, and portal actions", async () => {
  const day = istDay();
  const u1 = `active-${Date.now()}@inatechfm.com`;
  const u2 = `done-${Date.now()}@inatechfm.com`;
  await togglePunch(u1, `${day}T04:00:00.000Z`);
  await togglePunch(u2, `${day}T04:00:00.000Z`);
  await togglePunch(u2, `${day}T12:00:00.000Z`);
  const rep = await generateDailyReport(day, "test");
  const r1 = rep.rows.find((r) => r.email === u1);
  const r2 = rep.rows.find((r) => r.email === u2);
  assert.equal(r1?.status, "still_in");
  assert.equal(r2?.status, "checked_out");
  assert.ok((r2?.actionCount ?? 0) >= 2);
});

test("DocumentShare creates unguessable tokens, enforces ownership, and revokes", async () => {
  const share = await createDocumentShare({
    title: "Site Inspection Report",
    fileType: "word",
    brand: "ITF",
    content: { client: "Acme", body: "Inspection notes" },
    ownerEmail: "owner@inatechfm.com",
    ownerName: "Owner",
    accessMode: "authenticated",
    allowDownload: true,
    expiresInDays: 7
  });
  assert.ok(share.shareToken.length >= 16);
  assert.ok(share.expiresAt);

  const fetched = await getDocumentShare(share.shareToken);
  assert.equal(fetched?.title, "Site Inspection Report");
  assert.equal(fetched?.accessMode, "authenticated");
  assert.equal(await getDocumentShare("bad"), null);

  // Another non-admin user cannot revoke
  assert.equal(await revokeDocumentShare(share.shareToken, "other@inatechfm.com", false), null);
  // Owner can revoke
  const revoked = await revokeDocumentShare(share.shareToken, "owner@inatechfm.com", false);
  assert.ok(revoked?.revokedAt);
});

test("Leave policy enforces ESIC eligibility, monthly accrual, and PL 45-day carry-forward cap", () => {
  assert.equal(leaveCategoryFromSalary(21000), "esic");
  assert.equal(leaveCategoryFromSalary(18000), "esic");
  assert.equal(leaveCategoryFromSalary(21001), "non_esic");

  // Month 1: PL = 1.25, CL = 0.67 (< 1 day), SL = 0 for ESIC
  const esicM1 = computeLeavePolicyBalances({ category: "esic", monthsElapsed: 1 });
  assert.equal(esicM1.find((b) => b.code === "PL")?.earned, 1.25);
  assert.equal(esicM1.find((b) => b.code === "CL")?.earned, 0.67);
  assert.equal(esicM1.find((b) => b.code === "SL")?.eligible, false);
  assert.equal(esicM1.find((b) => b.code === "SL")?.available, 0);

  // ESIC cannot apply for SL
  assert.match(
    validateLeaveRequest({ type: "SL", days: 1, category: "esic", balances: esicM1 }) ?? "",
    /ESIC/
  );
  // Cannot take 1 full CL in Month 1 (only 0.67 earned)
  assert.match(
    validateLeaveRequest({ type: "CL", days: 1, category: "esic", balances: esicM1 }) ?? "",
    /0\.67/
  );

  // Month 2: Non-ESIC has 1.33 CL and 1.33 SL earned -> 1 full day allowed
  const nonEsicM2 = computeLeavePolicyBalances({ category: "non_esic", monthsElapsed: 2 });
  assert.equal(validateLeaveRequest({ type: "CL", days: 1, category: "non_esic", balances: nonEsicM2 }), null);
  assert.equal(validateLeaveRequest({ type: "SL", days: 1, category: "non_esic", balances: nonEsicM2 }), null);

  // PL carry-forward capped at 45 max
  assert.equal(capCarryForwardPL(52), 45);
  const capped = computeLeavePolicyBalances({ category: "non_esic", monthsElapsed: 6, carryForwardPL: 42 });
  assert.equal(capped.find((b) => b.code === "PL")?.earned, 45);
});
