import { COMPANY, ISW_BRAND } from "./config";

export type ShareFileType = "word" | "excel";
export type ShareAccessMode = "authenticated" | "link" | "private";

export type WordShareContent = {
  client?: string;
  body: string;
  format?: "text" | "html";
};

export type SheetRow = {
  item: string;
  unit: string;
  qty: number;
  rate: number;
};

export type ExcelSheet = {
  name: string;
  rows: SheetRow[];
};

export type ExcelShareContent = {
  client?: string;
  gstPct: number;
  sheets: ExcelSheet[];
  rawSheets?: { name: string; rows: string[][] }[];
};

export type ShareContent = WordShareContent | ExcelShareContent;

function escHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Strip scripts, iframes, and inline event handlers from rich Word HTML. */
export function sanitizeDocHtml(raw: string): string {
  return raw
    .replace(/<\s*(script|style|iframe|object|embed|form|input|button)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript\s*:/gi, "");
}

export function safeFileSlug(title: string, fallback = "document") {
  return (title || fallback).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || fallback;
}

export function buildWordDocumentHtml(opts: {
  title: string;
  brand: "ITF" | "ISW";
  client?: string;
  body: string;
  format?: "text" | "html";
  authorName: string;
  authorEmail?: string;
}) {
  const brandLine = opts.brand === "ISW" ? ISW_BRAND.line : COMPANY.tagline;
  const htmlBody =
    opts.format === "html"
      ? sanitizeDocHtml(opts.body)
      : escHtml(opts.body).replace(/\n/g, "<br/>");
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escHtml(opts.title)}</title></head>
<body style="font-family:Poppins,Calibri,Arial,sans-serif;color:#0B2A4A;margin:36px;">
  <div style="border-top:4px solid #2495D3;padding-top:16px;">
    <div style="font-size:20px;font-weight:700;color:#1A6FA3;">Ina <span style="font-weight:300;">TechFM</span></div>
    <div style="font-size:11px;color:#4F6275;margin-bottom:20px;">${escHtml(brandLine)}</div>
    <h1 style="font-size:24px;font-weight:700;color:#0B2A4A;margin:0 0 8px;">${escHtml(opts.title)}</h1>
    ${opts.client ? `<p style="font-size:13px;color:#4F6275;margin:0 0 18px;">Prepared for: <b>${escHtml(opts.client)}</b></p>` : ""}
    <div style="font-size:13px;line-height:1.7;color:#3E5266;">${htmlBody}</div>
    <hr style="border:0;border-top:1px solid #DCE4EC;margin:28px 0 12px;" />
    <div style="font-size:11px;color:#4F6275;">
      ${escHtml(COMPANY.legalName)} · ${escHtml(COMPANY.badge)} · ${escHtml(COMPANY.web)}<br/>
      Prepared by ${escHtml(opts.authorName)}${opts.authorEmail ? ` (${escHtml(opts.authorEmail)})` : ""}
    </div>
  </div>
</body></html>`;
}

export function buildExcelWorkbookHtml(opts: {
  title: string;
  brand: "ITF" | "ISW";
  client?: string;
  gstPct: number;
  sheets: ExcelSheet[];
  rawSheets?: { name: string; rows: string[][] }[];
  authorName: string;
}) {
  const brandLine = opts.brand === "ISW" ? ISW_BRAND.line : COMPANY.tagline;
  const sections =
    opts.rawSheets && opts.rawSheets.length > 0
      ? opts.rawSheets
          .map((sheet) => {
            const header = sheet.rows[0] ?? [];
            const body = sheet.rows.slice(1);
            const ths = header.map((c) => `<th style="padding:8px;text-align:left;">${escHtml(c)}</th>`).join("");
            const trs = body
              .map(
                (r) =>
                  `<tr>${header.map((_, ci) => `<td style="border:1px solid #DCE4EC;padding:6px 8px;">${escHtml(r[ci] ?? "")}</td>`).join("")}</tr>`
              )
              .join("");
            return `<table style="margin-bottom:24px;border-collapse:collapse;">
              <tr><td colspan="${Math.max(header.length, 1)}" style="font-size:15px;font-weight:700;color:#1A6FA3;padding:6px 0;">Sheet: ${escHtml(sheet.name)}</td></tr>
              <tr style="background:#0B2A4A;color:#FFFFFF;font-weight:600;">${ths}</tr>
              ${trs}
            </table>`;
          })
          .join("")
      : opts.sheets
          .map((sheet) => {
      const subtotal = sheet.rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.rate) || 0), 0);
      const gstAmt = Math.round((subtotal * opts.gstPct) / 100);
      const grandTotal = subtotal + gstAmt;
      const trs = sheet.rows
        .map(
          (r, i) => `<tr>
            <td style="border:1px solid #DCE4EC;padding:6px 8px;">${i + 1}</td>
            <td style="border:1px solid #DCE4EC;padding:6px 8px;">${escHtml(r.item)}</td>
            <td style="border:1px solid #DCE4EC;padding:6px 8px;">${escHtml(r.unit)}</td>
            <td style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;">${Number(r.qty) || 0}</td>
            <td style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;">${Number(r.rate) || 0}</td>
            <td style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;">${(Number(r.qty) || 0) * (Number(r.rate) || 0)}</td>
          </tr>`
        )
        .join("");
      return `<table style="margin-bottom:24px;border-collapse:collapse;">
        <tr><td colspan="6" style="font-size:15px;font-weight:700;color:#1A6FA3;padding:6px 0;">Sheet: ${escHtml(sheet.name)}</td></tr>
        <tr style="background:#0B2A4A;color:#FFFFFF;font-weight:600;">
          <th style="padding:8px;">#</th><th style="padding:8px;">Item / Role</th><th style="padding:8px;">Unit / Shift</th><th style="padding:8px;">Qty</th><th style="padding:8px;">Rate (INR)</th><th style="padding:8px;">Amount (INR)</th>
        </tr>
        ${trs}
        <tr><td colspan="5" style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;font-weight:600;">Subtotal</td><td style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;font-weight:600;">${subtotal}</td></tr>
        <tr><td colspan="5" style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;">GST (${opts.gstPct}%)</td><td style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;">${gstAmt}</td></tr>
        <tr style="background:#E3F0FA;font-weight:700;"><td colspan="5" style="border:1px solid #DCE4EC;padding:8px;text-align:right;">Total (INR)</td><td style="border:1px solid #DCE4EC;padding:8px;text-align:right;">${grandTotal}</td></tr>
      </table>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escHtml(opts.title)}</title></head>
<body style="font-family:Poppins,Calibri,Arial,sans-serif;color:#0B2A4A;">
  <h1 style="font-size:18px;font-weight:700;color:#1A6FA3;margin:0 0 4px;">Ina TechFM — ${escHtml(opts.title)}</h1>
  <p style="font-size:11px;color:#4F6275;margin:0 0 16px;">${escHtml(brandLine)}${opts.client ? ` · Client: ${escHtml(opts.client)}` : ""} · Prepared by ${escHtml(opts.authorName)}</p>
  ${sections}
  <p style="font-size:11px;color:#4F6275;">Issued by ${escHtml(COMPANY.legalName)} · ${escHtml(COMPANY.web)}</p>
</body></html>`;
}

