import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { addSocialComment } from "@/lib/store";

const Body = z.object({
  text: z.string().trim().min(1, "Write a comment first.").max(500)
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const comment = await addSocialComment(
    params.id,
    s.user.email,
    s.user.name || s.user.email.split("@")[0],
    parsed.data.text
  );
  if (!comment) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  return NextResponse.json(comment, { status: 201 });
}

