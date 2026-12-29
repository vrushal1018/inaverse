"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type ChatSummary = {
  id: string;
  title: string;
  subtitle: string;
  initials: string;
  webUrl: string;
  lastUpdatedDateTime?: string;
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
  const [unreadIds, setUnreadIds] = useState<string[]>([]);
  const [toast, setToast] = useState<ChatSummary | null>(null);
  const [desktopAlerts, setDesktopAlerts] = useState(false);

  const seenMapRef = useRef<Record<string, string>>({});
  const seededRef = useRef(false);
  const consentBlockedRef = useRef(false);
  const openRef = useRef(open);
  const activeIdRef = useRef<string | null>(null);
  const desktopAlertsRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const baseTitleRef = useRef<string>("");
  const openThreadRef = useRef<(chat: ChatSummary) => void>(() => {});

  openRef.current = open;
  activeIdRef.current = active?.id ?? null;
  desktopAlertsRef.current = desktopAlerts;

  // Restore saved desktop notification preference if browser permission is still granted.
  useEffect(() => {
    if (typeof window === "undefined") return;
    baseTitleRef.current = document.title;
    const saved = window.localStorage.getItem("itf_chat_desktop_alerts");
    if (saved === "true" && "Notification" in window && Notification.permission === "granted") {
      setDesktopAlerts(true);
    }
  }, []);

  // Show unread count in the browser tab title when working in another tab/window.
  useEffect(() => {
    if (typeof document === "undefined" || !baseTitleRef.current) return;
    const count = unreadIds.length;
    document.title = count > 0 ? `(${count}) ${baseTitleRef.current}` : baseTitleRef.current;
  }, [unreadIds.length]);

  const playChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.19);
    } catch {
      // Ignore autoplay restrictions before user interaction.
    }
  }, []);

  const showToast = useCallback(
    (chat: ChatSummary) => {
      setToast(chat);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToast(null), 6000);
      if (desktopAlertsRef.current && typeof window !== "undefined") {
        playChime();
        if ("Notification" in window && Notification.permission === "granted") {
          try {
            const n = new Notification(`Ina TechFM · ${chat.title}`, {
              body: "New Teams message — click to open in the portal.",
              icon: "/ina-techfm-logo.png",
              tag: `itf-teams-${chat.id}`
            });
            n.onclick = () => {
              window.focus();
              n.close();
              openThreadRef.current(chat);
            };
          } catch {
            // Ignore if browser blocks notifications in this context.
          }
        }
      }
    },
    [playChime]
  );

  const fetchChats = useCallback(
    async (showSpinner = false) => {
      if (consentBlockedRef.current) return;
      if (showSpinner) {
        setLoading(true);
        setNote("");
      }
      try {
        const res = await fetch("/api/teams/chats", { cache: "no-store" });
        const d = (await res.json()) as { items?: ChatSummary[]; message?: string; needsConsent?: boolean };
        const items = d.items ?? [];
        if (d.needsConsent) consentBlockedRef.current = true;
        if (d.message && showSpinner) setNote(d.message);

        if (!seededRef.current) {
          for (const c of items) {
            if (c.lastUpdatedDateTime) seenMapRef.current[c.id] = c.lastUpdatedDateTime;
          }
          seededRef.current = items.length > 0 || Boolean(d.needsConsent);
        } else {
          const newlyUnread: ChatSummary[] = [];
          for (const c of items) {
            const ts = c.lastUpdatedDateTime;
            if (!ts) continue;
            const prev = seenMapRef.current[c.id];
            const isViewing = openRef.current && activeIdRef.current === c.id;
            if ((!prev || ts > prev) && !isViewing) {
              seenMapRef.current[c.id] = ts;
              newlyUnread.push(c);
            } else if (isViewing) {
              seenMapRef.current[c.id] = ts;
            }
          }
          if (newlyUnread.length > 0) {
            setUnreadIds((prev) => Array.from(new Set([...prev, ...newlyUnread.map((c) => c.id)])));
            showToast(newlyUnread[0]);
          }
        }

        setChats(items);
      } catch {
        if (showSpinner) setNote("Could not load Teams chats.");
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [showToast]
  );

  // Initial background check + poll every 20s even when tab is hidden/minimized so desktop alerts work outside the portal.
  useEffect(() => {
    fetchChats(false);
    const id = setInterval(() => {
      fetchChats(false);
    }, 20000);
    return () => {
      clearInterval(id);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [fetchChats]);

  // Refresh chat list when drawer opens.
  useEffect(() => {
    if (open) {
      fetchChats(chats.length === 0);
    }
  }, [open, fetchChats, chats.length]);

  const loadMessages = useCallback(async (chatId: string, showSpinner = false) => {
    if (showSpinner) {
      setMessages([]);
      setNote("");
      setLoading(true);
    }
    try {
      const res = await fetch(`/api/teams/chats/${encodeURIComponent(chatId)}/messages`, { cache: "no-store" });
      const d = (await res.json()) as { items?: ChatMessage[]; error?: string };
      if (res.ok) setMessages(d.items ?? []);
      else if (showSpinner) setNote(d.error || "Could not load messages.");
    } catch {
      if (showSpinner) setNote("Network error loading messages.");
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  // Poll the currently open chat thread every 10s so replies appear live.
  useEffect(() => {
    if (!open || !active) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") loadMessages(active.id, false);
    }, 10000);
    return () => clearInterval(id);
  }, [open, active, loadMessages]);

  async function openThread(chat: ChatSummary) {
    setOpen(true);
    setActive(chat);
    setToast(null);
    setUnreadIds((prev) => prev.filter((id) => id !== chat.id));
    if (chat.lastUpdatedDateTime) seenMapRef.current[chat.id] = chat.lastUpdatedDateTime;
    await loadMessages(chat.id, true);
  }
  openThreadRef.current = openThread;

  async function toggleDesktopAlerts() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNote("Browser notifications are not supported in this browser.");
      return;
    }
    if (desktopAlerts) {
      setDesktopAlerts(false);
      window.localStorage.setItem("itf_chat_desktop_alerts", "false");
      return;
    }
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (perm === "granted") {
      setDesktopAlerts(true);
      window.localStorage.setItem("itf_chat_desktop_alerts", "true");
      setNote("");
      try {
        new Notification("Ina TechFM · Alerts enabled", {
          body: "You will now receive portal Teams chat alerts even when in another tab.",
          icon: "/ina-techfm-logo.png",
          tag: "itf-teams-enabled"
        });
      } catch {
        // Ignore if blocked.
      }
    } else {
      setNote("Allow notifications in your browser to receive portal chat alerts outside the portal.");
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

  const unreadCount = unreadIds.length;

  return (
    <div className="itf-no-print" style={{ position: "fixed", right: 20, bottom: 20, zIndex: 50 }}>
      {toast && !open && (
        <button
          type="button"
          onClick={() => openThread(toast)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            width: "min(300px, calc(100vw - 32px))",
            marginBottom: 10,
            padding: "10px 12px",
            background: "var(--itf-navy)",
            color: "#fff",
            border: "1px solid var(--itf-navy)",
            borderLeft: "4px solid #5059C9",
            boxShadow: "0 12px 28px rgba(11, 42, 74, 0.28)",
            cursor: "pointer",
            textAlign: "left",
            font: "400 12px Poppins, Arial, sans-serif"
          }}
        >
          <span className="itf-avatar" style={{ width: 30, height: 30, fontSize: 11, background: "#5059C9", color: "#fff" }}>
            {toast.initials}
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <b style={{ display: "block", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {toast.title}
            </b>
            <span style={{ opacity: 0.85 }}>New Teams message · Open</span>
          </span>
        </button>
      )}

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
              <button
                type="button"
                onClick={toggleDesktopAlerts}
                title={desktopAlerts ? "Portal browser alerts ON (click to mute)" : "Enable portal browser alerts"}
                aria-label={desktopAlerts ? "Disable portal browser alerts" : "Enable portal browser alerts"}
                style={{
                  border: 0,
                  background: "transparent",
                  color: desktopAlerts ? "#7CE0C3" : "#B9CBDD",
                  fontSize: 13,
                  cursor: "pointer",
                  padding: "0 2px"
                }}
              >
                {desktopAlerts ? "Alerts on" : "Alerts off"}
              </button>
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

            {!active && !loading && chats.map((c) => {
              const isUnread = unreadIds.includes(c.id);
              return (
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
                    border: `1px solid ${isUnread ? "#5059C9" : "var(--itf-line)"}`,
                    background: isUnread ? "#F2F3FC" : "#fff",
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
                  {isUnread && (
                    <span
                      aria-label="Unread message"
                      style={{ width: 9, height: 9, borderRadius: "50%", background: "var(--itf-alert)", flexShrink: 0 }}
                    />
                  )}
                </button>
              );
            })}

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
          onClick={() => { setOpen((v) => !v); setToast(null); }}
          aria-label={open ? "Close Teams Chat" : unreadCount > 0 ? `Open Teams Chat (${unreadCount} unread)` : "Open Teams Chat"}
          title="Microsoft Teams Chat"
          style={{
            position: "relative",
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
          {unreadCount > 0 && !open && (
            <span
              style={{
                position: "absolute",
                top: -2,
                right: -2,
                minWidth: 20,
                height: 20,
                padding: "0 5px",
                borderRadius: 10,
                background: "var(--itf-alert)",
                color: "#fff",
                fontSize: 11,
                fontWeight: 600,
                display: "grid",
                placeItems: "center",
                border: "2px solid #fff"
              }}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

