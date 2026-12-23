import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { createAnnouncement, listAnnouncements } from "@/lib/store";

const Body = z.object({
  tag: z.enum(["NEW", "ACTION", "INFO"]),
  title: z.string().trim().min(3, "Enter a headline.").max(120),
  body: z.string().trim().min(5, "Enter the announcement message.").max(600)
});

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return NextResponse.json(await listAnnouncements());
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can(s.user.roles, "hr", "bizhead", "admin")) {
    return NextResponse.json({ error: "Only HR, Business heads or admins can publish announcements." }, { status: 403 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const item = await createAnnouncement({ ...parsed.data, author: s.user.name || s.user.email });
  return NextResponse.json(item, { status: 201 });
}
