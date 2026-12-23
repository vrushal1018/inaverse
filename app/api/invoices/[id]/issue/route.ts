import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { issueInvoice } from "@/lib/store";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can(s.user.roles, "finance", "admin")) {
    return NextResponse.json({ error: "Only Finance can issue invoices." }, { status: 403 });
  }
  const inv = await issueInvoice(params.id, s.user.email);
  if (!inv) return NextResponse.json({ error: "Invoice not found or already issued." }, { status: 409 });
  return NextResponse.json(inv);
}
