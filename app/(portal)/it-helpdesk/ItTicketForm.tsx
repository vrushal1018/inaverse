"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const CATEGORIES = [
  "Laptop / Hardware",
  "Outlook / M365",
  "Network / Wi-Fi",
  "Software / Access",
  "Printer / Peripheral",
  "Portal Issue",
  "Other"
];

export default function ItTicketForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setErr("");
    setOk("");
    try {
      const f = new FormData(form);
      const res = await fetch("/api/it-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: String(f.get("category") ?? "Laptop / Hardware"),
          priority: String(f.get("priority") ?? "Medium"),
          subject: String(f.get("subject") ?? ""),
          description: String(f.get("description") ?? ""),
          location: String(f.get("location") ?? "")
        })
      });
      const d = (await res.json()) as { ticketNo?: string; error?: string };
      if (res.ok) {
        setOk(`Ticket ${d.ticketNo ?? ""} raised! IT Admin will review it shortly.`);
        form.reset();
        router.refresh();
      } else {
        setErr(d.error ?? "Could not submit IT ticket.");
      }
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)" }} aria-label="Raise IT ticket">
      <h2 className="itf-card-title">New IT <b>support ticket</b></h2>
      <div className="itf-grid-auto" style={{ ["--min" as string]: "200px" }}>
        <label className="itf-field">Category
          <select className="itf-input" name="category" defaultValue="Laptop / Hardware">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="itf-field">Priority
          <select className="itf-input" name="priority" defaultValue="Medium">
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </label>
        <label className="itf-field">Office / Site location
          <input className="itf-input" name="location" placeholder="e.g. Thane HO, Pune site" />
        </label>
      </div>
      <label className="itf-field">Subject
        <input className="itf-input" name="subject" placeholder="Short summary of the issue" required minLength={3} maxLength={120} />
      </label>
      <label className="itf-field">Description
        <textarea
          className="itf-input"
          name="description"
          rows={4}
          placeholder="What happened? Include any error message, device name, or screenshot link."
          required
          minLength={5}
          maxLength={2000}
          style={{ paddingTop: 10, paddingBottom: 10, resize: "vertical" }}
        />
      </label>
      {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 13 }}>{err}</p>}
      {ok && <p role="status" style={{ margin: 0, color: "var(--itf-blue-text)", fontSize: 13, fontWeight: 500 }}>{ok}</p>}
      <div>
        <button type="submit" className="itf-btn" disabled={busy}>
          {busy ? "Submitting…" : "Submit IT ticket"}
        </button>
      </div>
    </form>
  );
}

