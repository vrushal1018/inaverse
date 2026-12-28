import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, getGraphToken } from "@/lib/session";
import { MOCK } from "@/lib/config";

export const dynamic = "force-dynamic";

const SendBody = z.object({ text: z.string().trim().min(1).max(2000) });

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  if (MOCK) {
    return NextResponse.json({
      source: "sample",
      items: [
        { id: "m1", from: "Lipson Paul", mine: false, text: "Please share the updated proposal link when ready.", time: "14:10" },
        { id: "m2", from: s.user.name || "Me", mine: true, text: "Sure, sending it from the portal shortly!", time: "14:12" }
      ]
    });
  }

  const token = await getGraphToken();
  if (!token) return NextResponse.json({ error: "No Graph token." }, { status: 401 });

  const res = await fetch(
    `https://graph.microsoft.com/v1.0/me/chats/${encodeURIComponent(params.id)}/messages?$top=20`,
    { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
  );

  if (!res.ok) {
    return NextResponse.json({ error: `Could not load messages (HTTP ${res.status}).` }, { status: res.status });
  }

  const data = (await res.json()) as {
    value?: {
      id: string;
      messageType: string;
      createdDateTime: string;
      body?: { content?: string };
      from?: { user?: { displayName?: string; id?: string } };
    }[];
  };

  const myName = (s.user.name || "").toLowerCase();
  const items = (data.value ?? [])
    .filter((m) => m.messageType === "message" && stripHtml(m.body?.content ?? ""))
    .map((m) => {
      const sender = m.from?.user?.displayName || "Colleague";
      const mine =
        (s.user.oid && m.from?.user?.id === s.user.oid) ||
        (myName && sender.toLowerCase() === myName);
      return {
        id: m.id,
        from: sender,
        mine: Boolean(mine),
        text: stripHtml(m.body?.content ?? ""),
        time: new Date(m.createdDateTime).toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Kolkata"
        })
      };
    })
    .reverse();

  return NextResponse.json({ source: "graph", items });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = SendBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Type a message first." }, { status: 400 });

  if (MOCK) {
    return NextResponse.json({
      id: `demo-${Date.now()}`,
      from: s.user.name || "Me",
      mine: true,
      text: parsed.data.text,
      time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" })
    }, { status: 201 });
  }

  const token = await getGraphToken();
  if (!token) return NextResponse.json({ error: "No Graph token." }, { status: 401 });

  const res = await fetch(
    `https://graph.microsoft.com/v1.0/me/chats/${encodeURIComponent(params.id)}/messages`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        body: { contentType: "text", content: parsed.data.text }
      })
    }
  );

  if (!res.ok) {
    return NextResponse.json(
      { error: res.status === 403 ? "Grant Chat.ReadWrite consent and set ENABLE_M365_CHAT=true to send messages." : `Send failed (HTTP ${res.status}).` },
      { status: res.status }
    );
  }

  const sent = (await res.json()) as { id: string; createdDateTime?: string };
  return NextResponse.json({
    id: sent.id,
    from: s.user.name || "Me",
    mine: true,
    text: parsed.data.text,
    time: new Date(sent.createdDateTime ?? Date.now()).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata"
    })
  }, { status: 201 });
}

