"use client";
import { useState } from "react";
import type { ExcelShareContent } from "@/lib/document-brand";
import { inr } from "@/lib/format";

export default function ExcelShareViewer({ content }: { content: ExcelShareContent }) {
  const sheets = content.sheets && content.sheets.length > 0 ? content.sheets : [{ name: "Sheet 1", rows: [] }];
  const [activeIdx, setActiveIdx] = useState(0);
  const sheet = sheets[Math.min(activeIdx, sheets.length - 1)];
  const gstPct = Number(content.gstPct ?? 18);

  const subtotal = sheet.rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.rate) || 0), 0);
  const gstAmt = Math.round((subtotal * gstPct) / 100);
  const grandTotal = subtotal + gstAmt;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {sheets.length > 1 && (
        <div role="tablist" aria-label="Worksheets" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {sheets.map((s, idx) => (
            <button
              key={`${s.name}-${idx}`}
              type="button"
              role="tab"
              aria-selected={idx === activeIdx}
              onClick={() => setActiveIdx(idx)}
              style={{
                minHeight: 38,
                padding: "0 16px",
                border: idx === activeIdx ? "1.5px solid var(--itf-navy)" : "1px solid var(--itf-line)",
                background: idx === activeIdx ? "var(--itf-navy)" : "#fff",
                color: idx === activeIdx ? "#fff" : "var(--itf-navy)",
                font: "600 13px Poppins, Arial, sans-serif",
                cursor: "pointer"
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="itf-scroll-x" style={{ background: "#fff", border: "1px solid var(--itf-line)", maxHeight: 560, overflowY: "auto" }}>
        <table className="itf-prop__table" style={{ minWidth: 620 }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", width: 44 }}>#</th>
              <th style={{ textAlign: "left" }}>Item / Role</th>
              <th style={{ textAlign: "left" }}>Unit / Shift</th>
              <th className="itf-num">Qty</th>
              <th className="itf-num">Rate (₹)</th>
              <th className="itf-num">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {sheet.rows.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "var(--itf-muted)", padding: 24 }}>
                  This worksheet is empty.
                </td>
              </tr>
            ) : (
              sheet.rows.map((r, i) => (
                <tr key={i}>
                  <td style={{ color: "var(--itf-muted)" }}>{i + 1}</td>
                  <td><b style={{ fontWeight: 500 }}>{r.item || "—"}</b></td>
                  <td>{r.unit || "—"}</td>
                  <td className="itf-num">{inr(Number(r.qty) || 0)}</td>
                  <td className="itf-num">{inr(Number(r.rate) || 0)}</td>
                  <td className="itf-num" style={{ fontWeight: 600 }}>
                    {inr((Number(r.qty) || 0) * (Number(r.rate) || 0))}
                  </td>
                </tr>
              ))
            )}
            <tr>
              <td colSpan={5} style={{ textAlign: "right", fontWeight: 600 }}>Subtotal</td>
              <td className="itf-num" style={{ fontWeight: 600 }}>₹{inr(subtotal)}</td>
            </tr>
            <tr>
              <td colSpan={5} style={{ textAlign: "right" }}>GST ({gstPct}%)</td>
              <td className="itf-num">₹{inr(gstAmt)}</td>
            </tr>
            <tr style={{ background: "var(--itf-tint)" }}>
              <td colSpan={5} style={{ textAlign: "right", fontWeight: 700 }}>Grand Total</td>
              <td className="itf-num" style={{ fontWeight: 700, fontSize: 16 }}>₹{inr(grandTotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

