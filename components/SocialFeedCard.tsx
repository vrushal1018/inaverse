"use client";
import { PhaseTag, SampleTag } from "./Brand";

const LINKEDIN_URL = process.env.NEXT_PUBLIC_LINKEDIN_URL || "https://www.linkedin.com/company/ina-techfm/";
const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/inatechfm/";
const RAW_SOCIAL_EMBED_URL = process.env.NEXT_PUBLIC_SOCIAL_EMBED_URL || "";

/** Normalize a Juicer embed-code.js URL into a direct iframe URL if pasted directly. */
function normalizeEmbedUrl(url: string): string {
  const m = url.trim().match(/^https?:\/\/(?:www\.)?juicer\.io\/embed\/([^/?#]+)\/embed-code\.js/i);
  if (m) return `https://www.juicer.io/api/feeds/${m[1]}/iframe`;
  return url.trim();
}

const SOCIAL_EMBED_URL = normalizeEmbedUrl(RAW_SOCIAL_EMBED_URL);

function LinkedInIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <rect width="24" height="24" rx="4" fill="#0A66C2" />
      <path d="M8 10v7M8 7.5v.01M12 17v-4.2a2.3 2.3 0 0 1 4.6 0V17M12 10v7" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function InstagramIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id="itf-ig-grad" x1="0" y1="24" x2="24" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F58529" />
          <stop offset="50%" stopColor="#DD2A7B" />
          <stop offset="100%" stopColor="#8134AF" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill="url(#itf-ig-grad)" />
      <rect x="6" y="6" width="12" height="12" rx="3.5" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.8" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="15.8" cy="8.2" r="1" fill="#fff" />
    </svg>
  );
}

export default function SocialFeedCard() {
  const isLive = Boolean(SOCIAL_EMBED_URL);

  return (
    <section className="itf-card" aria-label="Ina TechFM LinkedIn and Instagram posts" style={{ borderTop: "3px solid var(--itf-blue)" }}>
      <div className="itf-card-head" style={{ gap: 12 }}>
        <div>
          <p className="itf-eyebrow">Social media</p>
          <h2 className="itf-card-title">
            Ina TechFM <b>LinkedIn &amp; Instagram</b>
            <PhaseTag n={2} />
            <SampleTag show={!isLive} />
          </h2>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 34, padding: "0 12px", fontSize: 13, gap: 6 }}>
            <LinkedInIcon size={14} /> LinkedIn
          </a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 34, padding: "0 12px", fontSize: 13, gap: 6 }}>
            <InstagramIcon size={14} /> Instagram
          </a>
        </div>
      </div>

      {isLive ? (
        <div style={{ width: "100%", border: "1px solid var(--itf-line)", background: "#fff", overflow: "hidden" }}>
          <iframe
            src={SOCIAL_EMBED_URL}
            title="Ina TechFM Social Feed"
            style={{ width: "100%", height: 520, border: 0, display: "block" }}
            loading="lazy"
          />
        </div>
      ) : (
        <div style={{ padding: 24, background: "var(--itf-ground)", border: "1px dashed var(--itf-line)", textAlign: "center", fontSize: 14, color: "var(--itf-muted)" }}>
          Set <code>NEXT_PUBLIC_SOCIAL_EMBED_URL</code> in Vercel to display live Ina TechFM LinkedIn &amp; Instagram posts here.
        </div>
      )}
    </section>
  );
}
