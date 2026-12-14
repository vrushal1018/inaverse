import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag, SampleTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe, getTeamsAnnouncements } from "@/lib/graph";
import { can } from "@/lib/roles";
import AnnouncementForm from "./AnnouncementForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Announcements" };

export default async function AnnouncementsPage() {
  const s = (await getSession())!;
  const [me, feed] = await Promise.all([getMe(s.user.name), getTeamsAnnouncements()]);
  const canPublish = can(s.user.roles, "hr", "bizhead", "admin");

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 920 }}>
        <div>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <p className="itf-eyebrow" style={{ marginTop: 14 }}>{feed.channelLabel ? `Teams · ${feed.channelLabel}` : "From management"}</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
            Ina <b style={{ color: "var(--itf-blue-text)" }}>announcements</b><PhaseTag n={1} /><SampleTag show={feed.source === "sample"} />
          </h1>
          <p className="itf-muted" style={{ margin: 0 }}>
            Company-wide notices from Microsoft Teams and management.
            {feed.fallbackReason ? ` (Teams fallback: ${feed.fallbackReason})` : ""}
          </p>
        </div>

        {canPublish && <AnnouncementForm />}

        <section className="itf-card" aria-label="All announcements">
          {feed.items.map((a) => (
            <div key={a.id} className="itf-row">
              <span className={`itf-pill itf-pill--${a.tone}`}>{a.tag}</span>
              <div>
                <b style={{ fontWeight: 600 }}>{a.title}</b> {a.body}
                <div className="itf-muted">{a.meta}</div>
              </div>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
