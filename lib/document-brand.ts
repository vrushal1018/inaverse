import { COMPANY } from "./config";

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

const LETTERHEAD = {
  phone: "+91 9156 802 555",
  email: "evolve@inaspaceworks.com",
  web: "inaspaceworks.com",
  address: "1st Floor, C-Wing, MBC Park, G.B. Road, Kasarvadavli, Thane West 400 615",
  subline: "An interior vertical of Ina TechFM"
};

/**
 * Clean official Ina letterhead for Word (.doc) downloads — no "About us" block,
 * no share link, no extra filler. Just header, your exact content, and footer.
 */
export function buildWordDocumentHtml(opts: {
  title: string;
  brand: "ITF" | "ISW";
  client?: string;
  body: string;
  format?: "text" | "html";
  authorName: string;
  authorEmail?: string;
}) {
  const isIsw = opts.brand === "ISW";
  const htmlBody =
    opts.format === "html"
      ? sanitizeDocHtml(opts.body)
      : escHtml(opts.body).replace(/\n/g, "<br/>");
  const contactEmail = isIsw ? LETTERHEAD.email : opts.authorEmail || LETTERHEAD.email;
  const contactWeb = isIsw ? LETTERHEAD.web : COMPANY.web;

  const brandBlock = isIsw
    ? `<div style="line-height:1.05;">
        <div style="font-size:24px;font-weight:700;color:#2495D3;letter-spacing:-0.02em;">ina</div>
        <div style="font-size:19px;color:#1C2430;letter-spacing:0.06em;">space <b style="font-weight:700;">works</b></div>
      </div>`
    : `<div style="line-height:1.05;">
        <div style="font-size:24px;font-weight:700;color:#2495D3;letter-spacing:-0.02em;">ina</div>
        <div style="font-size:13px;font-weight:700;color:#1A6FA3;letter-spacing:0.18em;">TECH FM</div>
      </div>`;

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${escHtml(opts.title)}</title>
<style>
  @page { size: A4; margin: 18mm 18mm 20mm 18mm; }
  body { font-family: Poppins, Calibri, Arial, sans-serif; color: #1C2430; margin: 0; padding: 0; background: #FFFFFF; }
  p { margin: 0 0 10px 0; line-height: 1.65; }
  table.doc-content-table { border-collapse: collapse; width: 100%; }
  table.doc-content-table th, table.doc-content-table td { border: 1px solid #DCE4EC; padding: 6px 8px; }
</style>
</head>
<body style="font-family:Poppins,Calibri,Arial,sans-serif;color:#1C2430;margin:0;padding:24px 36px;background:#FFFFFF;">
  <!-- Letterhead Header -->
  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
    <tr>
      <td valign="middle" style="padding-bottom:14px;">${brandBlock}</td>
      <td valign="middle" align="right" style="padding-bottom:14px;font-size:11px;line-height:1.6;color:#3E4C59;">
        <b style="color:#0B2A4A;font-size:12px;">${escHtml(LETTERHEAD.phone)}</b><br/>
        ${escHtml(contactEmail)}<br/>
        ${escHtml(contactWeb)}
      </td>
    </tr>
  </table>

  <!-- Signature Short Blue Accent Bar + Thin Full-Width Line -->
  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:28px;">
    <tr>
      <td style="width:72px;height:4px;background:#2495D3;font-size:1px;line-height:1px;">&nbsp;</td>
      <td style="height:1px;border-bottom:1px solid #CBD5E1;font-size:1px;line-height:1px;">&nbsp;</td>
    </tr>
  </table>

  <!-- Main Document Body (pure white letterhead canvas) -->
  <div style="min-height:660px;font-size:13px;line-height:1.7;color:#1C2430;">
    ${htmlBody}
  </div>

  <!-- Letterhead Footer -->
  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:42px;">
    <tr>
      <td style="padding-bottom:8px;font-size:11px;letter-spacing:0.06em;color:#64748B;">
        design <b style="color:#0B2A4A;">works</b> &nbsp;&nbsp;&nbsp;&nbsp;
        build <b style="color:#0B2A4A;">works</b> &nbsp;&nbsp;&nbsp;&nbsp;
        manage <b style="color:#0B2A4A;">works</b> &nbsp;&nbsp;&nbsp;&nbsp;
        care <b style="color:#0B2A4A;">works</b>
      </td>
    </tr>
    <tr>
      <td style="border-top:1px solid #CBD5E1;padding-top:10px;font-size:10px;line-height:1.6;color:#475569;">
        ${escHtml(LETTERHEAD.address)}<br/>
        <b style="color:#0B2A4A;">${escHtml(isIsw ? LETTERHEAD.subline : COMPANY.legalName)}</b>
      </td>
    </tr>
  </table>
</body></html>`;
}

/**
 * Clean official Ina letterhead for Excel (.xls) downloads — same minimal
 * header, formatted spreadsheet tables, and footer.
 */
export function buildExcelWorkbookHtml(opts: {
  title: string;
  brand: "ITF" | "ISW";
  client?: string;
  gstPct: number;
  sheets: ExcelSheet[];
  rawSheets?: { name: string; rows: string[][] }[];
  authorName: string;
}) {
  const isIsw = opts.brand === "ISW";
  const contactWeb = isIsw ? LETTERHEAD.web : COMPANY.web;

  const sections =
    opts.rawSheets && opts.rawSheets.length > 0
      ? opts.rawSheets
          .map((sheet) => {
            const header = sheet.rows[0] ?? [];
            const body = sheet.rows.slice(1);
            const ths = header
              .map((c) => `<th style="padding:8px;text-align:left;background:#0B2A4A;color:#FFFFFF;font-weight:600;border:1px solid #0B2A4A;">${escHtml(c)}</th>`)
              .join("");
            const trs = body
              .map(
                (r) =>
                  `<tr>${header.map((_, ci) => `<td style="border:1px solid #DCE4EC;padding:6px 8px;color:#1C2430;">${escHtml(r[ci] ?? "")}</td>`).join("")}</tr>`
              )
              .join("");
            return `<table width="100%" style="margin-bottom:22px;border-collapse:collapse;">
              <tr><td colspan="${Math.max(header.length, 1)}" style="font-size:13px;font-weight:700;color:#2495D3;padding:6px 0;">${escHtml(sheet.name)}</td></tr>
              <tr>${ths}</tr>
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
                  <td style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;font-weight:600;">${(Number(r.qty) || 0) * (Number(r.rate) || 0)}</td>
                </tr>`
              )
              .join("");
            return `<table width="100%" style="margin-bottom:22px;border-collapse:collapse;">
              <tr><td colspan="6" style="font-size:13px;font-weight:700;color:#2495D3;padding:6px 0;">${escHtml(sheet.name)}</td></tr>
              <tr style="background:#0B2A4A;color:#FFFFFF;font-weight:600;">
                <th style="padding:8px;text-align:left;">#</th>
                <th style="padding:8px;text-align:left;">Item / Role</th>
                <th style="padding:8px;text-align:left;">Unit / Shift</th>
                <th style="padding:8px;text-align:right;">Qty</th>
                <th style="padding:8px;text-align:right;">Rate (INR)</th>
                <th style="padding:8px;text-align:right;">Amount (INR)</th>
              </tr>
              ${trs}
              <tr><td colspan="5" style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;font-weight:600;">Subtotal</td><td style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;font-weight:600;">${subtotal}</td></tr>
              <tr><td colspan="5" style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;">GST (${opts.gstPct}%)</td><td style="border:1px solid #DCE4EC;padding:6px 8px;text-align:right;">${gstAmt}</td></tr>
              <tr style="background:#E3F0FA;font-weight:700;"><td colspan="5" style="border:1px solid #DCE4EC;padding:8px;text-align:right;">Grand Total (INR)</td><td style="border:1px solid #DCE4EC;padding:8px;text-align:right;">${grandTotal}</td></tr>
            </table>`;
          })
          .join("");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escHtml(opts.title)}</title></head>
<body style="font-family:Poppins,Calibri,Arial,sans-serif;color:#1C2430;background:#FFFFFF;">
  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
    <tr>
      <td style="font-size:18px;font-weight:700;color:#2495D3;padding-bottom:8px;">
        ina <span style="font-size:13px;color:#1C2430;letter-spacing:0.08em;">${isIsw ? "space works" : "TECH FM"}</span>
      </td>
      <td align="right" style="font-size:10px;color:#475569;padding-bottom:8px;">
        ${escHtml(LETTERHEAD.phone)} · ${escHtml(LETTERHEAD.email)} · ${escHtml(contactWeb)}
      </td>
    </tr>
    <tr>
      <td style="border-top:3px solid #2495D3;width:80px;height:4px;">&nbsp;</td>
      <td style="border-top:1px solid #CBD5E1;height:4px;">&nbsp;</td>
    </tr>
  </table>
  <div style="margin:12px 0 16px;font-size:16px;font-weight:700;color:#0B2A4A;">${escHtml(opts.title)}</div>
  ${sections}
  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:20px;">
    <tr>
      <td style="padding-bottom:6px;font-size:10px;color:#64748B;">design <b>works</b> &nbsp;&nbsp; build <b>works</b> &nbsp;&nbsp; manage <b>works</b> &nbsp;&nbsp; care <b>works</b></td>
    </tr>
    <tr>
      <td style="border-top:1px solid #CBD5E1;padding-top:6px;font-size:10px;color:#475569;">
        ${escHtml(LETTERHEAD.address)} — <b>${escHtml(isIsw ? LETTERHEAD.subline : COMPANY.legalName)}</b>
      </td>
    </tr>
  </table>
</body></html>`;
}
