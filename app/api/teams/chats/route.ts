import { NextResponse } from "next/server";
import { getSession, getGraphToken } from "@/lib/session";
import { MOCK } from "@/lib/config";

export const dynamic = "force-dynamic";

type GraphChat = {
  id: string;
  topic: string | null;
  chatType: string;
  webUrl?: string;
  lastUpdatedDateTime?: string;
  members?: { displayName?: string | null; email?: string | null }[];
};

const initialsOf = (s: string) =>
  s.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "TC";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  if (MOCK) {
    return NextResponse.json({
      source: "sample",
      needsConsent: false,
      items: [
        {
          id: "demo-1",
          title: "Lipson Paul",
          subtitle: "One-on-one · Demo",
          initials: "LP",
          webUrl: "https://teams.microsoft.com/",
          lastUpdatedDateTime: "2026-12-28T08:42:00Z"
        },
        {
          id: "demo-2",
          title: "ISW · Projects",
          subtitle: "Group chat · Demo",
          initials: "IS",
          webUrl: "https://teams.microsoft.com/",
          lastUpdatedDateTime: "2026-12-28T07:30:00Z"
        }
      ]
    });
  }

  const token = await getGraphToken();
  if (!token) {
    return NextResponse.json({ source: "sample", needsConsent: true, message: "Sign out and sign back in to connect Teams Chat.", items: [] });
  }

  const res = await fetch("https://graph.microsoft.com/v1.0/me/chats?$expand=members&$top=15", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store"
  });

  if (!res.ok) {
    return NextResponse.json({
      source: "sample",
      needsConsent: res.status === 403,
      message:
        res.status === 403
          ? "Teams Chat needs Chat.ReadWrite consent in Entra ID and ENABLE_M365_CHAT=true in Vercel."
          : `Could not load Teams chats (HTTP ${res.status}).`,
      items: []
    });
  }

  const data = (await res.json()) as { value?: GraphChat[] };
  const myEmail = s.user.email.toLowerCase();
  const items = (data.value ?? []).map((c) => {
    const others = (c.members ?? [])
      .filter((m) => (m.email ?? "").toLowerCase() !== myEmail && m.displayName)
      .map((m) => m.displayName!);
    const title = c.topic?.trim() || others.slice(0, 2).join(", ") || "Teams chat";
    const subtitle = c.chatType === "oneOnOne" ? "Direct chat" : c.chatType === "meeting" ? "Meeting chat" : "Group chat";
    return {
      id: c.id,
      title,
      subtitle,
      initials: initialsOf(title),
      webUrl: c.webUrl || "https://teams.microsoft.com/",
      lastUpdatedDateTime: c.lastUpdatedDateTime || ""
    };
  });

  return NextResponse.json({ source: "graph", needsConsent: false, items });
}

