import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { requestTeamWorkspace } from "@/lib/store";

const Body = z.object({
  kind: z.enum(["team", "workspace"]),
  dept: z.string().trim().min(2, "Enter a department code, e.g. ISW or EHS.").max(20),
  city: z.string().trim().min(2, "Enter a city or site.").max(40),
  purpose: z.string().trim().min(3, "Enter the purpose.").max(80)
});

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const created = await requestTeamWorkspace(s.user.email, s.user.name || s.user.email, parsed.data);
  return NextResponse.json(created, { status: 201 });
}
