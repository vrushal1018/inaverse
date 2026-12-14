"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewProposalForm({ isw }: { isw: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [role, setRole] = useState(isw ? "Turnkey interior works" : "Facility supervisor");
  const [shift, setShift] = useState(isw ? "Lump sum" : "General");
  const [headcount, setHeadcount] = useState(1);
  const [rate, setRate] = useState(isw ? 500000 : 38000);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setErr("");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/proposals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        template: isw ? "ISW" : "ITF",
        client: String(f.get("client") ?? ""),
        site: String(f.get("site") ?? ""),
        validDays: Number(f.get("validDays") ?? 30),
        lines: [{ role, shift, headcount: Number(headcount), rate: Number(rate) }]
      })
    });
    const d = await res.json();
    if (res.ok) {
      router.push(d.href);
    } else {
      setErr(d.error ?? "Could not create proposal.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="itf-card" style={{ gap: 18 }} aria-label="New proposal">
      <div className="itf-grid-auto">
        <label className="itf-field">Client<input className="itf-input" name="client" required /></label>
        <label className="itf-field">Site and city<input className="itf-input" name="site" required /></label>
        <label className="itf-field">Valid for (days)<input className="itf-input" type="number" name="validDays" min={7} max={90} defaultValue={30} required /></label>
      </div>
      <div className="itf-grid-auto" style={{ ["--min" as string]: "160px" }}>
        <label className="itf-field">Primary line item<input className="itf-input" value={role} onChange={(e) => setRole(e.target.value)} required /></label>
        <label className="itf-field">Shift / unit<input className="itf-input" value={shift} onChange={(e) => setShift(e.target.value)} required /></label>
        <label className="itf-field">Qty / headcount<input className="itf-input" type="number" min={1} value={headcount} onChange={(e) => setHeadcount(Number(e.target.value))} required /></label>
        <label className="itf-field">Rate (₹)<input className="itf-input" type="number" min={1} value={rate} onChange={(e) => setRate(Number(e.target.value))} required /></label>
      </div>
      {isw ? (
        <>
          <label className="itf-field">2D drawing (PDF)<input className="itf-input" type="file" accept="application/pdf" name="drawing" style={{ paddingTop: 10 }} /></label>
          <label className="itf-field">3D renders (images)<input className="itf-input" type="file" accept="image/*" multiple name="renders" style={{ paddingTop: 10 }} /></label>
          <label className="itf-field">BOQ Excel (ISW template)<input className="itf-input" type="file" accept=".xlsx" name="boq" style={{ paddingTop: 10 }} /></label>
        </>
      ) : (
        <>
          <label className="itf-field">Site photos (any phone, up to 12)<input className="itf-input" type="file" accept="image/*" multiple name="photos" style={{ paddingTop: 10 }} /></label>
          <label className="itf-field">Scope and rates Excel<input className="itf-input" type="file" accept=".xlsx" name="scope" style={{ paddingTop: 10 }} /></label>
          <p className="itf-muted" style={{ margin: 0 }}>Use the <a href="/templates/itf-scope-template.xlsx">ITF scope and rates template</a>: one row per role with shift, headcount and monthly rate.</p>
        </>
      )}
      {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 13 }}>{err}</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="submit" className="itf-btn" disabled={busy}>{busy ? "Creating…" : "Create and preview"}</button>
        <Link href="/p/itf-sample-7f3k9q2m" className="itf-btn itf-btn--ghost">See a sample client view</Link>
      </div>
    </form>
  );
}
