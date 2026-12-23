import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { togglePunch } from "@/lib/store";

const Body = z.object({ lat: z.number().optional(), lng: z.number().optional() }).optional();

/** Attendance punch with optional GPS coordinates for site staff. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const raw = await req.json().catch(() => undefined);
  const parsed = Body.safeParse(raw);
  const coords = parsed.success ? parsed.data : undefined;
  return NextResponse.json(await togglePunch(s.user.email, undefined, coords));
}
