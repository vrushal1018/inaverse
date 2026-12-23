import { notFound } from "next/navigation";
import { IMark, Wordmark } from "@/components/Brand";
import { COMPANY } from "@/lib/config";
import { loadProposal, isProposalExpired } from "@/lib/proposals";
import { getAcceptance } from "@/lib/store";
import { inr } from "@/lib/format";
import AcceptForm from "./AcceptForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const p = await loadProposal(params.slug);
  return { title: p ? `Proposal ${p.number}` : "Proposal", robots: { index: false, follow: false } };
}

/** Client-facing proposal, ITF template: no 3D. Always issued by Ina TechFM. */
export default async function ProposalPage({ params }: { params: { slug: string } }) {
  const p = await loadProposal(params.slug);
  if (!p) notFound();
  const accepted = await getAcceptance(p.slug);
  const total = p.lines.reduce((s, l) => s + l.headcount * l.rate, 0);
  const date = new Date(p.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="itf-prop">
      <header className="itf-header">
        <div className="itf-prop__w itf-header__in" style={{ justifyContent: "space-between" }}>
          <Wordmark />
          <nav style={{ display: "flex", flexWrap: "wrap", gap: "6px 20px", fontSize: 14 }}>
            <a href="#site">Site</a><a href="#scope">Scope</a><a href="#quote">Quotation</a><a href="#terms">Terms</a><a href="#accept" style={{ fontWeight: 600 }}>Accept</a>
          </nav>
        </div>
      </header>

      <section className="itf-prop__band">
        <div className="itf-prop__w" style={{ display: "flex", flexWrap: "wrap", gap: 40, alignItems: "center" }}>
          <div style={{ flex: "999 1 460px" }}>
            <p className="itf-prop__for">Proposal for {p.client}</p>
            <h1 style={{ fontSize: "clamp(38px, 4.8vw, 60px)", lineHeight: 1.04 }}>{p.title[0]}<br /><b style={{ color: "var(--itf-blue-text)" }}>{p.title[1]}</b></h1>
            <p style={{ margin: "20px 0 24px", fontSize: 18, maxWidth: "36ch" }}>{p.site}</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 28px", fontSize: 14, color: "var(--itf-muted)" }}>
              <span>Proposal <b style={{ fontWeight: 500, color: "var(--itf-navy)" }}>{p.number}</b></span>
              <span>Date <b style={{ fontWeight: 500, color: "var(--itf-navy)" }}>{date}</b></span>
              <span>Valid for <b style={{ fontWeight: 500, color: "var(--itf-navy)" }}>{p.validDays} days</b></span>
            </div>
          </div>
          <div style={{ flex: "1 1 280px", display: "flex", justifyContent: "center" }}>
            <div className="itf-login__hero" style={{ width: "min(280px, 70vw)" }}><IMark size={280} /><div className="itf-login__badge" style={{ left: "-10%" }}>{COMPANY.badge}</div></div>
          </div>
        </div>
      </section>

      <section className="itf-prop__band" style={{ background: "#fff" }}>
        <div className="itf-prop__w itf-prop__narrow" style={{ textAlign: "center" }}>
          <p className="itf-prop__eb">About us</p>
          <h2 className="itf-prop__t2">Empowering people, <b>enriching assets.</b></h2>
          <p style={{ margin: "0 auto", fontSize: 17, maxWidth: "60ch", color: "var(--itf-body)" }}>Ina TechFM runs the technical side of buildings: the engineers, technicians and systems that keep offices, plants and residences working. Interior works come from our own brand, Ina SpaceWorks.</p>
        </div>
      </section>

      <section id="site" className="itf-prop__band">
        <div className="itf-prop__w">
          <p className="itf-prop__eb">What we saw</p>
          <h2 className="itf-prop__t2">Your <b>site</b></h2>
          <div className="itf-grid-auto" style={{ ["--min" as string]: "220px", gap: 14 }}>
            {p.photos.map((ph, i) => (
              <figure key={i} style={{ margin: 0 }}>
                {ph.src
                  ? <a href={ph.src} target="_blank" rel="noopener"><img src={ph.src} alt={ph.caption} style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", display: "block" }} /></a>
                  : <div style={{ width: "100%", aspectRatio: "4 / 3", background: "#DCE8F2", display: "grid", placeItems: "center", fontSize: 13, color: "var(--itf-blue-text)" }}>Site photo</div>}
                <figcaption className="itf-muted" style={{ paddingTop: 8 }}>{ph.caption}</figcaption>
              </figure>
            ))}
          </div>
          <p className="itf-muted" style={{ margin: "18px 0 0", textAlign: "center" }}>{p.visitNote}</p>
        </div>
      </section>

      <section id="scope" className="itf-prop__band" style={{ background: "#E9EFF5" }}>
        <div className="itf-prop__w">
          <p className="itf-prop__eb">Scope of work</p>
          <h2 className="itf-prop__t2">What we will <b>run for you</b></h2>
          <div className="itf-grid-auto" style={{ ["--min" as string]: "230px", gap: 14 }}>
            {p.scope.map((s) => <div key={s.title} className="itf-card" style={{ gap: 6 }}><b style={{ fontWeight: 600, fontSize: 17 }}>{s.title}</b><span style={{ fontSize: 14, color: "var(--itf-body)" }}>{s.text}</span></div>)}
          </div>
        </div>
      </section>

      <section id="quote" className="itf-prop__band">
        <div className="itf-prop__w" style={{ maxWidth: 960 }}>
          <p className="itf-prop__eb">Commercials</p>
          <h2 className="itf-prop__t2">Quotation</h2>
          <div className="itf-scroll-x" style={{ background: "#fff" }}>
            <table className="itf-prop__table">
              <thead><tr><th style={{ textAlign: "left" }}>Role</th><th>Shift</th><th>Headcount</th><th className="itf-num">Rate / month (₹)</th><th className="itf-num">Amount / month (₹)</th></tr></thead>
              <tbody>
                {p.lines.map((l) => <tr key={l.role}><td>{l.role}</td><td style={{ textAlign: "center" }}>{l.shift}</td><td style={{ textAlign: "center" }}>{l.headcount}</td><td className="itf-num">{inr(l.rate)}</td><td className="itf-num">{inr(l.headcount * l.rate)}</td></tr>)}
                <tr style={{ background: "var(--itf-tint)" }}><td colSpan={4} style={{ fontWeight: 700 }}>Monthly total, GST extra</td><td className="itf-num" style={{ fontWeight: 700, fontSize: 16 }}>{inr(total)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="itf-muted" style={{ margin: "12px 0 0" }}>{p.quoteNote}</p>
        </div>
      </section>

      <section id="terms" className="itf-prop__band" style={{ background: "var(--itf-blue-text)", color: "#fff" }}>
        <div className="itf-prop__w itf-prop__narrow">
          <p className="itf-prop__eb" style={{ color: "#D8E9F5" }}>Terms and conditions</p>
          <h2 className="itf-prop__t2" style={{ color: "#fff" }}>The <b>fine print</b>, kept plain</h2>
          <ol style={{ margin: 0, paddingLeft: "1.4em", fontSize: 16, display: "flex", flexDirection: "column", gap: 10 }}>{p.terms.map((t) => <li key={t}>{t}</li>)}</ol>
        </div>
      </section>

      <section id="accept" className="itf-prop__band">
        <div className="itf-prop__w" style={{ maxWidth: 760 }}>
          <p className="itf-prop__eb">Go ahead</p>
          <h2 className="itf-prop__t2">Accept this <b>proposal</b></h2>
          <AcceptForm slug={p.slug} alreadyAt={accepted?.at} expired={isProposalExpired(p)} />
        </div>
      </section>

      <footer style={{ background: "var(--itf-navy)", color: "#D3DEE9" }}>
        <div className="itf-prop__w" style={{ display: "flex", flexWrap: "wrap", gap: "8px 24px", justifyContent: "space-between", paddingBlock: 22, fontSize: 13 }}>
          <span><b style={{ color: "#fff" }}>{COMPANY.legalName}</b> · {COMPANY.tagline}</span>
          <span>{COMPANY.web} · [phone] · [email]</span>
        </div>
      </footer>
    </div>
  );
}
