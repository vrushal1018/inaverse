"use client";
import { useState } from "react";
import { PhaseTag, SampleTag } from "./Brand";

type Platform = "linkedin" | "instagram";
type ViewFilter = "all" | Platform;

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

const SAMPLE_POSTS: Record<Platform, { id: string; date: string; title: string; text: string; tag: string; likes: string; href: string }[]> = {
  linkedin: [
    {
      id: "li-1",
      date: "2 days ago",
      title: "Keeping critical facilities running 24×7",
      text: "Our MEP & HVAC engineering teams across Mumbai, Thane, and Pune completed preventive audits ahead of the new year.",
      tag: "Engineering",
      likes: "48 reactions",
      href: LINKEDIN_URL
    },
    {
      id: "li-2",
      date: "1 week ago",
      title: "Ina SpaceWorks delivers new corporate floor",
      text: "Turnkey interior fit-out completed on schedule — combining ergonomic design with smart building automation.",
      tag: "Ina SpaceWorks",
      likes: "63 reactions",
      href: LINKEDIN_URL
    },
    {
      id: "li-3",
      date: "2 weeks ago",
      title: "Safety first at every site",
      text: "Monthly EHS toolbox talks and fire-drill certifications completed across all client sites this quarter.",
      tag: "EHS",
      likes: "39 reactions",
      href: LINKEDIN_URL
    }
  ],
  instagram: [
    {
      id: "ig-1",
      date: "3 days ago",
      title: "Inside our Thane office",
      text: "People behind the systems — morning huddle with our technical FM squad before heading to client sites.",
      tag: "#LifeAtIna",
      likes: "112 likes",
      href: INSTAGRAM_URL
    },
    {
      id: "ig-2",
      date: "1 week ago",
      title: "Before & after · Workspace refresh",
      text: "A quick look at the latest interior transformation crafted by Ina SpaceWorks.",
      tag: "#InaSpaceWorks",
      likes: "145 likes",
      href: INSTAGRAM_URL
    },
    {
      id: "ig-3",
      date: "2 weeks ago",
      title: "Team celebrations",
      text: "Recognizing engineers and site supervisors who raised the bar on uptime and client happiness.",
      tag: "#InaTechFM",
      likes: "94 likes",
      href: INSTAGRAM_URL
    }
  ]
};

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
  const [filter, setFilter] = useState<ViewFilter>("all");
  const isLiveEmbed = Boolean(SOCIAL_EMBED_URL);
  const showLinkedIn = filter === "all" || filter === "linkedin";
  const showInstagram = filter === "all" || filter === "instagram";

  const renderPostGrid = (platform: Platform) => {
    const posts = SAMPLE_POSTS[platform];
    const isLI = platform === "linkedin";
    const accent = isLI ? "#0A66C2" : "#DD2A7B";
    const pageUrl = isLI ? LINKEDIN_URL : INSTAGRAM_URL;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600, color: accent }}>
            {isLI ? <LinkedInIcon size={16} /> : <InstagramIcon size={16} />}
            {isLI ? "Latest on LinkedIn" : "Latest on Instagram"}
          </span>
          <a href={pageUrl} target="_blank" rel="noopener" style={{ fontSize: 12, fontWeight: 500, color: "var(--itf-blue-text)" }}>
            Follow {isLI ? "LinkedIn" : "Instagram"} →
          </a>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
          {posts.map((p) => (
            <a
              key={p.id}
              href={p.href}
              target="_blank"
              rel="noopener"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                padding: 14,
                background: "var(--itf-ground)",
                border: "1px solid var(--itf-line)",
                borderTop: `2px solid ${accent}`,
                textDecoration: "none",
                color: "var(--itf-navy)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600, color: accent }}>
                  {isLI ? <LinkedInIcon size={13} /> : <InstagramIcon size={13} />}
                  {p.tag}
                </span>
                <span className="itf-muted" style={{ fontSize: 11 }}>{p.date}</span>
              </div>
              <b style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.35 }}>{p.title}</b>
              <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--itf-body)", flex: 1 }}>{p.text}</span>
              <span className="itf-muted" style={{ fontSize: 11, paddingTop: 6, borderTop: "1px solid var(--itf-line-2)" }}>
                {p.likes} · Open post →
              </span>
            </a>
          ))}
        </div>
      </div>
    );
  };

  return (
    <section className="itf-card" aria-label="Ina TechFM LinkedIn and Instagram posts" style={{ borderTop: "3px solid var(--itf-blue)" }}>
      <div className="itf-card-head" style={{ gap: 12 }}>
        <div>
          <p className="itf-eyebrow">Social media</p>
          <h2 className="itf-card-title">
            Ina TechFM <b>LinkedIn &amp; Instagram</b>
            <PhaseTag n={2} />
            <SampleTag show={!isLiveEmbed} />
          </h2>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            className={`itf-btn ${filter === "all" ? "" : "itf-btn--ghost"}`}
            style={{ minHeight: 34, padding: "0 12px", fontSize: 13 }}
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All
          </button>
          <button
            type="button"
            className={`itf-btn ${filter === "linkedin" ? "" : "itf-btn--ghost"}`}
            style={{ minHeight: 34, padding: "0 12px", fontSize: 13, gap: 6 }}
            aria-pressed={filter === "linkedin"}
            onClick={() => setFilter("linkedin")}
          >
            <LinkedInIcon size={14} /> LinkedIn
          </button>
          <button
            type="button"
            className={`itf-btn ${filter === "instagram" ? "" : "itf-btn--ghost"}`}
            style={{ minHeight: 34, padding: "0 12px", fontSize: 13, gap: 6 }}
            aria-pressed={filter === "instagram"}
            onClick={() => setFilter("instagram")}
          >
            <InstagramIcon size={14} /> Instagram
          </button>
        </div>
      </div>

      {isLiveEmbed ? (
        <div style={{ width: "100%", border: "1px solid var(--itf-line)", background: "#fff", overflow: "hidden" }}>
          <iframe
            src={SOCIAL_EMBED_URL}
            title="Ina TechFM Social Feed"
            style={{ width: "100%", height: 520, border: 0, display: "block" }}
            loading="lazy"
          />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {showLinkedIn && renderPostGrid("linkedin")}
          {showInstagram && renderPostGrid("instagram")}
        </div>
      )}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", paddingTop: 4 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener" className="itf-btn" style={{ minHeight: 38, fontSize: 13 }}>
            Visit LinkedIn
          </a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 38, fontSize: 13 }}>
            Visit Instagram
          </a>
        </div>
        {!isLiveEmbed && (
          <span className="itf-muted" style={{ fontSize: 11 }}>
            Add NEXT_PUBLIC_SOCIAL_EMBED_URL in Vercel to stream live posts automatically.
          </span>
        )}
      </div>
    </section>
  );
}

