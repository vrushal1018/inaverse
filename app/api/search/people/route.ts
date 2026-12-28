import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { searchPeople } from "@/lib/graph";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (q.length < 1) return NextResponse.json({ items: [] });

  const res = await searchPeople(q);
  return NextResponse.json({ source: res.source, items: res.items.slice(0, 8) });
}

