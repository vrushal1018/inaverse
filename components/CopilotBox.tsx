"use client";
import { useState } from "react";
import { PhaseTag } from "./Brand";

const COPILOT_URL = "https://m365.cloud.microsoft/chat";

export default function CopilotBox({ prompts }: { prompts: string[] }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  const [copied, setCopied] = useState(false);

  async function ask(text: string) {
    const clean = text.trim();
    if (!clean) return;
    setQ(clean);
    setBusy(true);
    setCopied(false);
    try {
      await navigator.clipboard.writeText(clean);
      setCopied(true);
    } catch {
      /* clipboard may be blocked */
    }
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: clean })
      });
      if (res.ok) {
        const d = (await res.json()) as { answer: string; enrichedPrompt: string };
        setAnswer(d.answer);
        try {
          await navigator.clipboard.writeText(d.enrichedPrompt);
          setCopied(true);
        } catch {
          /* clipboard may be blocked */
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="ai" className="itf-card" aria-label="AI space" style={{ background: "var(--itf-navy)", color: "#fff", boxShadow: "none" }}>
      <p className="itf-eyebrow" style={{ color: "#B9CBDD" }}>AI space</p>
      <h2 className="itf-card-title" style={{ color: "#fff" }}>Ask <b>Copilot</b><PhaseTag label="LINK P1 · API P4" /></h2>
      <p style={{ margin: 0, fontSize: 14, color: "#D3DEE9", lineHeight: 1.5 }}>
        Works across your Outlook, Teams, OneDrive, SharePoint and the ITF policy library, inside our tenant.
      </p>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} style={{ display: "flex", gap: 8, background: "#fff", padding: "4px 4px 4px 12px" }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Ask Copilot"
          placeholder="e.g. Summarise my unread mail"
          style={{ flex: 1, border: 0, outline: 0, font: "400 14px Poppins, Arial, sans-serif", color: "var(--itf-navy)" }}
        />
        <button type="submit" className="itf-btn" style={{ minHeight: 40 }} disabled={busy}>
          {busy ? "…" : "Ask"}
        </button>
      </form>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => ask(p)}
            style={{ padding: "6px 10px", border: "1px solid #4E6B88", background: "transparent", color: "#fff", font: "400 12px Poppins, Arial, sans-serif", cursor: "pointer", minHeight: 32, textAlign: "left" }}
          >
            {p}
          </button>
        ))}
      </div>
      {answer && (
        <div style={{ background: "rgba(255,255,255,0.08)", borderLeft: "3px solid var(--itf-blue)", padding: "10px 12px", fontSize: 13, color: "#EAF1F8", whiteSpace: "pre-line", lineHeight: 1.55 }}>
          {answer}
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span style={{ fontSize: 12, color: "#B9CBDD" }}>
          {copied ? "Prompt + live context copied." : "Open in: Word · Excel · PowerPoint · Outlook · Teams · Loop"}
        </span>
        <a
          href={COPILOT_URL}
          target="_blank"
          rel="noopener"
          style={{ padding: "6px 12px", border: "1px solid #7CC3EA", color: "#fff", fontSize: 12, fontWeight: 600, textDecoration: "none" }}
        >
          Open M365 Copilot →
        </a>
      </div>
    </section>
  );
}
