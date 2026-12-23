import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { ackPolicy } from "@/lib/store";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const acked = await ackPolicy(s.user.email, params.id);
  if (!acked) return NextResponse.json({ error: "Policy not found." }, { status: 404 });
  return NextResponse.json(acked);
}
