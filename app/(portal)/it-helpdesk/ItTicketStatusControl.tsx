"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ItTicketStatus } from "@/lib/store";

export default function ItTicketStatusControl({
  id,
  status: initialStatus,
  note: initialNote
}: {
  id: string;
  status: ItTicketStatus;
  note?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<ItTicketStatus>(initialStatus);
  const [note, setNote] = useState(initialNote ?? "");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const res = await fetch(`/api/it-tickets/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, resolutionNote: note })
      });
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      <select
        className="itf-input"
        aria-label="Ticket status"
        value={status}
        onChange={(e) => setStatus(e.target.value as ItTicketStatus)}
        style={{ width: "auto", minHeight: 34, fontSize: 12, padding: "0 8px" }}
      >
        <option value="open">Open</option>
        <option value="in_progress">In progress</option>
        <option value="resolved">Resolved</option>
        <option value="closed">Closed</option>
      </select>
      <input
        className="itf-input"
        aria-label="Resolution note"
        placeholder="Resolution note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        style={{ width: 150, minHeight: 34, fontSize: 12 }}
      />
      <button type="button" className="itf-btn" style={{ minHeight: 34, padding: "0 10px", fontSize: 12 }} onClick={save} disabled={busy}>
        {busy ? "…" : "Save"}
      </button>
    </div>
  );
}

