"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LeaveForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setErr(""); setOk("");
    try {
      const f = new FormData(form);
      const res = await fetch("/api/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: String(f.get("type") ?? "CL"),
          from: String(f.get("from") ?? ""),
          to: String(f.get("to") ?? ""),
          days: Number(f.get("days") ?? 1),
          reason: String(f.get("reason") ?? "")
        })
      });
      const d = await res.json();
      if (res.ok) {
        setOk("Leave request submitted for manager approval.");
        form.reset();
        router.refresh();
      } else {
        setErr(d.error ?? "Could not submit leave request.");
      }
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)" }} aria-label="Apply for leave">
      <h2 className="itf-card-title">Apply for <b>leave</b></h2>
      <div className="itf-grid-auto" style={{ ["--min" as string]: "180px" }}>
        <label className="itf-field">Leave type
          <select className="itf-input" name="type" defaultValue="CL">
            <option value="CL">CL · Casual Leave</option>
            <option value="SL">SL · Sick Leave</option>
            <option value="EL">EL · Earned Leave</option>
            <option value="LOP">LOP · Loss of Pay</option>
          </select>
        </label>
        <label className="itf-field">From
          <input className="itf-input" type="date" name="from" required />
        </label>
        <label className="itf-field">To
          <input className="itf-input" type="date" name="to" required />
        </label>
        <label className="itf-field">Days
          <input className="itf-input" type="number" name="days" min="0.5" max="60" step="0.5" defaultValue="1" required />
        </label>
      </div>
      <label className="itf-field">Reason
        <input className="itf-input" name="reason" placeholder="Optional note for your manager" />
      </label>
      {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 13 }}>{err}</p>}
      {ok && <p role="status" style={{ margin: 0, color: "var(--itf-blue-text)", fontSize: 13 }}>{ok}</p>}
      <div>
        <button type="submit" className="itf-btn" disabled={busy}>{busy ? "Submitting…" : "Submit leave request"}</button>
      </div>
    </form>
  );
}
