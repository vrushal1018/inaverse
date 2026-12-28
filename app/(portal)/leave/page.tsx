import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { getPolicyLeaveBalances, listLeaveRequests } from "@/lib/store";
import { LEAVE_RULES, monthsElapsedInYear, type LeaveCategory } from "@/lib/leave-policy";
import LeaveForm from "./LeaveForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leave" };

export default async function LeavePage({ searchParams }: { searchParams: { category?: string } }) {
  const s = (await getSession())!;
  const category: LeaveCategory = searchParams.category === "esic" ? "esic" : "non_esic";
  const months = monthsElapsedInYear();
  const [me, balances, requests] = await Promise.all([
    getMe(s.user.name),
    getPolicyLeaveBalances(s.user.email, category),
    listLeaveRequests(s.user.email)
  ]);

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 960 }}>
        <div className="itf-card-head">
          <div>
            <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
            <p className="itf-eyebrow" style={{ marginTop: 14 }}>HR &amp; attendance · Jan–Dec calendar year</p>
            <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
              My <b style={{ color: "var(--itf-blue-text)" }}>leave</b><PhaseTag n={2} />
            </h1>
            <p className="itf-muted" style={{ margin: 0 }}>
              Accrued monthly through month {months} of 12. Only PL carries forward (capped at {LEAVE_RULES.PL_CARRY_FORWARD_CAP} days). ·{" "}
              <Link href="/holidays">View 2027 Holiday calendar →</Link>
            </p>
          </div>
          <nav className="itf-toggle" aria-label="Salary category">
            <Link href="/leave?category=non_esic" aria-current={category === "non_esic" ? "page" : undefined}>
              Non-ESIC (&gt; ₹21k)
            </Link>
            <Link href="/leave?category=esic" aria-current={category === "esic" ? "page" : undefined}>
              ESIC (≤ ₹21k)
            </Link>
          </nav>
        </div>

        <section className="itf-grid-auto" style={{ ["--min" as string]: "220px" }} aria-label="Leave balances">
          {balances.map((b) => (
            <div
              key={b.code}
              className="itf-tile"
              style={{
                borderTop: `3px solid ${b.eligible ? "var(--itf-blue)" : "var(--itf-line)"}`,
                opacity: b.eligible ? 1 : 0.72
              }}
            >
              <span className="itf-muted">
                {b.label} ({b.code})
              </span>
              {b.eligible ? (
                <>
                  <span className="itf-tile__big">
                    {b.available}{" "}
                    <small style={{ fontSize: 14, fontWeight: 400 }}>available</small>
                  </span>
                  <span className="itf-muted" style={{ fontSize: 12 }}>
                    {b.earned} earned · {b.taken} taken · {b.annual}/yr ({b.monthlyRate}/mo)
                  </span>
                </>
              ) : (
                <>
                  <span className="itf-tile__big" style={{ fontSize: 22, color: "var(--itf-muted)" }}>
                    Not eligible
                  </span>
                  <span className="itf-muted" style={{ fontSize: 12 }}>
                    Covered under ESIC
                  </span>
                </>
              )}
              <span style={{ fontSize: 12, color: "var(--itf-blue-text)" }}>{b.note}</span>
            </div>
          ))}
        </section>

        <section className="itf-card" aria-label="Leave policy rules" style={{ fontSize: 13, lineHeight: 1.55 }}>
          <h2 className="itf-card-title" style={{ marginBottom: 8 }}>
            Leave <b>policy summary</b>
          </h2>
          <ul style={{ margin: 0, paddingLeft: 18, color: "var(--itf-navy)" }}>
            <li>
              <b>Annual entitlement (Jan–Dec):</b> PL <b>15 days</b> (1.25/mo), CL <b>8 days</b> (0.67/mo), SL <b>8 days</b> (0.67/mo).
            </li>
            <li>
              <b>ESIC (monthly salary ≤ ₹21,000):</b> Eligible for <b>PL + CL only</b> (no SL).{" "}
              <b>Non-ESIC (&gt; ₹21,000):</b> Eligible for <b>PL + CL + SL</b>.
            </li>
            <li>
              <b>Earn before you take:</b> Leaves accrue pro-rata each month from January. For CL/SL (8/12 = 0.67/mo), you earn 1 full day after <b>2 months</b>.
            </li>
            <li>
              <b>Carry forward:</b> Only <b>PL</b> carries forward to the next year, up to a maximum cap of <b>45 days</b>. Once PL reaches 45, no extra PL is added.
            </li>
          </ul>
        </section>

        <LeaveForm category={category} />

        <section className="itf-card" aria-label="My leave requests">
          <h2 className="itf-card-title">Recent <b>requests</b></h2>
          {requests.length === 0 ? (
            <p className="itf-muted" style={{ margin: 0 }}>No leave requests yet.</p>
          ) : (
            <div className="itf-scroll-x">
              <table className="itf-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Dates</th>
                    <th className="itf-num">Days</th>
                    <th>Reason</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.id}>
                      <td><b style={{ fontWeight: 600 }}>{r.type === "EL" ? "PL" : r.type}</b></td>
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
