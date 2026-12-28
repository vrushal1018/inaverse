"use client";
import { useEffect, useState } from "react";

type ChatSummary = {
  id: string;
  title: string;
  subtitle: string;
  initials: string;
  webUrl: string;
};

type ChatMessage = {
  id: string;
  from: string;
  mine: boolean;
  text: string;
  time: string;
};

export default function TeamsChatWidget() {
  const [open, setOpen] = useState(false);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [active, setActive] = useState<ChatSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open || chats.length > 0) return;
    setLoading(true);
    setNote("");
    fetch("/api/teams/chats")
      .then((r) => r.json())
      .then((d: { items?: ChatSummary[]; message?: string }) => {
        setChats(d.items ?? []);
        if (d.message) setNote(d.message);
      })
      .catch(() => setNote("Could not load Teams chats."))
      .finally(() => setLoading(false));
  }, [open, chats.length]);

  async function openThread(chat: ChatSummary) {
    setActive(chat);
    setMessages([]);
    setNote("");
    setLoading(true);
    try {
      const res = await fetch(`/api/teams/chats/${encodeURIComponent(chat.id)}/messages`);
      const d = (await res.json()) as { items?: ChatMessage[]; error?: string };
      if (res.ok) setMessages(d.items ?? []);
      else setNote(d.error || "Could not load messages.");
    } catch {
      setNote("Network error loading messages.");
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !draft.trim()) return;
    const text = draft.trim();
    setSending(true);
    setNote("");
    try {
      const res = await fetch(`/api/teams/chats/${encodeURIComponent(active.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      const d = (await res.json()) as ChatMessage & { error?: string };
      if (res.ok) {
        setMessages((prev) => [...prev, d]);
        setDraft("");
      } else {
        setNote(d.error || "Could not send message.");
      }
    } catch {
      setNote("Network error sending message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="itf-no-print" style={{ position: "fixed", right: 20, bottom: 20, zIndex: 50 }}>
      {open && (
        <section
          aria-label="Microsoft Teams Chat"
          style={{
            width: "min(360px, calc(100vw - 32px))",
            height: 460,
            marginBottom: 12,
            background: "#fff",
            border: "1px solid var(--itf-line)",
            borderTop: "4px solid #5059C9",
            boxShadow: "0 18px 44px rgba(11, 42, 74, 0.22)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: "var(--itf-navy)", color: "#fff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              {active && (
                <button
                  type="button"
                  onClick={() => { setActive(null); setNote(""); }}
                  aria-label="Back to chats"
                  style={{ border: 0, background: "transparent", color: "#fff", fontSize: 16, cursor: "pointer", padding: "0 4px" }}
                >
                  ←
                </button>
              )}
              <b style={{ fontWeight: 600, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {active ? active.title : "Teams Chat"}
              </b>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {active && (
                <a href={active.webUrl} target="_blank" rel="noopener" style={{ color: "#B9CBDD", fontSize: 11, textDecoration: "none" }}>
                  Pop out
                </a>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Teams Chat"
                style={{ border: 0, background: "transparent", color: "#fff", fontSize: 18, cursor: "pointer", lineHeight: 1 }}
              >
                ×
              </button>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 8, background: "var(--itf-ground)" }}>
            {note && (
              <div style={{ padding: 10, background: "#FCEBE4", color: "#9A3E1C", fontSize: 12, lineHeight: 1.45 }}>
                {note}
              </div>
            )}
            {loading && <div className="itf-muted" style={{ textAlign: "center", padding: 16 }}>Loading…</div>}

            {!active && !loading && chats.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => openThread(c)}
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  textAlign: "left",
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid var(--itf-line)",
                  background: "#fff",
                  color: "var(--itf-navy)",
                  cursor: "pointer",
                  font: "400 13px Poppins, Arial, sans-serif"
                }}
              >
                <span className="itf-avatar" style={{ width: 34, height: 34, fontSize: 12, background: "#5059C9", color: "#fff" }}>
                  {c.initials}
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ fontWeight: 600, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.title}</b>
                  <span className="itf-muted" style={{ fontSize: 12 }}>{c.subtitle}</span>
                </span>
              </button>
            ))}

            {!active && !loading && chats.length === 0 && !note && (
              <p className="itf-muted" style={{ margin: 0, textAlign: "center", padding: 16 }}>No recent Teams chats found.</p>
            )}

            {active && !loading && messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.mine ? "flex-end" : "flex-start",
                  maxWidth: "82%",
                  background: m.mine ? "var(--itf-blue-text)" : "#fff",
                  color: m.mine ? "#fff" : "var(--itf-navy)",
                  border: m.mine ? "none" : "1px solid var(--itf-line)",
                  padding: "8px 10px",
                  fontSize: 13,
                  lineHeight: 1.45
                }}
              >
                {!m.mine && <div style={{ fontSize: 11, fontWeight: 600, color: "#5059C9", marginBottom: 2 }}>{m.from}</div>}
                <div>{m.text}</div>
                <div style={{ fontSize: 10, opacity: 0.75, textAlign: "right", marginTop: 2 }}>{m.time}</div>
              </div>
            ))}
          </div>

          {active && (
            <form onSubmit={sendMessage} style={{ display: "flex", gap: 6, padding: 10, borderTop: "1px solid var(--itf-line)", background: "#fff" }}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a Teams message…"
                aria-label="Message"
                className="itf-input"
                style={{ minHeight: 38, fontSize: 13 }}
              />
              <button type="submit" className="itf-btn" style={{ minHeight: 38, padding: "0 14px", background: "#5059C9", borderColor: "#5059C9" }} disabled={sending}>
                {sending ? "…" : "Send"}
              </button>
            </form>
          )}
        </section>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close Teams Chat" : "Open Teams Chat"}
          title="Microsoft Teams Chat"
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            border: "none",
            background: "#5059C9",
            color: "#fff",
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
            boxShadow: "0 8px 24px rgba(11, 42, 74, 0.28)"
          }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z" fill="#fff" />
            <circle cx="9" cy="10.5" r="1.2" fill="#5059C9" />
            <circle cx="12.5" cy="10.5" r="1.2" fill="#5059C9" />
            <circle cx="16" cy="10.5" r="1.2" fill="#5059C9" />
          </svg>
        </button>
      </div>
    </div>
  );
}

