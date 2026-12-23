import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { getInbox, getToday, getTeamsAnnouncements } from "@/lib/graph";
import { getLeaveBalances, listPendingApprovals, listPolicies } from "@/lib/store";
import { can } from "@/lib/roles";

const Body = z.object({ prompt: z.string().trim().min(1).max(500) });

function istTomorrowLabel() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  });
}

async function askLlm(systemContext: string, prompt: string): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemContext }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: 450, temperature: 0.4 }
          })
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return text;
      }
    } catch {
      /* fall through to OpenAI or built-in handler */
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          messages: [
            { role: "system", content: systemContext },
            { role: "user", content: prompt }
          ],
          max_tokens: 450,
          temperature: 0.4
        })
      });
      if (res.ok) {
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) return text;
      }
    } catch {
      /* fall through to built-in handler */
    }
  }

  return null;
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter a prompt." }, { status: 400 });

  const prompt = parsed.data.prompt;
  const q = prompt.toLowerCase();
  const userName = s.user.name || s.user.email;

  const [inbox, today, feed, balances, pendingApprovals, policies] = await Promise.all([
    getInbox(),
    getToday(),
    getTeamsAnnouncements(),
    getLeaveBalances(s.user.email),
    can(s.user.roles, "manager", "hr", "finance") ? listPendingApprovals() : Promise.resolve([]),
    listPolicies(s.user.email)
  ]);

  const balanceLine = balances.map((b) => `${b.type}: ${b.opening - b.taken} left`).join(" · ");
  const tomorrow = istTomorrowLabel();

  const systemContext = [
    `You are the Ina TechFM & Ina SpaceWorks employee portal assistant.`,
    `Signed-in user: ${userName} (${s.user.email}). Roles: ${s.user.roles.join(", ")}.`,
    `Today (IST): ${new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}. Tomorrow: ${tomorrow}.`,
    `Leave balances: ${balanceLine}. Policy: up to 10 EL carry forward at year-end.`,
    `Outlook Inbox (${inbox.unread} unread): ${inbox.items.slice(0, 4).map((m) => `[${m.from}: "${m.subject}" - ${m.preview}]`).join("; ")}`,
    `Today's Calendar: ${today.items.length ? today.items.map((e) => `${e.time} ${e.subject} (${e.detail})`).join("; ") : "No meetings today."}`,
    `Teams Announcements: ${feed.items.slice(0, 3).map((a) => `[${a.tag}] ${a.title} ${a.body}`).join("; ")}`,
    `Pending Approvals (${pendingApprovals.length}): ${pendingApprovals.slice(0, 3).map((a) => a.title).join("; ") || "None"}`,
    `Mandatory Policies pending ack: ${policies.filter((p) => p.mustAck && !p.ackedAt).map((p) => p.title).join(", ") || "None"}.`,
    `Be concise, practical, and accurate. Only state facts from the context above.`
  ].join("\n");

  const aiAnswer = await askLlm(systemContext, prompt);
  if (aiAnswer) {
    return NextResponse.json({ answer: aiAnswer, enrichedPrompt: `${prompt}\n\n---\n${aiAnswer}`, mode: "ai" });
  }

  // Built-in smart fallback (when GEMINI_API_KEY / OPENAI_API_KEY is not set)
  let answer = "";
  let enrichedPrompt = prompt;

  if (/leave|casual|sick|earned|absent|day off|half day/.test(q)) {
    const isTomorrow = /tom+or+ow/.test(q);
    const isToday = /\btoday\b/.test(q);
    const todayLabel = new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata"
    });
    const when = isTomorrow ? tomorrow : isToday ? todayLabel : "the requested date";

    const isSick = /\b(sick|sl|unwell|fever|ill|medical|doctor|health)\b/.test(q);
    const isEarned = /\b(earned|el|annual|vacation)\b/.test(q);
    const isHalf = /half[\s-]?day/.test(q);

    const leaveLabel = isSick ? "Sick Leave" : isEarned ? "Earned Leave" : isHalf ? "Half-Day Leave" : "Casual Leave";
    const reasonText = isSick
      ? "as I am unwell and unable to attend work"
      : isEarned
        ? "for planned personal commitments"
        : "due to personal work";

    if (/mail|email|write|draft|apply|request|letter|message/.test(q)) {
      answer =
        `Subject: ${leaveLabel} Request — ${when}\n\n` +
        `Hi Manager,\n` +
        `I would like to request ${leaveLabel.toLowerCase()} for ${when} ${reasonText}. I will ensure my pending tasks are covered and stay reachable for urgent items.\n\n` +
        `Current balance: ${balanceLine}.\n` +
        `Regards,\n${userName}\n\n` +
        `(You can also submit this directly in the portal under "Apply leave".)`;
      enrichedPrompt = answer;
    } else {
      answer = `Your leave balances: ${balanceLine}. Up to 10 EL carry forward at year-end; plan the rest before 31 Dec.`;
      enrichedPrompt = `${prompt}\n\nPortal leave balances: ${balanceLine}.`;
    }
  } else if (/reply|draft|write/.test(q) && /mail|email/.test(q) || /reply to/.test(q)) {
    const target = inbox.items.find((m) => q.includes(m.from.toLowerCase().split(" ")[0])) ?? inbox.items[0];
    if (target) {
      answer =
        `Subject: Re: ${target.subject}\n\n` +
        `Hi ${target.from.split(" ")[0]},\n` +
        `Thanks for your email regarding "${target.subject}". I have reviewed this and will follow up with the details shortly.\n\n` +
        `Regards,\n${userName}`;
      enrichedPrompt = `${prompt}\n\nReplying to ${target.from} ("${target.subject}"): ${target.preview}`;
    } else {
      answer = "No recent emails found in your inbox to draft a reply.";
    }
  } else if (/mail|inbox|unread|email/.test(q)) {
    const top = inbox.items.slice(0, 3);
    const lines = top.map((m) => `• ${m.from} (${m.time}): ${m.subject}`);
    answer = `${inbox.unread} unread in Outlook${inbox.source === "sample" ? " (sample)" : ""}:\n${lines.join("\n")}`;
    enrichedPrompt = `${prompt}\n\nContext from my Outlook inbox:\n${top.map((m) => `- From ${m.from}: ${m.subject} — ${m.preview}`).join("\n")}`;
  } else if (/calendar|meeting|today|call|schedule|agenda/.test(q)) {
    if (today.items.length === 0) {
      answer = "You have no meetings remaining on your calendar today.";
    } else {
      const lines = today.items.slice(0, 4).map((e) => `• ${e.time} — ${e.subject} (${e.detail})`);
      answer = `Today's schedule (${today.items.length} event${today.items.length === 1 ? "" : "s"}):\n${lines.join("\n")}`;
      enrichedPrompt = `${prompt}\n\nToday's meetings:\n${lines.join("\n")}`;
    }
  } else if (/approval|approve|pending/.test(q)) {
    answer =
      pendingApprovals.length === 0
        ? "No approvals are waiting for you."
        : `${pendingApprovals.length} approval${pendingApprovals.length === 1 ? "" : "s"} waiting:\n${pendingApprovals.slice(0, 3).map((a) => `• ${a.title}`).join("\n")}`;
  } else if (/policy|policies|posh|ehs|ack/.test(q)) {
    const pending = policies.filter((p) => p.mustAck && !p.ackedAt);
    answer =
      pending.length > 0
        ? `${pending.length} mandatory polic${pending.length === 1 ? "y" : "ies"} awaiting acknowledgement: ${pending.map((p) => p.title).join(", ")}.`
        : `All mandatory policies are acknowledged (${policies.length} total in the library).`;
  } else if (/announcement|teams|news/.test(q)) {
    const top = feed.items.slice(0, 3).map((a) => `• [${a.tag}] ${a.title}`);
    answer = `Latest announcements${feed.channelLabel ? ` (${feed.channelLabel})` : ""}:\n${top.join("\n")}`;
  } else {
    answer =
      `Live snapshot: ${inbox.unread} unread mail${inbox.unread === 1 ? "" : "s"}, ${today.items.length} meeting${today.items.length === 1 ? "" : "s"} today, ${balanceLine}.\n` +
      `Prompt + live M365/portal context copied—click "Open M365 Copilot →" and paste (Ctrl+V).`;
    enrichedPrompt =
      `${prompt}\n\n` +
      `Context from Ina TechFM Portal (${userName}):\n` +
      `- Leave balance: ${balanceLine}\n` +
      `- Unread mail (${inbox.unread}): ${inbox.items.slice(0, 3).map((m) => `${m.from} ("${m.subject}")`).join("; ") || "None"}\n` +
      `- Today's meetings: ${today.items.slice(0, 4).map((e) => `${e.time} ${e.subject}`).join("; ") || "None"}\n` +
      `- Announcements: ${feed.items.slice(0, 2).map((a) => a.title).join("; ") || "None"}\n` +
      `- Pending approvals: ${pendingApprovals.length}`;
  }

  return NextResponse.json({ answer, enrichedPrompt, mode: "builtin" });
}
