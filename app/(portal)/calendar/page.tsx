import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag, SampleTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe, getUpcomingCalendar } from "@/lib/graph";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const s = (await getSession())!;
  const [me, cal] = await Promise.all([getMe(s.user.name), getUpcomingCalendar(7)]);

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 960 }}>
        <div className="itf-card-head">
          <div>
            <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
            <p className="itf-eyebrow" style={{ marginTop: 14 }}>Microsoft 365 · Outlook</p>
            <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
              My <b style={{ color: "var(--itf-blue-text)" }}>calendar</b><PhaseTag n={1} /><SampleTag show={cal.source === "sample"} />
            </h1>
            <p className="itf-muted" style={{ margin: 0 }}>Next 7 days in Asia/Kolkata (IST) from your M365 calendar.</p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link href="/holidays" className="itf-btn">2027 Holiday calendar</Link>
            <a href="https://outlook.office.com/calendar/" target="_blank" rel="noopener" className="itf-btn itf-btn--ghost">
              Open Outlook Calendar
            </a>
          </div>
        </div>

        <section className="itf-card" aria-label="Connected calendars">
          <h2 className="itf-card-title">Connected <b>calendars</b> ({cal.calendars.length})</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {cal.calendars.map((c) => (
              <span key={c.id} className={`itf-pill ${c.isDefault ? "itf-pill--new" : "itf-pill--info"}`}>
                {c.name}{c.isDefault ? " · Primary" : ""}
              </span>
            ))}
          </div>
        </section>

        <section className="itf-card" aria-label="Upcoming events">
          <h2 className="itf-card-title">Upcoming <b>7 days</b></h2>
          {cal.events.length === 0 ? (
            <p className="itf-muted" style={{ margin: 0 }}>No meetings scheduled for the next 7 days.</p>
          ) : (
            <div>
              {cal.events.map((e) => (
                <div key={e.id} className="itf-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
                  <div style={{ flex: "none", width: 120 }}>
                    <div style={{ fontSize: 12, color: "var(--itf-muted)" }}>{e.dayLabel ?? "Today"}</div>
                    <b style={{ fontWeight: 600 }}>{e.time}</b>
                  </div>
                  <div style={{ flex: "1 1 240px" }}>
                    <b style={{ fontWeight: 600 }}>{e.subject}</b>
                    <div className="itf-muted">{e.detail}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {e.joinUrl && (
                      <a href={e.joinUrl} className="itf-btn" style={{ minHeight: 38 }}>
                        Join Teams
                      </a>
                    )}
                    {e.webLink && (
                      <a href={e.webLink} target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 38 }}>
                        Details
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

