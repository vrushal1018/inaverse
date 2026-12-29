import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { getInbox, getTeamsAnnouncements } from "@/lib/graph";
import {
  listAnnouncements,
  listItTickets,
  listLeaveRequests,
  listPendingApprovals,
  listPolicies
} from "@/lib/store";
import { getNextHoliday } from "@/data/holidays";

export const dynamic = "force-dynamic";

export type PortalNotification = {
  id: string;
  kind: "APPROVAL" | "LEAVE" | "POLICY" | "ANNOUNCEMENT" | "HOLIDAY" | "MAIL";
  title: string;
  detail: string;
  time?: string;
  href: string;
  tone: "alert" | "new" | "info";
};

function fmtTime(iso?: string) {
  if (!iso) return undefined;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return undefined;
  const diffMins = Math.floor((Date.now() - ts) / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const canApprove = can(s.user.roles, "manager", "hr", "finance", "admin");
  const isAdmin = can(s.user.roles, "admin");

  const [approvals, policies, leaveRequests, portalAnnouncements, teamsAnnouncements, inbox, itTickets] = await Promise.all([
    canApprove ? listPendingApprovals().catch(() => []) : Promise.resolve([]),
    listPolicies(s.user.email).catch(() => []),
    listLeaveRequests(s.user.email).catch(() => []),
    listAnnouncements().catch(() => []),
    getTeamsAnnouncements().catch(() => null),
    getInbox().catch(() => null),
    isAdmin ? listItTickets(s.user.email, true).catch(() => []) : Promise.resolve([])
  ]);

  const items: PortalNotification[] = [];

  // 0. Open IT tickets (for Portal Admins)
  for (const t of itTickets.filter((x) => x.status === "open").slice(0, 4)) {
    items.push({
      id: `it-${t.id}`,
      kind: "APPROVAL",
      title: `IT ticket ${t.ticketNo}: ${t.subject}`,
      detail: `${t.category} · ${t.priority} · from ${t.requesterName}`,
      time: fmtTime(t.createdAt),
      href: "/it-helpdesk",
      tone: t.priority === "Urgent" || t.priority === "High" ? "alert" : "info"
    });
  }

  // 1. Pending approvals (for managers, HR, finance, admins)
  for (const a of approvals.slice(0, 5)) {
    items.push({
      id: `apr-${a.id}`,
      kind: "APPROVAL",
      title: a.title,
      detail: a.detail,
      href: "/",
      tone: "alert"
    });
  }

  // 2. Mandatory policies awaiting acknowledgement
  for (const p of policies.filter((x) => x.mustAck && !x.ackedAt).slice(0, 4)) {
    items.push({
      id: `pol-${p.id}-${p.version}`,
      kind: "POLICY",
      title: `Acknowledge: ${p.title}`,
      detail: `${p.category} · v${p.version} · Action required`,
      time: fmtTime(p.updatedAt),
      href: "/policies",
      tone: "alert"
    });
  }

  // 3. Employee's own leave requests (pending or recently decided)
  for (const lr of leaveRequests.slice(0, 4)) {
    if (lr.status === "pending") {
      items.push({
        id: `lr-${lr.id}-pending`,
        kind: "LEAVE",
        title: `Leave pending · ${lr.type === "EL" ? "PL" : lr.type} (${lr.days}d)`,
        detail: `${lr.from} to ${lr.to} · Waiting for approval`,
        time: fmtTime(lr.createdAt),
        href: "/leave",
        tone: "info"
      });
    } else if (lr.status === "approved" || lr.status === "declined") {
      items.push({
        id: `lr-${lr.id}-${lr.status}`,
        kind: "LEAVE",
        title: `Leave ${lr.status} · ${lr.type === "EL" ? "PL" : lr.type} (${lr.days}d)`,
        detail: `${lr.from} to ${lr.to}${lr.reason ? ` · ${lr.reason}` : ""}`,
        time: fmtTime(lr.createdAt),
        href: "/leave",
        tone: lr.status === "approved" ? "new" : "alert"
      });
    }
  }

  // 4. Unread Outlook inbox summary
  if (inbox && inbox.source === "graph" && inbox.unread > 0) {
    const latest = inbox.items[0];
    items.push({
      id: `mail-unread-${latest?.id ?? inbox.unread}`,
      kind: "MAIL",
      title: `${inbox.unread} unread email${inbox.unread === 1 ? "" : "s"} in Outlook`,
      detail: latest ? `Latest from ${latest.from}: ${latest.subject}` : "Open M365 Studio to read",
      time: latest?.time,
      href: "/tools/m365?tool=mail",
      tone: "info"
    });
  }

  // 5. Recent announcements (live Teams feed first, then portal DB)
  const annSource =
    teamsAnnouncements && teamsAnnouncements.source === "graph" && teamsAnnouncements.items.length > 0
      ? teamsAnnouncements.items.slice(0, 3)
      : portalAnnouncements.slice(0, 3);
  for (const a of annSource) {
    items.push({
      id: `ann-${a.id}`,
      kind: "ANNOUNCEMENT",
      title: a.title,
      detail: a.body.slice(0, 90) + (a.body.length > 90 ? "…" : ""),
      href: "/announcements",
      tone: a.tag === "ACTION" ? "alert" : a.tag === "NEW" ? "new" : "info"
    });
  }

  // 6. Next upcoming holiday
  const nextHoliday = getNextHoliday("Maharashtra");
  items.push({
    id: `hol-${nextHoliday.date}-${nextHoliday.name}`,
    kind: "HOLIDAY",
    title: `Upcoming holiday: ${nextHoliday.name}`,
    detail: `${nextHoliday.date} · ${nextHoliday.region}`,
    href: "/holidays",
    tone: "info"
  });

  return NextResponse.json({ items });
}
