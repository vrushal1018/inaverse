"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AttendanceLogRow } from "@/lib/store";

export default function AttendanceControls({ day, rows }: { day: string; rows: AttendanceLogRow[] }) {
  const router = useRouter();
  const [date, setDate] = useState(day);
  const [busy, setBusy] = useState(false);

  function goTo(d: string) {
    setDate(d);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      router.push(`/attendance?day=${encodeURIComponent(d)}`);
    }
  }

  function refresh() {
    setBusy(true);
    router.refresh();
    setTimeout(() => setBusy(false), 400);
  }

  function exportCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = ["Employee", "Email", "Status", "First Punch In (IST)", "Last Punch Out (IST)", "Total Hours", "All Sessions"];
    const lines = [
      header.map(esc).join(","),
      ...rows.map((r) => {
        const status =
          r.status === "punched_in"
            ? "Punched in"
            : r.status === "punched_out"
              ? "Punched out"
              : "Not punched";
        const all = r.sessions.map((s) => `${s.in} -> ${s.out ?? "Active"}`).join(" | ");
        return [r.name, r.email, status, r.firstIn ?? "", r.lastOut ?? "", r.hoursWorked, all].map(esc).join(",");
      })
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${day}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <input
        type="date"
        aria-label="Attendance date"
        className="itf-input"
        style={{ width: "auto", minHeight: 40 }}
        value={date}
        onChange={(e) => goTo(e.target.value)}
      />
      <button type="button" className="itf-btn itf-btn--ghost" style={{ minHeight: 40 }} onClick={refresh} disabled={busy}>
        {busy ? "Refreshing…" : "Refresh"}
      </button>
      <button type="button" className="itf-btn" style={{ minHeight: 40 }} onClick={exportCsv} disabled={rows.length === 0}>
        Export CSV
      </button>
    </div>
  );
}

