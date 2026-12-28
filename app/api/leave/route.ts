import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { applyLeave, getPolicyLeaveBalances, listLeaveRequests } from "@/lib/store";
import { validateLeaveRequest, type LeaveCategory } from "@/lib/leave-policy";

const Body = z.object({
  type: z.enum(["PL", "CL", "SL", "EL", "LOP"]),
  category: z.enum(["esic", "non_esic"]).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid start date."),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid end date."),
  days: z.number().positive("Days must be greater than 0.").max(60),
  reason: z.string().trim().max(300).default("")
});

export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const catParam = new URL(req.url).searchParams.get("category");
  const category: LeaveCategory = catParam === "esic" ? "esic" : "non_esic";
  const [balances, requests] = await Promise.all([
    getPolicyLeaveBalances(s.user.email, category),
    listLeaveRequests(s.user.email)
  ]);
  return NextResponse.json({ category, balances, requests });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  if (parsed.data.to < parsed.data.from) {
    return NextResponse.json({ error: "End date cannot be before start date." }, { status: 400 });
  }

  const category: LeaveCategory = parsed.data.category === "esic" ? "esic" : "non_esic";
  const balances = await getPolicyLeaveBalances(s.user.email, category);
  const err = validateLeaveRequest({
    type: parsed.data.type,
    days: parsed.data.days,
    category,
    balances
  });
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  // Store PL under existing DB enum EL to avoid a breaking enum migration.
  const dbType = parsed.data.type === "PL" ? "EL" : parsed.data.type;
  const lr = await applyLeave(s.user.email, s.user.name || s.user.email, {
    type: dbType,
    from: parsed.data.from,
    to: parsed.data.to,
    days: parsed.data.days,
    reason: parsed.data.reason
  });
  return NextResponse.json(lr, { status: 201 });
}
