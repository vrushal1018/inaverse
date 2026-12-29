import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { updateItTicket } from "@/lib/store";

const Body = z.object({
  status: z.enum(["open", "in_progress", "resolved", "closed"]),
  resolutionNote: z.string().trim().max(500).optional()
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can(s.user.roles, "admin")) {
    return NextResponse.json({ error: "Only IT / Portal Admins can update ticket status." }, { status: 403 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const updated = await updateItTicket(params.id, parsed.data.status, s.user.email, parsed.data.resolutionNote);
  if (!updated) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  return NextResponse.json(updated);
}

