import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getToday } from "@/lib/graph";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const data = await getToday();
  return NextResponse.json(data);
}

