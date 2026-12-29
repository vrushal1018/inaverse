import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { toggleSocialLike } from "@/lib/store";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const result = await toggleSocialLike(params.id, s.user.email);
  if (!result) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  return NextResponse.json(result);
}

