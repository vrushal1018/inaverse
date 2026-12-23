import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { createInvoiceDraft } from "@/lib/store";
import { GSTIN_RE } from "@/lib/invoice";

const Body = z.object({
  type: z.enum(["PROFORMA", "TAX"]),
  brandLine: z.enum(["ITF", "ISW"]),
  client: z.string().trim().min(2),
  clientGstin: z.string().trim().toUpperCase().regex(GSTIN_RE).optional().or(z.literal("")),
  placeOfSupply: z.string().regex(/^\d{2}$/),
  lines: z.array(z.object({ description: z.string().min(2), sac: z.string().optional(), amount: z.number().positive() })).min(1)
});

/** Creates a draft and reserves the next number, then sends it to Finance.
 *  Restricted to finance, bizhead, manager, and admin roles. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!can(s.user.roles, "finance", "bizhead", "manager", "admin")) {
    return NextResponse.json({ error: "You don't have permission to create invoices." }, { status: 403 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const inv = await createInvoiceDraft(parsed.data.type, s.user.email, parsed.data);
  return NextResponse.json(inv, { status: 201 });
}
