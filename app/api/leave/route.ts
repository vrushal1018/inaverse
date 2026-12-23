import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { applyLeave, getLeaveBalances, listLeaveRequests } from "@/lib/store";

const Body = z.object({
  type: z.enum(["CL", "SL", "EL", "LOP"]),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid start date."),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid end date."),
  days: z.number().positive("Days must be greater than 0.").max(60),
  reason: z.string().trim().max(300).default("")
});

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const [balances, requests] = await Promise.all([
    getLeaveBalances(s.user.email),
    listLeaveRequests(s.user.email)
  ]);
  return NextResponse.json({ balances, requests });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  if (parsed.data.to < parsed.data.from) {
    return NextResponse.json({ error: "End date cannot be before start date." }, { status: 400 });
  }
  const lr = await applyLeave(s.user.email, s.user.name || s.user.email, parsed.data);
  return NextResponse.json(lr, { status: 201 });
}
