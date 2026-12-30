/**
 * Portal data store.
 * Uses Supabase Postgres via Prisma when DATABASE_URL is configured;
 * falls back to an in-memory store for zero-config local dev and unit tests.
 */
import type { PrismaClient } from "@prisma/client";
import { randomBytes } from "crypto";
import { formatNumber, type DocType } from "./invoice";
import type { ItfProposal } from "./proposals";
import type { ShareAccessMode, ShareContent, ShareFileType } from "./document-brand";
import { getPrisma } from "./prisma";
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

export type DailyReportRow = {
  email: string;
  name: string;
  status: "still_in" | "checked_out" | "offline";
  firstIn?: string;
  lastOut?: string;
  hoursWorked: string;
  location?: { lat: number; lng: number };
  actionCount: number;
  actions: string[];
};

export type DailyReportData = {
  day: string;
  generatedAt: string;
  summary: {
    totalStaff: number;
    stillIn: number;
    checkedOut: number;
    offline: number;
    totalActions: number;
  };
  rows: DailyReportRow[];
};

export type DocumentShareRecord = {
  id: string;
  shareToken: string;
  title: string;
  description?: string;
  fileType: ShareFileType;
  brand: "ITF" | "ISW";
  content: ShareContent;
  ownerEmail: string;
  ownerName: string;
  accessMode: ShareAccessMode;
  allowDownload: boolean;
  expiresAt?: string;
  revokedAt?: string;
  createdAt: string;
};

export type ItTicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type ItTicketPriority = "Low" | "Medium" | "High" | "Urgent";

export type ItTicketItem = {
  id: string;
  ticketNo: string;
  category: string;
  priority: ItTicketPriority;
  subject: string;
  description: string;
  location?: string;
  status: ItTicketStatus;
  requesterEmail: string;
  requesterName: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
};

export type SocialCommentItem = {
  id: string;
  authorEmail: string;
  authorName: string;
  text: string;
  createdAt: string;
};

export type SocialPostItem = {
  id: string;
  platform: "linkedin" | "instagram" | "samachar";
  title: string;
  caption: string;
  postUrl: string;
  imageUrl?: string;
  tag?: string;
  postedBy: string;
  createdAt: string;
  likeCount: number;
  likedByMe: boolean;
  comments: SocialCommentItem[];
};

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
  dailyReports: Map<string, DailyReportData>;
  documentShares: Map<string, DocumentShareRecord>;
  itTickets: ItTicketItem[];
  socialPosts: SocialPostItem[];
  socialLikes: Map<string, Set<string>>;
  socialComments: Map<string, SocialCommentItem[]>;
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
    rateLimits: new Map(),
    dailyReports: new Map(),
    documentShares: new Map(),
    itTickets: [],
    socialPosts: [],
    socialLikes: new Map(),
    socialComments: new Map()
  });

async function ensureEmployee(prisma: PrismaClient, email: string, name?: string) {
  const display = name || email.split("@")[0];
  const emp = await prisma.employee.upsert({
    where: { email },
    create: {
      entraOid: email,
      email,
      name: display
    },
    update: {}
  });
  const year = new Date().getFullYear();
  const count = await prisma.leaveBalance.count({ where: { employeeId: emp.id, year } });
  if (count === 0) {
    await prisma.leaveBalance.createMany({
      data: [
        { employeeId: emp.id, year, type: "CL", opening: 6, taken: 2 },
        { employeeId: emp.id, year, type: "SL", opening: 6, taken: 1 },
        { employeeId: emp.id, year, type: "EL", opening: 10, taken: 5 }
      ],
      skipDuplicates: true
    });
  }
  return emp;
}

export async function audit(who: string, action: string, ref: string) {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.auditLog.create({ data: { who, action, ref } });
    return;
  }
  db.audit.push({ at: new Date().toISOString(), who, action, ref });
}

export async function listPendingApprovals(): Promise<Approval[]> {
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.portalApproval.findMany({
      where: { status: "pending" },
      orderBy: { createdAt: "desc" }
    });
    return rows.map((r) => ({
      id: r.id,
      kind: r.kind as Approval["kind"],
      initials: r.initials,
      title: r.title,
      detail: r.detail,
      status: r.status as Approval["status"],
      decidedBy: r.decidedBy ?? undefined,
      refId: r.refId ?? undefined
    }));
  }
  return db.approvals.filter((a) => a.status === "pending");
}

export async function decideApproval(id: string, decision: "approved" | "declined", who: string): Promise<Approval | null> {
  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.portalApproval.findUnique({ where: { id } });
    if (!row || row.status !== "pending") return null;
    const updated = await prisma.portalApproval.update({
      where: { id },
      data: { status: decision, decidedBy: who }
    });
    if (updated.kind === "leave" && updated.refId) {
      const lr = await prisma.leaveRequest.update({
        where: { id: updated.refId },
        data: { status: decision === "approved" ? "APPROVED" : "DECLINED", decidedBy: who, decidedAt: new Date() }
      });
      if (decision === "approved" && lr.type !== "LOP") {
        const year = lr.from.getFullYear();
        await prisma.leaveBalance.updateMany({
          where: { employeeId: lr.employeeId, year, type: lr.type },
          data: { taken: { increment: lr.days } }
        });
      }
    }
    await audit(who, `approval.${decision}`, id);
    return {
      id: updated.id,
      kind: updated.kind as Approval["kind"],
      initials: updated.initials,
      title: updated.title,
      detail: updated.detail,
      status: updated.status as Approval["status"],
      decidedBy: updated.decidedBy ?? undefined,
      refId: updated.refId ?? undefined
    };
  }
  const a = db.approvals.find((x) => x.id === id);
  if (!a || a.status !== "pending") return null;
  a.status = decision;
  a.decidedBy = who;
  if (a.kind === "leave" && a.refId) {
    const lr = db.leaveRequests.find((r) => r.id === a.refId);
    if (lr) lr.status = decision;
  }
  await audit(who, `approval.${decision}`, id);
  return a;
}

export const istDay = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
export const todayKey = (user: string, d = new Date()) => `${user}:${istDay(d)}`;

export async function getPunch(user: string): Promise<Punch> {
  const prisma = getPrisma();
  if (prisma) {
    const emp = await ensureEmployee(prisma, user);
    const day = new Date(`${istDay()}T00:00:00.000Z`);
    const row = await prisma.attendancePunch.findUnique({
      where: { employeeId_day: { employeeId: emp.id, day } }
    });
    const sessions = Array.isArray(row?.sessions) ? (row.sessions as unknown as PunchSession[]) : [];
    const last = sessions[sessions.length - 1];
    return {
      in: last?.in ?? row?.inAt?.toISOString(),
      out: last?.out ?? row?.outAt?.toISOString(),
      sessions
    };
  }
  const sessions = db.punches.get(todayKey(user)) ?? [];
  const last = sessions[sessions.length - 1];
  return { in: last?.in, out: last?.out, sessions };
}

export async function togglePunch(
  user: string,
  at = new Date().toISOString(),
  coords?: { lat?: number; lng?: number }
): Promise<Punch> {
  const prisma = getPrisma();
  if (prisma) {
    const emp = await ensureEmployee(prisma, user);
    const dayStr = istDay(new Date(at));
    const day = new Date(`${dayStr}T00:00:00.000Z`);
    const existing = await prisma.attendancePunch.findUnique({
      where: { employeeId_day: { employeeId: emp.id, day } }
    });
    const sessions = Array.isArray(existing?.sessions)
      ? [...(existing.sessions as unknown as PunchSession[])]
      : [];
    const last = sessions[sessions.length - 1];
    let action: string;
    if (!last || last.out) {
      sessions.push({ in: at, lat: coords?.lat, lng: coords?.lng });
      action = "attendance.in";
    } else {
      sessions[sessions.length - 1] = {
        ...last,
        out: at,
        lat: last.lat ?? coords?.lat,
        lng: last.lng ?? coords?.lng
      };
      action = "attendance.out";
    }
    const current = sessions[sessions.length - 1];
    await prisma.attendancePunch.upsert({
      where: { employeeId_day: { employeeId: emp.id, day } },
      create: {
        employeeId: emp.id,
        day,
        inAt: new Date(current.in),
        outAt: current.out ? new Date(current.out) : null,
        inLat: coords?.lat,
        inLng: coords?.lng,
        sessions: sessions as unknown as object[]
      },
      update: {
        inAt: new Date(current.in),
        outAt: current.out ? new Date(current.out) : null,
        sessions: sessions as unknown as object[]
      }
    });
    await audit(user, action, `${user}:${dayStr}`);
    return { in: current.in, out: current.out, sessions };
  }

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
  await audit(user, action, k);
  const current = sessions[sessions.length - 1];
  return { in: current?.in, out: current?.out, sessions };
}

export async function getAcceptance(slug: string): Promise<Acceptance | undefined> {
  const prisma = getPrisma();
  if (prisma) {
    const prop = await prisma.proposal.findUnique({
      where: { slug },
      include: { acceptance: true }
    });
    if (!prop?.acceptance) return undefined;
    const a = prop.acceptance;
    return {
      slug,
      name: a.name,
      designation: a.designation,
      company: a.company,
      gstin: a.gstin ?? undefined,
      email: a.email,
      mobile: a.mobile,
      at: a.at.toISOString(),
      ip: a.ip
    };
  }
  return db.acceptances.get(slug);
}

export async function accept(a: Acceptance): Promise<Acceptance | null> {
  const prisma = getPrisma();
  if (prisma) {
    const res = await prisma.$transaction(async (tx) => {
      let prop = await tx.proposal.findUnique({
        where: { slug: a.slug },
        include: { acceptance: true }
      });
      if (prop?.acceptance) return null;
      if (!prop) {
        prop = await tx.proposal.create({
          data: {
            slug: a.slug,
            number: `ITF/PR/${a.slug.slice(0, 8)}`,
            brand: "ITF",
            client: a.company,
            site: "Client site",
            status: "ACCEPTED",
            data: {},
            ownerEmail: a.email
          },
          include: { acceptance: true }
        });
      } else {
        await tx.proposal.update({ where: { id: prop.id }, data: { status: "ACCEPTED" } });
      }
      await tx.acceptance.create({
        data: {
          proposalId: prop.id,
          name: a.name,
          designation: a.designation,
          company: a.company,
          gstin: a.gstin,
          email: a.email,
          mobile: a.mobile,
          ip: a.ip,
          at: new Date(a.at)
        }
      });
      await tx.auditLog.create({
        data: { who: a.email, action: "proposal.accepted", ref: a.slug }
      });
      return a;
    });
    return res;
  }

  if (db.acceptances.has(a.slug)) return null; // proposals lock after acceptance
  db.acceptances.set(a.slug, a);
  await audit(a.email, "proposal.accepted", a.slug);
  return a;
}

/** Reserve the next number in the series. Numbers are never reused, even if a draft is abandoned. */
export async function createInvoiceDraft(type: DocType, createdBy: string, payload: unknown): Promise<InvoiceDraft> {
  const prisma = getPrisma();
  if (prisma) {
    const key = formatNumber(type, 0).slice(0, -5);
    const p = (payload ?? {}) as {
      brandLine?: "ITF" | "ISW";
      client?: string;
      clientGstin?: string;
      placeOfSupply?: string;
      lines?: { amount: number }[];
    };
    const taxable = (p.lines ?? []).reduce((s, l) => s + Number(l.amount || 0), 0);
    const taxTotal = Math.round(taxable * 18) / 100;
    const total = taxable + taxTotal;

    const inv = await prisma.$transaction(async (tx) => {
      const series = await tx.numberSeries.upsert({
        where: { key },
        create: { key, last: 1 },
        update: { last: { increment: 1 } }
      });
      const num = formatNumber(type, series.last);
      const created = await tx.invoice.create({
        data: {
          number: num,
          type,
          brand: p.brandLine === "ISW" ? "ISW" : "ITF",
          status: "FINANCE_CHECK",
          client: p.client ?? "Client",
          clientGstin: p.clientGstin || null,
          placeOfSupply: p.placeOfSupply ?? "27",
          lines: (p.lines ?? []) as unknown as object[],
          taxable,
          taxTotal,
          total,
          createdBy
        }
      });
      await tx.auditLog.create({
        data: { who: createdBy, action: "invoice.sent_to_finance", ref: num }
      });
      return created;
    });

    return {
      id: inv.id,
      number: inv.number,
      type: inv.type as DocType,
      status: "finance_check",
      createdBy: inv.createdBy,
      payload,
      createdAt: inv.createdAt.toISOString()
    };
  }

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
  await audit(createdBy, "invoice.sent_to_finance", inv.number);
  return inv;
}

export async function listInvoices(): Promise<InvoiceDraft[]> {
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.invoice.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
    return rows.map((r) => ({
      id: r.id,
      number: r.number,
      type: r.type as DocType,
      status: r.status === "ISSUED" ? "issued" : r.status === "FINANCE_CHECK" ? "finance_check" : "draft",
      createdBy: r.createdBy,
      issuedBy: r.issuedBy ?? undefined,
      issuedAt: r.issuedAt?.toISOString(),
      payload: { client: r.client, lines: r.lines },
      createdAt: r.createdAt.toISOString()
    }));
  }
  return db.invoices;
}

export async function issueInvoice(id: string, who: string): Promise<InvoiceDraft | null> {
  const prisma = getPrisma();
  if (prisma) {
    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing || existing.status === "ISSUED") return null;
    const updated = await prisma.invoice.update({
      where: { id },
      data: { status: "ISSUED", issuedBy: who, issuedAt: new Date() }
    });
    await audit(who, "invoice.issued", updated.number);
    return {
      id: updated.id,
      number: updated.number,
      type: updated.type as DocType,
      status: "issued",
      createdBy: updated.createdBy,
      issuedBy: updated.issuedBy ?? undefined,
      issuedAt: updated.issuedAt?.toISOString(),
      payload: { client: updated.client, lines: updated.lines },
      createdAt: updated.createdAt.toISOString()
    };
  }
  const inv = db.invoices.find((x) => x.id === id);
  if (!inv || inv.status === "issued") return null;
  inv.status = "issued";
  inv.issuedBy = who;
  inv.issuedAt = new Date().toISOString();
  await audit(who, "invoice.issued", inv.number);
  return inv;
}

export async function listAnnouncements(): Promise<AnnouncementItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.announcement.findMany({ orderBy: { publishAt: "desc" }, take: 20 });
    if (rows.length === 0) return db.announcements;
    return rows.map((r) => {
      const tag = (r.tag === "NEW" || r.tag === "ACTION" ? r.tag : "INFO") as AnnouncementItem["tag"];
      const dateStr = r.publishAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
      return {
        id: r.id,
        tag,
        tone: tag.toLowerCase() as AnnouncementItem["tone"],
        title: r.title,
        body: r.body,
        meta: `${r.author} · ${dateStr}`,
        pinned: r.pinned,
        publishAt: r.publishAt.toISOString()
      };
    });
  }
  return db.announcements;
}

export async function createAnnouncement(input: { tag: "NEW" | "ACTION" | "INFO"; title: string; body: string; author: string }): Promise<AnnouncementItem> {
  const prisma = getPrisma();
  if (prisma) {
    const created = await prisma.announcement.create({
      data: {
        tag: input.tag,
        title: input.title,
        body: input.body,
        author: input.author
      }
    });
    await audit(input.author, "announcement.created", created.id);
    const dateStr = created.publishAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
    return {
      id: created.id,
      tag: input.tag,
      tone: input.tag.toLowerCase() as AnnouncementItem["tone"],
      title: created.title,
      body: created.body,
      meta: `${created.author} · ${dateStr}`,
      publishAt: created.publishAt.toISOString()
    };
  }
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
  await audit(input.author, "announcement.created", item.id);
  return item;
}

export async function listPolicies(userEmail: string): Promise<PolicyItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    const emp = await ensureEmployee(prisma, userEmail);
    const acks = await prisma.policyAck.findMany({ where: { employeeId: emp.id } });
    const ackMap = new Map(acks.map((a) => [`${a.policyId}:${a.version}`, a.ackedAt.toISOString()]));
    return db.policies.map((p) => ({
      ...p,
      ackedAt: ackMap.get(`${p.id}:${p.version}`)
    }));
  }
  return db.policies.map((p) => ({
    ...p,
    ackedAt: db.policyAcks.get(`${userEmail}:${p.id}:${p.version}`)
  }));
}

export async function ackPolicy(userEmail: string, policyId: string): Promise<PolicyItem | null> {
  const p = db.policies.find((x) => x.id === policyId);
  if (!p) return null;
  const prisma = getPrisma();
  if (prisma) {
    const emp = await ensureEmployee(prisma, userEmail);
    const row = await prisma.policyAck.upsert({
      where: { employeeId_policyId_version: { employeeId: emp.id, policyId: p.id, version: p.version } },
      create: { employeeId: emp.id, policyId: p.id, version: p.version },
      update: {}
    });
    await audit(userEmail, "policy.acked", `${p.id}@${p.version}`);
    return { ...p, ackedAt: row.ackedAt.toISOString() };
  }
  const key = `${userEmail}:${p.id}:${p.version}`;
  const at = db.policyAcks.get(key) ?? new Date().toISOString();
  db.policyAcks.set(key, at);
  await audit(userEmail, "policy.acked", `${p.id}@${p.version}`);
  return { ...p, ackedAt: at };
}

import {
  computeLeavePolicyBalances,
  monthsElapsedInYear,
  type ComputedLeaveBalance,
  type LeaveCategory
} from "./leave-policy";

export async function getPolicyLeaveBalances(
  userEmail: string,
  category: LeaveCategory = "non_esic"
): Promise<ComputedLeaveBalance[]> {
  const taken: Partial<Record<"PL" | "EL" | "CL" | "SL", number>> = { EL: 0, CL: 0, SL: 0 };
  const carryForwardPL = 0;

  const prisma = getPrisma();
  const year = new Date().getFullYear();
  if (prisma) {
    const emp = await ensureEmployee(prisma, userEmail);
    const reqRows = await prisma.leaveRequest.findMany({
      where: {
        employeeId: emp.id,
        status: "APPROVED",
        from: { gte: new Date(`${year}-01-01T00:00:00Z`), lte: new Date(`${year}-12-31T23:59:59Z`) }
      }
    });
    for (const r of reqRows) {
      if (r.type === "EL" || r.type === "CL" || r.type === "SL") {
        taken[r.type] = (taken[r.type] ?? 0) + Number(r.days);
      }
    }
  } else {
    for (const r of db.leaveRequests) {
      if (r.user === userEmail && r.status === "approved" && r.from.startsWith(`${year}-`)) {
        if (r.type === "EL" || r.type === "CL" || r.type === "SL") {
          taken[r.type] = (taken[r.type] ?? 0) + r.days;
        }
      }
    }
  }

  return computeLeavePolicyBalances({
    category,
    monthsElapsed: monthsElapsedInYear(),
    carryForwardPL,
    taken
  });
}

export async function getLeaveBalances(userEmail: string): Promise<LeaveBalanceItem[]> {
  const computed = await getPolicyLeaveBalances(userEmail, "non_esic");
  return computed.map((b) => ({
    type: b.dbType,
    label: b.code === "PL" ? "Privilege Leave (PL)" : b.label,
    opening: b.earned,
    taken: b.taken
  }));
}

export async function listLeaveRequests(userEmail: string): Promise<LeaveRequestItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    const emp = await ensureEmployee(prisma, userEmail);
    const rows = await prisma.leaveRequest.findMany({
      where: { employeeId: emp.id },
      orderBy: { createdAt: "desc" }
    });
    return rows.map((r) => ({
      id: r.id,
      user: userEmail,
      type: r.type as LeaveType,
      from: r.from.toISOString().slice(0, 10),
      to: r.to.toISOString().slice(0, 10),
      days: Number(r.days),
      reason: r.reason ?? "",
      status: r.status.toLowerCase() as LeaveRequestItem["status"],
      createdAt: r.createdAt.toISOString()
    }));
  }
  return db.leaveRequests.filter((r) => r.user === userEmail);
}

export async function applyLeave(
  userEmail: string,
  userName: string,
  input: { type: LeaveType; from: string; to: string; days: number; reason: string }
): Promise<LeaveRequestItem> {
  const initials = userName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "ST";
  const prisma = getPrisma();
  if (prisma) {
    const emp = await ensureEmployee(prisma, userEmail, userName);
    const lr = await prisma.leaveRequest.create({
      data: {
        employeeId: emp.id,
        type: input.type,
        from: new Date(`${input.from}T00:00:00Z`),
        to: new Date(`${input.to}T00:00:00Z`),
        days: input.days,
        reason: input.reason || null
      }
    });
    await prisma.portalApproval.create({
      data: {
        kind: "leave",
        initials,
        title: `${userName} · ${input.days} day${input.days === 1 ? "" : "s"} ${input.type}`,
        detail: `${input.from} to ${input.to} · ${input.reason || "No reason specified"}`,
        status: "pending",
        refId: lr.id
      }
    });
    await audit(userEmail, "leave.applied", lr.id);
    return {
      id: lr.id,
      user: userEmail,
      type: lr.type as LeaveType,
      from: input.from,
      to: input.to,
      days: Number(lr.days),
      reason: lr.reason ?? "",
      status: "pending",
      createdAt: lr.createdAt.toISOString()
    };
  }

  const lr: LeaveRequestItem = {
    id: crypto.randomUUID(),
    user: userEmail,
    ...input,
    status: "pending",
    createdAt: new Date().toISOString()
  };
  db.leaveRequests.unshift(lr);
  db.approvals.unshift({
    id: `apr-${lr.id}`,
    kind: "leave",
    initials,
    title: `${userName} · ${input.days} day${input.days === 1 ? "" : "s"} ${input.type}`,
    detail: `${input.from} to ${input.to} · ${input.reason || "No reason specified"}`,
    status: "pending",
    refId: lr.id
  });
  await audit(userEmail, "leave.applied", lr.id);
  return lr;
}

export async function requestTeamWorkspace(
  userEmail: string,
  userName: string,
  input: { dept: string; city: string; purpose: string; kind: "team" | "workspace" }
) {
  const teamName = `${input.dept} · ${input.city} · ${input.purpose}`;
  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.portalApproval.create({
      data: {
        kind: "team",
        initials: input.dept.slice(0, 3).toUpperCase(),
        title: `${input.kind === "team" ? "New Team" : "Workspace"}: ${teamName}`,
        detail: `Requested by ${userName} (${userEmail})`,
        status: "pending"
      }
    });
    await audit(userEmail, `teams.${input.kind}_requested`, row.id);
    return { id: row.id, teamName };
  }
  const id = `tm-${crypto.randomUUID().slice(0, 8)}`;
  db.approvals.unshift({
    id,
    kind: "team",
    initials: input.dept.slice(0, 3).toUpperCase(),
    title: `${input.kind === "team" ? "New Team" : "Workspace"}: ${teamName}`,
    detail: `Requested by ${userName} (${userEmail})`,
    status: "pending"
  });
  await audit(userEmail, `teams.${input.kind}_requested`, id);
  return { id, teamName };
}

export async function saveProposal(p: ItfProposal): Promise<ItfProposal> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.proposal.upsert({
      where: { slug: p.slug },
      create: {
        slug: p.slug,
        number: p.number,
        brand: p.template,
        client: p.client,
        site: p.site,
        status: "DRAFT",
        data: p as unknown as object,
        ownerEmail: "portal@inatechfm.com"
      },
      update: {
        client: p.client,
        site: p.site,
        data: p as unknown as object
      }
    });
    await audit("portal", "proposal.created", p.slug);
    return p;
  }
  db.proposals.set(p.slug, p);
  await audit("portal", "proposal.created", p.slug);
  return p;
}

export async function getStoredProposal(slug: string): Promise<ItfProposal | undefined> {
  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.proposal.findUnique({ where: { slug } });
    if (row?.data && typeof row.data === "object" && "lines" in (row.data as object)) {
      return row.data as unknown as ItfProposal;
    }
    return undefined;
  }
  return db.proposals.get(slug);
}

export async function listStoredProposals(): Promise<ItfProposal[]> {
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.proposal.findMany({ orderBy: { createdAt: "desc" }, take: 30 });
    return rows
      .filter((r) => r.data && typeof r.data === "object" && "lines" in (r.data as object))
      .map((r) => r.data as unknown as ItfProposal);
  }
  return Array.from(db.proposals.values());
}

export function checkRateLimit(key: string, maxRequests = 10, windowMs = 60_000): boolean {
  const now = Date.now();
  const hits = (db.rateLimits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= maxRequests) return false;
  hits.push(now);
  db.rateLimits.set(key, hits);
  return true;
}

const ACTION_LABELS: Record<string, string> = {
  "attendance.in": "Punched in",
  "attendance.out": "Punched out",
  "leave.applied": "Applied for leave",
  "approval.approved": "Approved a request",
  "approval.declined": "Declined a request",
  "invoice.sent_to_finance": "Sent invoice to Finance",
  "invoice.issued": "Issued invoice",
  "announcement.created": "Published announcement",
  "policy.acked": "Acknowledged policy",
  "proposal.created": "Created proposal",
  "proposal.accepted": "Proposal accepted",
  "teams.team_requested": "Requested new Team",
  "teams.workspace_requested": "Requested workspace"
};

function fmtIstTime(iso?: string) {
  if (!iso) return undefined;
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
}

function fmtHours(sessions: PunchSession[], nowMs: number) {
  let ms = 0;
  for (const s of sessions) {
    const start = Date.parse(s.in);
    const end = s.out ? Date.parse(s.out) : nowMs;
    if (!Number.isNaN(start) && !Number.isNaN(end) && end > start) ms += end - start;
  }
  const totalMins = Math.round(ms / 60000);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return totalMins === 0 ? "0m" : `${h}h ${String(m).padStart(2, "0")}m`;
}

export async function generateDailyReport(dayStr = istDay(), triggerBy = "system:cron"): Promise<DailyReportData> {
  const start = new Date(`${dayStr}T00:00:00+05:30`);
  const end = new Date(`${dayStr}T23:59:59.999+05:30`);
  const nowMs = Date.now();
  const prisma = getPrisma();

  const people = new Map<string, { name: string; sessions: PunchSession[]; actions: string[] }>();
  const ensurePerson = (email: string, name?: string) => {
    let p = people.get(email);
    if (!p) {
      p = { name: name || email.split("@")[0], sessions: [], actions: [] };
      people.set(email, p);
    } else if (name && p.name === email.split("@")[0]) {
      p.name = name;
    }
    return p;
  };

  if (prisma) {
    const dayDate = new Date(`${dayStr}T00:00:00.000Z`);
    const [employees, punches, logs] = await Promise.all([
      prisma.employee.findMany({ orderBy: { name: "asc" } }),
      prisma.attendancePunch.findMany({ where: { day: dayDate }, include: { employee: true } }),
      prisma.auditLog.findMany({ where: { at: { gte: start, lte: end } }, orderBy: { at: "asc" } })
    ]);
    for (const e of employees) ensurePerson(e.email, e.name);
    for (const pu of punches) {
      const p = ensurePerson(pu.employee.email, pu.employee.name);
      const sess = Array.isArray(pu.sessions) ? (pu.sessions as unknown as PunchSession[]) : [];
      if (sess.length > 0) p.sessions = sess;
      else if (pu.inAt) p.sessions = [{ in: pu.inAt.toISOString(), out: pu.outAt?.toISOString() }];
    }
    for (const l of logs) {
      if (l.who === "portal" || l.who.startsWith("system:") || l.action === "report.daily_generated") continue;
      const p = ensurePerson(l.who);
      const label = ACTION_LABELS[l.action] ?? l.action;
      p.actions.push(`${label} (${fmtIstTime(l.at.toISOString())})`);
    }
  } else {
    for (const [k, sessions] of db.punches.entries()) {
      const idx = k.lastIndexOf(":");
      const email = idx > 0 ? k.slice(0, idx) : k;
      const d = idx > 0 ? k.slice(idx + 1) : "";
      if (d === dayStr) {
        const p = ensurePerson(email);
        p.sessions = sessions;
      }
    }
    for (const l of db.audit) {
      const t = Date.parse(l.at);
      if (t >= start.getTime() && t <= end.getTime() && l.who !== "portal" && !l.who.startsWith("system:") && l.action !== "report.daily_generated") {
        const p = ensurePerson(l.who);
        const label = ACTION_LABELS[l.action] ?? l.action;
        p.actions.push(`${label} (${fmtIstTime(l.at)})`);
      }
    }
  }

  const rows: DailyReportRow[] = Array.from(people.entries())
    .map(([email, p]) => {
      const last = p.sessions[p.sessions.length - 1];
      const status: DailyReportRow["status"] = !last ? "offline" : !last.out ? "still_in" : "checked_out";
      const located = p.sessions.find((s) => typeof s.lat === "number" && typeof s.lng === "number");
      return {
        email,
        name: p.name,
        status,
        firstIn: fmtIstTime(p.sessions[0]?.in),
        lastOut: fmtIstTime(last?.out),
        hoursWorked: fmtHours(p.sessions, nowMs),
        location: located ? { lat: located.lat!, lng: located.lng! } : undefined,
        actionCount: p.actions.length,
        actions: p.actions
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const report: DailyReportData = {
    day: dayStr,
    generatedAt: new Date().toISOString(),
    summary: {
      totalStaff: rows.length,
      stillIn: rows.filter((r) => r.status === "still_in").length,
      checkedOut: rows.filter((r) => r.status === "checked_out").length,
      offline: rows.filter((r) => r.status === "offline").length,
      totalActions: rows.reduce((s, r) => s + r.actionCount, 0)
    },
    rows
  };

  if (prisma) {
    await prisma.dailyReport.upsert({
      where: { day: dayStr },
      create: {
        day: dayStr,
        generatedAt: new Date(report.generatedAt),
        summary: report.summary as unknown as object,
        rows: report.rows as unknown as object[]
      },
      update: {
        generatedAt: new Date(report.generatedAt),
        summary: report.summary as unknown as object,
        rows: report.rows as unknown as object[]
      }
    });
  } else {
    db.dailyReports.set(dayStr, report);
  }
  await audit(triggerBy, "report.daily_generated", dayStr);
  return report;
}

export async function getDailyReport(dayStr = istDay()): Promise<DailyReportData | null> {
  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.dailyReport.findUnique({ where: { day: dayStr } });
    if (!row) return null;
    return {
      day: row.day,
      generatedAt: row.generatedAt.toISOString(),
      summary: row.summary as DailyReportData["summary"],
      rows: row.rows as DailyReportRow[]
    };
  }
  return db.dailyReports.get(dayStr) ?? null;
}

export async function createDocumentShare(input: {
  title: string;
  description?: string;
  fileType: ShareFileType;
  brand: "ITF" | "ISW";
  content: ShareContent;
  ownerEmail: string;
  ownerName: string;
  accessMode: ShareAccessMode;
  allowDownload: boolean;
  expiresInDays?: number | null;
}): Promise<DocumentShareRecord> {
  const shareToken = randomBytes(16).toString("base64url");
  const expiresAtDate =
    input.expiresInDays && input.expiresInDays > 0
      ? new Date(Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000)
      : null;

  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.documentShare.create({
      data: {
        shareToken,
        title: input.title,
        description: input.description || null,
        fileType: input.fileType,
        brand: input.brand,
        content: input.content as unknown as object,
        ownerEmail: input.ownerEmail,
        ownerName: input.ownerName,
        accessMode: input.accessMode,
        allowDownload: input.allowDownload,
        expiresAt: expiresAtDate
      }
    });
    await audit(input.ownerEmail, "document.shared", shareToken);
    return {
      id: row.id,
      shareToken: row.shareToken,
      title: row.title,
      description: row.description ?? undefined,
      fileType: row.fileType as ShareFileType,
      brand: row.brand as "ITF" | "ISW",
      content: row.content as unknown as ShareContent,
      ownerEmail: row.ownerEmail,
      ownerName: row.ownerName,
      accessMode: row.accessMode as ShareAccessMode,
      allowDownload: row.allowDownload,
      expiresAt: row.expiresAt?.toISOString(),
      revokedAt: row.revokedAt?.toISOString(),
      createdAt: row.createdAt.toISOString()
    };
  }

  const record: DocumentShareRecord = {
    id: crypto.randomUUID(),
    shareToken,
    title: input.title,
    description: input.description || undefined,
    fileType: input.fileType,
    brand: input.brand,
    content: input.content,
    ownerEmail: input.ownerEmail,
    ownerName: input.ownerName,
    accessMode: input.accessMode,
    allowDownload: input.allowDownload,
    expiresAt: expiresAtDate?.toISOString(),
    createdAt: new Date().toISOString()
  };
  db.documentShares.set(shareToken, record);
  await audit(input.ownerEmail, "document.shared", shareToken);
  return record;
}

export async function getDocumentShare(token: string): Promise<DocumentShareRecord | null> {
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(token)) return null;
  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.documentShare.findUnique({ where: { shareToken: token } });
    if (!row) return null;
    return {
      id: row.id,
      shareToken: row.shareToken,
      title: row.title,
      description: row.description ?? undefined,
      fileType: row.fileType as ShareFileType,
      brand: row.brand as "ITF" | "ISW",
      content: row.content as unknown as ShareContent,
      ownerEmail: row.ownerEmail,
      ownerName: row.ownerName,
      accessMode: row.accessMode as ShareAccessMode,
      allowDownload: row.allowDownload,
      expiresAt: row.expiresAt?.toISOString(),
      revokedAt: row.revokedAt?.toISOString(),
      createdAt: row.createdAt.toISOString()
    };
  }
  return db.documentShares.get(token) ?? null;
}

export async function listDocumentSharesByOwner(ownerEmail: string): Promise<DocumentShareRecord[]> {
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.documentShare.findMany({
      where: { ownerEmail },
      orderBy: { createdAt: "desc" },
      take: 25
    });
    return rows.map((row) => ({
      id: row.id,
      shareToken: row.shareToken,
      title: row.title,
      description: row.description ?? undefined,
      fileType: row.fileType as ShareFileType,
      brand: row.brand as "ITF" | "ISW",
      content: row.content as unknown as ShareContent,
      ownerEmail: row.ownerEmail,
      ownerName: row.ownerName,
      accessMode: row.accessMode as ShareAccessMode,
      allowDownload: row.allowDownload,
      expiresAt: row.expiresAt?.toISOString(),
      revokedAt: row.revokedAt?.toISOString(),
      createdAt: row.createdAt.toISOString()
    }));
  }
  return Array.from(db.documentShares.values())
    .filter((r) => r.ownerEmail === ownerEmail)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type AttendanceLogRow = {
  email: string;
  name: string;
  status: "punched_in" | "punched_out" | "not_punched";
  firstIn?: string;
  lastOut?: string;
  hoursWorked: string;
  sessions: { in: string; out?: string; lat?: number; lng?: number }[];
};

/** Live punch-in / punch-out log across all employees for a given IST day (HR & Admin only). */
export async function listAttendanceForDay(dayStr = istDay()): Promise<AttendanceLogRow[]> {
  const nowMs = Date.now();
  const prisma = getPrisma();
  const people = new Map<string, { name: string; sessions: PunchSession[] }>();
  const ensure = (email: string, name?: string) => {
    let p = people.get(email);
    if (!p) {
      p = { name: name || email.split("@")[0], sessions: [] };
      people.set(email, p);
    } else if (name && p.name === email.split("@")[0]) {
      p.name = name;
    }
    return p;
  };

  if (prisma) {
    const dayDate = new Date(`${dayStr}T00:00:00.000Z`);
    const [employees, punches] = await Promise.all([
      prisma.employee.findMany({ orderBy: { name: "asc" } }),
      prisma.attendancePunch.findMany({ where: { day: dayDate }, include: { employee: true } })
    ]);
    for (const e of employees) ensure(e.email, e.name);
    for (const pu of punches) {
      const p = ensure(pu.employee.email, pu.employee.name);
      const sess = Array.isArray(pu.sessions) ? (pu.sessions as unknown as PunchSession[]) : [];
      if (sess.length > 0) p.sessions = sess;
      else if (pu.inAt) p.sessions = [{ in: pu.inAt.toISOString(), out: pu.outAt?.toISOString() }];
    }
  } else {
    for (const [k, sessions] of db.punches.entries()) {
      const idx = k.lastIndexOf(":");
      const email = idx > 0 ? k.slice(0, idx) : k;
      const d = idx > 0 ? k.slice(idx + 1) : "";
      if (d === dayStr) {
        const p = ensure(email);
        p.sessions = sessions;
      }
    }
  }

  return Array.from(people.entries())
    .map(([email, p]) => {
      const last = p.sessions[p.sessions.length - 1];
      const status: AttendanceLogRow["status"] = !last
        ? "not_punched"
        : !last.out
          ? "punched_in"
          : "punched_out";
      return {
        email,
        name: p.name,
        status,
        firstIn: fmtIstTime(p.sessions[0]?.in),
        lastOut: fmtIstTime(last?.out),
        hoursWorked: fmtHours(p.sessions, nowMs),
        sessions: p.sessions.map((s) => ({
          in: fmtIstTime(s.in) ?? s.in,
          out: s.out ? fmtIstTime(s.out) : undefined,
          lat: s.lat,
          lng: s.lng
        }))
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function revokeDocumentShare(token: string, who: string, isAdmin = false): Promise<DocumentShareRecord | null> {
  const prisma = getPrisma();
  if (prisma) {
    const existing = await prisma.documentShare.findUnique({ where: { shareToken: token } });
    if (!existing) return null;
    if (existing.ownerEmail !== who && !isAdmin) return null;
    const row = await prisma.documentShare.update({
      where: { shareToken: token },
      data: { revokedAt: new Date() }
    });
    await audit(who, "document.share_revoked", token);
    return {
      id: row.id,
      shareToken: row.shareToken,
      title: row.title,
      description: row.description ?? undefined,
      fileType: row.fileType as ShareFileType,
      brand: row.brand as "ITF" | "ISW",
      content: row.content as unknown as ShareContent,
      ownerEmail: row.ownerEmail,
      ownerName: row.ownerName,
      accessMode: row.accessMode as ShareAccessMode,
      allowDownload: row.allowDownload,
      expiresAt: row.expiresAt?.toISOString(),
      revokedAt: row.revokedAt?.toISOString(),
      createdAt: row.createdAt.toISOString()
    };
  }
  const existing = db.documentShares.get(token);
  if (!existing) return null;
  if (existing.ownerEmail !== who && !isAdmin) return null;
  existing.revokedAt = new Date().toISOString();
  await audit(who, "document.share_revoked", token);
  return existing;
}

function nextTicketNo(): string {
  const year = new Date().getFullYear();
  const key = `IT-${year}`;
  const n = (db.seq[key] ?? db.itTickets.length) + 1;
  db.seq[key] = n;
  return `${key}-${String(n).padStart(4, "0")}`;
}

export async function createItTicket(input: {
  category: string;
  priority: ItTicketPriority;
  subject: string;
  description: string;
  location?: string;
  requesterEmail: string;
  requesterName: string;
}): Promise<ItTicketItem> {
  const prisma = getPrisma();
  const year = new Date().getFullYear();
  if (prisma) {
    const count = await prisma.itTicket.count();
    const ticketNo = `IT-${year}-${String(count + 1).padStart(4, "0")}`;
    const row = await prisma.itTicket.create({
      data: {
        ticketNo,
        category: input.category,
        priority: input.priority,
        subject: input.subject,
        description: input.description,
        location: input.location || null,
        requesterEmail: input.requesterEmail,
        requesterName: input.requesterName
      }
    });
    await audit(input.requesterEmail, "it_ticket.created", row.ticketNo);
    return {
      id: row.id,
      ticketNo: row.ticketNo,
      category: row.category,
      priority: row.priority as ItTicketPriority,
      subject: row.subject,
      description: row.description,
      location: row.location ?? undefined,
      status: row.status as ItTicketStatus,
      requesterEmail: row.requesterEmail,
      requesterName: row.requesterName,
      resolutionNote: row.resolutionNote ?? undefined,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString()
    };
  }

  const now = new Date().toISOString();
  const item: ItTicketItem = {
    id: crypto.randomUUID(),
    ticketNo: nextTicketNo(),
    category: input.category,
    priority: input.priority,
    subject: input.subject,
    description: input.description,
    location: input.location || undefined,
    status: "open",
    requesterEmail: input.requesterEmail,
    requesterName: input.requesterName,
    createdAt: now,
    updatedAt: now
  };
  db.itTickets.unshift(item);
  await audit(input.requesterEmail, "it_ticket.created", item.ticketNo);
  return item;
}

export async function listItTickets(requesterEmail: string, includeAll = false): Promise<ItTicketItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.itTicket.findMany({
      where: includeAll ? undefined : { requesterEmail },
      orderBy: { createdAt: "desc" },
      take: 100
    });
    return rows.map((row) => ({
      id: row.id,
      ticketNo: row.ticketNo,
      category: row.category,
      priority: row.priority as ItTicketPriority,
      subject: row.subject,
      description: row.description,
      location: row.location ?? undefined,
      status: row.status as ItTicketStatus,
      requesterEmail: row.requesterEmail,
      requesterName: row.requesterName,
      resolutionNote: row.resolutionNote ?? undefined,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString()
    }));
  }
  return includeAll
    ? [...db.itTickets]
    : db.itTickets.filter((t) => t.requesterEmail === requesterEmail);
}

export async function updateItTicket(
  id: string,
  status: ItTicketStatus,
  who: string,
  resolutionNote?: string
): Promise<ItTicketItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    const existing = await prisma.itTicket.findUnique({ where: { id } });
    if (!existing) return null;
    const row = await prisma.itTicket.update({
      where: { id },
      data: {
        status,
        resolutionNote: resolutionNote !== undefined ? resolutionNote : existing.resolutionNote
      }
    });
    await audit(who, `it_ticket.${status}`, row.ticketNo);
    return {
      id: row.id,
      ticketNo: row.ticketNo,
      category: row.category,
      priority: row.priority as ItTicketPriority,
      subject: row.subject,
      description: row.description,
      location: row.location ?? undefined,
      status: row.status as ItTicketStatus,
      requesterEmail: row.requesterEmail,
      requesterName: row.requesterName,
      resolutionNote: row.resolutionNote ?? undefined,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString()
    };
  }
  const item = db.itTickets.find((t) => t.id === id);
  if (!item) return null;
  item.status = status;
  if (resolutionNote !== undefined) item.resolutionNote = resolutionNote;
  item.updatedAt = new Date().toISOString();
  await audit(who, `it_ticket.${status}`, item.ticketNo);
  return item;
}

export async function listSocialPosts(currentUserEmail?: string): Promise<SocialPostItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.socialPost.findMany({
      orderBy: { createdAt: "desc" },
      take: 24,
      include: {
        likes: { select: { userEmail: true } },
        comments: { orderBy: { createdAt: "asc" } }
      }
    });
    return rows.map((r) => ({
      id: r.id,
      platform: r.platform === "instagram" ? "instagram" : r.platform === "samachar" ? "samachar" : "linkedin",
      title: r.title,
      caption: r.caption,
      postUrl: r.postUrl,
      imageUrl: r.imageUrl ?? undefined,
      tag: r.tag ?? undefined,
      postedBy: r.postedBy,
      createdAt: r.createdAt.toISOString(),
      likeCount: r.likes.length,
      likedByMe: Boolean(currentUserEmail && r.likes.some((l) => l.userEmail === currentUserEmail)),
      comments: r.comments.map((c) => ({
        id: c.id,
        authorEmail: c.authorEmail,
        authorName: c.authorName,
        text: c.text,
        createdAt: c.createdAt.toISOString()
      }))
    }));
  }
  return db.socialPosts.map((p) => {
    const likes = db.socialLikes.get(p.id) ?? new Set<string>();
    return {
      ...p,
      likeCount: likes.size,
      likedByMe: Boolean(currentUserEmail && likes.has(currentUserEmail)),
      comments: [...(db.socialComments.get(p.id) ?? [])]
    };
  });
}

export async function createSocialPost(input: {
  platform: "linkedin" | "instagram" | "samachar";
  title: string;
  caption: string;
  postUrl: string;
  imageUrl?: string;
  tag?: string;
  postedBy: string;
}): Promise<SocialPostItem> {
  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.socialPost.create({
      data: {
        platform: input.platform,
        title: input.title,
        caption: input.caption,
        postUrl: input.postUrl,
        imageUrl: input.imageUrl || null,
        tag: input.tag || null,
        postedBy: input.postedBy
      }
    });
    await audit(input.postedBy, "social_post.created", row.id);
    return {
      id: row.id,
      platform: row.platform === "instagram" ? "instagram" : row.platform === "samachar" ? "samachar" : "linkedin",
      title: row.title,
      caption: row.caption,
      postUrl: row.postUrl,
      imageUrl: row.imageUrl ?? undefined,
      tag: row.tag ?? undefined,
      postedBy: row.postedBy,
      createdAt: row.createdAt.toISOString(),
      likeCount: 0,
      likedByMe: false,
      comments: []
    };
  }
  const item: SocialPostItem = {
    id: crypto.randomUUID(),
    ...input,
    imageUrl: input.imageUrl || undefined,
    tag: input.tag || undefined,
    createdAt: new Date().toISOString(),
    likeCount: 0,
    likedByMe: false,
    comments: []
  };
  db.socialPosts.unshift(item);
  await audit(input.postedBy, "social_post.created", item.id);
  return item;
}

export async function toggleSocialLike(
  postId: string,
  userEmail: string
): Promise<{ likeCount: number; likedByMe: boolean } | null> {
  const prisma = getPrisma();
  if (prisma) {
    const post = await prisma.socialPost.findUnique({ where: { id: postId } });
    if (!post) return null;
    const existing = await prisma.socialLike.findUnique({
      where: { postId_userEmail: { postId, userEmail } }
    });
    if (existing) {
      await prisma.socialLike.delete({ where: { id: existing.id } });
    } else {
      await prisma.socialLike.create({ data: { postId, userEmail } });
    }
    const likeCount = await prisma.socialLike.count({ where: { postId } });
    return { likeCount, likedByMe: !existing };
  }
  const exists = db.socialPosts.some((p) => p.id === postId);
  if (!exists) return null;
  const set = db.socialLikes.get(postId) ?? new Set<string>();
  let likedByMe = false;
  if (set.has(userEmail)) {
    set.delete(userEmail);
    likedByMe = false;
  } else {
    set.add(userEmail);
    likedByMe = true;
  }
  db.socialLikes.set(postId, set);
  return { likeCount: set.size, likedByMe };
}

export async function addSocialComment(
  postId: string,
  authorEmail: string,
  authorName: string,
  text: string
): Promise<SocialCommentItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    const post = await prisma.socialPost.findUnique({ where: { id: postId } });
    if (!post) return null;
    const row = await prisma.socialComment.create({
      data: { postId, authorEmail, authorName, text }
    });
    return {
      id: row.id,
      authorEmail: row.authorEmail,
      authorName: row.authorName,
      text: row.text,
      createdAt: row.createdAt.toISOString()
    };
  }
  const exists = db.socialPosts.some((p) => p.id === postId);
  if (!exists) return null;
  const item: SocialCommentItem = {
    id: crypto.randomUUID(),
    authorEmail,
    authorName,
    text,
    createdAt: new Date().toISOString()
  };
  const list = db.socialComments.get(postId) ?? [];
  list.push(item);
  db.socialComments.set(postId, list);
  return item;
}

export async function deleteSocialPost(id: string, who: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    const existing = await prisma.socialPost.findUnique({ where: { id } });
    if (!existing) return false;
    await prisma.socialPost.delete({ where: { id } });
    await audit(who, "social_post.deleted", id);
    return true;
  }
  const idx = db.socialPosts.findIndex((p) => p.id === id);
  if (idx < 0) return false;
  db.socialPosts.splice(idx, 1);
  await audit(who, "social_post.deleted", id);
  return true;
}
