import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { generateDailyReport, istDay } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Vercel Cron (40 12 * * * UTC = 6:10 PM IST daily). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }
  const report = await generateDailyReport(istDay(), "system:cron-1810");
  return NextResponse.json({ ok: true, day: report.day, summary: report.summary });
}

/** Manual generation/refresh by manager, HR, Business head, or admin. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can(s.user.roles, "manager", "hr", "bizhead", "admin")) {
    return NextResponse.json({ error: "Only managers, HR, or admins can generate daily reports." }, { status: 403 });
  }
  const body = (await req.json().catch(() => ({}))) as { day?: string };
  const day = body.day && /^\d{4}-\d{2}-\d{2}$/.test(body.day) ? body.day : istDay();
  const report = await generateDailyReport(day, s.user.email);
  return NextResponse.json(report);
}

