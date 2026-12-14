"use client";
import { useState } from "react";

const FIELDS: [string, string, string][] = [
  ["name", "Your name", "text"], ["designation", "Designation", "text"], ["company", "Company", "text"],
  ["gstin", "Company GSTIN (optional)", "text"], ["email", "Email", "email"], ["mobile", "Mobile", "tel"]
];

export default function AcceptForm({ slug, alreadyAt, expired }: { slug: string; alreadyAt?: string; expired?: boolean }) {
  const [doneAt, setDoneAt] = useState(alreadyAt);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  if (doneAt) {
    return (
      <div className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)", padding: 28, fontSize: 15 }}>
        <b style={{ fontSize: 20, fontWeight: 600 }}>Thank you. Proposal accepted.</b>
        <span style={{ color: "var(--itf-body)" }}>Accepted on {new Date(doneAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}. Our team has recorded your acceptance and will send the countersigned copy on Ina TechFM letterhead and call you to plan the start date.</span>
      </div>
    );
  }

  if (expired) {
    return (
      <div className="itf-card" style={{ borderTop: "3px solid var(--itf-alert)", padding: 28, fontSize: 15 }}>
        <b style={{ fontSize: 20, fontWeight: 600 }}>This proposal has expired.</b>
        <span style={{ color: "var(--itf-body)" }}>Its validity period has ended. Please contact your Ina TechFM representative for a refreshed quotation.</span>
      </div>
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setErr("");
    const f = new FormData(e.currentTarget);
    const body = Object.fromEntries(FIELDS.map(([k]) => [k, String(f.get(k) ?? "")]));
    const r = await fetch(`/api/proposals/${slug}/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, agree: f.get("agree") === "on", website: String(f.get("website") ?? "") })
    });
    const d = await r.json();
    if (r.ok) setDoneAt(d.at); else setErr(d.error ?? "Something went wrong. Please try again.");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)", padding: 28 }} aria-label="Acceptance" noValidate>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="itf-sr" />
      <div className="itf-grid-auto" style={{ ["--min" as string]: "220px" }}>
        {FIELDS.map(([k, label, type]) => <label key={k} className="itf-field">{label}<input className="itf-input" name={k} type={type} required={k !== "gstin"} autoComplete={k === "email" ? "email" : k === "mobile" ? "tel" : k === "name" ? "name" : "off"} /></label>)}
      </div>
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, color: "var(--itf-body)" }}>
        <input type="checkbox" name="agree" style={{ width: 18, height: 18, margin: "2px 0 0", accentColor: "#2495D3" }} />
        I have read the scope, quotation and terms, and accept them for my company.
      </label>
      {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 14 }}>{err}</p>}
      <button type="submit" className="itf-btn" style={{ alignSelf: "flex-start", minHeight: 48, fontSize: 15 }} disabled={busy}>{busy ? "Accepting…" : "Accept proposal"}</button>
    </form>
  );
}
