import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { can } from "@/lib/roles";
import { coordKey, resolveLocationMap } from "@/lib/geocode";
import { generateDailyReport, getDailyReport, istDay } from "@/lib/store";
import DailyReportControls from "./DailyReportControls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Daily 6:10 PM Activity Report" };

export default async function DailyReportPage({ searchParams }: { searchParams: { day?: string } }) {
  const s = (await getSession())!;
  const me = await getMe(s.user.name);
  const allowed = can(s.user.roles, "manager", "hr", "bizhead", "admin");
  const today = istDay();
  const day = searchParams.day && /^\d{4}-\d{2}-\d{2}$/.test(searchParams.day) ? searchParams.day : today;

  if (!allowed) {
    return (
      <>
        <Header name={me.name} title={me.jobTitle} mock={s.mock} />
        <main className="itf-wrap itf-main" style={{ maxWidth: 840 }}>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <section className="itf-card" style={{ borderTop: "3px solid var(--itf-alert)" }}>
            <h1 className="itf-card-title">Managers &amp; HR only</h1>
            <p className="itf-muted" style={{ margin: 0 }}>
              You need a manager, HR, Business head, or admin role to view the daily activity report.
            </p>
          </section>
        </main>
      </>
    );
  }

  let report = await getDailyReport(day);
  if (!report && day === today) {
    report = await generateDailyReport(day, s.user.email);
  }
  const locNames = report
    ? await resolveLocationMap(
        report.rows.filter((r) => r.location).map((r) => r.location!)
      )
    : new Map<string, string>();

  const statusPill = (st: "still_in" | "checked_out" | "offline") => {
    if (st === "still_in") return <span className="itf-pill itf-pill--action">Still in (online)</span>;
    if (st === "checked_out") return <span className="itf-pill itf-pill--new">Checked out</span>;
    return <span className="itf-pill itf-pill--info">Offline</span>;
  };

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main">
        <div className="itf-card-head">
          <div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13 }}>
              <Link href="/">← Back to dashboard</Link>
              {can(s.user.roles, "hr", "admin") && (
                <Link href={`/attendance?day=${encodeURIComponent(day)}`}>Live punch-in / punch-out log →</Link>
              )}
            </div>
            <p className="itf-eyebrow" style={{ marginTop: 14 }}>Automated 6:10 PM IST closeout</p>
            <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
              Daily activity <b style={{ color: "var(--itf-blue-text)" }}>report</b><PhaseTag n={2} />
            </h1>
            <p className="itf-muted" style={{ margin: 0 }}>
              Tracks portal progress, attendance status (still in, checked out, or offline), and hours worked for {day}.
              {report ? ` Last generated ${new Date(report.generatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST.` : ""}
            </p>
          </div>
          <DailyReportControls day={day} report={report} />
        </div>

        {!report ? (
          <section className="itf-card">
            <p className="itf-muted" style={{ margin: 0 }}>
              No report was saved for {day}. Click &ldquo;Generate 6:10 PM report&rdquo; to compile it now.
            </p>
          </section>
        ) : (
          <>
            <section className="itf-grid-auto" style={{ ["--min" as string]: "180px" }} aria-label="Daily summary">
              <div className="itf-tile">
                <span className="itf-muted">Still in (online)</span>
                <span className="itf-tile__big" style={{ color: "var(--itf-alert)" }}>{report.summary.stillIn}</span>
                <span className="itf-muted">punched in, no punch-out yet</span>
              </div>
              <div className="itf-tile">
                <span className="itf-muted">Checked out</span>
                <span className="itf-tile__big" style={{ color: "var(--itf-blue-text)" }}>{report.summary.checkedOut}</span>
                <span className="itf-muted">completed shift today</span>
              </div>
              <div className="itf-tile">
                <span className="itf-muted">Offline</span>
                <span className="itf-tile__big">{report.summary.offline}</span>
                <span className="itf-muted">no punch recorded today</span>
              </div>
              <div className="itf-tile">
                <span className="itf-muted">Portal actions</span>
                <span className="itf-tile__big">{report.summary.totalActions}</span>
                <span className="itf-muted">across {report.summary.totalStaff} staff</span>
              </div>
            </section>

            <section className="itf-card" aria-label="Employee activity breakdown">
              <h2 className="itf-card-title">Staff <b>progress</b> ({report.rows.length})</h2>
              {report.rows.length === 0 ? (
                <p className="itf-muted" style={{ margin: 0 }}>No staff activity recorded yet for {day}.</p>
              ) : (
                <div className="itf-scroll-x">
                  <table className="itf-table" style={{ minWidth: 680 }}>
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Status</th>
                        <th>In / Out (IST)</th>
                        <th className="itf-num">Hours</th>
                        <th>Location</th>
                        <th>Portal work completed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.rows.map((r) => (
                        <tr key={r.email}>
                          <td>
                            <b style={{ fontWeight: 600 }}>{r.name}</b>
                            <br />
                            <span className="itf-muted">{r.email}</span>
                          </td>
                          <td>{statusPill(r.status)}</td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            {r.firstIn ? `${r.firstIn} → ${r.lastOut ?? "Active"}` : "—"}
                          </td>
                          <td className="itf-num">{r.hoursWorked}</td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            {r.location ? (() => {
                              const place = locNames.get(coordKey(r.location.lat, r.location.lng));
                              return (
                                <span style={{ display: "inline-flex", flexDirection: "column", gap: 2 }}>
                                  {place && <span style={{ fontSize: 13 }}>{place}</span>}
                                  <a
                                    href={`https://maps.google.com/?q=${r.location.lat},${r.location.lng}`}
                                    target="_blank"
                                    rel="noopener"
                                    style={{ fontSize: 12, color: "var(--itf-blue-text)" }}
                                  >
                                    View map
                                  </a>
                                </span>
                              );
                            })() : (
                              <span className="itf-muted">—</span>
                            )}
                          </td>
                          <td>
                            {r.actions.length === 0 ? (
                              <span className="itf-muted">No portal actions</span>
                            ) : (
                              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                                {r.actions.map((act, i) => (
                                  <li key={i}>{act}</li>
                                ))}
                              </ul>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}

