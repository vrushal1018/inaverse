import { NextResponse } from "next/server";

export const revalidate = 600;

export type SocialPost = {
  id: string;
  platform: "linkedin" | "instagram";
  date: string;
  title: string;
  text: string;
  image?: string;
  likes: string;
  href: string;
};

type JuicerItem = {
  id?: string | number;
  external_created_at?: string;
  full_url?: string;
  image?: string;
  poster_name?: string;
  unformatted_message?: string;
  message?: string;
  like_count?: number;
  source?: { source?: string; term?: string };
  ad?: boolean;
};

function extractJuicerSlug(raw: string): string | null {
  const s = raw.trim();
  const m1 = s.match(/juicer\.io\/embed\/([^/?#]+)/i);
  if (m1) return m1[1];
  const m2 = s.match(/juicer\.io\/api\/feeds\/([^/?#]+)/i);
  if (m2) return m2[1];
  return null;
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function formatRelativeDate(iso?: string): string {
  if (!iso) return "";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffDays = Math.floor((Date.now() - ts) / 86_400_000);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 30) return `${diffDays} days ago`;
  return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export async function GET() {
  const rawUrl = process.env.SOCIAL_EMBED_URL || process.env.NEXT_PUBLIC_SOCIAL_EMBED_URL || "";
  const slug = extractJuicerSlug(rawUrl);

  if (!slug) {
    return NextResponse.json({ source: "sample", items: [] });
  }

  try {
    const res = await fetch(`https://www.juicer.io/api/feeds/${encodeURIComponent(slug)}?per=18`, {
      next: { revalidate: 600 },
      headers: { Accept: "application/json", "User-Agent": "InaTechFM-Portal/1.0" },
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) {
      return NextResponse.json({ source: "sample", items: [] });
    }

    const data = (await res.json()) as { posts?: { items?: JuicerItem[] } };
    const rawItems = data.posts?.items ?? [];

    const items: SocialPost[] = [];
    for (const item of rawItems) {
      // Drop Juicer promotional/ad entries completely.
      if (item.ad) continue;
      const srcName = (item.source?.source ?? "").toLowerCase();
      const href = item.full_url ?? "";
      if (!href || /juicer\.io/i.test(href)) continue;

      let platform: "linkedin" | "instagram" | null = null;
      if (srcName.includes("instagram") || /instagram\.com/i.test(href)) platform = "instagram";
      else if (srcName.includes("linkedin") || /linkedin\.com/i.test(href)) platform = "linkedin";
      if (!platform) continue;

      const text = stripHtml(item.unformatted_message || item.message || "");
      if (/powered by juicer/i.test(text)) continue;

      const words = text.split(" ").filter(Boolean);
      const title =
        words.length > 0
          ? words.slice(0, 7).join(" ") + (words.length > 7 ? "…" : "")
          : platform === "instagram"
            ? "Instagram post"
            : "LinkedIn update";

      const likeCount = typeof item.like_count === "number" ? item.like_count : 0;
      items.push({
        id: String(item.id ?? `${platform}-${items.length}`),
        platform,
        date: formatRelativeDate(item.external_created_at),
        title,
        text: text.length > 140 ? `${text.slice(0, 140).trim()}…` : text,
        image: item.image && /^https?:\/\//i.test(item.image) ? item.image : undefined,
        likes: likeCount > 0 ? `${likeCount} ${platform === "instagram" ? "likes" : "reactions"}` : platform === "instagram" ? "Instagram" : "LinkedIn",
        href
      });
    }

    return NextResponse.json({
      source: items.length > 0 ? "juicer" : "sample",
      items
    });
  } catch {
    return NextResponse.json({ source: "sample", items: [] });
  }
}

