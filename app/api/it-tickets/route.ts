import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { createItTicket, listItTickets } from "@/lib/store";

export const dynamic = "force-dynamic";

const Body = z.object({
  category: z.enum([
    "Laptop / Hardware",
    "Outlook / M365",
    "Network / Wi-Fi",
    "Software / Access",
    "Printer / Peripheral",
    "Portal Issue",
    "Other"
  ]),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]).default("Medium"),
  subject: z.string().trim().min(3, "Enter a short subject (at least 3 characters).").max(120),
  description: z.string().trim().min(5, "Describe the issue briefly.").max(2000),
  location: z.string().trim().max(120).optional()
});

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const isAdmin = can(s.user.roles, "admin");
  const items = await listItTickets(s.user.email, isAdmin);
  return NextResponse.json({ items, isAdmin });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const ticket = await createItTicket({
    ...parsed.data,
    requesterEmail: s.user.email,
    requesterName: s.user.name || s.user.email
  });
  return NextResponse.json(ticket, { status: 201 });
}

