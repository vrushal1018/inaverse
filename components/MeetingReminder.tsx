"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type MeetingItem = {
  id: string;
  time: string;
  subject: string;
  detail: string;
  joinUrl?: string;
  webLink?: string;
  startIso?: string;
  isAllDay?: boolean;
};

const DISMISSED_KEY = "itf_meeting_reminders_dismissed";
const REMIND_BEFORE_MS = 5 * 60 * 1000;

function parseStartMs(m: MeetingItem): number | null {
  if (m.isAllDay) return null;
  if (m.startIso) {
    const t = Date.parse(m.startIso);
    if (!Number.isNaN(t)) return t;
  }
  const match = m.time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const now = new Date();
  const istDate = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const hh = match[1].padStart(2, "0");
  const mm = match[2];
  const t = Date.parse(`${istDate}T${hh}:${mm}:00+05:30`);
  return Number.isNaN(t) ? null : t;
}

function playReminderChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.22;
      gain.gain.setValueAtTime(0.07, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.21);
    });
  } catch {
    // Ignore autoplay restriction before user interaction.
  }
}

export default function MeetingReminder() {
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [active, setActive] = useState<{ meeting: MeetingItem; minsLeft: number } | null>(null);
  const dismissedRef = useRef<Set<string>>(new Set());
  const notifiedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = JSON.parse(window.localStorage.getItem(DISMISSED_KEY) || "[]");
      if (Array.isArray(raw)) dismissedRef.current = new Set(raw);
    } catch {
      // Ignore corrupt storage.
    }
  }, []);

  const fetchToday = useCallback(async () => {
    try {
      const res = await fetch("/api/calendar/today", { cache: "no-store" });
      if (!res.ok) return;
      const d = (await res.json()) as { source?: string; items?: MeetingItem[] };
      if (d.source === "graph" && Array.isArray(d.items)) {
        setMeetings(d.items);
      }
    } catch {
      // Ignore transient network errors.
    }
  }, []);

  useEffect(() => {
    fetchToday();
    const id = setInterval(fetchToday, 60_000);
    return () => clearInterval(id);
  }, [fetchToday]);

  useEffect(() => {
    const check = () => {
      const now = Date.now();
      for (const m of meetings) {
        if (dismissedRef.current.has(m.id)) continue;
        const startMs = parseStartMs(m);
        if (!startMs) continue;
        const msUntil = startMs - now;
        if (msUntil > -60_000 && msUntil <= REMIND_BEFORE_MS) {
          const minsLeft = Math.max(0, Math.ceil(msUntil / 60_000));
          setActive({ meeting: m, minsLeft });
          if (!notifiedRef.current.has(m.id)) {
            notifiedRef.current.add(m.id);
            playReminderChime();
            if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
              try {
                const n = new Notification(
                  minsLeft > 0 ? `Meeting in ${minsLeft} min` : "Meeting starting now",
                  {
                    body: `${m.subject} (${m.time})\n${m.detail}`,
                    icon: "/ina-techfm-logo.png",
                    tag: `itf-meeting-${m.id}`
                  }
                );
                n.onclick = () => {
                  window.focus();
                  n.close();
                  if (m.joinUrl) window.location.href = m.joinUrl;
                };
              } catch {
                // Ignore browser notification errors.
              }
            }
          }
          return;
        }
      }
    };

    check();
    const id = setInterval(check, 15_000);
    return () => clearInterval(id);
  }, [meetings]);

  function dismiss() {
    if (!active) return;
    dismissedRef.current.add(active.meeting.id);
    try {
      window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(Array.from(dismissedRef.current).slice(-50)));
    } catch {
      // Ignore storage errors.
    }
    setActive(null);
  }

  if (!active) return null;

  const { meeting, minsLeft } = active;
  return (
    <aside
      role="alert"
      aria-live="assertive"
      className="itf-no-print"
      style={{
        position: "fixed",
        left: 20,
        bottom: 20,
        zIndex: 55,
        width: "min(360px, calc(100vw - 32px))",
        background: "#fff",
        border: "1px solid var(--itf-line)",
        borderTop: "4px solid var(--itf-alert)",
        boxShadow: "0 18px 44px rgba(11, 42, 74, 0.28)",
        padding: 16,
        display: "flex",
        flexDirection: "column",
        gap: 10
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span className="itf-pill itf-pill--action">
          {minsLeft > 0 ? `STARTS IN ${minsLeft} MIN` : "STARTING NOW"}
        </span>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss meeting reminder"
          style={{ border: 0, background: "transparent", color: "var(--itf-muted)", fontSize: 18, cursor: "pointer", lineHeight: 1 }}
        >
          ×
        </button>
      </div>
      <div>
        <b style={{ fontSize: 15, fontWeight: 600, color: "var(--itf-navy)", display: "block" }}>
          {meeting.subject}
        </b>
        <span className="itf-muted" style={{ fontSize: 12 }}>
          {meeting.time} · {meeting.detail}
        </span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {meeting.joinUrl && (
          <a href={meeting.joinUrl} className="itf-btn" style={{ minHeight: 36, fontSize: 13 }} onClick={dismiss}>
            Join Teams
          </a>
        )}
        <button type="button" className="itf-btn itf-btn--ghost" style={{ minHeight: 36, fontSize: 13 }} onClick={dismiss}>
          Dismiss
        </button>
      </div>
    </aside>
  );
}

