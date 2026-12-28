import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { can } from "@/lib/roles";
import { coordKey, resolveLocationMap } from "@/lib/geocode";
import { istDay, listAttendanceForDay } from "@/lib/store";
import AttendanceControls from "./AttendanceControls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Attendance Log (HR & Admin)" };

export default async function AttendancePage({ searchParams }: { searchParams: { day?: string } }) {
  const s = (await getSession())!;
  const me = await getMe(s.user.name);
  const allowed = can(s.user.roles, "hr", "admin");
  const today = istDay();
  const day = searchParams.day && /^\d{4}-\d{2}-\d{2}$/.test(searchParams.day) ? searchParams.day : today;

  if (!allowed) {
    return (
      <>
        <Header name={me.name} title={me.jobTitle} mock={s.mock} />
        <main className="itf-wrap itf-main" style={{ maxWidth: 840 }}>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <section className="itf-card" style={{ borderTop: "3px solid var(--itf-alert)" }}>
            <h1 className="itf-card-title">HR &amp; Admin only</h1>
            <p className="itf-muted" style={{ margin: 0 }}>
              Only HR and Portal Admin accounts can view employee punch-in and punch-out times.
            </p>
          </section>
        </main>
      </>
    );
  }

  const rows = await listAttendanceForDay(day);
  const allCoords = rows.flatMap((r) =>
    r.sessions
      .filter((sess) => typeof sess.lat === "number" && typeof sess.lng === "number")
      .map((sess) => ({ lat: sess.lat!, lng: sess.lng! }))
  );
  const locNames = await resolveLocationMap(allCoords);
  const punchedIn = rows.filter((r) => r.status === "punched_in").length;
  const punchedOut = rows.filter((r) => r.status === "punched_out").length;
  const notPunched = rows.filter((r) => r.status === "not_punched").length;

  const statusPill = (st: "punched_in" | "punched_out" | "not_punched") => {
    if (st === "punched_in") return <span className="itf-pill itf-pill--action">Punched in</span>;
    if (st === "punched_out") return <span className="itf-pill itf-pill--new">Punched out</span>;
    return <span className="itf-pill itf-pill--info">Not punched</span>;
  };

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main">
        <div className="itf-card-head">
          <div>
            <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
            <p className="itf-eyebrow" style={{ marginTop: 14 }}>HR &amp; Admin · Live attendance</p>
            <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
              Punch in / <b style={{ color: "var(--itf-blue-text)" }}>punch out log</b><PhaseTag n={2} />
            </h1>
            <p className="itf-muted" style={{ margin: 0 }}>
              Live punch-in and punch-out timestamps for every employee on {day} (IST). Visible only to HR and Admin accounts.
            </p>
          </div>
          <AttendanceControls day={day} rows={rows} />
        </div>

        <section className="itf-grid-auto" style={{ ["--min" as string]: "180px" }} aria-label="Attendance summary">
          <div className="itf-tile">
            <span className="itf-muted">Currently punched in</span>
            <span className="itf-tile__big" style={{ color: "var(--itf-alert)" }}>{punchedIn}</span>
            <span className="itf-muted">active right now</span>
          </div>
          <div className="itf-tile">
            <span className="itf-muted">Punched out</span>
            <span className="itf-tile__big" style={{ color: "var(--itf-blue-text)" }}>{punchedOut}</span>
            <span className="itf-muted">completed shift</span>
          </div>
          <div className="itf-tile">
            <span className="itf-muted">Not punched yet</span>
            <span className="itf-tile__big">{notPunched}</span>
            <span className="itf-muted">no punch recorded</span>
          </div>
          <div className="itf-tile">
            <span className="itf-muted">Total employees</span>
            <span className="itf-tile__big">{rows.length}</span>
            <span className="itf-muted">in portal database</span>
          </div>
        </section>

        <section className="itf-card" aria-label="Employee punch times">
          <div className="itf-card-head" style={{ marginBottom: 10 }}>
            <h2 className="itf-card-title" style={{ margin: 0 }}>All employees <b>({rows.length})</b></h2>
            <Link href={`/reports/daily?day=${encodeURIComponent(day)}`} style={{ fontSize: 13 }}>
              View 6:10 PM activity report →
            </Link>
          </div>

          {rows.length === 0 ? (
            <p className="itf-muted" style={{ margin: 0 }}>
              No attendance records yet for {day}. Records appear automatically as staff sign in and click Punch in / Punch out.
            </p>
          ) : (
            <div className="itf-scroll-x">
              <table className="itf-table" style={{ minWidth: 740 }}>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Status</th>
                    <th>First in (IST)</th>
                    <th>Last out (IST)</th>
                    <th className="itf-num">Hours</th>
                    <th>All sessions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.email}>
                      <td>
                        <b style={{ fontWeight: 600 }}>{r.name}</b>
                        <br />
                        <span className="itf-muted">{r.email}</span>
                      </td>
                      <td>{statusPill(r.status)}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{r.firstIn ?? "—"}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{r.lastOut ?? (r.status === "punched_in" ? "Active" : "—")}</td>
                      <td className="itf-num">{r.hoursWorked}</td>
                      <td>
                        {r.sessions.length === 0 ? (
                          <span className="itf-muted">—</span>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 13 }}>
                            {r.sessions.map((sess, i) => (
                              <span key={i} style={{ whiteSpace: "nowrap" }}>
                                {sess.in} → {sess.out ?? "Active"}
                                {typeof sess.lat === "number" && typeof sess.lng === "number" && (() => {
                                  const place = locNames.get(coordKey(sess.lat, sess.lng));
                                  return (
                                    <>
                                      {" "}
                                      {place && (
                                        <span className="itf-muted" style={{ fontSize: 12 }}>
                                          · {place}
                                        </span>
                                      )}{" "}
                                      <a
                                        href={`https://maps.google.com/?q=${sess.lat},${sess.lng}`}
                                        target="_blank"
                                        rel="noopener"
                                        style={{ fontSize: 11, color: "var(--itf-blue-text)" }}
                                      >
                                        (map)
                                      </a>
                                    </>
                                  );
                                })()}
                              </span>
                            ))}
                          </div>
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

