import { promises as fs } from "fs";
import path from "path";
import { getStoredProposal } from "./store";

export type ItfProposal = {
  slug: string;
  template: "ITF" | "ISW";
  number: string;
  date: string;
  validDays: number;
  client: string;
  title: [string, string];
  site: string;
  photos: { src: string; caption: string }[];
  visitNote: string;
  scope: { title: string; text: string }[];
  lines: { role: string; shift: string; headcount: number; rate: number }[];
  gstPct: number;
  quoteNote: string;
  terms: string[];
};

/** Returns true if today (Asia/Kolkata) is past date + validDays. */
export function isProposalExpired(p: Pick<ItfProposal, "date" | "validDays">, now = new Date()): boolean {
  const base = new Date(`${p.date}T23:59:59+05:30`);
  if (Number.isNaN(base.getTime())) return false;
  base.setDate(base.getDate() + p.validDays);
  return now.getTime() > base.getTime();
}

/** PHASE 2: read from the database instead of data/proposals/*.json. Slugs must be unguessable. */
export async function loadProposal(slug: string): Promise<ItfProposal | null> {
  if (!/^[a-z0-9-]{8,64}$/.test(slug)) return null;
  const stored = await getStoredProposal(slug);
  if (stored) return stored;
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "data", "proposals", `${slug}.json`), "utf8");
    return JSON.parse(raw) as ItfProposal;
  } catch {
    return null;
  }
}
