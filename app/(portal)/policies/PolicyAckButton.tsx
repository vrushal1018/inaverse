"use client";
import { useState } from "react";

export default function PolicyAckButton({ id, initialAckedAt }: { id: string; initialAckedAt?: string }) {
  const [ackedAt, setAckedAt] = useState(initialAckedAt);
  const [busy, setBusy] = useState(false);

  if (ackedAt) {
    return (
      <span className="itf-pill itf-pill--new">
        Acknowledged · {new Date(ackedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}
      </span>
    );
  }

  return (
    <button
      type="button"
      className="itf-btn"
      style={{ minHeight: 40 }}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await fetch(`/api/policies/${id}/ack`, { method: "POST" });
        if (r.ok) {
          const d = await r.json();
          setAckedAt(d.ackedAt);
        }
        setBusy(false);
      }}
    >
      {busy ? "Saving…" : "I have read this"}
    </button>
  );
}
