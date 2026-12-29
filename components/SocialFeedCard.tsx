"use client";
import { useEffect, useState } from "react";
import { PhaseTag, SampleTag } from "./Brand";

type Platform = "linkedin" | "instagram";
type ViewFilter = "all" | Platform;

type SocialPost = {
  id: string;
  platform: Platform;
  date: string;
  title: string;
  text: string;
  image?: string;
  tag?: string;
  likes: string;
  href: string;
};

const LINKEDIN_URL = process.env.NEXT_PUBLIC_LINKEDIN_URL || "https://www.linkedin.com/company/ina-techfm/";
const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/inatechfm/";

const SAMPLE_POSTS: Record<Platform, SocialPost[]> = {
  linkedin: [
    {
      id: "li-1",
      platform: "linkedin",
      date: "2 days ago",
      title: "Keeping critical facilities running 24×7",
      text: "Our MEP & HVAC engineering teams across Mumbai, Thane, and Pune completed preventive audits ahead of the new year.",
      tag: "Engineering",
      likes: "48 reactions",
      href: LINKEDIN_URL
    },
    {
      id: "li-2",
      platform: "linkedin",
      date: "1 week ago",
      title: "Ina SpaceWorks delivers new corporate floor",
      text: "Turnkey interior fit-out completed on schedule — combining ergonomic design with smart building automation.",
      tag: "Ina SpaceWorks",
      likes: "63 reactions",
      href: LINKEDIN_URL
    },
    {
      id: "li-3",
      platform: "linkedin",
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
      platform: "instagram",
      date: "3 days ago",
      title: "Inside our Thane office",
      text: "People behind the systems — morning huddle with our technical FM squad before heading to client sites.",
      tag: "#LifeAtIna",
      likes: "112 likes",
      href: INSTAGRAM_URL
    },
    {
      id: "ig-2",
      platform: "instagram",
      date: "1 week ago",
      title: "Before & after · Workspace refresh",
      text: "A quick look at the latest interior transformation crafted by Ina SpaceWorks.",
      tag: "#InaSpaceWorks",
      likes: "145 likes",
      href: INSTAGRAM_URL
    },
    {
      id: "ig-3",
      platform: "instagram",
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
  const [liveItems, setLiveItems] = useState<SocialPost[]>([]);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/social")
      .then((r) => r.json())
      .then((d: { source?: string; items?: SocialPost[] }) => {
        if (!active) return;
        if (d.source === "juicer" && Array.isArray(d.items) && d.items.length > 0) {
          setLiveItems(d.items);
          setIsLive(true);
        }
      })
      .catch(() => {
        // Keep curated fallback cards silently if the feed endpoint fails.
      });
    return () => {
      active = false;
    };
  }, []);

  const liveLI = liveItems.filter((p) => p.platform === "linkedin").slice(0, 3);
  const liveIG = liveItems.filter((p) => p.platform === "instagram").slice(0, 3);

  const postsFor = (platform: Platform): SocialPost[] => {
    if (!isLive) return SAMPLE_POSTS[platform];
    return platform === "linkedin" ? liveLI : liveIG;
  };

  const showLinkedIn = filter === "all" || filter === "linkedin";
  const showInstagram = filter === "all" || filter === "instagram";

  const renderPostGrid = (platform: Platform) => {
    const posts = postsFor(platform);
    const isLI = platform === "linkedin";
    const accent = isLI ? "#0A66C2" : "#DD2A7B";
    const pageUrl = isLI ? LINKEDIN_URL : INSTAGRAM_URL;

    if (posts.length === 0) {
      return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 14, background: "var(--itf-ground)", border: "1px dashed var(--itf-line)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--itf-muted)" }}>
            {isLI ? <LinkedInIcon size={15} /> : <InstagramIcon size={15} />}
            No live {isLI ? "LinkedIn" : "Instagram"} posts connected in Juicer yet.
          </span>
          <a href={pageUrl} target="_blank" rel="noopener" style={{ fontSize: 12, fontWeight: 600, color: "var(--itf-blue-text)", whiteSpace: "nowrap" }}>
            Open page →
          </a>
        </div>
      );
    }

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
                background: "var(--itf-ground)",
                border: "1px solid var(--itf-line)",
                borderTop: `2px solid ${accent}`,
                textDecoration: "none",
                color: "var(--itf-navy)",
                overflow: "hidden"
              }}
            >
              {p.image && (
                <img
                  src={p.image}
                  alt={p.title}
                  loading="lazy"
                  style={{ width: "100%", height: 150, objectFit: "cover", display: "block", background: "#DCE8F2" }}
                />
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: 7, padding: 14, flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600, color: accent }}>
                    {isLI ? <LinkedInIcon size={13} /> : <InstagramIcon size={13} />}
                    {p.tag || (isLI ? "LinkedIn" : "Instagram")}
                  </span>
                  {p.date && <span className="itf-muted" style={{ fontSize: 11 }}>{p.date}</span>}
                </div>
                <b style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.35 }}>{p.title}</b>
                {p.text && <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--itf-body)", flex: 1 }}>{p.text}</span>}
                <span className="itf-muted" style={{ fontSize: 11, paddingTop: 6, borderTop: "1px solid var(--itf-line-2)" }}>
                  {p.likes} · Open post →
                </span>
              </div>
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
            <SampleTag show={!isLive} />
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

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {showLinkedIn && renderPostGrid("linkedin")}
        {showInstagram && renderPostGrid("instagram")}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", paddingTop: 4 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener" className="itf-btn" style={{ minHeight: 38, fontSize: 13 }}>
            Visit LinkedIn
          </a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 38, fontSize: 13 }}>
            Visit Instagram
          </a>
        </div>
        {isLive && (
          <span className="itf-muted" style={{ fontSize: 11 }}>
            Live feed · ad-free · refreshes automatically
          </span>
        )}
      </div>
    </section>
  );
}
