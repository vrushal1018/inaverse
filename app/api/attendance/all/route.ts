import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { istDay, listAttendanceForDay } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can(s.user.roles, "hr", "admin")) {
    return NextResponse.json({ error: "HR and Admin access only." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const raw = searchParams.get("day") ?? "";
  const day = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : istDay();
  const rows = await listAttendanceForDay(day);
  return NextResponse.json({ day, rows });
}

