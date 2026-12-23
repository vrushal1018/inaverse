import Link from "next/link";
import Header from "@/components/Header";
import { getSession } from "@/lib/session";
import { getInbox, getMe, getTeams } from "@/lib/graph";
import { listAnnouncements, listPolicies, listStoredProposals } from "@/lib/store";
import * as S from "@/data/sample";

export const dynamic = "force-dynamic";
export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const s = (await getSession())!;
  const q = (searchParams.q ?? "").trim();
  const needle = q.toLowerCase();
  const [me, inbox, teams, allAnnouncements, allPolicies, allStoredProposals] = await Promise.all([
    getMe(s.user.name),
    getInbox(),
    getTeams(),
    listAnnouncements(),
    listPolicies(s.user.email),
    listStoredProposals()
  ]);

  const announcements = allAnnouncements.filter(
    (a) => !needle || `${a.title} ${a.body} ${a.meta}`.toLowerCase().includes(needle)
  );
  const policies = allPolicies.filter(
    (p) => !needle || `${p.title} ${p.category} ${p.summary}`.toLowerCase().includes(needle)
  );
  const people = S.people.filter(
    (p) => !needle || `${p.name} ${p.detail} ${p.when}`.toLowerCase().includes(needle)
  );
  const mails = inbox.items.filter(
    (m) => !needle || `${m.from} ${m.subject} ${m.preview}`.toLowerCase().includes(needle)
  );
  const teamHits = teams.items.filter(
    (t) => !needle || `${t.name} ${t.description}`.toLowerCase().includes(needle)
  );
  const storedProposals = allStoredProposals.map((p) => ({
    client: p.client,
    site: p.site,
    scope: p.title.join(" "),
    brand: p.template === "ISW" ? "Ina SpaceWorks" : "Ina TechFM",
    href: `/p/${p.slug}`
  }));
  const proposals = [...storedProposals, ...S.proposals].filter(
    (p) => !needle || `${p.client} ${p.site} ${p.scope} ${p.brand}`.toLowerCase().includes(needle)
  );

  const total = announcements.length + policies.length + people.length + mails.length + teamHits.length + proposals.length;

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 960 }}>
        <div>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <p className="itf-eyebrow" style={{ marginTop: 14 }}>Portal search</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
            {q ? <>Results for <b style={{ color: "var(--itf-blue-text)" }}>{q}</b></> : <>Search <b>everything</b></>}
          </h1>
          <p className="itf-muted" style={{ margin: 0 }}>
            {total} match{total === 1 ? "" : "es"} across policies, announcements, people, mail, teams and proposals.
          </p>
        </div>

        <section className="itf-card">
          <div className="itf-card-head">
            <h2 className="itf-card-title"><b>Policies</b> ({policies.length})</h2>
            <Link href="/policies" style={{ fontSize: 13 }}>All policies</Link>
          </div>
          {policies.length === 0 ? <p className="itf-muted" style={{ margin: 0 }}>No matching policies.</p> : policies.map((p) => (
            <div key={p.id} className="itf-row">
              <span className="itf-pill itf-pill--info">{p.category}</span>
              <div><Link href="/policies" style={{ fontWeight: 600 }}>{p.title}</Link><div className="itf-muted">{p.summary}</div></div>
            </div>
          ))}
        </section>

        <section className="itf-card">
          <div className="itf-card-head">
            <h2 className="itf-card-title"><b>Announcements</b> ({announcements.length})</h2>
            <Link href="/announcements" style={{ fontSize: 13 }}>All announcements</Link>
          </div>
          {announcements.length === 0 ? <p className="itf-muted" style={{ margin: 0 }}>No matching announcements.</p> : announcements.map((a) => (
            <div key={a.id} className="itf-row">
              <span className={`itf-pill itf-pill--${a.tone}`}>{a.tag}</span>
              <div><b style={{ fontWeight: 600 }}>{a.title}</b> {a.body}<div className="itf-muted">{a.meta}</div></div>
            </div>
          ))}
        </section>

        <section className="itf-card">
          <h2 className="itf-card-title"><b>People</b> &amp; events ({people.length})</h2>
          {people.length === 0 ? <p className="itf-muted" style={{ margin: 0 }}>No matching people or events.</p> : people.map((p) => (
            <div key={p.name} className="itf-row">
              <span className="itf-avatar">{p.initials}</span>
              <div style={{ flex: 1 }}><b style={{ fontWeight: 600 }}>{p.name}</b><div className="itf-muted">{p.detail}</div></div>
              <span className="itf-muted">{p.when}</span>
            </div>
          ))}
        </section>

        <section className="itf-card">
          <h2 className="itf-card-title"><b>Inbox</b> &amp; <b>Teams</b> ({mails.length + teamHits.length})</h2>
          {mails.length + teamHits.length === 0 ? <p className="itf-muted" style={{ margin: 0 }}>No matching messages or teams.</p> : (
            <>
              {mails.map((m) => (
                <div key={m.id} className="itf-row">
                  <span className="itf-avatar">{m.initials}</span>
                  <div><b style={{ fontWeight: 600 }}>{m.subject}</b><div className="itf-muted">{m.from} · {m.preview}</div></div>
                </div>
              ))}
              {teamHits.map((t) => (
                <div key={t.id} className="itf-row">
                  <span className="itf-avatar" style={{ borderRadius: 0 }}>{t.initials}</span>
                  <div><b style={{ fontWeight: 600 }}>{t.name}</b><div className="itf-muted">{t.description}</div></div>
                </div>
              ))}
            </>
          )}
        </section>

        <section className="itf-card">
          <h2 className="itf-card-title"><b>Proposals</b> ({proposals.length})</h2>
          {proposals.length === 0 ? <p className="itf-muted" style={{ margin: 0 }}>No matching proposals.</p> : proposals.map((p) => (
            <div key={`${p.client}-${p.site}`} className="itf-row">
              <span className="itf-pill itf-pill--new">{p.brand}</span>
              <div><a href={p.href} style={{ fontWeight: 600 }}>{p.client}</a><div className="itf-muted">{p.site} · {p.scope}</div></div>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
