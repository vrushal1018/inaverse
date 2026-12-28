"use client";
import { useEffect, useRef } from "react";
import { Wordmark } from "./Brand";
import { COMPANY } from "@/lib/config";

type Props = {
  title: string;
  client: string;
  brandLine: string;
  value: string;
  onChange: (html: string) => void;
};

const BTN_STYLE: React.CSSProperties = {
  minHeight: 32,
  minWidth: 32,
  padding: "0 10px",
  border: "1px solid var(--itf-line)",
  background: "#fff",
  color: "var(--itf-navy)",
  font: "500 12px Poppins, Arial, sans-serif",
  cursor: "pointer"
};

export default function WordRichEditor({ title, client, brandLine, value, onChange }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  function exec(cmd: string, arg?: string) {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  }

  function insertTable() {
    const html =
      `<table style="width:100%;border-collapse:collapse;margin:12px 0;">` +
      `<thead><tr style="background:#1A6FA3;color:#fff;">` +
      `<th style="border:1px solid #1A6FA3;padding:8px;text-align:left;">Item</th>` +
      `<th style="border:1px solid #1A6FA3;padding:8px;text-align:left;">Details</th>` +
      `<th style="border:1px solid #1A6FA3;padding:8px;text-align:left;">Owner</th>` +
      `</tr></thead><tbody>` +
      `<tr><td style="border:1px solid #DCE4EC;padding:8px;">—</td><td style="border:1px solid #DCE4EC;padding:8px;">—</td><td style="border:1px solid #DCE4EC;padding:8px;">—</td></tr>` +
      `<tr><td style="border:1px solid #DCE4EC;padding:8px;">—</td><td style="border:1px solid #DCE4EC;padding:8px;">—</td><td style="border:1px solid #DCE4EC;padding:8px;">—</td></tr>` +
      `</tbody></table><p><br/></p>`;
    exec("insertHTML", html);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", border: "1px solid var(--itf-line)", background: "var(--itf-ground)" }}>
      {/* Word-style formatting ribbon */}
      <div
        role="toolbar"
        aria-label="Document formatting"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 4,
          padding: "8px 12px",
          background: "#fff",
          borderBottom: "1px solid var(--itf-line)",
          position: "sticky",
          top: 66,
          zIndex: 5
        }}
      >
        <button type="button" style={{ ...BTN_STYLE, fontWeight: 700 }} title="Bold" onClick={() => exec("bold")}>B</button>
        <button type="button" style={{ ...BTN_STYLE, fontStyle: "italic" }} title="Italic" onClick={() => exec("italic")}>I</button>
        <button type="button" style={{ ...BTN_STYLE, textDecoration: "underline" }} title="Underline" onClick={() => exec("underline")}>U</button>
        <button type="button" style={BTN_STYLE} title="Heading 1" onClick={() => exec("formatBlock", "H1")}>H1</button>
        <button type="button" style={BTN_STYLE} title="Heading 2" onClick={() => exec("formatBlock", "H2")}>H2</button>
        <button type="button" style={BTN_STYLE} title="Paragraph" onClick={() => exec("formatBlock", "P")}>P</button>
        <button type="button" style={BTN_STYLE} title="Bullet list" onClick={() => exec("insertUnorderedList")}>• List</button>
        <button type="button" style={BTN_STYLE} title="Numbered list" onClick={() => exec("insertOrderedList")}>1. List</button>
        <button type="button" style={BTN_STYLE} title="Align left" onClick={() => exec("justifyLeft")}>Left</button>
        <button type="button" style={BTN_STYLE} title="Align center" onClick={() => exec("justifyCenter")}>Center</button>
        <button type="button" style={BTN_STYLE} title="Insert table" onClick={insertTable}>+ Table</button>
        <button type="button" style={BTN_STYLE} title="Divider line" onClick={() => exec("insertHorizontalRule")}>— Rule</button>
        <button type="button" style={BTN_STYLE} title="Undo" onClick={() => exec("undo")}>Undo</button>
        <button type="button" style={BTN_STYLE} title="Redo" onClick={() => exec("redo")}>Redo</button>
      </div>

      {/* Centered A4 Ina TechFM letterhead canvas */}
      <div style={{ padding: "clamp(16px, 3vw, 32px)", display: "flex", justifyContent: "center" }}>
        <div
          style={{
            width: "100%",
            maxWidth: 820,
            minHeight: 540,
            background: "#fff",
            borderTop: "4px solid var(--itf-blue)",
            boxShadow: "0 4px 20px rgba(11, 42, 74, 0.08)",
            padding: "clamp(24px, 4vw, 48px)",
            display: "flex",
            flexDirection: "column",
            gap: 16
          }}
        >
          <div style={{ paddingBottom: 14, borderBottom: "1px solid var(--itf-line-2)" }}>
            <Wordmark size={18} />
            <div className="itf-muted" style={{ fontSize: 11, marginTop: 4 }}>{brandLine}</div>
          </div>

          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "var(--itf-navy)", lineHeight: 1.2 }}>
              {title || "Untitled Document"}
            </div>
            {client && (
              <div className="itf-muted" style={{ marginTop: 4 }}>
                Prepared for: <b style={{ color: "var(--itf-navy)" }}>{client}</b>
              </div>
            )}
          </div>

          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={(e) => onChange(e.currentTarget.innerHTML)}
            aria-label="Word document content"
            style={{
              flex: 1,
              minHeight: 320,
              outline: "none",
              fontSize: 14,
              lineHeight: 1.7,
              color: "var(--itf-body)"
            }}
          />

          <div style={{ paddingTop: 12, borderTop: "1px solid var(--itf-line-2)", fontSize: 11, color: "var(--itf-muted)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <span>{COMPANY.legalName}</span>
            <span>{COMPANY.web}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

