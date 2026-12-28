"use client";
import { useState } from "react";

const t = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "");

function tryCoords(): Promise<{ lat: number; lng: number } | undefined> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(undefined),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 }
    );
  });
}

/** Attendance punch with optional GPS for site staff. */
export default function PunchButton({ initial }: { initial: { in?: string; out?: string } }) {
  const [p, setP] = useState(initial);
  const [busy, setBusy] = useState(false);
  const inNow = !!p.in && !p.out;
  return (
    <button
      type="button"
      className="itf-btn"
      style={{ background: inNow ? "var(--itf-navy)" : "var(--itf-blue-text)", borderColor: inNow ? "var(--itf-navy)" : "var(--itf-blue-text)" }}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const coords = await tryCoords();
        const r = await fetch("/api/attendance/punch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(coords ?? {})
        });
        if (r.ok) setP(await r.json());
        setBusy(false);
      }}
    >
      {inNow ? `Punch out · in since ${t(p.in)}` : p.out ? `Punch in again · out at ${t(p.out)}` : "Punch in"}
    </button>
  );
}
