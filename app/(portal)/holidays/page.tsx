import Link from "next/link";
import Header from "@/components/Header";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { HOLIDAY_CALENDAR_2027, formatHolidayDate } from "@/data/holidays";

export const dynamic = "force-dynamic";
export const metadata = { title: "2027 Holiday Calendar" };

export default async function HolidaysPage({ searchParams }: { searchParams: { region?: string } }) {
  const s = (await getSession())!;
  const me = await getMe(s.user.name);
  const activeRegion =
    HOLIDAY_CALENDAR_2027.find((r) => r.name.toLowerCase() === (searchParams.region ?? "").toLowerCase()) ??
    HOLIDAY_CALENDAR_2027[0];
  const todayIso = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const nextIso = activeRegion.holidays.find((h) => h.date >= todayIso)?.date;

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 960 }}>
        <div className="itf-card-head">
          <div>
            <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
            <p className="itf-eyebrow" style={{ marginTop: 14 }}>Ina TechFM · HR &amp; Leave</p>
            <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
              Holiday calendar <b style={{ color: "var(--itf-blue-text)" }}>2027</b>
            </h1>
            <p className="itf-muted" style={{ margin: 0 }}>{activeRegion.note}</p>
          </div>
          <Link href="/leave" className="itf-btn itf-btn--ghost">Apply leave</Link>
        </div>

        <nav aria-label="Regions" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {HOLIDAY_CALENDAR_2027.map((r) => {
            const active = r.name === activeRegion.name;
            return (
              <Link
                key={r.name}
                href={`/holidays?region=${encodeURIComponent(r.name)}`}
                style={{
                  minHeight: 38,
                  padding: "0 14px",
                  display: "inline-flex",
                  alignItems: "center",
                  border: active ? "1.5px solid var(--itf-navy)" : "1px solid var(--itf-line)",
                  background: active ? "var(--itf-navy)" : "#fff",
                  color: active ? "#fff" : "var(--itf-navy)",
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: "none"
                }}
              >
                {r.name}
              </Link>
            );
          })}
        </nav>

        <section className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)" }}>
          <div className="itf-card-head">
            <h2 className="itf-card-title"><b>{activeRegion.name}</b> · {activeRegion.holidays.length} holidays</h2>
            <span className="itf-muted">+ 1 optional leave</span>
          </div>
          <div className="itf-scroll-x">
            <table className="itf-table">
              <thead>
                <tr>
                  <th style={{ width: 52 }}>#</th>
                  <th>Date</th>
                  <th>Day</th>
                  <th>Holiday</th>
                </tr>
              </thead>
              <tbody>
                {activeRegion.holidays.map((h, i) => {
                  const isNext = h.date === nextIso;
                  return (
                    <tr key={`${h.date}-${h.name}`} style={isNext ? { background: "var(--itf-tint)" } : undefined}>
                      <td className="itf-muted">{i + 1}</td>
                      <td style={{ whiteSpace: "nowrap", fontWeight: isNext ? 700 : 500 }}>{formatHolidayDate(h.date)}, 2027</td>
                      <td>{h.day}</td>
                      <td>
                        <b style={{ fontWeight: isNext ? 700 : 600 }}>{h.name}</b>
                        {isNext && <span className="itf-pill itf-pill--new" style={{ marginLeft: 8 }}>Next holiday</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}

