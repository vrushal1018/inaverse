import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { getLeaveBalances, listLeaveRequests } from "@/lib/store";
import LeaveForm from "./LeaveForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leave" };

export default async function LeavePage() {
  const s = (await getSession())!;
  const [me, balances, requests] = await Promise.all([
    getMe(s.user.name),
    getLeaveBalances(s.user.email),
    listLeaveRequests(s.user.email)
  ]);

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 960 }}>
        <div>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <p className="itf-eyebrow" style={{ marginTop: 14 }}>HR &amp; attendance</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
            My <b style={{ color: "var(--itf-blue-text)" }}>leave</b><PhaseTag n={2} />
          </h1>
          <p className="itf-muted" style={{ margin: 0 }}>
            Up to 10 EL carry forward at year-end. Requests route to your manager in Approvals. · <Link href="/holidays">View 2027 Holiday calendar →</Link>
          </p>
        </div>

        <section className="itf-grid-auto" style={{ ["--min" as string]: "200px" }} aria-label="Leave balances">
          {balances.map((b) => (
            <div key={b.type} className="itf-tile">
              <span className="itf-muted">{b.label} ({b.type})</span>
              <span className="itf-tile__big">{b.opening - b.taken} <small style={{ fontSize: 14, fontWeight: 400 }}>left</small></span>
              <span className="itf-muted">{b.taken} taken of {b.opening}</span>
            </div>
          ))}
        </section>

        <LeaveForm />

        <section className="itf-card" aria-label="My leave requests">
          <h2 className="itf-card-title">Recent <b>requests</b></h2>
          {requests.length === 0 ? (
            <p className="itf-muted" style={{ margin: 0 }}>No leave requests yet.</p>
          ) : (
            <div className="itf-scroll-x">
              <table className="itf-table">
                <thead><tr><th>Type</th><th>Dates</th><th className="itf-num">Days</th><th>Reason</th><th>Status</th></tr></thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.id}>
                      <td><b style={{ fontWeight: 600 }}>{r.type}</b></td>
                      <td>{r.from} → {r.to}</td>
                      <td className="itf-num">{r.days}</td>
                      <td className="itf-muted">{r.reason || "—"}</td>
                      <td>
                        <span className={`itf-pill ${r.status === "approved" ? "itf-pill--new" : r.status === "declined" ? "itf-pill--action" : "itf-pill--info"}`}>
                          {r.status}
                        </span>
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
