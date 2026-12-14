"use client";
import { useState } from "react";
import type { Approval } from "@/lib/store";
import { PhaseTag } from "./Brand";

export default function Approvals({ initial }: { initial: Approval[] }) {
  const [items, setItems] = useState(initial);
  const [err, setErr] = useState("");
  async function decide(id: string, decision: "approved" | "declined") {
    setErr("");
    const r = await fetch(`/api/approvals/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision }) });
    if (r.ok) setItems((xs) => xs.filter((x) => x.id !== id));
    else setErr((await r.json()).error ?? "Could not save that decision.");
  }
  return (
    <section className="itf-card" aria-label="Approvals" style={{ borderTop: "3px solid var(--itf-alert)" }}>
      <div className="itf-card-head">
        <div><p className="itf-eyebrow">Needs you</p><h2 className="itf-card-title"><b>Approvals</b> · {items.length} waiting<PhaseTag n={2} /></h2></div>
        <span className="itf-muted">Also sent to Teams and Outlook</span>
      </div>
      {items.map((a) => (
        <div key={a.id} className="itf-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
          <span className="itf-avatar">{a.initials}</span>
          <div style={{ flex: "1 1 220px" }}><b style={{ fontWeight: 600 }}>{a.title}</b><div className="itf-muted">{a.detail}</div></div>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className="itf-btn" style={{ minHeight: 40 }} onClick={() => decide(a.id, "approved")}>Approve</button>
            <button type="button" className="itf-btn itf-btn--ghost" style={{ minHeight: 40 }} onClick={() => decide(a.id, "declined")}>Decline</button>
          </div>
        </div>
      ))}
      {items.length === 0 && (
        <p style={{ margin: 0, padding: 12, background: "var(--itf-tint)", fontSize: 14 }}><b style={{ fontWeight: 600 }}>All clear.</b> Decisions are logged and the applicants are told on Teams.</p>
      )}
      {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 13 }}>{err}</p>}
    </section>
  );
}
