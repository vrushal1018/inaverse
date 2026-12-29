"use client";
import { useEffect, useState } from "react";
import { PhaseTag, SampleTag } from "./Brand";

type Platform = "linkedin" | "instagram";
type ViewFilter = "all" | Platform;

type SocialPost = {
  id: string;
  platform: Platform;
  title: string;
  caption: string;
  postUrl: string;
  imageUrl?: string;
  tag?: string;
  postedBy?: string;
  createdAt?: string;
};

const LINKEDIN_URL = process.env.NEXT_PUBLIC_LINKEDIN_URL || "https://www.linkedin.com/company/ina-techfm/";
const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/inatechfm/";

const SAMPLE_POSTS: SocialPost[] = [
  {
    id: "sample-li-1",
    platform: "linkedin",
    title: "Keeping critical facilities running 24×7",
    caption: "Our MEP & HVAC engineering teams across Mumbai, Thane, and Pune completed preventive audits.",
    postUrl: LINKEDIN_URL,
    tag: "Engineering"
  },
  {
    id: "sample-li-2",
    platform: "linkedin",
    title: "Ina SpaceWorks delivers new corporate floor",
    caption: "Turnkey interior fit-out completed on schedule with smart building automation.",
    postUrl: LINKEDIN_URL,
    tag: "Ina SpaceWorks"
  },
  {
    id: "sample-ig-1",
    platform: "instagram",
    title: "Inside our Thane office",
    caption: "Morning huddle with our technical FM squad before heading to client sites.",
    postUrl: INSTAGRAM_URL,
    tag: "#LifeAtIna"
  },
  {
    id: "sample-ig-2",
    platform: "instagram",
    title: "Before & after · Workspace refresh",
    caption: "Latest interior transformation crafted by Ina SpaceWorks.",
    postUrl: INSTAGRAM_URL,
    tag: "#InaSpaceWorks"
  }
];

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

function fmtDate(iso?: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function SocialFeedCard({ canManage = false }: { canManage?: boolean }) {
  const [filter, setFilter] = useState<ViewFilter>("all");
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    fetch("/api/social", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { items?: SocialPost[] }) => {
        setPosts(Array.isArray(d.items) ? d.items : []);
      })
      .catch(() => setPosts([]))
      .finally(() => setLoaded(true));
  }, []);

  const hasLivePosts = posts.length > 0;
  const visiblePool = hasLivePosts ? posts : SAMPLE_POSTS;
  const filtered = filter === "all" ? visiblePool : visiblePool.filter((p) => p.platform === filter);

  async function addPost(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setErr("");
    setOk("");
    try {
      const f = new FormData(form);
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: String(f.get("platform") ?? "linkedin"),
          title: String(f.get("title") ?? ""),
          caption: String(f.get("caption") ?? ""),
          postUrl: String(f.get("postUrl") ?? ""),
          imageUrl: String(f.get("imageUrl") ?? ""),
          tag: String(f.get("tag") ?? "")
        })
      });
      const d = (await res.json()) as SocialPost & { error?: string };
      if (res.ok) {
        setPosts((prev) => [d, ...prev]);
        setOk("Post published to the portal!");
        form.reset();
        setShowForm(false);
      } else {
        setErr(d.error ?? "Could not add post.");
      }
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removePost(id: string) {
    const res = await fetch(`/api/social/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <section className="itf-card" aria-label="Ina TechFM LinkedIn and Instagram posts" style={{ borderTop: "3px solid var(--itf-blue)" }}>
      <div className="itf-card-head" style={{ gap: 12 }}>
        <div>
          <p className="itf-eyebrow">Social media · ad-free</p>
          <h2 className="itf-card-title">
            Ina TechFM <b>LinkedIn &amp; Instagram</b>
            <PhaseTag n={2} />
            <SampleTag show={loaded && !hasLivePosts} />
          </h2>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className={`itf-btn ${filter === "all" ? "" : "itf-btn--ghost"}`}
            style={{ minHeight: 34, padding: "0 12px", fontSize: 13 }}
            onClick={() => setFilter("all")}
          >
            All
          </button>
          <button
            type="button"
            className={`itf-btn ${filter === "linkedin" ? "" : "itf-btn--ghost"}`}
            style={{ minHeight: 34, padding: "0 12px", fontSize: 13, gap: 6 }}
            onClick={() => setFilter("linkedin")}
          >
            <LinkedInIcon size={14} /> LinkedIn
          </button>
          <button
            type="button"
            className={`itf-btn ${filter === "instagram" ? "" : "itf-btn--ghost"}`}
            style={{ minHeight: 34, padding: "0 12px", fontSize: 13, gap: 6 }}
            onClick={() => setFilter("instagram")}
          >
            <InstagramIcon size={14} /> Instagram
          </button>
          {canManage && (
            <button
              type="button"
              className="itf-btn"
              style={{ minHeight: 34, padding: "0 12px", fontSize: 13, background: "var(--itf-navy)", borderColor: "var(--itf-navy)" }}
              onClick={() => { setShowForm((v) => !v); setErr(""); setOk(""); }}
            >
              {showForm ? "Cancel" : "+ Add post"}
            </button>
          )}
        </div>
      </div>

      {ok && <p role="status" style={{ margin: 0, color: "var(--itf-blue-text)", fontSize: 13 }}>{ok}</p>}

      {showForm && canManage && (
        <form
          onSubmit={addPost}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            padding: 14,
            background: "var(--itf-ground)",
            border: "1px solid var(--itf-line)",
            borderLeft: "4px solid var(--itf-navy)"
          }}
        >
          <div className="itf-grid-auto" style={{ ["--min" as string]: "180px", gap: 10 }}>
            <label className="itf-field">Platform
              <select className="itf-input" name="platform" defaultValue="linkedin" style={{ minHeight: 38 }}>
                <option value="linkedin">LinkedIn</option>
                <option value="instagram">Instagram</option>
              </select>
            </label>
            <label className="itf-field">Tag (optional)
              <input className="itf-input" name="tag" placeholder="e.g. #LifeAtIna, Engineering" style={{ minHeight: 38 }} />
            </label>
          </div>
          <label className="itf-field">Headline
            <input className="itf-input" name="title" placeholder="Short title for the card" required minLength={2} maxLength={120} style={{ minHeight: 38 }} />
          </label>
          <label className="itf-field">Caption
            <textarea className="itf-input" name="caption" rows={2} placeholder="Paste the post caption or summary" required minLength={2} maxLength={600} style={{ paddingTop: 8, paddingBottom: 8 }} />
          </label>
          <div className="itf-grid-auto" style={{ ["--min" as string]: "220px", gap: 10 }}>
            <label className="itf-field">Post link (LinkedIn / Instagram URL)
              <input className="itf-input" type="url" name="postUrl" placeholder="https://www.linkedin.com/posts/..." required style={{ minHeight: 38 }} />
            </label>
            <label className="itf-field">Image URL (optional)
              <input className="itf-input" type="url" name="imageUrl" placeholder="https://..." style={{ minHeight: 38 }} />
            </label>
          </div>
          {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 13 }}>{err}</p>}
          <div>
            <button type="submit" className="itf-btn" style={{ minHeight: 38 }} disabled={busy}>
              {busy ? "Publishing…" : "Publish post"}
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <p className="itf-muted" style={{ margin: 0, padding: 16, textAlign: "center" }}>
          No {filter} posts published yet. {canManage ? "Click + Add post above to publish one." : ""}
        </p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          {filtered.map((p) => {
            const isLI = p.platform === "linkedin";
            const accent = isLI ? "#0A66C2" : "#DD2A7B";
            return (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  background: "var(--itf-ground)",
                  border: "1px solid var(--itf-line)",
                  borderTop: `3px solid ${accent}`,
                  overflow: "hidden"
                }}
              >
                {p.imageUrl && (
                  <a href={p.postUrl} target="_blank" rel="noopener">
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      loading="lazy"
                      style={{ width: "100%", height: 155, objectFit: "cover", display: "block", background: "#DCE8F2" }}
                    />
                  </a>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 7, padding: 14, flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600, color: accent }}>
                      {isLI ? <LinkedInIcon size={13} /> : <InstagramIcon size={13} />}
                      {p.tag || (isLI ? "LinkedIn" : "Instagram")}
                    </span>
                    <span className="itf-muted" style={{ fontSize: 11 }}>{fmtDate(p.createdAt)}</span>
                  </div>
                  <b style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.35, color: "var(--itf-navy)" }}>{p.title}</b>
                  <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--itf-body)", flex: 1 }}>{p.caption}</span>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 6, borderTop: "1px solid var(--itf-line-2)" }}>
                    <a href={p.postUrl} target="_blank" rel="noopener" style={{ fontSize: 12, fontWeight: 500, color: "var(--itf-blue-text)" }}>
                      Open post →
                    </a>
                    {canManage && hasLivePosts && (
                      <button
                        type="button"
                        onClick={() => removePost(p.id)}
                        style={{ border: 0, background: "transparent", color: "var(--itf-alert)", fontSize: 11, cursor: "pointer", padding: 0 }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", paddingTop: 4 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener" className="itf-btn" style={{ minHeight: 36, fontSize: 13 }}>
            Visit LinkedIn
          </a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 36, fontSize: 13 }}>
            Visit Instagram
          </a>
        </div>
        <span className="itf-muted" style={{ fontSize: 11 }}>
          Zero ads · managed in portal
        </span>
      </div>
    </section>
  );
}
