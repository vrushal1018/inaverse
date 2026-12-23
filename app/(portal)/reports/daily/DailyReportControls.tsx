"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DailyReportData } from "@/lib/store";

export default function DailyReportControls({ day, report }: { day: string; report: DailyReportData | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function generateNow() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/cron/daily-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day })
      });
      if (res.ok) router.refresh();
      else setErr((await res.json()).error ?? "Could not generate report.");
    } catch {
      setErr("Network error.");
    } finally {
      setBusy(false);
    }
  }

  function downloadCsv() {
    if (!report) return;
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const header = ["Name", "Email", "Status", "First In", "Last Out", "Hours Worked", "Action Count", "Portal Activities"];
    const lines = report.rows.map((r) => [
      esc(r.name),
      esc(r.email),
      esc(r.status === "still_in" ? "Still in" : r.status === "checked_out" ? "Checked out" : "Offline"),
      esc(r.firstIn ?? ""),
      esc(r.lastOut ?? ""),
      esc(r.hoursWorked),
      esc(r.actionCount),
      esc(r.actions.join(" | "))
    ].join(","));
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `itf-daily-report-${report.day}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <form method="GET" style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <input
          type="date"
          name="day"
          defaultValue={day}
          aria-label="Report date"
          className="itf-input"
          style={{ width: "auto", minHeight: 40 }}
        />
        <button type="submit" className="itf-btn itf-btn--ghost" style={{ minHeight: 40 }}>
          View date
        </button>
      </form>
      <button type="button" className="itf-btn" style={{ minHeight: 40 }} onClick={generateNow} disabled={busy}>
        {busy ? "Generating…" : report ? "Refresh report" : "Generate 6:10 PM report"}
      </button>
      {report && (
        <button type="button" className="itf-btn itf-btn--ghost" style={{ minHeight: 40 }} onClick={downloadCsv}>
          Download CSV
        </button>
      )}
      {err && <span role="alert" style={{ color: "var(--itf-alert)", fontSize: 13 }}>{err}</span>}
    </div>
  );
}

