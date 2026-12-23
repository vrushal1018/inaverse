import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { getInbox, getToday, getTeamsAnnouncements } from "@/lib/graph";
import { getLeaveBalances, listPendingApprovals, listPolicies } from "@/lib/store";
import { can } from "@/lib/roles";

const Body = z.object({ prompt: z.string().trim().min(1).max(500) });

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter a prompt." }, { status: 400 });

  const prompt = parsed.data.prompt;
  const q = prompt.toLowerCase();

  let answer = "";
  let enrichedPrompt = prompt;

  if (/mail|inbox|unread|email|reply|draft/.test(q)) {
    const inbox = await getInbox();
    const top = inbox.items.slice(0, 3);
    const lines = top.map((m) => `• ${m.from} (${m.time}): ${m.subject}`);
    answer = `${inbox.unread} unread in Outlook${inbox.source === "sample" ? " (sample)" : ""}:\n${lines.join("\n")}`;
    enrichedPrompt = `${prompt}\n\nContext from my Outlook inbox:\n${top.map((m) => `- From ${m.from}: ${m.subject} — ${m.preview}`).join("\n")}`;
  } else if (/calendar|meeting|today|call|schedule|agenda/.test(q)) {
    const today = await getToday();
    if (today.items.length === 0) {
      answer = "You have no meetings remaining on your calendar today.";
    } else {
      const lines = today.items.slice(0, 4).map((e) => `• ${e.time} — ${e.subject} (${e.detail})`);
      answer = `Today's schedule (${today.items.length} event${today.items.length === 1 ? "" : "s"}):\n${lines.join("\n")}`;
      enrichedPrompt = `${prompt}\n\nToday's meetings:\n${lines.join("\n")}`;
    }
  } else if (/leave|holiday|carry|balance|cl|sl|el/.test(q)) {
    const bals = getLeaveBalances(s.user.email);
    const summary = bals.map((b) => `${b.type}: ${b.opening - b.taken} left`).join(" · ");
    answer = `Your leave balances: ${summary}. Up to 10 EL carry forward at year-end; plan the rest before 31 Dec.`;
    enrichedPrompt = `${prompt}\n\nPortal leave balances: ${summary}. Policy: Up to 10 EL carry forward at year-end.`;
  } else if (/approval|approve|pending/.test(q)) {
    const pending = can(s.user.roles, "manager", "hr", "finance") ? listPendingApprovals() : [];
    answer =
      pending.length === 0
        ? "No approvals are waiting for you."
        : `${pending.length} approval${pending.length === 1 ? "" : "s"} waiting:\n${pending.slice(0, 3).map((a) => `• ${a.title}`).join("\n")}`;
  } else if (/policy|policies|posh|ehs|ack/.test(q)) {
    const pols = listPolicies(s.user.email);
    const pending = pols.filter((p) => p.mustAck && !p.ackedAt);
    answer =
      pending.length > 0
        ? `${pending.length} mandatory polic${pending.length === 1 ? "y" : "ies"} awaiting acknowledgement: ${pending.map((p) => p.title).join(", ")}.`
        : `All mandatory policies are acknowledged (${pols.length} total in the library).`;
  } else if (/announcement|teams|news/.test(q)) {
    const feed = await getTeamsAnnouncements();
    const top = feed.items.slice(0, 3).map((a) => `• [${a.tag}] ${a.title}`);
    answer = `Latest announcements${feed.channelLabel ? ` (${feed.channelLabel})` : ""}:\n${top.join("\n")}`;
  } else {
    const [inbox, today] = await Promise.all([getInbox(), getToday()]);
    answer = `Live snapshot: ${inbox.unread} unread mail${inbox.unread === 1 ? "" : "s"}, ${today.items.length} meeting${today.items.length === 1 ? "" : "s"} today. Click "Open in M365 Copilot" to continue in Microsoft 365.`;
  }

  return NextResponse.json({ answer, enrichedPrompt });
}

