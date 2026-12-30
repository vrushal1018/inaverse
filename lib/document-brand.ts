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

/** Wraps converted Word content in the Ina TechFM Proposal design (/p/itf-sample-7f3k9q2m). */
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
  const dateLabel = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escHtml(opts.title)}</title></head>
<body style="font-family:Poppins,Calibri,Arial,sans-serif;color:#0B2A4A;margin:0;padding:0;background:#F3F6F9;">
  <!-- Top Header Band -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-bottom:2px solid #2495D3;">
    <tr>
      <td style="padding:18px 36px;font-size:20px;font-weight:700;color:#1A6FA3;">
        ina <span style="font-size:12px;letter-spacing:0.14em;font-weight:600;">TECH FM</span>
      </td>
      <td style="padding:18px 36px;text-align:right;font-size:12px;color:#4F6275;">
        ${escHtml(COMPANY.web)}
      </td>
    </tr>
  </table>

  <!-- Signature Proposal Hero Band -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F3F6F9;">
    <tr>
      <td style="padding:36px 36px 28px;vertical-align:top;">
        <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#1A6FA3;font-weight:600;margin-bottom:8px;">
          ${opts.client ? `DOCUMENT FOR ${escHtml(opts.client.toUpperCase())}` : escHtml(brandLine.toUpperCase())}
        </div>
        <h1 style="font-size:28px;font-weight:700;color:#0B2A4A;margin:0 0 12px;line-height:1.15;">${escHtml(opts.title)}</h1>
        <div style="font-size:12px;color:#4F6275;">
          Prepared by <b style="color:#0B2A4A;">${escHtml(opts.authorName)}</b>${opts.authorEmail ? ` (${escHtml(opts.authorEmail)})` : ""} &nbsp;·&nbsp; Date <b style="color:#0B2A4A;">${escHtml(dateLabel)}</b>
        </div>
      </td>
      <td style="padding:36px 36px 28px;text-align:right;vertical-align:middle;width:190px;">
        <div style="display:inline-block;background:#0B2A4A;color:#FFFFFF;font-size:10px;font-weight:600;padding:8px 12px;letter-spacing:0.05em;">
          ${escHtml(COMPANY.badge)}
        </div>
      </td>
    </tr>
  </table>

  <!-- Centered White About Us Band -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-top:1px solid #DCE4EC;border-bottom:1px solid #DCE4EC;">
    <tr>
      <td style="padding:26px 48px;text-align:center;">
        <div style="font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#1A6FA3;font-weight:600;margin-bottom:6px;">ABOUT US</div>
        <div style="font-size:20px;color:#0B2A4A;margin-bottom:8px;">Empowering people, <b>enriching assets.</b></div>
        <div style="font-size:12px;color:#3E5266;line-height:1.6;">
          Ina TechFM runs the technical side of buildings: the engineers, technicians and systems that keep offices, plants and residences working. Interior works come from our own brand, Ina SpaceWorks.
        </div>
      </td>
    </tr>
  </table>

  <!-- Document Content Band -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#E9EFF5;">
    <tr>
      <td style="padding:28px 36px;">
        <div style="font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#1A6FA3;font-weight:600;margin-bottom:6px;">DOCUMENT CONTENT</div>
        <div style="background:#FFFFFF;border-top:4px solid #2495D3;padding:28px 32px;font-size:13px;line-height:1.75;color:#3E5266;">
          ${htmlBody}
        </div>
      </td>
    </tr>
  </table>

  <!-- Signature Blue Details Band -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#1A6FA3;color:#FFFFFF;">
    <tr>
      <td style="padding:22px 36px;font-size:12px;line-height:1.7;">
        <div style="font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#D8E9F5;font-weight:600;margin-bottom:4px;">DOCUMENT DETAILS</div>
        <b style="font-size:15px;">Issued via ${escHtml(COMPANY.shortName)}</b><br/>
        Format: Microsoft Word · Prepared by ${escHtml(opts.authorName)} · ${escHtml(dateLabel)}
      </td>
    </tr>
  </table>

  <!-- Dark Navy Footer -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0B2A4A;color:#D3DEE9;">
    <tr>
      <td style="padding:18px 36px;font-size:11px;">
        <b style="color:#FFFFFF;">${escHtml(COMPANY.legalName)}</b> · ${escHtml(COMPANY.tagline)}
      </td>
      <td style="padding:18px 36px;text-align:right;font-size:11px;">
        ${escHtml(COMPANY.web)}
      </td>
    </tr>
  </table>
</body></html>`;
}

/** Wraps converted Excel content in the Ina TechFM Proposal design (/p/itf-sample-7f3k9q2m). */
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
  const dateLabel = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const sections =
    opts.rawSheets && opts.rawSheets.length > 0
      ? opts.rawSheets
          .map((sheet) => {
            const header = sheet.rows[0] ?? [];
            const body = sheet.rows.slice(1);
            const ths = header
              .map((c) => `<th style="padding:10px 8px;text-align:left;background:#0B2A4A;color:#FFFFFF;font-weight:600;">${escHtml(c)}</th>`)
              .join("");
            const trs = body
              .map(
                (r) =>
                  `<tr>${header.map((_, ci) => `<td style="border:1px solid #DCE4EC;padding:8px;background:#FFFFFF;color:#0B2A4A;">${escHtml(r[ci] ?? "")}</td>`).join("")}</tr>`
              )
              .join("");
            return `<table width="100%" style="margin-bottom:24px;border-collapse:collapse;">
              <tr><td colspan="${Math.max(header.length, 1)}" style="font-size:14px;font-weight:700;color:#1A6FA3;padding:6px 0;">Worksheet: ${escHtml(sheet.name)}</td></tr>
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
                  <td style="border:1px solid #DCE4EC;padding:8px;background:#FFFFFF;">${i + 1}</td>
                  <td style="border:1px solid #DCE4EC;padding:8px;background:#FFFFFF;">${escHtml(r.item)}</td>
                  <td style="border:1px solid #DCE4EC;padding:8px;background:#FFFFFF;">${escHtml(r.unit)}</td>
                  <td style="border:1px solid #DCE4EC;padding:8px;background:#FFFFFF;text-align:right;">${Number(r.qty) || 0}</td>
                  <td style="border:1px solid #DCE4EC;padding:8px;background:#FFFFFF;text-align:right;">${Number(r.rate) || 0}</td>
                  <td style="border:1px solid #DCE4EC;padding:8px;background:#FFFFFF;text-align:right;font-weight:600;">${(Number(r.qty) || 0) * (Number(r.rate) || 0)}</td>
                </tr>`
              )
              .join("");
            return `<table width="100%" style="margin-bottom:24px;border-collapse:collapse;">
              <tr><td colspan="6" style="font-size:14px;font-weight:700;color:#1A6FA3;padding:6px 0;">Worksheet: ${escHtml(sheet.name)}</td></tr>
              <tr style="background:#0B2A4A;color:#FFFFFF;font-weight:600;">
                <th style="padding:10px 8px;text-align:left;">#</th>
                <th style="padding:10px 8px;text-align:left;">Item / Role</th>
                <th style="padding:10px 8px;text-align:left;">Unit / Shift</th>
                <th style="padding:10px 8px;text-align:right;">Qty</th>
                <th style="padding:10px 8px;text-align:right;">Rate (INR)</th>
                <th style="padding:10px 8px;text-align:right;">Amount (INR)</th>
              </tr>
              ${trs}
              <tr><td colspan="5" style="border:1px solid #DCE4EC;padding:8px;text-align:right;font-weight:600;background:#FFFFFF;">Subtotal</td><td style="border:1px solid #DCE4EC;padding:8px;text-align:right;font-weight:600;background:#FFFFFF;">${subtotal}</td></tr>
              <tr><td colspan="5" style="border:1px solid #DCE4EC;padding:8px;text-align:right;background:#FFFFFF;">GST (${opts.gstPct}%)</td><td style="border:1px solid #DCE4EC;padding:8px;text-align:right;background:#FFFFFF;">${gstAmt}</td></tr>
              <tr style="background:#E3F0FA;font-weight:700;"><td colspan="5" style="border:1px solid #DCE4EC;padding:10px 8px;text-align:right;">Grand Total (INR)</td><td style="border:1px solid #DCE4EC;padding:10px 8px;text-align:right;font-size:14px;">${grandTotal}</td></tr>
            </table>`;
          })
          .join("");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escHtml(opts.title)}</title></head>
<body style="font-family:Poppins,Calibri,Arial,sans-serif;color:#0B2A4A;background:#F3F6F9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-bottom:2px solid #2495D3;margin-bottom:16px;">
    <tr>
      <td style="padding:14px 18px;font-size:18px;font-weight:700;color:#1A6FA3;">ina <span style="font-size:11px;letter-spacing:0.14em;">TECH FM</span></td>
      <td style="padding:14px 18px;text-align:right;font-size:11px;color:#4F6275;">${escHtml(COMPANY.badge)} · ${escHtml(COMPANY.web)}</td>
    </tr>
  </table>
  <h1 style="font-size:20px;font-weight:700;color:#0B2A4A;margin:0 0 4px;">${escHtml(opts.title)}</h1>
  <p style="font-size:12px;color:#4F6275;margin:0 0 18px;">
    ${escHtml(brandLine)}${opts.client ? ` · Prepared for: <b>${escHtml(opts.client)}</b>` : ""} · Prepared by ${escHtml(opts.authorName)} · ${escHtml(dateLabel)}
  </p>
  ${sections}
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0B2A4A;color:#D3DEE9;margin-top:20px;">
    <tr>
      <td style="padding:14px 18px;font-size:11px;"><b style="color:#FFFFFF;">${escHtml(COMPANY.legalName)}</b> · ${escHtml(COMPANY.tagline)}</td>
      <td style="padding:14px 18px;text-align:right;font-size:11px;">${escHtml(COMPANY.web)}</td>
    </tr>
  </table>
</body></html>`;
}
