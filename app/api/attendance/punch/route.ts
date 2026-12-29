import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { togglePunch } from "@/lib/store";

const Body = z.object({ lat: z.number().optional(), lng: z.number().optional() }).optional();

function coordsFromVercelHeaders(req: Request): { lat: number; lng: number } | undefined {
  const latRaw = req.headers.get("x-vercel-ip-latitude");
  const lngRaw = req.headers.get("x-vercel-ip-longitude");
  if (!latRaw || !lngRaw) return undefined;
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  return { lat, lng };
}

/** Attendance punch with browser GPS first, falling back to Vercel IP geolocation headers. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const raw = await req.json().catch(() => undefined);
  const parsed = Body.safeParse(raw);
  const gpsCoords =
    parsed.success && typeof parsed.data?.lat === "number" && typeof parsed.data?.lng === "number"
      ? { lat: parsed.data.lat, lng: parsed.data.lng }
      : undefined;
  const coords = gpsCoords ?? coordsFromVercelHeaders(req);
  const punch = await togglePunch(s.user.email, undefined, coords);
  return NextResponse.json({
    ...punch,
    locationSource: gpsCoords ? "gps" : coords ? "ip" : "none"
  });
}
