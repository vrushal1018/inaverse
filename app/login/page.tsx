import { redirect } from "next/navigation";
import { MOCK, COMPANY } from "@/lib/config";
import { getSession } from "@/lib/session";
import { IMark, Swoosh, Wordmark } from "@/components/Brand";
import SignInButton from "./SignInButton";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return (
    <div className="itf-login">
      <header className="itf-login__bar">
        <Wordmark size={22} />
        <nav className="itf-login__nav">
          <a href="#help">IT helpdesk</a>
          <a href={`https://${COMPANY.web}`}>{COMPANY.web}</a>
        </nav>
      </header>

      <main className="itf-login__main">
        <section className="itf-login__left">
          <div>
            <p className="itf-eyebrow" style={{ fontSize: 12, letterSpacing: "0.28em", marginBottom: 16 }}>Employee portal</p>
            <h1 className="itf-login__h1">
              Welcome to<br /><b style={{ color: "var(--itf-blue-text)" }}>Ina TechFM.</b>
            </h1>
            <p className="itf-login__lead">Your mail, leave, policies, newsletter, tools and teams in one place, for Ina TechFM and Ina SpaceWorks.</p>
          </div>

          <div className="itf-login__card">
            <h2 style={{ fontSize: 24, fontWeight: 300 }}>Sign in with your <b>ITF Microsoft 365</b> account</h2>
            <p className="itf-muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>
              Use the work login IT assigned you, for example name@inatechfmglobal.com. No separate portal password.
            </p>
            <SignInButton mock={MOCK} />
            <div className="itf-login__note">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#1A6FA3" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none", marginTop: 1 }}>
                <rect x="4" y="10" width="16" height="11" rx="1" /><path d="M8 10V7a4 4 0 0 1 8 0v3" />
              </svg>
              <span>Single sign-on through Microsoft Entra ID, with approval on Microsoft Authenticator. Your access to ISW, HR and finance tools follows your M365 role.</span>
            </div>
          </div>
          <p id="help" className="itf-muted" style={{ margin: 0 }}>Can&apos;t sign in or joined today? Call the IT helpdesk on ext. [EXT] or write to [it-helpdesk email].</p>
        </section>

        <section className="itf-login__right">
          <div className="itf-login__hero">
            <IMark size={340} label="The Ina i mark" />
            <div className="itf-login__badge">{COMPANY.badge}</div>
          </div>
          <p style={{ margin: 0, fontSize: 18, fontWeight: 300, textAlign: "center" }}>Empowering people, <b>enriching assets.</b></p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", fontSize: 13 }}>
            <span style={{ padding: "7px 14px", background: "var(--itf-blue-text)", color: "#fff", fontWeight: 600 }}>Ina TechFM</span>
            <span style={{ padding: "7px 14px", border: "1px solid var(--itf-border)" }}>Ina SpaceWorks · our interior works brand</span>
          </div>
        </section>
      </main>

      <Swoosh />
      <footer className="itf-login__foot">
        <span>© 2026 {COMPANY.legalName}. For employees only.</span>
        <span>Acceptable use · Privacy · Data stays in your M365 tenant</span>
      </footer>
    </div>
  );
}
