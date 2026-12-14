/**
 * In-memory store so the portal runs with no database.
 * PHASE 2: replace each function with Prisma calls (see prisma/schema.prisma). Keep the same signatures.
 * Data here is lost on restart and is not shared between server instances.
 */
import { formatNumber, type DocType } from "./invoice";
import type { ItfProposal } from "./proposals";
import * as sample from "../data/sample";

export type Approval = {
  id: string;
  kind: "leave" | "offer" | "team";
  initials: string;
  title: string;
  detail: string;
  status: "pending" | "approved" | "declined";
  decidedBy?: string;
  refId?: string;
};

export type PunchSession = { in: string; out?: string; lat?: number; lng?: number };
export type Punch = { in?: string; out?: string; sessions: PunchSession[] };

export type Acceptance = {
  slug: string;
  name: string;
  designation: string;
  company: string;
  gstin?: string;
  email: string;
  mobile: string;
  at: string;
  ip: string;
};

export type InvoiceDraft = {
  id: string;
  number: string;
  type: DocType;
  status: "draft" | "finance_check" | "issued";
  createdBy: string;
  issuedBy?: string;
  issuedAt?: string;
  payload: unknown;
  createdAt: string;
};

export type AnnouncementItem = {
  id: string;
  tag: "NEW" | "ACTION" | "INFO";
  tone: "new" | "action" | "info";
  title: string;
  body: string;
  meta: string;
  pinned?: boolean;
  publishAt: string;
};

export type PolicyItem = {
  id: string;
  title: string;
  category: string;
  version: string;
  updatedAt: string;
  summary: string;
  mustAck: boolean;
  ackedAt?: string;
};

export type LeaveType = "CL" | "SL" | "EL" | "LOP";
export type LeaveBalanceItem = { type: LeaveType; label: string; opening: number; taken: number };
export type LeaveRequestItem = {
  id: string;
  user: string;
  type: LeaveType;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: "pending" | "approved" | "declined";
  createdAt: string;
};

export type Audit = { at: string; who: string; action: string; ref: string };

type DB = {
  approvals: Approval[];
  punches: Map<string, PunchSession[]>;
  acceptances: Map<string, Acceptance>;
  invoices: InvoiceDraft[];
  seq: Record<string, number>;
  audit: Audit[];
  announcements: AnnouncementItem[];
  policies: Omit<PolicyItem, "ackedAt">[];
  policyAcks: Map<string, string>;
  leaveRequests: LeaveRequestItem[];
  proposals: Map<string, ItfProposal>;
  rateLimits: Map<string, number[]>;
};

const SEEDED_POLICIES: Omit<PolicyItem, "ackedAt">[] = [
  { id: "pol-hr-01", title: "Employee Handbook & Code of Conduct", category: "HR", version: "2026.2", updatedAt: "01 Dec 2026", summary: "Core workplace standards, attendance, and ethics for Ina TechFM and Ina SpaceWorks.", mustAck: true },
  { id: "pol-posh-01", title: "POSH (Prevention of Sexual Harassment) Policy", category: "Compliance", version: "2026.1", updatedAt: "15 Nov 2026", summary: "Zero-tolerance policy, Internal Committee contacts, and confidential reporting process.", mustAck: true },
  { id: "pol-leave-01", title: "Leave & Holiday Policy", category: "Leave", version: "2026.1", updatedAt: "01 Apr 2026", summary: "CL, SL, EL entitlements, year-end carry-forward up to 10 EL, and approval rules.", mustAck: false },
  { id: "pol-travel-01", title: "Travel & Expense Reimbursement", category: "Finance", version: "2026.1", updatedAt: "01 Jun 2026", summary: "Per-diem limits, site travel claims, GST invoice requirements, and monthly cut-off.", mustAck: false },
  { id: "pol-it-01", title: "IT & Acceptable Use Policy", category: "IT", version: "2026.1", updatedAt: "01 Apr 2026", summary: "M365 account security, MFA, client data protection (DPDP Act 2023), and device care.", mustAck: false },
  { id: "pol-ehs-01", title: "EHS & Site Safety Standards", category: "EHS", version: "2026.2", updatedAt: "05 Dec 2026", summary: "PPE, permit-to-work, toolbox talks, and incident escalation across all 46+ sites.", mustAck: false }
];

const g = globalThis as unknown as { __itfdb?: DB };
const db: DB =
  g.__itfdb ??
  (g.__itfdb = {
    approvals: [
      { id: "l1", kind: "leave", initials: "PK", title: "Priya Kamble · 3 days EL", detail: "22–24 Dec · Design · balance after: 6", status: "pending" },
      { id: "l2", kind: "leave", initials: "SM", title: "Sameer Mane · 1 day CL", detail: "31 Dec · Site supervision · balance after: 2", status: "pending" },
      { id: "o1", kind: "offer", initials: "ISW", title: "Offer: Flat 1306, Sunrays · ₹18,90,100", detail: "Ina SpaceWorks · PMC ₹1,00,000 extra · issued by Ina TechFM", status: "pending" }
    ],
    punches: new Map(),
    acceptances: new Map(),
    invoices: [],
    seq: {},
    audit: [],
    announcements: sample.announcements.map((a, i) => ({
      id: `ann-${i + 1}`,
      tag: a.tag as "NEW" | "ACTION" | "INFO",
      tone: a.tone as "new" | "action" | "info",
      title: a.title,
      body: a.body,
      meta: a.meta,
      publishAt: new Date().toISOString()
    })),
    policies: SEEDED_POLICIES,
    policyAcks: new Map(),
    leaveRequests: [
      { id: "lr-1", user: "demo@inatechfm.local", type: "CL", from: "2026-12-29", to: "2026-12-29", days: 1, reason: "Family errand", status: "pending", createdAt: "2026-12-10T09:00:00Z" }
    ],
    proposals: new Map(),
    rateLimits: new Map()
  });

export const audit = (who: string, action: string, ref: string) =>
  db.audit.push({ at: new Date().toISOString(), who, action, ref });

export const listPendingApprovals = () => db.approvals.filter((a) => a.status === "pending");

export function decideApproval(id: string, decision: "approved" | "declined", who: string) {
  const a = db.approvals.find((x) => x.id === id);
  if (!a || a.status !== "pending") return null;
  a.status = decision;
  a.decidedBy = who;
  if (a.kind === "leave" && a.refId) {
    const lr = db.leaveRequests.find((r) => r.id === a.refId);
    if (lr) lr.status = decision;
  }
  audit(who, `approval.${decision}`, id);
  return a;
}

export const istDay = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
export const todayKey = (user: string, d = new Date()) => `${user}:${istDay(d)}`;

export function getPunch(user: string): Punch {
  const sessions = db.punches.get(todayKey(user)) ?? [];
  const last = sessions[sessions.length - 1];
  return { in: last?.in, out: last?.out, sessions };
}

export function togglePunch(user: string, at = new Date().toISOString(), coords?: { lat?: number; lng?: number }): Punch {
  const k = todayKey(user, new Date(at));
  const sessions = [...(db.punches.get(k) ?? [])];
  const last = sessions[sessions.length - 1];
  let action: string;
  if (!last || last.out) {
    sessions.push({ in: at, lat: coords?.lat, lng: coords?.lng });
    action = "attendance.in";
  } else {
    sessions[sessions.length - 1] = { ...last, out: at };
    action = "attendance.out";
  }
  db.punches.set(k, sessions);
  audit(user, action, k);
  const current = sessions[sessions.length - 1];
  return { in: current?.in, out: current?.out, sessions };
}

export const getAcceptance = (slug: string) => db.acceptances.get(slug);

export function accept(a: Acceptance) {
  if (db.acceptances.has(a.slug)) return null; // proposals lock after acceptance
  db.acceptances.set(a.slug, a);
  audit(a.email, "proposal.accepted", a.slug);
  return a;
}

/** Reserve the next number in the series. Numbers are never reused, even if a draft is abandoned. */
export function createInvoiceDraft(type: DocType, createdBy: string, payload: unknown) {
  const key = formatNumber(type, 0).slice(0, -5);
  db.seq[key] = (db.seq[key] ?? 0) + 1;
  const inv: InvoiceDraft = {
    id: crypto.randomUUID(),
    number: formatNumber(type, db.seq[key]),
    type,
    status: "finance_check",
    createdBy,
    payload,
    createdAt: new Date().toISOString()
  };
  db.invoices.unshift(inv);
  audit(createdBy, "invoice.sent_to_finance", inv.number);
  return inv;
}

export const listInvoices = () => db.invoices;

export function issueInvoice(id: string, who: string) {
  const inv = db.invoices.find((x) => x.id === id);
  if (!inv || inv.status === "issued") return null;
  inv.status = "issued";
  inv.issuedBy = who;
  inv.issuedAt = new Date().toISOString();
  audit(who, "invoice.issued", inv.number);
  return inv;
}

export const listAnnouncements = () => db.announcements;

export function createAnnouncement(input: { tag: "NEW" | "ACTION" | "INFO"; title: string; body: string; author: string }) {
  const tone = input.tag.toLowerCase() as "new" | "action" | "info";
  const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const item: AnnouncementItem = {
    id: crypto.randomUUID(),
    tag: input.tag,
    tone,
    title: input.title,
    body: input.body,
    meta: `${input.author} · ${dateStr}`,
    publishAt: new Date().toISOString()
  };
  db.announcements.unshift(item);
  audit(input.author, "announcement.created", item.id);
  return item;
}

export function listPolicies(userEmail: string): PolicyItem[] {
  return db.policies.map((p) => ({
    ...p,
    ackedAt: db.policyAcks.get(`${userEmail}:${p.id}:${p.version}`)
  }));
}

export function ackPolicy(userEmail: string, policyId: string) {
  const p = db.policies.find((x) => x.id === policyId);
  if (!p) return null;
  const key = `${userEmail}:${p.id}:${p.version}`;
  const at = db.policyAcks.get(key) ?? new Date().toISOString();
  db.policyAcks.set(key, at);
  audit(userEmail, "policy.acked", `${p.id}@${p.version}`);
  return { ...p, ackedAt: at };
}

export function getLeaveBalances(userEmail: string): LeaveBalanceItem[] {
  const takenByType: Record<LeaveType, number> = { CL: 2, SL: 1, EL: 5, LOP: 0 };
  for (const r of db.leaveRequests) {
    if (r.user === userEmail && r.status === "approved") {
      takenByType[r.type] += r.days;
    }
  }
  return [
    { type: "CL", label: "Casual Leave", opening: 6, taken: takenByType.CL },
    { type: "SL", label: "Sick Leave", opening: 6, taken: takenByType.SL },
    { type: "EL", label: "Earned Leave", opening: 10, taken: takenByType.EL }
  ];
}

export const listLeaveRequests = (userEmail: string) =>
  db.leaveRequests.filter((r) => r.user === userEmail);

export function applyLeave(
  userEmail: string,
  userName: string,
  input: { type: LeaveType; from: string; to: string; days: number; reason: string }
) {
  const lr: LeaveRequestItem = {
    id: crypto.randomUUID(),
    user: userEmail,
    ...input,
    status: "pending",
    createdAt: new Date().toISOString()
  };
  db.leaveRequests.unshift(lr);
  const initials = userName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "ST";
  db.approvals.unshift({
    id: `apr-${lr.id}`,
    kind: "leave",
    initials,
    title: `${userName} · ${input.days} day${input.days === 1 ? "" : "s"} ${input.type}`,
    detail: `${input.from} to ${input.to} · ${input.reason || "No reason specified"}`,
    status: "pending",
    refId: lr.id
  });
  audit(userEmail, "leave.applied", lr.id);
  return lr;
}

export function requestTeamWorkspace(
  userEmail: string,
  userName: string,
  input: { dept: string; city: string; purpose: string; kind: "team" | "workspace" }
) {
  const id = `tm-${crypto.randomUUID().slice(0, 8)}`;
  const teamName = `${input.dept} · ${input.city} · ${input.purpose}`;
  db.approvals.unshift({
    id,
    kind: "team",
    initials: input.dept.slice(0, 3).toUpperCase(),
    title: `${input.kind === "team" ? "New Team" : "Workspace"}: ${teamName}`,
    detail: `Requested by ${userName} (${userEmail})`,
    status: "pending"
  });
  audit(userEmail, `teams.${input.kind}_requested`, id);
  return { id, teamName };
}

export function saveProposal(p: ItfProposal) {
  db.proposals.set(p.slug, p);
  audit("portal", "proposal.created", p.slug);
  return p;
}

export const getStoredProposal = (slug: string) => db.proposals.get(slug);
export const listStoredProposals = () => Array.from(db.proposals.values());

export function checkRateLimit(key: string, maxRequests = 10, windowMs = 60_000): boolean {
  const now = Date.now();
  const hits = (db.rateLimits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= maxRequests) return false;
  hits.push(now);
  db.rateLimits.set(key, hits);
  return true;
}
