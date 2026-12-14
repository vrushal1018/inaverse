"use client";
import { useState } from "react";
import type { InvoiceDraft } from "@/lib/store";

export default function FinanceQueue({ initial, canIssue }: { initial: InvoiceDraft[]; canIssue: boolean }) {
  const [items, setItems] = useState(initial);
  const [err, setErr] = useState("");

  async function issue(id: string) {
    setErr("");
    const r = await fetch(`/api/invoices/${id}/issue`, { method: "POST" });
    if (r.ok) {
      const updated = await r.json();
      setItems((xs) => xs.map((x) => (x.id === id ? updated : x)));
    } else {
      setErr((await r.json()).error ?? "Could not issue invoice.");
    }
  }

  return (
    <section className="itf-card" aria-label="Finance invoice queue">
      <div className="itf-card-head">
        <h2 className="itf-card-title">Finance <b>queue</b> ({items.length})</h2>
        <span className="itf-muted">Reserved numbers are never reused</span>
      </div>
      {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 13 }}>{err}</p>}
      {items.length === 0 ? (
        <p className="itf-muted" style={{ margin: 0 }}>No invoice drafts yet. Create one above to reserve a number.</p>
      ) : (
        <div className="itf-scroll-x">
          <table className="itf-table">
            <thead><tr><th>Number</th><th>Type</th><th>Client</th><th>Created by</th><th>Status</th><th /></tr></thead>
            <tbody>
              {items.map((inv) => {
                const payload = inv.payload as { client?: string } | undefined;
                return (
                  <tr key={inv.id}>
                    <td><b style={{ fontWeight: 600 }}>{inv.number}</b></td>
                    <td>{inv.type}</td>
                    <td>{payload?.client ?? "—"}</td>
                    <td className="itf-muted">{inv.createdBy}</td>
                    <td>
                      <span className={`itf-pill ${inv.status === "issued" ? "itf-pill--new" : "itf-pill--info"}`}>
                        {inv.status === "issued" ? "Issued" : "Finance check"}
                      </span>
                    </td>
                    <td className="itf-num">
                      {inv.status !== "issued" && canIssue && (
                        <button type="button" className="itf-btn" style={{ minHeight: 36 }} onClick={() => issue(inv.id)}>
                          Mark issued
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
