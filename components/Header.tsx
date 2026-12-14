import Link from "next/link";
import { Wordmark } from "./Brand";
import SignOutButton from "./SignOutButton";

export default function Header({ tab, name, title, mock }: { tab?: "itf" | "isw"; name: string; title: string; mock: boolean }) {
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <header className="itf-header">
      <div className="itf-wrap itf-header__in">
        <Link href="/" aria-label="Ina TechFM portal home" style={{ textDecoration: "none" }}><Wordmark /></Link>
        {tab && (
          <nav className="itf-toggle" aria-label="Business">
            <Link href="/?tab=itf" aria-current={tab === "itf" ? "page" : undefined}>Ina TechFM</Link>
            <Link href="/?tab=isw" aria-current={tab === "isw" ? "page" : undefined}>Ina SpaceWorks</Link>
          </nav>
        )}
        <form action="/search" className="itf-header__search" role="search">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#4F6275" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          {/* PHASE 2: Microsoft Search API (/search/query) across people, files, mail + portal policies */}
          <input type="search" name="q" placeholder="Search people, policies, files, mail" aria-label="Search the portal" />
        </form>
        <a href="/#ai" className="itf-btn itf-btn--ghost" style={{ minHeight: 40 }}>Ask Copilot</a>
        <button type="button" className="itf-header__bell" aria-label="Notifications, 4 new">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#0B2A4A" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
          <span>4</span>
        </button>
        <div className="itf-header__me">
          <span className="itf-avatar" style={{ background: "var(--itf-navy)", color: "#fff" }}>{initials}</span>
          <span style={{ fontSize: 13, lineHeight: 1.3 }}>
            <b style={{ fontWeight: 600 }}>{name}</b>
            <br /><span className="itf-muted" style={{ fontSize: 12 }}>{title}{mock ? " · demo" : ""}</span>
          </span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
