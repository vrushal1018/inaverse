import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { revokeDocumentShare } from "@/lib/store";

export async function POST(_req: Request, { params }: { params: { token: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const isAdmin = can(s.user.roles, "admin");
  const updated = await revokeDocumentShare(params.token, s.user.email, isAdmin);
  if (!updated) return NextResponse.json({ error: "Share not found or not permitted." }, { status: 404 });
  return NextResponse.json({ ok: true, revokedAt: updated.revokedAt });
}

