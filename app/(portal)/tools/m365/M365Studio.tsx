"use client";
import { useEffect, useState } from "react";
import { COMPANY, ISW_BRAND } from "@/lib/config";
import { inr } from "@/lib/format";
import { ExcelIcon, OneDriveIcon, OutlookIcon, TeamsMeetingIcon, WordIcon } from "@/components/M365Icons";
import WordRichEditor from "@/components/WordRichEditor";
import {
  buildExcelWorkbookHtml,
  buildWordDocumentHtml,
  safeFileSlug,
  type ExcelSheet,
  type ShareAccessMode,
  type ShareFileType,
  type SheetRow
} from "@/lib/document-brand";

type Tool = "mail" | "word" | "excel" | "meeting" | "files";
export type DriveFile = { id: string; name: string; webUrl: string; modified: string; kind: string };
type MailAttachment = { name: string; contentType: string; contentBase64: string };
type SharedSummary = {
  id: string;
  shareToken: string;
  title: string;
  fileType: ShareFileType;
  accessMode: ShareAccessMode;
  expiresAt?: string;
  revokedAt?: string;
  createdAt: string;
};

function toBase64Utf8(text: string) {
  const bytes = new TextEncoder().encode("\ufeff" + text);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export default function M365Studio({
  initialTool,
  userName,
  userEmail,
  files
}: {
  initialTool: Tool;
  userName: string;
  userEmail: string;
  files: DriveFile[];
}) {
  const [tool, setTool] = useState<Tool>(initialTool);
  const [brand, setBrand] = useState<"ITF" | "ISW">("ITF");

  // Mail state
  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState("");
  const [mailBody, setMailBody] = useState("Dear Client,\n\nPlease find our update below.\n\nRegards,\n" + userName);
  const [mailBusy, setMailBusy] = useState(false);
  const [mailMsg, setMailMsg] = useState("");
  const [attachment, setAttachment] = useState<MailAttachment | null>(null);

  // Word document state
  const [docTitle, setDocTitle] = useState("Technical Facility Management — Scope Note");
  const [docClient, setDocClient] = useState("");
  const [docBody, setDocBody] = useState(
    "<h2>1. Executive Summary</h2><p>Ina TechFM Global Solution Pvt. Ltd. proposes comprehensive technical operations and preventive maintenance.</p><h2>2. Scope of Services</h2><ul><li>24×7 engineering &amp; technician shift coverage</li><li>Planned Preventive Maintenance (PPM) for HVAC, Electrical, Plumbing &amp; Fire</li><li>Monthly energy, ticket &amp; compliance reporting</li></ul>"
  );

  // Multi-sheet Excel workbook state
  const [sheetTitle, setSheetTitle] = useState("ITF Scope & Commercial Sheet");
  const [sheetClient, setSheetClient] = useState("");
  const [gstPct, setGstPct] = useState(18);
  const [sheets, setSheets] = useState<ExcelSheet[]>([
    {
      name: "Manpower",
      rows: [
        { item: "Facility Supervisor", unit: "General shift", qty: 1, rate: 38000 },
        { item: "HVAC Technician", unit: "3 shifts", qty: 3, rate: 26000 },
        { item: "Electrician", unit: "3 shifts", qty: 3, rate: 24000 }
      ]
    }
  ]);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);

  // Meeting state
  const [mtgTitle, setMtgTitle] = useState("Client Review Meeting");
  const [mtgDate, setMtgDate] = useState(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
  const [mtgStart, setMtgStart] = useState("15:00");
  const [mtgMins, setMtgMins] = useState(30);
  const [mtgAgenda, setMtgAgenda] = useState("1. Project progress\n2. Action items & next steps");

  // OneDrive / SharePoint 365 template state
  const [tplBusy, setTplBusy] = useState(false);
  const [tplMsg, setTplMsg] = useState("");
  const [tplUrl, setTplUrl] = useState("");

  // Automatic Branded Sharing state
  const [shareAccess, setShareAccess] = useState<ShareAccessMode>("authenticated");
  const [shareDownload, setShareDownload] = useState(true);
  const [shareExpiry, setShareExpiry] = useState<string>("never");
  const [shareBusy, setShareBusy] = useState(false);
  const [shareResult, setShareResult] = useState<{ url: string; title: string } | null>(null);
  const [shareErr, setShareErr] = useState("");
  const [myShares, setMyShares] = useState<SharedSummary[]>([]);

  useEffect(() => {
    fetch("/api/shares")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: SharedSummary[] }) => setMyShares(d.items ?? []))
      .catch(() => {});
  }, []);

  const brandLine = brand === "ISW" ? ISW_BRAND.line : COMPANY.tagline;
  const ground = brand === "ISW" ? "var(--itf-isw-ground)" : "var(--itf-ground)";

  const currentSheet = sheets[Math.min(activeSheetIdx, sheets.length - 1)] ?? sheets[0];
  const rows = currentSheet.rows;
  const subtotal = rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.rate) || 0), 0);
  const gstAmt = Math.round((subtotal * gstPct) / 100);
  const grandTotal = subtotal + gstAmt;

  function updateCurrentRows(updater: (prev: SheetRow[]) => SheetRow[]) {
    setSheets((prev) =>
      prev.map((sh, idx) => (idx === activeSheetIdx ? { ...sh, rows: updater(sh.rows) } : sh))
    );
  }

  async function createBrandedShare(fileType: ShareFileType) {
    setShareBusy(true);
    setShareErr("");
    setShareResult(null);
    try {
      const title = fileType === "word" ? docTitle.trim() : sheetTitle.trim();
      const content =
        fileType === "word"
          ? { client: docClient.trim() || undefined, body: docBody, format: "html" as const }
          : { client: sheetClient.trim() || undefined, gstPct, sheets };
      const expiresInDays = shareExpiry === "7" ? 7 : shareExpiry === "30" ? 30 : null;

      const res = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title || (fileType === "word" ? "Untitled Document" : "Untitled Workbook"),
          fileType,
          brand,
          accessMode: shareAccess,
          allowDownload: shareDownload,
          expiresInDays,
          content
        })
      });
      const d = (await res.json()) as {
        id?: string;
        shareToken?: string;
        shareUrl?: string;
        accessMode?: ShareAccessMode;
        expiresAt?: string;
        createdAt?: string;
        error?: string;
      };
      if (!res.ok || !d.shareUrl || !d.shareToken) {
        setShareErr(d.error || "Could not create share link.");
        return;
      }
      setShareResult({ url: d.shareUrl, title: title || "Shared document" });
      try {
        await navigator.clipboard.writeText(d.shareUrl);
      } catch {
        /* clipboard blocked */
      }
      setMyShares((prev) => [
        {
          id: d.id ?? d.shareToken!,
          shareToken: d.shareToken!,
          title: title || "Shared document",
          fileType,
          accessMode: d.accessMode ?? shareAccess,
          expiresAt: d.expiresAt,
          createdAt: d.createdAt ?? new Date().toISOString()
        },
        ...prev
      ]);
    } catch {
      setShareErr("Network error while creating share link.");
    } finally {
      setShareBusy(false);
    }
  }

  async function importFileToInaFormat(file: File) {
    setShareBusy(true);
    setShareErr("");
    setShareResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("brand", brand);
      fd.append("accessMode", shareAccess);
      fd.append("allowDownload", String(shareDownload));
      if (shareExpiry === "7" || shareExpiry === "30") fd.append("expiresInDays", shareExpiry);
      const res = await fetch("/api/m365/import-share", { method: "POST", body: fd });
      const d = (await res.json()) as { ok?: boolean; shareToken?: string; shareUrl?: string; title?: string; fileType?: ShareFileType; error?: string };
      if (!res.ok || !d.shareUrl || !d.shareToken) {
        setShareErr(d.error || "Could not import file.");
        return;
      }
      setShareResult({ url: d.shareUrl, title: d.title || file.name });
      try { await navigator.clipboard.writeText(d.shareUrl); } catch { /* ignore */ }
      setMyShares((prev) => [
        {
          id: d.shareToken!,
          shareToken: d.shareToken!,
          title: d.title || file.name,
          fileType: d.fileType ?? "word",
          accessMode: shareAccess,
          createdAt: new Date().toISOString()
        },
        ...prev
      ]);
    } catch {
      setShareErr("Network error while importing file.");
    } finally {
      setShareBusy(false);
    }
  }

  async function downloadOnLetterhead(item: DriveFile) {
    setShareBusy(true);
    setShareErr("");
    setShareResult(null);
    try {
      const res = await fetch("/api/m365/letterhead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, fileName: item.name, brand, mode: "download" })
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setShareErr(d.error || "Could not convert file on letterhead.");
        return;
      }
      const blob = await res.blob();
      const disp = res.headers.get("content-disposition") ?? "";
      const match = disp.match(/filename="([^"]+)"/i);
      const outName = match?.[1] || `${item.name.replace(/\.(docx|xlsx)$/i, "")}-ina.${item.name.toLowerCase().endsWith(".xlsx") ? "xls" : "docx"}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = outName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setShareErr("Network error while converting file.");
    } finally {
      setShareBusy(false);
    }
  }

  async function attachOnLetterhead(item: DriveFile) {
    setShareBusy(true);
    setShareErr("");
    setShareResult(null);
    try {
      const res = await fetch("/api/m365/letterhead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, fileName: item.name, brand, mode: "attachment" })
      });
      const d = (await res.json()) as { fileName?: string; contentType?: string; contentBase64?: string; title?: string; error?: string };
      if (!res.ok || !d.fileName || !d.contentBase64 || !d.contentType) {
        setShareErr(d.error || "Could not prepare letterhead attachment.");
        return;
      }
      setAttachment({ name: d.fileName, contentType: d.contentType, contentBase64: d.contentBase64 });
      setSubject((prev) => prev || d.title || item.name);
      setTool("mail");
    } catch {
      setShareErr("Network error while preparing attachment.");
    } finally {
      setShareBusy(false);
    }
  }

  async function importOneDriveToInaFormat(item: DriveFile) {
    setShareBusy(true);
    setShareErr("");
    setShareResult(null);
    try {
      const res = await fetch("/api/m365/import-share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: item.id,
          fileName: item.name,
          brand,
          accessMode: shareAccess,
          allowDownload: shareDownload,
          expiresInDays: shareExpiry === "7" ? 7 : shareExpiry === "30" ? 30 : null
        })
      });
      const d = (await res.json()) as { ok?: boolean; shareToken?: string; shareUrl?: string; title?: string; fileType?: ShareFileType; error?: string };
      if (!res.ok || !d.shareUrl || !d.shareToken) {
        setShareErr(d.error || "Could not import from OneDrive.");
        return;
      }
      setShareResult({ url: d.shareUrl, title: d.title || item.name });
      try { await navigator.clipboard.writeText(d.shareUrl); } catch { /* ignore */ }
      setMyShares((prev) => [
        {
          id: d.shareToken!,
          shareToken: d.shareToken!,
          title: d.title || item.name,
          fileType: d.fileType ?? "word",
          accessMode: shareAccess,
          createdAt: new Date().toISOString()
        },
        ...prev
      ]);
    } catch {
      setShareErr("Network error while importing from OneDrive.");
    } finally {
      setShareBusy(false);
    }
  }

  async function revokeShare(token: string) {
    const res = await fetch(`/api/shares/${token}/revoke`, { method: "POST" });
    if (res.ok) {
      const d = (await res.json()) as { revokedAt?: string };
      setMyShares((prev) =>
        prev.map((x) => (x.shareToken === token ? { ...x, revokedAt: d.revokedAt ?? new Date().toISOString() } : x))
      );
    }
  }

  async function openInOffice365(kind: "word" | "excel") {
    setTplBusy(true);
    setTplMsg("");
    setTplUrl("");
    try {
      const title = kind === "word" ? docTitle : sheetTitle;
      const res = await fetch("/api/m365/template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, brand, title })
      });
      const d = (await res.json()) as { ok?: boolean; name?: string; webUrl?: string; message?: string };
      if (d.ok && d.webUrl) {
        setTplUrl(d.webUrl);
        setTplMsg(`Created "${d.name}" in your OneDrive (ITF Portal folder).`);
        window.open(d.webUrl, "_blank", "noopener");
      } else {
        setTplMsg(d.message || "Could not create Office 365 file.");
      }
    } catch {
      setTplMsg("Network error.");
    } finally {
      setTplBusy(false);
    }
  }

  async function sendMail(e: React.FormEvent) {
    e.preventDefault();
    setMailBusy(true);
    setMailMsg("");
    try {
      const res = await fetch("/api/m365/mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brand, to, cc, subject, body: mailBody, attachment: attachment ?? undefined })
      });
      const d = (await res.json()) as { sent?: boolean; message?: string; error?: string };
      if (!d.sent) {
        try {
          await navigator.clipboard.writeText(`Subject: ${subject}\n\n${mailBody}`);
        } catch {
          /* ignore */
        }
      }
      setMailMsg(d.message || d.error || "Done.");
    } catch {
      setMailMsg("Network error.");
    } finally {
      setMailBusy(false);
    }
  }

  function downloadWordDoc() {
    const html = buildWordDocumentHtml({
      title: docTitle,
      brand,
      client: docClient,
      body: docBody,
      format: "html",
      authorName: userName,
      authorEmail: userEmail
    });
    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeFileSlug(docTitle)}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function attachWordAndEmail() {
    const html = buildWordDocumentHtml({
      title: docTitle,
      brand,
      client: docClient,
      body: docBody,
      format: "html",
      authorName: userName,
      authorEmail: userEmail
    });
    const name = `${safeFileSlug(docTitle)}.doc`;
    setAttachment({ name, contentType: "application/msword", contentBase64: toBase64Utf8(html) });
    setSubject(docTitle || "Document from Ina TechFM");
    setMailBody(`${docClient ? `Dear ${docClient},\n\n` : "Dear Client,\n\n"}Please find attached ${docTitle || "our document"} on Ina TechFM letterhead.\n\nRegards,\n${userName}\n${COMPANY.legalName}`);
    setTool("mail");
  }

  function downloadExcelSheet() {
    const html = buildExcelWorkbookHtml({
      title: sheetTitle,
      brand,
      client: sheetClient,
      gstPct,
      sheets,
      authorName: userName
    });
    const blob = new Blob(["\ufeff", html], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeFileSlug(sheetTitle, "workbook")}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function attachExcelAndEmail() {
    const html = buildExcelWorkbookHtml({
      title: sheetTitle,
      brand,
      client: sheetClient,
      gstPct,
      sheets,
      authorName: userName
    });
    const name = `${safeFileSlug(sheetTitle, "workbook")}.xls`;
    setAttachment({ name, contentType: "application/vnd.ms-excel", contentBase64: toBase64Utf8(html) });
    setSubject(sheetTitle || "Commercial Sheet — Ina TechFM");
    setMailBody(`${sheetClient ? `Dear ${sheetClient},\n\n` : "Dear Client,\n\n"}Please find attached the Excel workbook (${name}).\n\nRegards,\n${userName}\n${COMPANY.legalName}`);
    setTool("mail");
  }

  function downloadIcs() {
    const startDt = new Date(`${mtgDate}T${mtgStart}:00+05:30`);
    const endDt = new Date(startDt.getTime() + mtgMins * 60000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Ina TechFM//ITF Portal//EN",
      "BEGIN:VEVENT",
      `UID:${Date.now()}@inatechfm.com`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(startDt)}`,
      `DTEND:${fmt(endDt)}`,
      `SUMMARY:${mtgTitle}`,
      `DESCRIPTION:${mtgAgenda.replace(/\n/g, "\\n")}\\n\\n${COMPANY.legalName}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeFileSlug(mtgTitle, "meeting")}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const shareBar = (fileType: ShareFileType) => (
    <div style={{ marginTop: 6, padding: 14, background: "var(--itf-ground)", border: "1px solid var(--itf-line)", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", fontSize: 13 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span className="itf-muted">Access</span>
            <select
              className="itf-input"
              style={{ minHeight: 36, width: "auto" }}
              value={shareAccess}
              onChange={(e) => setShareAccess(e.target.value as ShareAccessMode)}
            >
              <option value="authenticated">Staff only (signed-in)</option>
              <option value="link">Anyone with link</option>
              <option value="private">Private (only me)</option>
            </select>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span className="itf-muted">Expires</span>
            <select
              className="itf-input"
              style={{ minHeight: 36, width: "auto" }}
              value={shareExpiry}
              onChange={(e) => setShareExpiry(e.target.value)}
            >
              <option value="never">Never</option>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
            </select>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input type="checkbox" checked={shareDownload} onChange={(e) => setShareDownload(e.target.checked)} />
            <span>Allow download</span>
          </label>
        </div>
        <button
          type="button"
          className="itf-btn"
          style={{ minHeight: 38, background: "var(--itf-blue-text)", borderColor: "var(--itf-blue-text)" }}
          disabled={shareBusy}
          onClick={() => createBrandedShare(fileType)}
        >
          {shareBusy ? "Creating link…" : "Share & Copy branded link"}
        </button>
      </div>
      {shareErr && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 13 }}>{shareErr}</p>}
      {shareResult && (
        <div role="status" style={{ fontSize: 13, color: "var(--itf-navy)", display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <span>Branded share link copied:</span>
          <a href={shareResult.url} target="_blank" rel="noopener" style={{ fontWeight: 600 }}>
            {shareResult.url}
          </a>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center" }}>
        <div className="itf-toggle" role="tablist" aria-label="M365 tools">
          <button type="button" style={{ gap: 8 }} aria-pressed={tool === "mail"} onClick={() => setTool("mail")}><OutlookIcon />Outlook</button>
          <button type="button" style={{ gap: 8 }} aria-pressed={tool === "word"} onClick={() => setTool("word")}><WordIcon />Word</button>
          <button type="button" style={{ gap: 8 }} aria-pressed={tool === "excel"} onClick={() => setTool("excel")}><ExcelIcon />Excel</button>
          <button type="button" style={{ gap: 8 }} aria-pressed={tool === "meeting"} onClick={() => setTool("meeting")}><TeamsMeetingIcon />Meeting</button>
          <button type="button" style={{ gap: 8 }} aria-pressed={tool === "files"} onClick={() => setTool("files")}><OneDriveIcon />Files</button>
        </div>
        <div className="itf-toggle" aria-label="Brand style">
          <button type="button" aria-pressed={brand === "ITF"} onClick={() => setBrand("ITF")}>Ina TechFM</button>
          <button type="button" aria-pressed={brand === "ISW"} onClick={() => setBrand("ISW")}>Ina SpaceWorks</button>
        </div>
      </div>

      {tool === "mail" && (
        <div className="itf-cols">
          <form onSubmit={sendMail} className="itf-card itf-cols__main" style={{ borderTop: "3px solid var(--itf-blue)" }}>
            <div className="itf-card-head">
              <h2 className="itf-card-title">Compose <b>client email</b></h2>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="itf-btn itf-btn--ghost"
                  style={{ minHeight: 32, padding: "0 10px", fontSize: 12 }}
                  onClick={() => {
                    setSubject("Proposal for Facility Management Services — Ina TechFM");
                    setMailBody(`Dear Client,\n\nThank you for your time during our site visit. Please find our technical proposal details.\n\nWarm regards,\n${userName}\n${COMPANY.legalName}`);
                  }}
                >
                  Proposal template
                </button>
                <button
                  type="button"
                  className="itf-btn itf-btn--ghost"
                  style={{ minHeight: 32, padding: "0 10px", fontSize: 12 }}
                  onClick={() => {
                    setSubject("Site Visit Confirmation");
                    setMailBody(`Dear Client,\n\nThis is to confirm our engineering team's site walk-through schedule.\n\nRegards,\n${userName}\n${COMPANY.legalName}`);
                  }}
                >
                  Site visit template
                </button>
              </div>
            </div>
            <div className="itf-grid-auto">
              <label className="itf-field">To<input className="itf-input" type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="client@company.com" required /></label>
              <label className="itf-field">CC (optional)<input className="itf-input" type="email" value={cc} onChange={(e) => setCc(e.target.value)} placeholder="manager@inatechfmglobal.com" /></label>
            </div>
            <label className="itf-field">Subject<input className="itf-input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject line" required /></label>
            <label className="itf-field">Message<textarea className="itf-input" rows={7} style={{ paddingBlock: 10, minHeight: 150 }} value={mailBody} onChange={(e) => setMailBody(e.target.value)} required /></label>
            {attachment && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "8px 12px", background: "var(--itf-tint)", fontSize: 13 }}>
                <span>Attached: <b>{attachment.name}</b></span>
                <button type="button" className="itf-btn itf-btn--ghost" style={{ minHeight: 30, padding: "0 10px", fontSize: 12 }} onClick={() => setAttachment(null)}>Remove</button>
              </div>
            )}
            {mailMsg && <p role="status" style={{ margin: 0, fontSize: 13, color: "var(--itf-blue-text)" }}>{mailMsg}</p>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="submit" className="itf-btn" disabled={mailBusy}>{mailBusy ? "Sending…" : "Send via Outlook (M365)"}</button>
            </div>
          </form>

          <aside className="itf-card itf-cols__side" style={{ background: ground }}>
            <p className="itf-eyebrow">Branded preview</p>
            <div style={{ background: "#fff", borderTop: "4px solid var(--itf-blue)", padding: 18, fontSize: 13 }}>
              <div style={{ fontWeight: 700, color: "var(--itf-blue-text)", fontSize: 16 }}>Ina <span style={{ fontWeight: 300 }}>TechFM</span></div>
              <div className="itf-muted" style={{ fontSize: 11, marginBottom: 12 }}>{brandLine}</div>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>{subject || "Email subject"}</div>
              <div style={{ whiteSpace: "pre-line", color: "var(--itf-body)" }}>{mailBody}</div>
              <hr style={{ border: 0, borderTop: "1px solid var(--itf-line-2)", margin: "14px 0 8px" }} />
              <div className="itf-muted" style={{ fontSize: 11 }}>{COMPANY.legalName} · {COMPANY.web}</div>
            </div>
          </aside>
        </div>
      )}

      {tool === "word" && (
        <div className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)", gap: 16 }}>
          <div className="itf-card-head">
            <h2 className="itf-card-title">Branded <b>Word document</b></h2>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button
                type="button"
                className="itf-btn itf-btn--ghost"
                style={{ minHeight: 32, padding: "0 10px", fontSize: 12 }}
                onClick={() => {
                  setDocTitle("Site Visit & Inspection Report");
                  setDocBody("<h2>1. Site Overview</h2><p>Date of visit: <br/>Location: </p><h2>2. Key Observations</h2><ul><li>Electrical &amp; DG panel condition</li><li>HVAC / Chiller status</li><li>Plumbing &amp; Fire safety</li></ul><h2>3. Recommended Actions</h2><ul><li>Immediate:</li><li>Preventive:</li></ul>");
                }}
              >
                Site report
              </button>
              <button
                type="button"
                className="itf-btn itf-btn--ghost"
                style={{ minHeight: 32, padding: "0 10px", fontSize: 12 }}
                onClick={() => {
                  setDocTitle("Minutes of Meeting");
                  setDocBody("<p><b>Attendees:</b> <br/><b>Date &amp; Time:</b> </p><h2>Key Decisions</h2><ol><li></li><li></li></ol><h2>Action Items</h2><ul><li>Owner | Task | Target Date</li></ul>");
                }}
              >
                MOM template
              </button>
              <button
                type="button"
                className="itf-btn itf-btn--ghost"
                style={{ minHeight: 32, padding: "0 10px", fontSize: 12 }}
                onClick={() => {
                  setDocTitle("");
                  setDocClient("");
                  setDocBody("<p><br/></p>");
                }}
              >
                Blank doc
              </button>
            </div>
          </div>
          <div className="itf-grid-auto">
            <label className="itf-field">Document title<input className="itf-input" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} /></label>
            <label className="itf-field">Prepared for (client)<input className="itf-input" value={docClient} onChange={(e) => setDocClient(e.target.value)} placeholder="Client name / company" /></label>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <a href="https://word.cloud.microsoft/" target="_blank" rel="noopener" className="itf-btn" style={{ gap: 8 }}>
              <WordIcon size={16} />Open Microsoft Word Web →
            </a>
            <button type="button" className="itf-btn itf-btn--ghost" onClick={() => openInOffice365("word")} disabled={tplBusy}>
              {tplBusy ? "Creating…" : `Clone ${brand} template to Word 365`}
            </button>
            <label className="itf-btn itf-btn--ghost" style={{ cursor: "pointer" }}>
              Import saved .docx → Ina Format
              <input
                type="file"
                accept=".docx"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) importFileToInaFormat(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <WordRichEditor title={docTitle} client={docClient} brandLine={brandLine} value={docBody} onChange={setDocBody} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="itf-btn itf-btn--ghost" onClick={attachWordAndEmail}>Attach Word (.doc) &amp; Email →</button>
            <button type="button" className="itf-btn itf-btn--ghost" onClick={downloadWordDoc}>Download (.doc)</button>
            <button type="button" className="itf-btn itf-btn--ghost" onClick={() => window.print()}>Print / PDF</button>
          </div>
          {tplMsg && (
            <p role="status" style={{ margin: 0, fontSize: 13, color: "var(--itf-blue-text)" }}>
              {tplMsg}{tplUrl ? <> — <a href={tplUrl} target="_blank" rel="noopener">Open in Word 365 →</a></> : null}
            </p>
          )}
          {shareBar("word")}
        </div>
      )}

      {tool === "excel" && (
        <div className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)", background: "#fff" }}>
          <div className="itf-card-head">
            <div>
              <p className="itf-eyebrow">{brandLine}</p>
              <h2 className="itf-card-title">Branded <b>Excel workbook</b></h2>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button
                type="button"
                className="itf-btn itf-btn--ghost"
                style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                onClick={() => {
                  setBrand("ISW");
                  setSheetTitle("ISW Interior Works BOQ");
                  setSheets([
                    {
                      name: "Kitchen & Wardrobes",
                      rows: [
                        { item: "Modular Kitchen & Loft", unit: "Lump sum", qty: 1, rate: 420000 },
                        { item: "Master Bedroom Wardrobe", unit: "Sq.ft", qty: 95, rate: 1850 }
                      ]
                    },
                    {
                      name: "Ceiling & Electrical",
                      rows: [{ item: "False Ceiling & Electrical", unit: "Sq.ft", qty: 850, rate: 140 }]
                    }
                  ]);
                  setActiveSheetIdx(0);
                }}
              >
                ISW BOQ preset
              </button>
              <button
                type="button"
                className="itf-btn itf-btn--ghost"
                style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                onClick={() => {
                  setSheetTitle("");
                  setSheetClient("");
                  setSheets([{ name: "Sheet 1", rows: [{ item: "", unit: "", qty: 1, rate: 0 }] }]);
                  setActiveSheetIdx(0);
                }}
              >
                Blank workbook
              </button>
              <button
                type="button"
                className="itf-btn itf-btn--ghost"
                style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                onClick={() => {
                  setSheets((prev) => [...prev, { name: `Sheet ${prev.length + 1}`, rows: [{ item: "", unit: "Unit", qty: 1, rate: 0 }] }]);
                  setActiveSheetIdx(sheets.length);
                }}
              >
                + Add sheet
              </button>
              <button
                type="button"
                className="itf-btn itf-btn--ghost"
                style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                onClick={() => updateCurrentRows((xs) => [...xs, { item: "New line item", unit: "Unit", qty: 1, rate: 0 }])}
              >
                + Add row
              </button>
            </div>
          </div>

          <div className="itf-grid-auto">
            <label className="itf-field">Workbook title<input className="itf-input" value={sheetTitle} onChange={(e) => setSheetTitle(e.target.value)} /></label>
            <label className="itf-field">Client (optional)<input className="itf-input" value={sheetClient} onChange={(e) => setSheetClient(e.target.value)} placeholder="Client name" /></label>
            <label className="itf-field">GST %<input className="itf-input" type="number" min={0} max={28} value={gstPct} onChange={(e) => setGstPct(Number(e.target.value))} /></label>
          </div>

          {/* Worksheet tabs */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }} role="tablist" aria-label="Worksheets">
            {sheets.map((sh, idx) => (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={idx === activeSheetIdx}
                onClick={() => setActiveSheetIdx(idx)}
                style={{
                  minHeight: 34,
                  padding: "0 14px",
                  border: idx === activeSheetIdx ? "1.5px solid var(--itf-navy)" : "1px solid var(--itf-line)",
                  background: idx === activeSheetIdx ? "var(--itf-navy)" : "#fff",
                  color: idx === activeSheetIdx ? "#fff" : "var(--itf-navy)",
                  font: "600 12px Poppins, Arial, sans-serif",
                  cursor: "pointer"
                }}
              >
                {sh.name}
              </button>
            ))}
          </div>

          <div className="itf-scroll-x">
            <table className="itf-prop__table">
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Item / Role</th>
                  <th style={{ textAlign: "left" }}>Unit / Shift</th>
                  <th className="itf-num">Qty</th>
                  <th className="itf-num">Rate (₹)</th>
                  <th className="itf-num">Amount (₹)</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td><input className="itf-input" style={{ minHeight: 36 }} value={r.item} onChange={(e) => updateCurrentRows((xs) => xs.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)))} /></td>
                    <td><input className="itf-input" style={{ minHeight: 36 }} value={r.unit} onChange={(e) => updateCurrentRows((xs) => xs.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x)))} /></td>
                    <td><input className="itf-input itf-num" style={{ minHeight: 36, width: 80 }} type="number" min={0} value={r.qty} onChange={(e) => updateCurrentRows((xs) => xs.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))} /></td>
                    <td><input className="itf-input itf-num" style={{ minHeight: 36, width: 110 }} type="number" min={0} value={r.rate} onChange={(e) => updateCurrentRows((xs) => xs.map((x, j) => (j === i ? { ...x, rate: Number(e.target.value) } : x)))} /></td>
                    <td className="itf-num" style={{ fontWeight: 600 }}>{inr((Number(r.qty) || 0) * (Number(r.rate) || 0))}</td>
                    <td className="itf-num">
                      {rows.length > 1 && (
                        <button type="button" className="itf-btn itf-btn--ghost" style={{ minHeight: 32, padding: "0 8px" }} onClick={() => updateCurrentRows((xs) => xs.filter((_, j) => j !== i))}>×</button>
                      )}
                    </td>
                  </tr>
                ))}
                <tr><td colSpan={4} style={{ textAlign: "right", fontWeight: 600 }}>Subtotal ({currentSheet.name})</td><td className="itf-num" style={{ fontWeight: 600 }}>₹{inr(subtotal)}</td><td /></tr>
                <tr><td colSpan={4} style={{ textAlign: "right" }}>GST ({gstPct}%)</td><td className="itf-num">₹{inr(gstAmt)}</td><td /></tr>
                <tr style={{ background: "var(--itf-tint)" }}><td colSpan={4} style={{ textAlign: "right", fontWeight: 700 }}>Grand Total</td><td className="itf-num" style={{ fontWeight: 700, fontSize: 16 }}>₹{inr(grandTotal)}</td><td /></tr>
              </tbody>
            </table>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <a href="https://excel.cloud.microsoft/" target="_blank" rel="noopener" className="itf-btn" style={{ gap: 8 }}>
              <ExcelIcon size={16} />Open Microsoft Excel Web →
            </a>
            <button type="button" className="itf-btn itf-btn--ghost" onClick={() => openInOffice365("excel")} disabled={tplBusy}>
              {tplBusy ? "Creating…" : `Clone ${brand} template to Excel 365`}
            </button>
            <label className="itf-btn itf-btn--ghost" style={{ cursor: "pointer" }}>
              Import saved .xlsx → Ina Format
              <input
                type="file"
                accept=".xlsx"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) importFileToInaFormat(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="itf-btn itf-btn--ghost" onClick={attachExcelAndEmail}>Attach Excel (.xls) &amp; Email →</button>
            <button type="button" className="itf-btn itf-btn--ghost" onClick={downloadExcelSheet}>Download (.xls)</button>
            <button type="button" className="itf-btn itf-btn--ghost" onClick={() => window.print()}>Print / PDF</button>
          </div>
          {tplMsg && (
            <p role="status" style={{ margin: 0, fontSize: 13, color: "var(--itf-blue-text)" }}>
              {tplMsg}{tplUrl ? <> — <a href={tplUrl} target="_blank" rel="noopener">Open in Excel 365 →</a></> : null}
            </p>
          )}
          {shareBar("excel")}
        </div>
      )}

      {tool === "meeting" && (
        <div className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)", maxWidth: 720 }}>
          <h2 className="itf-card-title">Create <b>meeting invite</b></h2>
          <div className="itf-grid-auto">
            <label className="itf-field">Meeting title<input className="itf-input" value={mtgTitle} onChange={(e) => setMtgTitle(e.target.value)} /></label>
            <label className="itf-field">Date (IST)<input className="itf-input" type="date" value={mtgDate} onChange={(e) => setMtgDate(e.target.value)} /></label>
            <label className="itf-field">Start time<input className="itf-input" type="time" value={mtgStart} onChange={(e) => setMtgStart(e.target.value)} /></label>
            <label className="itf-field">Duration (mins)<input className="itf-input" type="number" min={15} step={15} value={mtgMins} onChange={(e) => setMtgMins(Number(e.target.value))} /></label>
          </div>
          <label className="itf-field">Agenda<textarea className="itf-input" rows={4} style={{ paddingBlock: 10, minHeight: 100 }} value={mtgAgenda} onChange={(e) => setMtgAgenda(e.target.value)} /></label>
          <div>
            <button type="button" className="itf-btn" onClick={downloadIcs}>Download Outlook / Teams Invite (.ics)</button>
          </div>
        </div>
      )}

      {tool === "files" && (
        <section className="itf-card" style={{ borderTop: "3px solid var(--itf-blue)" }}>
          <h2 className="itf-card-title">Recent <b>M365 &amp; portal files</b></h2>
          {files.length === 0 ? (
            <p className="itf-muted" style={{ margin: 0 }}>No recent OneDrive/SharePoint files loaded yet (enable `ENABLE_M365_WRITE=true` with `Files.ReadWrite` consent to list OneDrive files here).</p>
          ) : (
            files.map((f) => {
              const canImport = /\.(docx|xlsx)$/i.test(f.name);
              return (
                <div key={f.id} className="itf-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
                  <span className="itf-pill itf-pill--info">{f.kind}</span>
                  <div style={{ flex: "1 1 220px" }}>
                    <b style={{ fontWeight: 600 }}>{f.name}</b>
                    <div className="itf-muted">{f.modified}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {canImport && (
                      <>
                        <button
                          type="button"
                          className="itf-btn"
                          style={{ minHeight: 36 }}
                          disabled={shareBusy}
                          onClick={() => downloadOnLetterhead(f)}
                        >
                          {f.name.toLowerCase().endsWith(".xlsx") ? "Download .xls (Letterhead)" : "Download .docx (Letterhead)"}
                        </button>
                        <button
                          type="button"
                          className="itf-btn itf-btn--ghost"
                          style={{ minHeight: 36 }}
                          disabled={shareBusy}
                          onClick={() => attachOnLetterhead(f)}
                        >
                          Attach &amp; Mail
                        </button>
                      </>
                    )}
                    {f.webUrl && <a href={f.webUrl} target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 36 }}>Open</a>}
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* My shared branded documents */}
      {myShares.length > 0 && (
        <section className="itf-card" aria-label="My shared branded documents">
          <h2 className="itf-card-title">My <b>shared links</b> ({myShares.length})</h2>
          {myShares.map((sh) => (
            <div key={sh.shareToken} className="itf-row" style={{ alignItems: "center", flexWrap: "wrap" }}>
              <span className="itf-pill itf-pill--new" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                {sh.fileType === "excel" ? <ExcelIcon size={12} /> : <WordIcon size={12} />}
                {sh.fileType.toUpperCase()}
              </span>
              <div style={{ flex: "1 1 240px" }}>
                <b style={{ fontWeight: 600 }}>{sh.title}</b>
                <div className="itf-muted">
                  {sh.accessMode === "link" ? "Anyone with link" : sh.accessMode === "private" ? "Private" : "Staff only"}
                  {sh.revokedAt ? " · Revoked" : sh.expiresAt ? ` · Expires ${new Date(sh.expiresAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}` : ""}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <a href={`/share/${sh.shareToken}`} target="_blank" rel="noopener" className="itf-btn itf-btn--ghost" style={{ minHeight: 34, padding: "0 12px" }}>Open</a>
                {!sh.revokedAt && (
                  <button type="button" className="itf-btn itf-btn--ghost" style={{ minHeight: 34, padding: "0 12px" }} onClick={() => revokeShare(sh.shareToken)}>
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
