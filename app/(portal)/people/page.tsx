import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag, SampleTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe, searchPeople } from "@/lib/graph";

export const dynamic = "force-dynamic";
export const metadata = { title: "People directory" };

export default async function PeoplePage({ searchParams }: { searchParams: { q?: string } }) {
  const s = (await getSession())!;
  const q = (searchParams.q ?? "").trim();
  const [me, directory] = await Promise.all([getMe(s.user.name), searchPeople(q)]);

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 960 }}>
        <div className="itf-card-head">
          <div>
            <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
            <p className="itf-eyebrow" style={{ marginTop: 14 }}>Microsoft 365 Directory</p>
            <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
              People <b style={{ color: "var(--itf-blue-text)" }}>directory</b><PhaseTag n={1} /><SampleTag show={directory.source === "sample"} />
            </h1>
            <p className="itf-muted" style={{ margin: 0 }}>
              {directory.items.length} {directory.activeOnly ? "active " : ""}colleague{directory.items.length === 1 ? "" : "s"} found
              {directory.source === "graph"
                ? directory.activeOnly
                  ? " in Ina TechFM M365"
                  : " in Ina TechFM M365 (grant User.Read.All to hide disabled accounts)"
                : ` (portal members · ${directory.fallbackReason ?? "fallback"})`}.
            </p>
          </div>
          <form method="GET" style={{ display: "flex", gap: 8 }}>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search name, role, city..."
              className="itf-input"
              style={{ width: 240, minHeight: 40 }}
            />
            <button type="submit" className="itf-btn" style={{ minHeight: 40 }}>Search</button>
          </form>
        </div>

        <section className="itf-card" aria-label="People">
          {directory.items.length === 0 ? (
            <p className="itf-muted" style={{ margin: 0 }}>No matching people found.</p>
          ) : (
            directory.items.map((p) => (
              <div key={p.id} className="itf-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
                <span className="itf-avatar">{p.initials}</span>
                <div style={{ flex: "1 1 240px" }}>
                  <Link href={`/people/${encodeURIComponent(p.id)}`} style={{ fontWeight: 600, color: "var(--itf-navy)" }}>{p.name}</Link>
                  <div className="itf-muted">
                    {p.jobTitle}{p.department ? ` · ${p.department}` : ""}{p.office ? ` · ${p.office}` : ""}
                  </div>
                  <div className="itf-muted">{p.email}</div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <Link
                    href={`/people/${encodeURIComponent(p.id)}`}
                    className="itf-btn"
                    style={{ minHeight: 36 }}
                  >
                    View profile
                  </Link>
                  <a
                    href={`https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(p.email)}`}
                    target="_blank"
                    rel="noopener"
                    className="itf-btn itf-btn--ghost"
                    style={{ minHeight: 36 }}
                  >
                    Teams chat
                  </a>
                  <a href={`mailto:${p.email}`} className="itf-btn itf-btn--ghost" style={{ minHeight: 36 }}>
                    Email
                  </a>
                  <Link
                    href={`/teams/request?kind=team&member=${encodeURIComponent(p.email)}`}
                    className="itf-btn itf-btn--ghost"
                    style={{ minHeight: 36 }}
                  >
                    Add to Team
                  </Link>
                </div>
              </div>
            ))
          )}
        </section>
      </main>
    </>
  );
}

