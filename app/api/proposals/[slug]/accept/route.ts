import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { accept, checkRateLimit, getAcceptance } from "@/lib/store";
import { isProposalExpired, loadProposal } from "@/lib/proposals";
import { GSTIN_RE } from "@/lib/invoice";

const Body = z.object({
  name: z.string().trim().min(2, "Enter your name."),
  designation: z.string().trim().min(2, "Enter your designation."),
  company: z.string().trim().min(2, "Enter your company."),
  gstin: z.string().trim().toUpperCase().regex(GSTIN_RE, "That GSTIN doesn't look right.").optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email."),
  mobile: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."),
  agree: z.literal(true, { errorMap: () => ({ message: "Tick the box to accept the terms." }) }),
  website: z.string().optional() // honeypot
});

/** Public endpoint (client has no login) with rate limiting, honeypot bot check, and expiry enforcement. */
export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const h = headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!checkRateLimit(`accept:${ip}:${params.slug}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a minute and try again." }, { status: 429 });
  }
  const p = await loadProposal(params.slug);
  if (!p) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
  if (isProposalExpired(p)) return NextResponse.json({ error: "This proposal has expired." }, { status: 410 });
  if (await getAcceptance(params.slug)) return NextResponse.json({ error: "This proposal is already accepted." }, { status: 409 });
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  if (parsed.data.website) return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  const { agree: _agree, website: _w, ...d } = parsed.data;
  const a = await accept({ slug: params.slug, ...d, gstin: d.gstin || undefined, at: new Date().toISOString(), ip });
  if (!a) return NextResponse.json({ error: "This proposal is already accepted." }, { status: 409 });
  return NextResponse.json({ ok: true, at: a.at });
}
