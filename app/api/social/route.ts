import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { createSocialPost, listSocialPosts } from "@/lib/store";

export const dynamic = "force-dynamic";

const Body = z.object({
  platform: z.enum(["linkedin", "instagram"]),
  title: z.string().trim().min(2, "Enter a short headline.").max(120),
  caption: z.string().trim().min(2, "Enter a short caption.").max(600),
  postUrl: z.string().trim().url("Enter a valid post URL (https://...)."),
  imageUrl: z.string().trim().url("Image URL must start with https://").optional().or(z.literal("")),
  tag: z.string().trim().max(40).optional()
});

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const items = await listSocialPosts();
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
  const item = await createSocialPost({
    platform: parsed.data.platform,
    title: parsed.data.title,
    caption: parsed.data.caption,
    postUrl: parsed.data.postUrl,
    imageUrl: parsed.data.imageUrl || undefined,
    tag: parsed.data.tag || undefined,
    postedBy: s.user.email
  });
  return NextResponse.json(item, { status: 201 });
}

