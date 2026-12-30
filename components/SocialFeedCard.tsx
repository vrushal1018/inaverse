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
  const [imageData, setImageData] = useState<string>("");

  function handleImageFile(file?: File) {
    if (!file) {
      setImageData("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setImageData(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  }

  useEffect(() => {
    fetch("/api/social", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { items?: SocialPost[] }) => {
        const items = Array.isArray(d.items) ? d.items : [];
        setPosts(items.filter((x) => x.platform === "linkedin" || x.platform === "instagram"));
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
          postUrl: String(f.get("postUrl") ?? ""),
          imageUrl: imageData || undefined
        })
      });
      const d = (await res.json()) as SocialPost & { error?: string };
      if (res.ok) {
        setPosts((prev) => [d, ...prev]);
        setOk("Post published to the portal!");
        form.reset();
        setImageData("");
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
          <label className="itf-field" style={{ flex: "1 1 240px" }}>Post link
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
          <label className="itf-field" style={{ flex: "0 1 200px" }}>Poster image (optional)
            <input
              className="itf-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              style={{ minHeight: 38, padding: "6px 8px", fontSize: 12 }}
              onChange={(e) => handleImageFile(e.target.files?.[0])}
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
        <div className="itf-social-grid">
          {filtered.map((p) => {
            const isLI = p.platform === "linkedin";
            const titleText = cleanTitle(p.title);
            const captionText = cleanCaption(p.caption);
            return (
              <div key={p.id} className="itf-social-wrap" style={{ position: "relative" }}>
                {canManage && hasLivePosts && (
                  <button
                    type="button"
                    className="itf-social-del"
                    aria-label={`Delete ${titleText}`}
                    title="Delete post"
                    onClick={() => removePost(p.id)}
                  >
                    ×
                  </button>
                )}
                <a href={p.postUrl} target="_blank" rel="noopener" className="itf-social-tile">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={titleText} loading="lazy" />
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        padding: 18,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        background: "var(--itf-ground)",
                        color: "var(--itf-navy)"
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: "var(--itf-blue-text)" }}>
                          {isLI ? "LinkedIn" : "@inatechfm"}
                        </span>
                        {isLI ? <LinkedInIcon size={16} /> : <InstagramIcon size={16} />}
                      </div>
                      <b style={{ fontSize: 15, lineHeight: 1.35, fontWeight: 600 }}>{titleText}</b>
                      <span style={{ fontSize: 12, color: "var(--itf-muted)" }}>{fmtDate(p.createdAt)}</span>
                    </div>
                  )}

                  {/* Hover overlay matching Juicer visual gallery */}
                  <div className="itf-social-overlay">
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                        <img
                          src="/ina-techfm-logo.png"
                          alt=""
                          style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "contain", background: "#fff", padding: 2, flexShrink: 0 }}
                        />
                        <div style={{ lineHeight: 1.2, minWidth: 0 }}>
                          <b style={{ display: "block", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {isLI ? "Ina TechFM" : "inatechfm"}
                          </b>
                          <span style={{ fontSize: 10.5, opacity: 0.85 }}>{fmtDate(p.createdAt)}</span>
                        </div>
                      </div>
                      <span style={{ flexShrink: 0 }}>
                        {isLI ? <LinkedInIcon size={16} /> : <InstagramIcon size={16} />}
                      </span>
                    </div>

                    <p
                      style={{
                        margin: 0,
                        fontSize: 12.5,
                        lineHeight: 1.45,
                        display: "-webkit-box",
                        WebkitLineClamp: 5,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden"
                      }}
                    >
                      {captionText || titleText}
                    </p>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>
                      {isLI ? "Open & react on LinkedIn →" : "Open & like on Instagram →"}
                    </span>
                  </div>
                </a>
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
