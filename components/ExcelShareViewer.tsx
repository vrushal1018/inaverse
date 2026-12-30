"use client";
import { useState } from "react";
import type { ExcelShareContent } from "@/lib/document-brand";
import { inr } from "@/lib/format";

/** Convert an Excel serial date number (e.g. 46388) to a readable date when a Date column holds a raw serial. */
function formatMaybeExcelDate(value: string, headerLabel: string): string {
  if (!/date/i.test(headerLabel)) return value;
  const trimmed = value.trim();
  if (!/^\d{5}(\.\d+)?$/.test(trimmed)) return value;
  const serial = Number(trimmed);
  if (serial < 25000 || serial > 65000) return value;
  const utcMs = Math.round((serial - 25569) * 86_400_000);
  return new Date(utcMs).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  });
}

export default function ExcelShareViewer({ content }: { content: ExcelShareContent }) {
  const hasRaw = Array.isArray(content.rawSheets) && content.rawSheets.length > 0;
  const tabNames = hasRaw
    ? content.rawSheets!.map((s) => s.name)
    : (content.sheets && content.sheets.length > 0 ? content.sheets : [{ name: "Sheet 1", rows: [] }]).map((s) => s.name);

  const [activeIdx, setActiveIdx] = useState(0);
  const safeIdx = Math.min(activeIdx, Math.max(tabNames.length - 1, 0));

  const tabs = tabNames.length > 1 && (
    <div role="tablist" aria-label="Worksheets" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {tabNames.map((name, idx) => (
        <button
          key={`${name}-${idx}`}
          type="button"
          role="tab"
          aria-selected={idx === safeIdx}
          onClick={() => setActiveIdx(idx)}
          style={{
            minHeight: 38,
            padding: "0 16px",
            border: idx === safeIdx ? "1.5px solid var(--itf-navy)" : "1px solid var(--itf-line)",
            background: idx === safeIdx ? "var(--itf-navy)" : "#fff",
            color: idx === safeIdx ? "#fff" : "var(--itf-navy)",
            font: "600 13px Poppins, Arial, sans-serif",
            cursor: "pointer"
          }}
        >
          {name}
        </button>
      ))}
    </div>
  );

  if (hasRaw) {
    const rawSheet = content.rawSheets![safeIdx];
    const header = rawSheet.rows[0] ?? [];
    const bodyRows = rawSheet.rows.slice(1);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {tabs}
        <div className="itf-scroll-x" style={{ background: "#fff", border: "1px solid var(--itf-line)", maxHeight: 580, overflowY: "auto" }}>
          <table className="itf-prop__table" style={{ minWidth: 520 }}>
            <thead>
              <tr>
                {header.map((cell, ci) => (
                  <th key={ci} style={{ textAlign: "left", whiteSpace: "nowrap" }}>{cell || `Col ${ci + 1}`}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.length === 0 ? (
                <tr>
                  <td colSpan={Math.max(header.length, 1)} style={{ textAlign: "center", color: "var(--itf-muted)", padding: 24 }}>
                    No data rows in this worksheet.
                  </td>
                </tr>
              ) : (
                bodyRows.map((row, ri) => (
                  <tr key={ri}>
                    {header.map((h, ci) => (
                      <td key={ci} style={{ whiteSpace: "nowrap" }}>
                        {formatMaybeExcelDate(row[ci] ?? "", h)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const sheets = content.sheets && content.sheets.length > 0 ? content.sheets : [{ name: "Sheet 1", rows: [] }];
  const sheet = sheets[safeIdx];
  const gstPct = Number(content.gstPct ?? 18);

  const subtotal = sheet.rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.rate) || 0), 0);
  const gstAmt = Math.round((subtotal * gstPct) / 100);
  const grandTotal = subtotal + gstAmt;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {tabs}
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
