"use client";
import { useState } from "react";
import { PhaseTag } from "./Brand";

/** PHASE 1: copy the prompt and open Copilot Chat (works for every M365 user, no extra licence).
 *  PHASE 4: answer in place through the Microsoft 365 Copilot Chat API (needs a Copilot licence per user). */
const COPILOT_URL = "https://m365.cloud.microsoft/chat";

export default function CopilotBox({ prompts }: { prompts: string[] }) {
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState(false);
  async function go(text: string) {
    if (text) { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { /* clipboard blocked */ } }
    window.open(COPILOT_URL, "_blank", "noopener");
  }
  return (
    <section id="ai" className="itf-card" aria-label="AI space" style={{ background: "var(--itf-navy)", color: "#fff", boxShadow: "none" }}>
      <p className="itf-eyebrow" style={{ color: "#B9CBDD" }}>AI space</p>
      <h2 className="itf-card-title" style={{ color: "#fff" }}>Ask <b>Copilot</b><PhaseTag label="LINK P1 · API P4" /></h2>
      <p style={{ margin: 0, fontSize: 14, color: "#D3DEE9", lineHeight: 1.5 }}>Works across your Outlook, Teams, OneDrive, SharePoint and the ITF policy library, inside our tenant.</p>
      <form onSubmit={(e) => { e.preventDefault(); go(q); }} style={{ display: "flex", gap: 8, background: "#fff", padding: "4px 4px 4px 12px" }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Ask Copilot" placeholder="e.g. Summarise my unread mail" style={{ flex: 1, border: 0, outline: 0, font: "400 14px Poppins, Arial, sans-serif", color: "var(--itf-navy)" }} />
        <button type="submit" className="itf-btn" style={{ minHeight: 40 }}>Ask</button>
      </form>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {prompts.map((p) => (
          <button key={p} type="button" onClick={() => go(p)} style={{ padding: "6px 10px", border: "1px solid #4E6B88", background: "transparent", color: "#fff", font: "400 12px Poppins, Arial, sans-serif", cursor: "pointer", minHeight: 32 }}>{p}</button>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: 12, color: "#B9CBDD" }}>{copied ? "Prompt copied. Paste it into Copilot Chat." : "Open in: Word · Excel · PowerPoint · Outlook · Teams · Loop"}</p>
    </section>
  );
}
