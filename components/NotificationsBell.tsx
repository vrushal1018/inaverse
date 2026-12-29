"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type PortalNotification = {
  id: string;
  kind: "APPROVAL" | "LEAVE" | "POLICY" | "ANNOUNCEMENT" | "HOLIDAY" | "MAIL";
  title: string;
  detail: string;
  time?: string;
  href: string;
  tone: "alert" | "new" | "info";
};

const READ_KEY = "itf_notif_read_ids";
const ALERT_KEY = "itf_notif_desktop_alerts";

export default function NotificationsBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PortalNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [desktopAlerts, setDesktopAlerts] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const seenRef = useRef<Set<string>>(new Set());
  const seededRef = useRef(false);
  const readRef = useRef<Set<string>>(new Set());
  const alertsRef = useRef(false);

  readRef.current = new Set(readIds);
  alertsRef.current = desktopAlerts;

  // Restore read IDs and desktop alert preference.
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedRead = JSON.parse(window.localStorage.getItem(READ_KEY) || "[]");
      if (Array.isArray(savedRead)) setReadIds(savedRead.slice(-200));
    } catch {
      // Ignore corrupt storage.
    }
    const savedAlert = window.localStorage.getItem(ALERT_KEY);
    if (savedAlert === "true" && "Notification" in window && Notification.permission === "granted") {
      setDesktopAlerts(true);
    }
  }, []);

  const persistRead = useCallback((next: string[]) => {
    const trimmed = next.slice(-200);
    setReadIds(trimmed);
    try {
      window.localStorage.setItem(READ_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore storage quota errors.
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const d = (await res.json()) as { items?: PortalNotification[] };
      const list = d.items ?? [];

      if (!seededRef.current) {
        for (const n of list) seenRef.current.add(n.id);
        seededRef.current = true;
      } else {
        const fresh = list.filter((n) => !seenRef.current.has(n.id) && !readRef.current.has(n.id));
        for (const n of list) seenRef.current.add(n.id);
        if (fresh.length > 0 && alertsRef.current && typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          const top = fresh[0];
          try {
            const notif = new Notification(`Ina TechFM · ${top.kind}`, {
              body: `${top.title}\n${top.detail}`,
              icon: "/ina-techfm-logo.png",
              tag: `itf-portal-${top.id}`
            });
            notif.onclick = () => {
              window.focus();
              notif.close();
              router.push(top.href);
            };
          } catch {
            // Ignore browser notification errors.
          }
        }
      }

      setItems(list);
    } catch {
      // Keep last known notifications on transient network errors.
    }
  }, [router]);

  useEffect(() => {
    fetchNotifications();
    const id = setInterval(fetchNotifications, 45000);
    return () => clearInterval(id);
  }, [fetchNotifications]);

  // Close on outside click or Escape key.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unreadItems = items.filter((n) => !readIds.includes(n.id));
  const unreadCount = unreadItems.length;

  function markAllRead() {
    persistRead(Array.from(new Set([...readIds, ...items.map((n) => n.id)])));
  }

  function handleSelect(n: PortalNotification) {
    if (!readIds.includes(n.id)) persistRead([...readIds, n.id]);
    setOpen(false);
    router.push(n.href);
  }

  async function toggleDesktopAlerts() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (desktopAlerts) {
      setDesktopAlerts(false);
      window.localStorage.setItem(ALERT_KEY, "false");
      return;
    }
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (perm === "granted") {
      setDesktopAlerts(true);
      window.localStorage.setItem(ALERT_KEY, "true");
    }
  }

  const pillClass = (tone: PortalNotification["tone"]) =>
    tone === "alert" ? "itf-pill--action" : tone === "new" ? "itf-pill--new" : "itf-pill--info";

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button
        type="button"
        className="itf-header__bell"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#0B2A4A" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {unreadCount > 0 && <span>{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>

      {open && (
        <section
          aria-label="Portal notifications"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            width: "min(380px, calc(100vw - 24px))",
            maxHeight: "min(520px, calc(100vh - 96px))",
            background: "#fff",
            border: "1px solid var(--itf-line)",
            borderTop: "4px solid var(--itf-blue)",
            boxShadow: "0 18px 44px rgba(11, 42, 74, 0.22)",
            display: "flex",
            flexDirection: "column",
            zIndex: 40,
            overflow: "hidden"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "10px 14px", background: "var(--itf-navy)", color: "#fff" }}>
            <b style={{ fontWeight: 600, fontSize: 14 }}>
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
            </b>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={toggleDesktopAlerts}
                style={{ border: 0, background: "transparent", color: desktopAlerts ? "#7CE0C3" : "#B9CBDD", fontSize: 11, cursor: "pointer", padding: 0 }}
              >
                {desktopAlerts ? "Alerts on" : "Alerts off"}
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  style={{ border: 0, background: "transparent", color: "#fff", fontSize: 11, textDecoration: "underline", cursor: "pointer", padding: 0 }}
                >
                  Mark all read
                </button>
              )}
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto" }}>
            {items.length === 0 ? (
              <p className="itf-muted" style={{ margin: 0, padding: 24, textAlign: "center" }}>
                You’re all caught up!
              </p>
            ) : (
              items.map((n) => {
                const isUnread = !readIds.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleSelect(n)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      width: "100%",
                      textAlign: "left",
                      padding: "12px 14px",
                      border: 0,
                      borderBottom: "1px solid var(--itf-line-2)",
                      background: isUnread ? "#F2F8FD" : "#fff",
                      cursor: "pointer",
                      color: "var(--itf-navy)",
                      font: "400 13px Poppins, Arial, sans-serif"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span className={`itf-pill ${pillClass(n.tone)}`} style={{ fontSize: 10 }}>
                        {n.kind}
                      </span>
                      <span className="itf-muted" style={{ fontSize: 11 }}>
                        {n.time ?? ""}
                        {isUnread && (
                          <span
                            aria-label="Unread"
                            style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "var(--itf-alert)", marginLeft: 6 }}
                          />
                        )}
                      </span>
                    </div>
                    <b style={{ fontWeight: isUnread ? 600 : 500, fontSize: 13, lineHeight: 1.35 }}>{n.title}</b>
                    <span className="itf-muted" style={{ fontSize: 12, lineHeight: 1.4 }}>{n.detail}</span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      )}
    </div>
  );
}
