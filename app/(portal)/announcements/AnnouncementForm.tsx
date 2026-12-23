"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AnnouncementForm() {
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
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tag: String(f.get("tag") ?? "INFO"),
          title: String(f.get("title") ?? ""),
          body: String(f.get("body") ?? "")
        })
      });
      const d = await res.json();
      if (res.ok) {
        setOk("Announcement published.");
        form.reset();
        router.refresh();
      } else {
        setErr(d.error ?? "Could not publish announcement.");
      }
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)" }} aria-label="Publish announcement">
      <h2 className="itf-card-title">Publish <b>announcement</b></h2>
      <div className="itf-grid-auto" style={{ ["--min" as string]: "200px" }}>
        <label className="itf-field">Tag
          <select className="itf-input" name="tag" defaultValue="INFO">
            <option value="NEW">NEW</option>
            <option value="ACTION">ACTION</option>
            <option value="INFO">INFO</option>
          </select>
        </label>
        <label className="itf-field" style={{ gridColumn: "span 2" }}>Headline
          <input className="itf-input" name="title" placeholder="e.g. Q3 KRA self-review opens 1 Jan." required />
        </label>
      </div>
      <label className="itf-field">Message
        <textarea className="itf-input" name="body" rows={3} style={{ paddingBlock: 10, minHeight: 84 }} placeholder="Write a concise update for all staff..." required />
      </label>
      {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 13 }}>{err}</p>}
      {ok && <p role="status" style={{ margin: 0, color: "var(--itf-blue-text)", fontSize: 13 }}>{ok}</p>}
      <div>
        <button type="submit" className="itf-btn" disabled={busy}>{busy ? "Publishing…" : "Publish announcement"}</button>
      </div>
    </form>
  );
}
