import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { listPolicies } from "@/lib/store";
import PolicyAckButton from "./PolicyAckButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Policies" };

export default async function PoliciesPage() {
  const s = (await getSession())!;
  const [me, policies] = await Promise.all([getMe(s.user.name), listPolicies(s.user.email)]);
  const pendingCount = policies.filter((p) => p.mustAck && !p.ackedAt).length;

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 960 }}>
        <div>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <p className="itf-eyebrow" style={{ marginTop: 14 }}>Company library</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
            ITF <b style={{ color: "var(--itf-blue-text)" }}>policies</b><PhaseTag n={1} />
          </h1>
          <p className="itf-muted" style={{ margin: 0 }}>
            {pendingCount > 0 ? `${pendingCount} updated polic${pendingCount === 1 ? "y" : "ies"} awaiting your acknowledgement.` : "All mandatory policies acknowledged."}
          </p>
        </div>

        <section className="itf-card" aria-label="Policies">
          {policies.map((p) => (
            <div key={p.id} className="itf-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
              <span className="itf-pill itf-pill--info">{p.category}</span>
              <div style={{ flex: "1 1 320px" }}>
                <b style={{ fontWeight: 600 }}>{p.title}</b> <span className="itf-muted">· v{p.version} · updated {p.updatedAt}</span>
                <div className="itf-muted">{p.summary}</div>
              </div>
              {p.mustAck || p.ackedAt ? <PolicyAckButton id={p.id} initialAckedAt={p.ackedAt} /> : <span className="itf-muted">Reference</span>}
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
