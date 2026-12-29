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

function cleanTitle(raw: string): string {
  return raw
    .replace(/^.*?\bon\s+(?:Instagram|LinkedIn)\s*:\s*["“]?/i, "")
    .replace(/["”]\s*$/, "")
    .trim();
}

function cleanCaption(raw: string): string {
  return raw
    .replace(/^\d+\s+likes?,\s*\d+\s+comments?\s*[-–]\s*[^:]+:\s*["“]?/i, "")
    .replace(/["”]\s*$/, "")
    .trim();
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
  const [formPlatform, setFormPlatform] = useState<Platform>("linkedin");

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
          platform: formPlatform,
          postUrl: String(f.get("postUrl") ?? "")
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
            flexWrap: "wrap",
            alignItems: "flex-end",
            gap: 10,
            padding: 14,
            background: "var(--itf-ground)",
            border: "1px solid var(--itf-line)",
            borderLeft: "4px solid var(--itf-navy)"
          }}
        >
          <label className="itf-field" style={{ flex: "0 0 150px" }}>Platform
            <select
              className="itf-input"
              name="platform"
              value={formPlatform}
              onChange={(e) => setFormPlatform(e.target.value as Platform)}
              style={{ minHeight: 38 }}
            >
              <option value="linkedin">LinkedIn</option>
              <option value="instagram">Instagram</option>
            </select>
          </label>
          <label className="itf-field" style={{ flex: "1 1 260px" }}>Post link
            <input
              className="itf-input"
              type="url"
              name="postUrl"
              placeholder="Paste LinkedIn or Instagram post link…"
              required
              style={{ minHeight: 38 }}
              onChange={(e) => {
                const v = e.target.value;
                if (/instagram\.com/i.test(v)) setFormPlatform("instagram");
                else if (/linkedin\.com/i.test(v)) setFormPlatform("linkedin");
              }}
            />
          </label>
          <button type="submit" className="itf-btn" style={{ minHeight: 38 }} disabled={busy}>
            {busy ? "Adding…" : "Publish post"}
          </button>
          {err && <p role="alert" style={{ margin: 0, width: "100%", color: "var(--itf-alert)", fontSize: 13 }}>{err}</p>}
        </form>
      )}

      {filtered.length === 0 ? (
        <p className="itf-muted" style={{ margin: 0, padding: 16, textAlign: "center" }}>
          No {filter} posts published yet. {canManage ? "Click + Add post above to publish one." : ""}
        </p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 16
          }}
        >
          {filtered.map((p) => {
            const isLI = p.platform === "linkedin";
            const accent = isLI ? "#0A66C2" : "#DD2A7B";
            const titleText = cleanTitle(p.title);
            const captionText = cleanCaption(p.caption);
            return (
              <article
                key={p.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  background: "#fff",
                  border: "1px solid var(--itf-line)",
                  borderRadius: 6,
                  boxShadow: "0 2px 10px rgba(11, 42, 74, 0.06)",
                  overflow: "hidden"
                }}
              >
                {/* Juicer-style clean visual top */}
                {p.imageUrl && (
                  <a
                    href={p.postUrl}
                    target="_blank"
                    rel="noopener"
                    style={{
                      display: "block",
                      position: "relative",
                      width: "100%",
                      aspectRatio: "4 / 4",
                      background: "var(--itf-ground)",
                      overflow: "hidden"
                    }}
                  >
                    <img
                      src={p.imageUrl}
                      alt={titleText}
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "contain",
                        display: "block",
                        background: "#fff"
                      }}
                    />
                    <span
                      style={{
                        position: "absolute",
                        top: 10,
                        right: 10,
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background: "#fff",
                        boxShadow: "0 2px 8px rgba(11, 42, 74, 0.16)",
                        display: "grid",
                        placeItems: "center"
                      }}
                    >
                      {isLI ? <LinkedInIcon size={16} /> : <InstagramIcon size={16} />}
                    </span>
                  </a>
                )}

                {/* Author row */}
                <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "12px 14px 6px" }}>
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: "50%",
                      background: "var(--itf-tint)",
                      color: "var(--itf-blue-text)",
                      fontSize: 10,
                      fontWeight: 700,
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0
                    }}
                  >
                    ITF
                  </span>
                  <div style={{ flex: 1, minWidth: 0, lineHeight: 1.25 }}>
                    <b style={{ fontSize: 12, fontWeight: 600, color: "var(--itf-navy)", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      Ina TechFM
                    </b>
                    <span className="itf-muted" style={{ fontSize: 11 }}>
                      {isLI ? "LinkedIn" : "@inatechfm"}
                      {p.createdAt ? ` · ${fmtDate(p.createdAt)}` : ""}
                    </span>
                  </div>
                  {!p.imageUrl && (
                    <span style={{ flexShrink: 0 }}>
                      {isLI ? <LinkedInIcon size={16} /> : <InstagramIcon size={16} />}
                    </span>
                  )}
                </div>

                {/* Caption body */}
                <div style={{ display: "flex", flexDirection: "column", gap: 5, padding: "4px 14px 12px", flex: 1 }}>
                  <b style={{ fontWeight: 600, fontSize: 13.5, lineHeight: 1.35, color: "var(--itf-navy)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {titleText}
                  </b>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 12.5,
                      lineHeight: 1.5,
                      color: "var(--itf-body)",
                      display: "-webkit-box",
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden"
                    }}
                  >
                    {captionText}
                  </p>
                </div>

                {/* Clean footer bar */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "9px 14px",
                    borderTop: "1px solid var(--itf-line-2)",
                    background: "#FAFBFD"
                  }}
                >
                  <a
                    href={p.postUrl}
                    target="_blank"
                    rel="noopener"
                    style={{ fontSize: 12, fontWeight: 600, color: accent, textDecoration: "none" }}
                  >
                    View on {isLI ? "LinkedIn" : "Instagram"} →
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
              </article>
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
