import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { createSocialPost, listSocialPosts } from "@/lib/store";

export const dynamic = "force-dynamic";

const Body = z.object({
  platform: z.enum(["linkedin", "instagram", "samachar"]).optional(),
  postUrl: z
    .string()
    .trim()
    .refine(
      (v) => /^https?:\/\//i.test(v) || /^data:application\/pdf;base64,/i.test(v),
      "Paste a valid link (https://...) or upload a PDF file."
    ),
  title: z.string().trim().max(120).optional(),
  caption: z.string().trim().max(600).optional(),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (v) => !v || /^https?:\/\//i.test(v) || /^data:image\/(png|jpe?g|webp);base64,/i.test(v),
      "Image must be a valid URL or PNG/JPG/WebP file."
    )
    .optional(),
  tag: z.string().trim().max(40).optional()
});

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/\s+/g, " ")
    .trim();
}

function metaContent(html: string, key: string): string | undefined {
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`, "i");
  const m1 = html.match(re1);
  if (m1?.[1]) return decodeHtml(m1[1]);
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`, "i");
  const m2 = html.match(re2);
  if (m2?.[1]) return decodeHtml(m2[1]);
  return undefined;
}

async function fetchLinkPreview(url: string): Promise<{ title?: string; caption?: string; imageUrl?: string }> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; InaTechFM-Portal/1.0)",
        Accept: "text/html,application/xhtml+xml"
      },
      redirect: "follow",
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return {};
    const html = (await res.text()).slice(0, 120_000);
    const title = metaContent(html, "og:title") || metaContent(html, "twitter:title");
    const caption = metaContent(html, "og:description") || metaContent(html, "description");
    const rawImg = metaContent(html, "og:image") || metaContent(html, "twitter:image");
    const imageUrl = rawImg && /^https?:\/\//i.test(rawImg) ? rawImg : undefined;
    return {
      title: title ? title.slice(0, 120) : undefined,
      caption: caption ? caption.slice(0, 500) : undefined,
      imageUrl
    };
  } catch {
    return {};
  }
}

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const items = await listSocialPosts(s.user.email);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can(s.user.roles, "hr", "admin")) {
    return NextResponse.json({ error: "Only HR and Admin can add social posts." }, { status: 403 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const detectedPlatform: "linkedin" | "instagram" | "samachar" =
    parsed.data.platform ??
    (/instagram\.com/i.test(parsed.data.postUrl) ? "instagram" : "linkedin");

  const preview =
    detectedPlatform !== "samachar" && (!parsed.data.title || !parsed.data.caption || !parsed.data.imageUrl)
      ? await fetchLinkPreview(parsed.data.postUrl)
      : {};

  const defaultTitle =
    detectedPlatform === "samachar"
      ? "Latest Samachar Edition"
      : detectedPlatform === "instagram"
        ? "Ina TechFM on Instagram"
        : "Ina TechFM on LinkedIn";
  const defaultCaption =
    detectedPlatform === "samachar"
      ? "Company newsletter edition."
      : detectedPlatform === "instagram"
        ? "View this post on Ina TechFM’s Instagram page."
        : "View this update on Ina TechFM’s LinkedIn page.";

  const item = await createSocialPost({
    platform: detectedPlatform,
    title: parsed.data.title || preview.title || defaultTitle,
    caption: parsed.data.caption || preview.caption || defaultCaption,
    postUrl: parsed.data.postUrl,
    imageUrl: parsed.data.imageUrl || preview.imageUrl || undefined,
    tag: parsed.data.tag || undefined,
    postedBy: s.user.email
  });
  return NextResponse.json(item, { status: 201 });
}
