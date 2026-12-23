import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { fyLabel } from "@/lib/invoice";
import { listStoredProposals, saveProposal } from "@/lib/store";
import type { ItfProposal } from "@/lib/proposals";

const Line = z.object({
  role: z.string().trim().min(2),
  shift: z.string().trim().min(1),
  headcount: z.number().int().positive(),
  rate: z.number().positive()
});

const Body = z.object({
  template: z.enum(["ITF", "ISW"]),
  client: z.string().trim().min(2, "Enter the client name."),
  site: z.string().trim().min(2, "Enter the site and city."),
  validDays: z.number().int().min(7).max(90).default(30),
  lines: z.array(Line).min(1).optional()
});

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const { template, client, site, validDays, lines } = parsed.data;
  const slug = `${template.toLowerCase()}-${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const seq = (await listStoredProposals()).length + 2;
  const number = `ITF/PR/${fyLabel()}/${String(seq).padStart(4, "0")}`;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const proposal: ItfProposal = {
    slug,
    template,
    number,
    date: today,
    validDays,
    client,
    title: template === "ISW" ? ["Interior works", "proposal."] : ["Technical facility", "management."],
    site,
    photos: [
      { src: "", caption: "Site walk-through photo 1" },
      { src: "", caption: "Site walk-through photo 2" }
    ],
    visitNote: `Prepared by ${s.user.name || s.user.email} on ${today}.`,
    scope:
      template === "ISW"
        ? [
            { title: "Design & 2D/3D", text: "Space planning, 2D working drawings and 3D views for client sign-off." },
            { title: "Execution & PMC", text: "Turnkey interior fit-out, site supervision and quality checks." }
          ]
        : [
            { title: "Shift coverage", text: "Engineers and technicians on site, with relievers." },
            { title: "Planned maintenance", text: "PPM calendar for HVAC, electrical, plumbing and fire systems." },
            { title: "Breakdowns", text: "Prompt response and escalation to regional engineers." },
            { title: "Reports", text: "Daily logs and monthly summary with energy, tickets and PPM status." }
          ],
    lines: lines ?? [
      { role: template === "ISW" ? "Turnkey interior works" : "Facility supervisor", shift: template === "ISW" ? "Lump sum" : "General", headcount: 1, rate: template === "ISW" ? 500000 : 38000 }
    ],
    gstPct: 18,
    quoteNote: "Rates exclude GST at 18%. Issued by Ina TechFM Global Solution Pvt. Ltd.",
    terms: [
      `This proposal is valid for ${validDays} days from its date.`,
      "Invoices are raised by Ina TechFM Global Solution Pvt. Ltd. and paid within 15 days.",
      "GST and any statutory levy are charged as applicable."
    ]
  };

  await saveProposal(proposal);
  return NextResponse.json({ slug, number, href: `/p/${slug}` }, { status: 201 });
}
