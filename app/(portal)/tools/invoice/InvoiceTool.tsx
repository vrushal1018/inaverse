"use client";
import { useMemo, useState } from "react";
import { IMark } from "@/components/Brand";
import { gst, needsIrn, fyLabel } from "@/lib/invoice";
import { inr, rupeesInWords } from "@/lib/format";

type DocType = "PROFORMA" | "TAX";
const MILESTONES = [
  { label: "PMC fee · 50% advance", amount: 50000, text: "Project Management Consultancy fee, interiors at Flat 1306: 50% advance of ₹1,00,000" },
  { label: "PMC fee · 25% end of month 2", amount: 25000, text: "Project Management Consultancy fee, interiors at Flat 1306: 25% at end of month 2" },
  { label: "PMC fee · 25% end of month 3", amount: 25000, text: "Project Management Consultancy fee, interiors at Flat 1306: 25% at end of month 3" }
];
const STATES = [["27", "Maharashtra (27)"], ["29", "Karnataka (29)"], ["07", "Delhi (07)"], ["33", "Tamil Nadu (33)"], ["24", "Gujarat (24)"]];

export default function InvoiceTool() {
  const [type, setType] = useState<DocType>("PROFORMA");
  const [brand, setBrand] = useState<"ISW" | "ITF">("ISW");
  const [client, setClient] = useState("Santosh & Divya");
  const [gstin, setGstin] = useState("");
  const [pos, setPos] = useState("27");
  const [m, setM] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const line = MILESTONES[m];
  const tax = useMemo(() => gst(line.amount, pos), [line.amount, pos]);
  const irn = needsIrn(type, gstin);
  const prefix = `ITF/${type === "PROFORMA" ? "PI" : "TI"}/${fyLabel()}/`;

  async function send() {
    setBusy(true); setMsg(null);
    const r = await fetch("/api/invoices", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, brandLine: brand, client, clientGstin: gstin, placeOfSupply: pos, lines: [{ description: line.text, sac: "", amount: line.amount }] })
    });
    const d = await r.json();
    setMsg(r.ok ? { ok: true, text: `${d.number} reserved and sent to Finance.` } : { ok: false, text: d.error ?? "Could not send." });
    setBusy(false);
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "flex-start" }}>
      <form className="itf-card" style={{ flex: "1 1 380px", gap: 16 }} aria-label="Invoice details" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <div className="itf-toggle" role="group" aria-label="Document type">
          <button type="button" aria-pressed={type === "PROFORMA"} onClick={() => setType("PROFORMA")}>Proforma</button>
          <button type="button" aria-pressed={type === "TAX"} onClick={() => setType("TAX")}>Tax invoice</button>
        </div>
        <div className="itf-grid-auto" style={{ ["--min" as string]: "170px" }}>
          <div className="itf-field">Issued by<div className="itf-input" style={{ display: "flex", alignItems: "center", background: "#EEF2F6" }}>Ina TechFM Global Solution Pvt. Ltd.</div></div>
          <label className="itf-field">Brand line on document
            <select className="itf-input" value={brand} onChange={(e) => setBrand(e.target.value as "ISW" | "ITF")}><option value="ISW">Ina SpaceWorks (interiors)</option><option value="ITF">Ina TechFM (FM services)</option></select></label>
          <label className="itf-field">Start from<select className="itf-input"><option>Accepted offer · Flat 1306, Sunrays (ISW)</option><option>Blank</option></select></label>
          <label className="itf-field">Payment milestone
            <select className="itf-input" value={m} onChange={(e) => setM(Number(e.target.value))}>{MILESTONES.map((x, i) => <option key={x.label} value={i}>{x.label}</option>)}</select></label>
          <label className="itf-field">Client<input className="itf-input" value={client} onChange={(e) => setClient(e.target.value)} /></label>
          <label className="itf-field">Client GSTIN<input className="itf-input" value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} placeholder="Blank for individuals" maxLength={15} /></label>
          <label className="itf-field">Place of supply<select className="itf-input" value={pos} onChange={(e) => setPos(e.target.value)}>{STATES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </div>
        {type === "TAX" && (
          <div style={{ padding: 14, background: "var(--itf-tint)", fontSize: 13, lineHeight: 1.55 }}>
            <b style={{ fontWeight: 600 }}>E-invoice check.</b>{" "}
            {irn ? "B2B with a client GSTIN: the IRN and QR code come from the government IRP through the accounting system or GSP when Finance issues it."
                 : "B2C (no client GSTIN): no IRN needed."}
          </div>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button type="submit" className="itf-btn" disabled={busy}>{busy ? "Sending…" : "Send to Finance"}</button>
          <button type="button" className="itf-btn itf-btn--ghost">Save draft</button>
          <button type="button" className="itf-btn itf-btn--ghost" onClick={() => window.print()}>Print / PDF</button>
        </div>
        {msg && <p role="status" style={{ margin: 0, fontSize: 14, color: msg.ok ? "var(--itf-navy)" : "var(--itf-alert)" }}>{msg.text}</p>}
      </form>

      <article aria-label="Document preview" className="itf-doc" style={{ flex: "999 1 560px", background: "#fff", boxShadow: "0 1px 0 var(--itf-line), 0 18px 40px rgba(11,42,74,.08)" }}>
        <div style={{ height: 6, background: "var(--itf-blue)" }} />
        <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <IMark size={22} />
              <div style={{ fontSize: 12, lineHeight: 1.45 }}>
                <b style={{ fontSize: 16, color: "var(--itf-blue-text)" }}>Ina TechFM Global Solution Pvt. Ltd.</b><br />
                <span className="itf-muted" style={{ fontSize: 12 }}>GSTIN [GSTIN] · PAN [PAN] · Thane, Maharashtra</span>
                {brand === "ISW" && <><br /><span style={{ color: "var(--itf-blue-text)" }}>Ina SpaceWorks · interior works by Ina TechFM</span></>}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: ".04em" }}>{type === "PROFORMA" ? "PROFORMA INVOICE" : "TAX INVOICE"}</div>
              <div className="itf-muted">No. {prefix}#### (on save) · {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
            </div>
          </div>
          <div className="itf-grid-auto" style={{ ["--min" as string]: "220px", fontSize: 13, lineHeight: 1.5, padding: "14px 0", borderTop: "1px solid var(--itf-line-2)", borderBottom: "1px solid var(--itf-line-2)" }}>
            <div><span className="itf-eyebrow" style={{ fontSize: 10 }}>Bill to</span><b style={{ fontWeight: 600 }}>{client || "—"}</b>{gstin && <><br />GSTIN {gstin}</>}<br />Flat 1306, 13th floor, Sunrays, Rodas Enclave, Hiranandani Estate, Thane 400607</div>
            <div><span className="itf-eyebrow" style={{ fontSize: 10 }}>Against</span>ISW proposal, Sunrays 1306, accepted online<br />Place of supply: {STATES.find(([v]) => v === pos)?.[1]}</div>
          </div>
          <div className="itf-scroll-x">
            <table className="itf-table" style={{ minWidth: 480 }}>
              <thead><tr style={{ background: "var(--itf-navy)" }}><th style={{ color: "#fff" }}>Description</th><th style={{ color: "#fff" }}>SAC</th><th className="itf-num" style={{ color: "#fff" }}>Amount (₹)</th></tr></thead>
              <tbody>
                <tr><td>{line.text}</td><td>[SAC]</td><td className="itf-num">{inr(line.amount, 2)}</td></tr>
                {tax.lines.map((t) => <tr key={t.label}><td className="itf-muted">{t.label}</td><td /><td className="itf-num">{inr(t.amount, 2)}</td></tr>)}
                <tr style={{ background: "var(--itf-tint)" }}><td style={{ fontWeight: 700 }}>Total</td><td /><td className="itf-num" style={{ fontWeight: 700, fontSize: 15 }}>{inr(tax.total, 2)}</td></tr>
              </tbody>
            </table>
          </div>
          <p style={{ margin: 0, fontSize: 13 }}><span className="itf-muted">In words:</span> {rupeesInWords(tax.total)}</p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 16, alignItems: "flex-end", fontSize: 12, lineHeight: 1.5 }}>
            <div><b style={{ fontWeight: 600 }}>Bank</b> [Bank name] · A/c [account] · IFSC [IFSC]<br />
              <span className="itf-muted" style={{ fontSize: 12 }}>{type === "PROFORMA" ? "Proforma: a request for payment, not a tax invoice. Not valid for input tax credit." : "Tax invoice: issued by Finance only; cancel with a credit note, never edit."}</span></div>
            {type === "TAX" && irn && <div style={{ width: 64, height: 64, border: "1px dashed var(--itf-border)", display: "grid", placeItems: "center", fontSize: 10, color: "var(--itf-muted)", textAlign: "center" }}>IRN QR</div>}
          </div>
        </div>
      </article>
      <p className="itf-muted" style={{ margin: 0, flexBasis: "100%", fontSize: 12 }}>All documents are issued by Ina TechFM; Ina SpaceWorks appears only as a brand line. GST rate and SAC are for layout only; Finance sets the master list.</p>
    </div>
  );
}
