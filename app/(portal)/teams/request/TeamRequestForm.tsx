"use client";
import { useState } from "react";

export default function TeamRequestForm({ defaultKind, defaultMember }: { defaultKind: "team" | "workspace"; defaultMember?: string }) {
  const [kind, setKind] = useState<"team" | "workspace">(defaultKind);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [created, setCreated] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setErr(""); setCreated("");
    try {
      const f = new FormData(form);
      const member = String(f.get("member") ?? "").trim();
      const purpose = String(f.get("purpose") ?? "");
      const res = await fetch("/api/teams/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          dept: String(f.get("dept") ?? ""),
          city: String(f.get("city") ?? ""),
          purpose: member ? `${purpose} (with ${member})` : purpose
        })
      });
      const d = await res.json();
      if (res.ok) {
        setCreated(`Request submitted for "${d.teamName}". It now appears in manager approvals.`);
        form.reset();
      } else {
        setErr(d.error ?? "Could not submit request.");
      }
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)" }}>
      <div className="itf-toggle" style={{ maxWidth: 360 }}>
        <button type="button" aria-pressed={kind === "team"} onClick={() => setKind("team")}>Microsoft Team</button>
        <button type="button" aria-pressed={kind === "workspace"} onClick={() => setKind("workspace")}>Workspace</button>
      </div>
      <div className="itf-grid-auto" style={{ ["--min" as string]: "200px" }}>
        <label className="itf-field">Department
          <input className="itf-input" name="dept" placeholder="e.g. ISW, FM, EHS, BD" required />
        </label>
        <label className="itf-field">City or site
          <input className="itf-input" name="city" placeholder="e.g. Thane, Pune, Powai" required />
        </label>
        <label className="itf-field">Purpose
          <input className="itf-input" name="purpose" placeholder="e.g. Sunrays 1306 site channel" required />
        </label>
        <label className="itf-field">Members to add (optional)
          <input className="itf-input" name="member" defaultValue={defaultMember ?? ""} placeholder="e.g. name@inatechfmglobal.com" />
        </label>
      </div>
      {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 13 }}>{err}</p>}
      {created && <p role="status" style={{ margin: 0, color: "var(--itf-blue-text)", fontSize: 13 }}>{created}</p>}
      <div>
        <button type="submit" className="itf-btn" disabled={busy}>{busy ? "Submitting…" : "Send for approval"}</button>
      </div>
    </form>
  );
}
