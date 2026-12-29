import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { deleteSocialPost } from "@/lib/store";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can(s.user.roles, "hr", "admin")) {
    return NextResponse.json({ error: "Only HR and Admin can delete social posts." }, { status: 403 });
  }
  const ok = await deleteSocialPost(params.id, s.user.email);
  if (!ok) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

