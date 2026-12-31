import Link from "next/link";
import Header from "@/components/Header";
import Approvals from "@/components/Approvals";
import PunchButton from "@/components/PunchButton";
import CopilotBox from "@/components/CopilotBox";
import SocialFeedCard from "@/components/SocialFeedCard";
import SamacharCard from "@/components/SamacharCard";
import ProfileAvatarCard from "@/components/ProfileAvatarCard";
import LinkedinQuickCard from "@/components/LinkedinQuickCard";
import { Dot, PhaseTag, SampleTag } from "@/components/Brand";
import { ExcelIcon, OneDriveIcon, OutlookIcon, TeamsMeetingIcon, WordIcon } from "@/components/M365Icons";
import { getSession } from "@/lib/session";
import { getPrisma } from "@/lib/prisma";
import { getInbox, getMe, getTeams, getTeamsAnnouncements, getToday } from "@/lib/graph";
import { getPolicyLeaveBalances, getPunch, listLeaveRequests, listPendingApprovals, listPolicies, listStoredProposals } from "@/lib/store";
import { inr, greeting, longDate } from "@/lib/format";
import { can } from "@/lib/roles";
import { ISW_BRAND } from "@/lib/config";
import { getNextHoliday } from "@/data/holidays";
import * as S from "@/data/sample";

export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: { tab?: string } }) {
  const session = (await getSession())!;
  const tab = searchParams.tab === "isw" ? "isw" : "itf";
  const [me, inbox, today, teams, announcementsFeed, pendingApprovals, punch, policies, storedProposals, leaveBalances, leaveRequests, profileMeta] = await Promise.all([
    getMe(session.user.name),
    getInbox(),
    getToday(),
    getTeams(),
    getTeamsAnnouncements(),
    can(session.user.roles, "manager", "hr", "finance") ? listPendingApprovals() : Promise.resolve([]),
    getPunch(session.user.email),
    listPolicies(session.user.email),
    listStoredProposals(),
    getPolicyLeaveBalances(session.user.email, "non_esic"),
    listLeaveRequests(session.user.email),
    (async () => {
      const db = getPrisma();
      if (!db) return null;
      return db.employee
        .findUnique({
          where: { email: session.user.email.toLowerCase() },
          select: { photoUrl: true, linkedinUrl: true }
        })
        .catch(() => null);
    })()
  ]);
  const approvals = pendingApprovals;
  const pendingPolicies = policies.filter((p) => p.mustAck && !p.ackedAt).length;
  const first = me.name.split(" ")[0];
  const sampleHr = true; // PHASE 2: false once leave/attendance come from the HRMS or the portal database
  const copilotPrompts = [
    inbox.unread > 0 ? `Summarise my ${inbox.unread} unread mail` : "Summarise my inbox",
    inbox.items[0] ? `Draft a reply to ${inbox.items[0].from}` : "Draft a client follow-up",
    today.items[0] ? `Agenda for ${today.items[0].subject.slice(0, 28)}` : "What is on my calendar today?",
    "What is our leave carry-forward rule?",
    approvals.length > 0 ? `Review ${approvals.length} pending approvals` : "Check my pending policies"
  ];

  return (
    <>
      <Header tab={tab} name={me.name} title={me.jobTitle} mock={session.mock} />
      <main className="itf-wrap itf-main">
        {/* 1. Personal welcome */}
        <section style={{ display: "flex", flexWrap: "wrap", gap: "20px 32px", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ flex: "1 1 520px", display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <p className="itf-eyebrow">{longDate()} · {me.office}</p>
              <h1 style={{ margin: "12px 0 10px", fontSize: "clamp(32px, 4vw, 48px)" }}>
                {greeting()}, <b style={{ color: "var(--itf-blue-text)" }}>{first}.</b><PhaseTag n={1} />
              </h1>
              <p style={{ margin: 0, fontSize: 16, color: "var(--itf-body)", maxWidth: "60ch" }}>
                {approvals.length > 0 ? `${approvals.length} approvals wait for you` : "Nothing waits for your approval"}, and your Q3 KRA self-review opens on 1 January.
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <PunchButton initial={punch} />
              <Link href="/leave" className="itf-btn itf-btn--ghost">Apply leave</Link>
              <Link href="/tools/m365" className="itf-btn itf-btn--ghost">M365 Studio</Link>
              <a href="https://ina-id.vercel.app/" target="_blank" rel="noopener" className="itf-btn itf-btn--ghost">Ina ID ↗</a>
              <Link href="/it-helpdesk" className="itf-btn itf-btn--ghost">Raise IT ticket</Link>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18 }}>
            <LinkedinQuickCard linkedinUrl={profileMeta?.linkedinUrl ?? null} />
            <ProfileAvatarCard
              name={me.name}
              initialPhotoUrl={profileMeta?.photoUrl ?? null}
              initialLinkedinUrl={profileMeta?.linkedinUrl ?? null}
            />
          </div>
        </section>

        {/* Quick-launch Outlook, Word, Excel, Meeting, Files at the top */}
        <section aria-label="Microsoft 365 apps" className="itf-card" style={{ padding: "14px 20px", borderLeft: "4px solid var(--itf-blue)", flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div>
            <b style={{ fontWeight: 600 }}>Microsoft 365</b>{" "}
            <span className="itf-muted">Create &amp; send in Ina TechFM / ISW format</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <a href="https://outlook.office.com/mail/" target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 38, gap: 8 }}><OutlookIcon />Outlook</a>
            <a href="https://word.cloud.microsoft/" target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 38, gap: 8 }}><WordIcon />Word</a>
            <a href="https://excel.cloud.microsoft/" target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 38, gap: 8 }}><ExcelIcon />Excel</a>
            <Link href="/tools/m365?tool=meeting" className="itf-btn itf-btn--ghost" style={{ minHeight: 38, gap: 8 }}><TeamsMeetingIcon />Meeting</Link>
            <Link href="/tools/m365?tool=files" className="itf-btn itf-btn--ghost" style={{ minHeight: 38, gap: 8 }}><OneDriveIcon />Files</Link>
          </div>
        </section>

        {tab === "itf" ? <ItfTab inbox={inbox} today={today} teams={teams} approvals={approvals} announcements={announcementsFeed} copilotPrompts={copilotPrompts} storedProposals={storedProposals} leaveBalances={leaveBalances} leaveRequests={leaveRequests} canManageSocial={can(session.user.roles, "hr", "admin")} sampleHr={sampleHr} /> : <IswTab />}

        {/* 12, 13, 10, 11. Work tools */}
        <section aria-label="Work tools" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div><p className="itf-eyebrow">Work tools</p><h2 className="itf-card-title" style={{ fontSize: 26 }}>Make, bill and <b>look up</b></h2></div>
          <div className="itf-grid-auto" style={{ ["--min" as string]: "230px" }}>
            <Link href="/proposals/new" className="itf-tile" style={{ borderTop: "3px solid var(--itf-blue)" }}><strong>Client estimate / offer<PhaseTag n={2} /></strong><span className="itf-muted">Scope or BOQ to a client link: ITF template (site photos) or ISW template (2D, 3D).</span></Link>
            <Link href="/tools/m365" className="itf-tile" style={{ borderTop: "3px solid var(--itf-blue)" }}><strong>M365 Studio (Mail &amp; Word)<PhaseTag n={1} /></strong><span className="itf-muted">Compose client emails, branded Word docs, and meeting invites right inside the portal.</span></Link>
            <a href="https://ina-id.vercel.app/" target="_blank" rel="noopener" className="itf-tile" style={{ borderTop: "3px solid var(--itf-blue)" }}><strong>Ina ID<PhaseTag n={1} /></strong><span className="itf-muted">Open the Ina TechFM ID card tool to create, manage, and export employee IDs.</span><span style={{ fontSize: 12, fontWeight: 600, color: "var(--itf-blue-text)" }}>ina-id.vercel.app ↗</span></a>
            <Link href="/tools/invoice" className="itf-tile" style={{ borderTop: "3px solid var(--itf-blue)" }}><strong>Proforma &amp; tax invoice<PhaseTag n={3} /></strong><span className="itf-muted">GST-ready, always issued by Ina TechFM, for FM and for Ina SpaceWorks interiors. Finance approves before it goes out.</span></Link>
            <Link href="/policies" className="itf-tile" style={{ borderTop: "3px solid var(--itf-blue)" }}><strong>Policies<PhaseTag n={1} /></strong><span className="itf-muted">Company · HR · Leave · Attendance · Travel &amp; expense · IT &amp; acceptable use · POSH · EHS</span><span style={{ fontSize: 12, fontWeight: 600, color: pendingPolicies > 0 ? "#9A3E1C" : "var(--itf-blue-text)" }}>{pendingPolicies > 0 ? `${pendingPolicies} updated polic${pendingPolicies === 1 ? "y" : "ies"} to acknowledge` : "All mandatory policies acknowledged"}</span></Link>
            <Link href="/reports/daily" className="itf-tile" style={{ borderTop: "3px solid var(--itf-blue)" }}><strong>Daily 6:10 PM report<PhaseTag n={2} /></strong><span className="itf-muted">Automated end-of-day progress, portal actions, and who is still in or offline.</span></Link>
            {can(session.user.roles, "hr", "admin") && (
              <Link href="/attendance" className="itf-tile" style={{ borderTop: "3px solid var(--itf-navy)" }}><strong>Attendance log (HR / Admin)<PhaseTag n={2} /></strong><span className="itf-muted">Live punch-in and punch-out times, sessions, and hours worked for every employee.</span></Link>
            )}
            <a href="#" className="itf-tile" style={{ borderTop: "3px solid var(--itf-blue)" }}><strong>KRA / KPI<PhaseTag n={2} /></strong><span className="itf-muted">Goals, monthly check-ins, quarterly scorecards for you and your team.</span></a>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 14 }}>
            {S.moreLinks.map((x) => (
              <Link
                key={x}
                href={x.startsWith("People directory") ? "/people" : "#"}
                style={{ padding: "10px 14px", background: "#fff", border: "1px solid var(--itf-line)", textDecoration: "none", color: "var(--itf-navy)" }}
              >
                {x}
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

type Inbox = Awaited<ReturnType<typeof getInbox>>;
type Today = Awaited<ReturnType<typeof getToday>>;
type Teams = Awaited<ReturnType<typeof getTeams>>;

type Announcements = Awaited<ReturnType<typeof getTeamsAnnouncements>>;
type ApprovalsList = Awaited<ReturnType<typeof listPendingApprovals>>;
type StoredProposalsList = Awaited<ReturnType<typeof listStoredProposals>>;
type PolicyBalancesList = Awaited<ReturnType<typeof getPolicyLeaveBalances>>;
type LeaveRequestsList = Awaited<ReturnType<typeof listLeaveRequests>>;

function ItfTab({ inbox, today, teams, approvals, announcements, copilotPrompts, storedProposals, leaveBalances, leaveRequests, canManageSocial, sampleHr }: { inbox: Inbox; today: Today; teams: Teams; approvals: ApprovalsList; announcements: Announcements; copilotPrompts: string[]; storedProposals: StoredProposalsList; leaveBalances: PolicyBalancesList; leaveRequests: LeaveRequestsList; canManageSocial: boolean; sampleHr: boolean }) {
  const k = S.kpis;
  const nextHoliday = getNextHoliday("Maharashtra");
  const totalAvailable = Math.round(leaveBalances.reduce((sum, b) => sum + b.available, 0) * 100) / 100;
  const totalTaken = Math.round(leaveBalances.reduce((sum, b) => sum + b.taken, 0) * 100) / 100;
  const pendingLeaveCount = leaveRequests.filter((r) => r.status === "pending").length;
  const split = leaveBalances.map((b) => [b.code, b.available] as const);
  const shades = ["#2495D3", "#7CC3EA", "#0B2A4A"];
  return (
    <>
      {/* 2. Dashboard tiles */}
      <p className="itf-eyebrow" style={{ marginBottom: -16 }}>My month<PhaseTag n={2} /><SampleTag show={sampleHr} /></p>
      <section aria-label="My month" className="itf-grid-auto" style={{ ["--min" as string]: "170px" }}>
        <Link href="/leave" className="itf-tile" style={{ textDecoration: "none", color: "inherit" }}>
          <span className="itf-muted">Leave remaining</span>
          <span className="itf-tile__big">{totalAvailable} <small style={{ fontSize: 14, fontWeight: 400 }}>days</small></span>
          <div style={{ display: "flex", gap: 2, height: 6 }}>{split.map(([t, n], i) => <i key={t} style={{ flex: Math.max(0.1, n), background: shades[i] }} />)}</div>
          <span className="itf-muted">{split.map(([t, n]) => `${t} ${n}`).join(" · ")}</span>
        </Link>
        <Link href="/leave" className="itf-tile" style={{ textDecoration: "none", color: "inherit" }}>
          <span className="itf-muted">Leave taken, {new Date().getFullYear()}</span>
          <span className="itf-tile__big">{totalTaken} <small style={{ fontSize: 14, fontWeight: 400 }}>days</small></span>
          <span className="itf-muted">{pendingLeaveCount} request{pendingLeaveCount === 1 ? "" : "s"} pending</span>
        </Link>
        <div className="itf-tile"><span className="itf-muted">Login hours, this week</span><span className="itf-tile__big">{k.hours.week}</span>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 40 }} aria-label="Hours per day">
            {k.hours.days.map(([d, h], i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, justifyContent: "flex-end", height: "100%" }}>
                <i title={`${h} h`} style={{ display: "block", width: "100%", height: Math.round((h / 9) * 28), background: h >= 8 ? "#2495D3" : "#9FB3C6" }} />
                <span style={{ fontSize: 10, color: "var(--itf-muted)" }}>{d}</span>
              </div>
            ))}
          </div>
          <span className="itf-muted">of {k.hours.target} h · in {k.hours.firstIn} today</span></div>
        <div className="itf-tile"><span className="itf-muted">Attendance, December</span><span className="itf-tile__big">{k.attendance.pct}%</span><span className="itf-muted">{k.attendance.late} late mark · {k.attendance.regularise} regularise</span></div>
        <div className="itf-tile"><span className="itf-muted">Approvals waiting</span><span className="itf-tile__big" style={{ color: "var(--itf-alert)" }}>{approvals.length}</span><span className="itf-muted">leave and offers</span></div>
        <Link href="/holidays" className="itf-tile" style={{ background: "var(--itf-blue-text)", color: "#fff" }}><span style={{ fontSize: 13 }}>Next holiday · {nextHoliday.region}</span><span className="itf-tile__big" style={{ fontSize: 24 }}>{nextHoliday.date}</span><span style={{ fontSize: 13 }}>{nextHoliday.name}</span></Link>
      </section>

      <div className="itf-cols">
        <div className="itf-cols__main">
          {approvals.length > 0 && <Approvals initial={approvals} />}

          {/* 3. Email previews */}
          <section className="itf-card" aria-label="Inbox">
            <div className="itf-card-head"><div><p className="itf-eyebrow">Outlook</p><h2 className="itf-card-title">Your <b>inbox</b> · {inbox.unread} unread<PhaseTag n={1} /><SampleTag show={inbox.source === "sample"} /></h2></div><a href="https://outlook.office.com/mail/" target="_blank" rel="noopener" style={{ fontSize: 14 }}>Open Outlook</a></div>
            <div>{inbox.items.map((m) => (
              <div key={m.id} className="itf-row">
                <span className="itf-avatar">{m.initials}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><b style={{ fontWeight: m.unread ? 700 : 600 }}>{m.from}</b><span className="itf-muted">{m.time}</span></div>
                  <div style={{ fontWeight: 500 }}>{m.subject}</div>
                  <div className="itf-muted" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.preview}</div>
                </div>
              </div>))}</div>
          </section>

          {/* 5. Ina announcements */}
          <section className="itf-card" aria-label="Ina announcements">
            <div className="itf-card-head"><div><p className="itf-eyebrow">{announcements.channelLabel ? `Teams · ${announcements.channelLabel}` : "From management"}</p><h2 className="itf-card-title">Ina <b>announcements</b><PhaseTag n={1} /><SampleTag show={announcements.source === "sample"} /></h2></div><Link href="/announcements" style={{ fontSize: 14 }}>All announcements</Link></div>
            <div>{announcements.items.slice(0, 3).map((a) => (
              <div key={a.id} className="itf-row"><span className={`itf-pill itf-pill--${a.tone}`}>{a.tag}</span><div><b style={{ fontWeight: 600 }}>{a.title}</b> {a.body}<div className="itf-muted">{a.meta}</div></div></div>))}</div>
          </section>

          {/* 9. Teams */}
          <section className="itf-card" aria-label="Teams and workspaces">
            <div className="itf-card-head"><div><p className="itf-eyebrow">Microsoft Teams</p><h2 className="itf-card-title">Teams &amp; <b>workspaces</b><PhaseTag n={2} /><SampleTag show={teams.source === "sample"} /></h2></div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Link href="/teams/request?kind=team" className="itf-btn" style={{ minHeight: 40 }}>Create a team</Link><Link href="/teams/request?kind=workspace" className="itf-btn itf-btn--ghost" style={{ minHeight: 40 }}>Request a workspace</Link></div></div>
            <div className="itf-grid-auto" style={{ gap: 10 }}>
              {teams.items.map((t, i) => (
                <a key={t.id} href="https://teams.microsoft.com/" target="_blank" rel="noopener" style={{ display: "flex", gap: 12, alignItems: "center", padding: 12, border: "1px solid var(--itf-line)", textDecoration: "none", color: "var(--itf-navy)" }}>
                  <span className="itf-avatar" style={{ borderRadius: 0, background: ["#2495D3", "#0B2A4A", "#1A6FA3", "#3E5266"][i % 4], color: "#fff" }}>{t.initials}</span>
                  <span style={{ fontSize: 14, lineHeight: 1.35 }}><b style={{ fontWeight: 600 }}>{t.name}</b><br /><span className="itf-muted">{t.description}</span></span>
                </a>))}
            </div>
            <p className="itf-muted" style={{ margin: 0 }}>New teams follow ITF naming (Dept · City · Purpose), come with a SharePoint library and Planner board, and need a manager&apos;s approval.</p>
          </section>

          {/* 11. KRA / KPI */}
          <section className="itf-card" aria-label="KRA and KPI">
            <div className="itf-card-head"><div><p className="itf-eyebrow">Performance</p><h2 className="itf-card-title">My <b>KRA / KPI</b> · Q3 FY 2026–27<PhaseTag n={2} /><SampleTag show /></h2></div><a href="#" style={{ fontSize: 14 }}>Open scorecard</a></div>
            {S.kras.map((x) => (
              <div key={x.name} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 56px", gap: "6px 14px", alignItems: "center", fontSize: 14 }}>
                <span><b style={{ fontWeight: 600 }}>{x.name}</b> <span className="itf-muted">· weight {x.weight}%</span></span><b style={{ textAlign: "right" }}>{x.pct}%</b>
                <div className="itf-bar" style={{ gridColumn: "1 / -1" }}><i style={{ width: `${x.pct}%`, background: x.pct >= 70 ? "#2495D3" : "#C2552D" }} /></div>
              </div>))}
            <p className="itf-muted" style={{ margin: 0 }}>Self-review 1–10 Jan · manager review by 20 Jan · feeds Employee of the Month and the annual appraisal.</p>
          </section>

          {/* Social media: Ina TechFM LinkedIn & Instagram (fills space beside Samachar) */}
          <SocialFeedCard canManage={canManageSocial} />
        </div>

        <aside className="itf-cols__side">
          <section className="itf-card" aria-label="Today">
            <div className="itf-card-head"><div><p className="itf-eyebrow">Calendar</p><h2 className="itf-card-title"><b>Today</b><PhaseTag n={1} /><SampleTag show={today.source === "sample"} /></h2></div><Link href="/calendar" style={{ fontSize: 14 }}>Open calendar</Link></div>
            <div>{today.items.length === 0 ? <p className="itf-muted" style={{ margin: 0 }}>No meetings left today.</p> : today.items.map((e) => (
              <div key={e.id} className="itf-row"><b style={{ flex: "none", width: 54, fontWeight: 600 }}>{e.time}</b><div style={{ flex: 1 }}>{e.subject}<div className="itf-muted">{e.detail}{e.joinUrl ? <> · <a href={e.joinUrl}>Join</a></> : null}</div></div></div>))}</div>
          </section>

          {/* 8. AI space */}
          <CopilotBox prompts={copilotPrompts} />

          {/* 7. Recognition */}
          <section className="itf-card" aria-label="Employee of the month">
            <p className="itf-eyebrow">Recognition</p>
            <h2 className="itf-card-title">Employee of the <b>month</b> · {S.employeeOfMonth.month}<PhaseTag n={2} /></h2>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <div style={{ flex: "none", width: 84, height: 84, borderRadius: "50%", background: "var(--itf-tint)", display: "grid", placeItems: "center", fontSize: 11, color: "var(--itf-blue-text)" }}>Photo</div>
              <div style={{ fontSize: 14, lineHeight: 1.45 }}><b style={{ fontWeight: 600, fontSize: 16 }}>{S.employeeOfMonth.name}</b><br /><span className="itf-muted">{S.employeeOfMonth.role}</span><br />{S.employeeOfMonth.why}</div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><a href="#" className="itf-btn itf-btn--ghost" style={{ minHeight: 40 }}>Send kudos</a><a href="#" style={{ fontSize: 14, alignSelf: "center" }}>Nominate for December</a></div>
          </section>

          {/* 6. Birthdays and events */}
          <section className="itf-card" aria-label="Birthdays and events">
            <h2 className="itf-card-title">Birthdays &amp; <b>events</b><PhaseTag n={1} /></h2>
            <div>{S.people.map((p) => (
              <div key={p.name} className="itf-row"><span className="itf-avatar">{p.initials}</span><div style={{ flex: 1 }}><b style={{ fontWeight: 600 }}>{p.name}</b><div className="itf-muted">{p.detail}</div></div><span style={{ fontSize: 12, fontWeight: 600, color: "var(--itf-blue-text)", whiteSpace: "nowrap" }}>{p.when}</span></div>))}</div>
          </section>

          {/* 4. Samachar */}
          <SamacharCard canManage={canManageSocial} />
        </aside>
      </div>

      <ProposalsDesk storedProposals={storedProposals} />
    </>
  );
}

function ProposalsDesk({ storedProposals }: { storedProposals: StoredProposalsList }) {
  const stored = storedProposals.map((p) => {
    const val = p.lines.reduce((s, l) => s + l.headcount * l.rate, 0);
    return {
      client: p.client,
      site: p.site,
      scope: p.title.join(" "),
      brand: p.template === "ISW" ? "Ina SpaceWorks" : "Ina TechFM",
      value: `₹${inr(val)}`,
      status: "Draft",
      href: `/p/${p.slug}`
    };
  });
  const rows = [...stored, ...S.proposals];
  return (
    <section aria-label="Ina TechFM proposals" className="itf-desk" style={{ background: "#fff", boxShadow: "0 1px 0 var(--itf-line)" }}>
      <div className="itf-card-head">
        <div style={{ maxWidth: "70ch" }}>
          <p className="itf-eyebrow">Client proposals</p>
          <h2>Ina TechFM <b>proposals</b><PhaseTag n={2} /></h2>
          <p style={{ margin: "8px 0 0", fontSize: 15, color: "var(--itf-body)" }}>Same platform as ISW, without 3D: site photos, scope, quotation, terms and online acceptance. Every proposal, contract and invoice is issued by Ina TechFM Global Solution Pvt. Ltd.</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Link href="/proposals/new" className="itf-btn">New proposal</Link><Link href="/p/itf-sample-7f3k9q2m" className="itf-btn itf-btn--ghost">See the client view</Link></div>
      </div>
      <div className="itf-scroll-x">
        <table className="itf-table" style={{ minWidth: 620 }}>
          <thead><tr><th>Client · site</th><th>Scope</th><th>Brand</th><th className="itf-num">Value</th><th>Status</th></tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={`${p.href}-${p.client}`}><td><a href={p.href} style={{ fontWeight: 600, color: "var(--itf-navy)" }}>{p.client}</a><br /><span className="itf-muted">{p.site}</span></td><td>{p.scope}</td><td>{p.brand}</td><td className="itf-num">{p.value}</td>
              <td><span className="itf-pill" style={{ background: p.status === "Sent" ? "var(--itf-tint)" : "#EEF2F6", color: p.status === "Sent" ? "var(--itf-blue-text)" : "var(--itf-body)" }}>{p.status}</span></td></tr>))}</tbody>
        </table>
      </div>
      <Steps steps={[["Upload site photos", "Walk-through pictures from any phone, with a caption each"], ["Upload scope and rates Excel", "ITF basic template: role, shift, headcount, monthly rate"], ["Publish the ITF link", "Cover, site photos, quotation, T&C, acceptance, PDF on ITF letterhead"]]} />
    </section>
  );
}

function IswTab() {
  return (
    <section className="itf-desk" style={{ background: "var(--itf-isw-ground)" }}>
      <div className="itf-card-head">
        <div style={{ maxWidth: "70ch" }}>
          <p className="itf-eyebrow">Interior works brand</p>
          <h2>Ina <b>SpaceWorks</b> desk</h2>
          <p style={{ margin: "8px 0 0", fontSize: 15, color: "var(--itf-body)" }}>{ISW_BRAND.campaign} Ina SpaceWorks is Ina TechFM&apos;s brand for interior works: same company, same billing and contracts, its own look for interiors proposals, with 2D and 3D views.</p>
        </div>
        <Dot />
      </div>
      <div className="itf-grid-auto" style={{ ["--min" as string]: "180px" }}>
        <div className="itf-tile"><span className="itf-muted">Open proposals</span><span className="itf-tile__big">1</span><span className="itf-muted">Sunrays 1306</span></div>
        <div className="itf-tile"><span className="itf-muted">Value out for acceptance</span><span className="itf-tile__big">₹18.9 L</span><span className="itf-muted">target ₹19 L + PMC ₹1 L</span></div>
        <div className="itf-tile"><span className="itf-muted">Leads from ITF clients</span><span className="itf-tile__big">[n]</span><span className="itf-muted">via business heads</span></div>
        <div className="itf-tile"><span className="itf-muted">Site visits this weekend</span><span className="itf-tile__big">[n]</span><span className="itf-muted">Sat–Sun, 10 am – 3 pm</span></div>
      </div>
      <div className="itf-card" style={{ gap: 0 }}>
        <div className="itf-card-head" style={{ paddingBottom: 12 }}><h3 className="itf-card-title">Proposals</h3><Link href="/proposals/new?brand=isw" className="itf-btn" style={{ minHeight: 40 }}>New proposal</Link></div>
        <div className="itf-scroll-x">
          <table className="itf-table" style={{ minWidth: 560 }}>
            <thead><tr><th>Client · site</th><th>Scope</th><th className="itf-num">Value</th><th>Status</th><th /></tr></thead>
            <tbody><tr><td><b style={{ fontWeight: 600 }}>Santosh &amp; Divya</b><br /><span className="itf-muted">Flat 1306, Sunrays, Thane</span></td><td>3BHK interiors</td><td className="itf-num">₹18,90,100</td>
              <td><span className="itf-pill itf-pill--new">Sent · awaiting acceptance</span></td><td className="itf-num"><a href="https://claude.ai/artifact/ATuA8wFJ3rrGv3zRE1oZY6">Open link</a></td></tr></tbody>
          </table>
        </div>
      </div>
      <div className="itf-card"><h3 className="itf-card-title">Make a proposal in <b>three steps</b></h3>
        <Steps steps={[["Upload 2D drawing", "PDF from AutoCAD, any sheet size"], ["Upload BOQ Excel", "ISW basic template, one row per item"], ["Publish branded link", "Poppins, ISW layout, quote, T&C, acceptance"]]} />
      </div>
    </section>
  );
}

function Steps({ steps }: { steps: [string, string][] }) {
  return (
    <div className="itf-grid-auto" style={{ ["--min" as string]: "220px" }}>
      {steps.map(([t, d], i) => (
        <div key={t} className={`itf-step${i === steps.length - 1 ? " itf-step--on" : ""}`}>
          <b>{String(i + 1).padStart(2, "0")}</b><br /><b style={{ fontWeight: 600 }}>{t}</b><br /><span className="itf-muted">{d}</span>
        </div>))}
    </div>
  );
}
