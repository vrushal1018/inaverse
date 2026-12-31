import Link from "next/link";
import { Wordmark } from "./Brand";
import SignOutButton from "./SignOutButton";
import HeaderSearch from "./HeaderSearch";
import NotificationsBell from "./NotificationsBell";
import HeaderProfileMenu from "./HeaderProfileMenu";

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
        <HeaderSearch />
        <a href="/#ai" className="itf-btn itf-btn--ghost" style={{ minHeight: 40 }}>Ask Copilot</a>
        <NotificationsBell />
        <div className="itf-header__me">
          <HeaderProfileMenu name={name} title={title} mock={mock} initials={initials} />
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
