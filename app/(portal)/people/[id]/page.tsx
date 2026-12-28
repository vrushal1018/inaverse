import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { SampleTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe, getPersonProfile } from "@/lib/graph";

export const dynamic = "force-dynamic";
export const metadata = { title: "Employee profile" };

export default async function PersonProfilePage({ params }: { params: { id: string } }) {
  const s = (await getSession())!;
  const [me, res] = await Promise.all([
    getMe(s.user.name),
    getPersonProfile(decodeURIComponent(params.id))
  ]);

  if (!res.person) notFound();
  const p = res.person;

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 820 }}>
        <div>
          <Link href="/people" style={{ fontSize: 13 }}>← Back to directory</Link>
        </div>

        <section className="itf-card" style={{ borderTop: "4px solid var(--itf-blue)", padding: 28 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center" }}>
            <span className="itf-avatar" style={{ width: 68, height: 68, fontSize: 22, background: "var(--itf-navy)", color: "#fff" }}>
              {p.initials}
            </span>
            <div style={{ flex: "1 1 260px" }}>
              <p className="itf-eyebrow">
                {p.department}<SampleTag show={res.source === "sample"} />
              </p>
              <h1 style={{ margin: "6px 0 4px", fontSize: "clamp(26px, 3vw, 36px)" }}>{p.name}</h1>
              <p style={{ margin: 0, fontSize: 15, color: "var(--itf-body)" }}>
                {p.jobTitle}{p.office ? ` · ${p.office}` : ""}
              </p>
            </div>
          </div>

          <div className="itf-grid-auto" style={{ ["--min" as string]: "220px", paddingTop: 12, borderTop: "1px solid var(--itf-line-2)" }}>
            <div>
              <div className="itf-muted">Email</div>
              <a href={`mailto:${p.email}`} style={{ fontWeight: 600 }}>{p.email}</a>
            </div>
            <div>
              <div className="itf-muted">Phone</div>
              <div style={{ fontWeight: 500 }}>{p.phone || "Not listed in M365"}</div>
            </div>
            <div>
              <div className="itf-muted">Location</div>
              <div style={{ fontWeight: 500 }}>{p.office || p.city || "—"}</div>
            </div>
            <div>
              <div className="itf-muted">Reports to</div>
              <div>
                {p.manager ? (
                  <Link href={`/people/${encodeURIComponent(p.manager.id)}`} style={{ fontWeight: 600 }}>
                    {p.manager.name}
                  </Link>
                ) : (
                  "—"
                )}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 8 }}>
            <a
              href={`https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(p.email)}`}
              target="_blank"
              rel="noopener"
              className="itf-btn"
            >
              Chat on Teams
            </a>
            <a href={`mailto:${p.email}`} className="itf-btn itf-btn--ghost">
              Send Email
            </a>
            <Link
              href={`/teams/request?kind=team&member=${encodeURIComponent(p.email)}`}
              className="itf-btn itf-btn--ghost"
            >
              Add to Team
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}

