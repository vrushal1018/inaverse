import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { can } from "@/lib/roles";
import { listItTickets, type ItTicketStatus } from "@/lib/store";
import ItTicketForm from "./ItTicketForm";
import ItTicketStatusControl from "./ItTicketStatusControl";

export const dynamic = "force-dynamic";
export const metadata = { title: "IT Helpdesk" };

function statusPill(st: ItTicketStatus) {
  if (st === "resolved" || st === "closed") return <span className="itf-pill itf-pill--new">{st === "closed" ? "Closed" : "Resolved"}</span>;
  if (st === "in_progress") return <span className="itf-pill itf-pill--info">In progress</span>;
  return <span className="itf-pill itf-pill--action">Open</span>;
}

export default async function ItHelpdeskPage() {
  const s = (await getSession())!;
  const isAdmin = can(s.user.roles, "admin");
  const [me, tickets] = await Promise.all([
    getMe(s.user.name),
    listItTickets(s.user.email, isAdmin)
  ]);

  const openCount = tickets.filter((t) => t.status === "open").length;
  const inProgCount = tickets.filter((t) => t.status === "in_progress").length;
  const resolvedCount = tickets.filter((t) => t.status === "resolved" || t.status === "closed").length;

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 1020 }}>
        <div>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <p className="itf-eyebrow" style={{ marginTop: 14 }}>IT support</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
            Raise <b style={{ color: "var(--itf-blue-text)" }}>IT ticket</b><PhaseTag n={1} />
          </h1>
          <p className="itf-muted" style={{ margin: 0 }}>
            Report laptop, Outlook, Wi-Fi, software access, or portal issues. {isAdmin ? "Admin view: you can see and update all employee tickets." : "Track your ticket status below."}
          </p>
        </div>

        <section className="itf-grid-auto" style={{ ["--min" as string]: "180px" }} aria-label="Ticket summary">
          <div className="itf-tile">
            <span className="itf-muted">Open</span>
            <span className="itf-tile__big" style={{ color: "var(--itf-alert)" }}>{openCount}</span>
            <span className="itf-muted">awaiting IT pickup</span>
          </div>
          <div className="itf-tile">
            <span className="itf-muted">In progress</span>
            <span className="itf-tile__big" style={{ color: "var(--itf-blue-text)" }}>{inProgCount}</span>
            <span className="itf-muted">being worked on</span>
          </div>
          <div className="itf-tile">
            <span className="itf-muted">Resolved / Closed</span>
            <span className="itf-tile__big">{resolvedCount}</span>
            <span className="itf-muted">completed</span>
          </div>
        </section>

        <ItTicketForm />

        <section className="itf-card" aria-label={isAdmin ? "All IT tickets" : "My IT tickets"}>
          <h2 className="itf-card-title">
            {isAdmin ? "All staff" : "My"} <b>tickets</b> ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <p className="itf-muted" style={{ margin: 0 }}>No IT tickets raised yet.</p>
          ) : (
            <div className="itf-scroll-x">
              <table className="itf-table" style={{ minWidth: 740 }}>
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Subject &amp; details</th>
                    {isAdmin && <th>Requested by</th>}
                    <th>Priority</th>
                    <th>Status</th>
                    <th>{isAdmin ? "Update" : "Resolution"}</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id}>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <b style={{ fontWeight: 600 }}>{t.ticketNo}</b>
                        <br />
                        <span className="itf-muted" style={{ fontSize: 12 }}>{t.category}</span>
                      </td>
                      <td>
                        <b style={{ fontWeight: 600 }}>{t.subject}</b>
                        <div className="itf-muted" style={{ fontSize: 12, marginTop: 2 }}>{t.description}</div>
                        {t.location && <div className="itf-muted" style={{ fontSize: 11, marginTop: 2 }}>Location: {t.location}</div>}
                      </td>
                      {isAdmin && (
                        <td>
                          <b style={{ fontWeight: 500 }}>{t.requesterName}</b>
                          <br />
                          <span className="itf-muted" style={{ fontSize: 12 }}>{t.requesterEmail}</span>
                        </td>
                      )}
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span style={{ fontSize: 12, fontWeight: t.priority === "Urgent" || t.priority === "High" ? 600 : 400, color: t.priority === "Urgent" || t.priority === "High" ? "var(--itf-alert)" : "var(--itf-navy)" }}>
                          {t.priority}
                        </span>
                      </td>
                      <td>{statusPill(t.status)}</td>
                      <td>
                        {isAdmin ? (
                          <ItTicketStatusControl id={t.id} status={t.status} note={t.resolutionNote} />
                        ) : (
                          <span className="itf-muted" style={{ fontSize: 12 }}>{t.resolutionNote || "—"}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

