import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { decideApproval } from "@/lib/store";

const Body = z.object({ decision: z.enum(["approved", "declined"]), note: z.string().max(500).optional() });

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  // Role check on the server, not just a hidden button. PHASE 2: also check the approver is the applicant's manager.
  if (!can(s.user.roles, "manager", "hr", "finance")) return NextResponse.json({ error: "You can't approve this." }, { status: 403 });
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: "Choose approve or decline." }, { status: 400 });
  const a = await decideApproval(params.id, body.data.decision, s.user.email);
  if (!a) return NextResponse.json({ error: "This request was already decided." }, { status: 409 });
  // PHASE 2: notify the applicant on Teams (Graph chatMessage or activity feed) and by email.
  return NextResponse.json(a);
}
