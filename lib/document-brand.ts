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

function publicBaseUrl(): string {
  return (process.env.NEXTAUTH_URL || "https://inaverse.vercel.app").replace(/\/$/, "");
}

/**
 * Exact A4 letterhead replicated from Ina_SpaceWorks_letterhead.html
 * (794px × 1123px, Poppins, #2494d4 accent bar, #d5d5d5 rules, bottom-right i watermark).
 * No share link, no "About us" block, no extra filler.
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
  const baseUrl = publicBaseUrl();
  const logoUrl = isIsw ? `${baseUrl}/ina-spaceworks-logo.png` : `${baseUrl}/ina-techfm-logo.png`;
  const logoAlt = isIsw ? "Ina SpaceWorks" : "Ina TechFM";
  const watermarkUrl = `${baseUrl}/ina-i-watermark.png`;
  const contactEmail = isIsw ? LETTERHEAD.email : opts.authorEmail || LETTERHEAD.email;
  const contactWeb = isIsw ? LETTERHEAD.web : COMPANY.web;

  return `<!DOCTYPE html>
<html lang="en" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${escHtml(opts.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0; background: #ffffff; color: #1a1a1a; font-family: 'Poppins', sans-serif; }
  .lh-page { width: 794px; min-height: 1123px; position: relative; overflow: hidden; background: #ffffff; color: #1a1a1a; font-family: 'Poppins', sans-serif; margin: 0 auto; }
  .lh-body { padding: 160px 64px 136px 64px; font-size: 12.5px; line-height: 1.75; color: #1a1a1a; position: relative; z-index: 1; }
  .lh-body p { margin: 0 0 10px 0; }
  .lh-body h1, .lh-body h2, .lh-body h3 { color: #1a1a1a; margin: 16px 0 8px; }
  .lh-body table { border-collapse: collapse; width: 100%; margin: 12px 0; }
  .lh-body th, .lh-body td { border: 1px solid #d5d5d5; padding: 6px 8px; font-size: 12px; }
  @media print { body { background: #ffffff; } .lh-page { margin: 0; width: 100%; min-height: 100vh; } }
</style>
</head>
<body>
<div class="lh-page" data-canvas-width="794" data-canvas-height="1123" data-document-role="page" data-label="A4 letterhead">
  <img src="${logoUrl}" alt="${escHtml(logoAlt)}" style="position:absolute;left:64px;top:48px;width:184px;height:auto;">
  <div style="position:absolute;right:64px;top:52px;text-align:right;font-size:11px;line-height:18px;color:#4d4d4d;">
    <div style="font-weight:600;color:#1a1a1a;">${escHtml(LETTERHEAD.phone)}</div>
    <div>${escHtml(contactEmail)}</div>
    <div>${escHtml(contactWeb)}</div>
  </div>
  <div style="position:absolute;left:64px;right:64px;top:132px;height:1px;background:#d5d5d5;"></div>
  <div style="position:absolute;left:64px;top:131px;width:56px;height:3px;background:#2494d4;"></div>

  <div class="lh-body">
    ${htmlBody}
  </div>

  <img src="${watermarkUrl}" alt="" style="position:absolute;right:0;bottom:0;width:88px;height:auto;pointer-events:none;">
  <div style="position:absolute;left:64px;right:150px;bottom:40px;">
    <div style="display:flex;gap:28px;font-size:13px;font-weight:300;color:#6b6b6b;padding-bottom:12px;border-bottom:1px solid #d5d5d5;">
      <span><span style="letter-spacing:3px;">design</span><b style="font-weight:600;color:#1a1a1a;">works</b></span>
      <span><span style="letter-spacing:3px;">build</span><b style="font-weight:600;color:#1a1a1a;">works</b></span>
      <span><span style="letter-spacing:3px;">manage</span><b style="font-weight:600;color:#1a1a1a;">works</b></span>
      <span><span style="letter-spacing:3px;">care</span><b style="font-weight:600;color:#1a1a1a;">works</b></span>
    </div>
    <div style="margin-top:10px;font-size:10.5px;line-height:17px;color:#4d4d4d;">${escHtml(LETTERHEAD.address)}<br><b style="font-weight:600;color:#1a1a1a;">${escHtml(isIsw ? LETTERHEAD.subline : COMPANY.legalName)}</b></div>
  </div>
</div>
</body>
</html>`;
}

/**
 * Exact A4 letterhead replicated from Ina_SpaceWorks_letterhead.html for Excel (.xls) exports.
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
  const baseUrl = publicBaseUrl();
  const logoUrl = isIsw ? `${baseUrl}/ina-spaceworks-logo.png` : `${baseUrl}/ina-techfm-logo.png`;
  const logoAlt = isIsw ? "Ina SpaceWorks" : "Ina TechFM";
  const watermarkUrl = `${baseUrl}/ina-i-watermark.png`;
  const contactWeb = isIsw ? LETTERHEAD.web : COMPANY.web;

  const sections =
    opts.rawSheets && opts.rawSheets.length > 0
      ? opts.rawSheets
          .map((sheet) => {
            const header = sheet.rows[0] ?? [];
            const body = sheet.rows.slice(1);
            const ths = header
              .map((c) => `<th style="padding:7px 8px;text-align:left;background:#1a1a1a;color:#ffffff;font-weight:600;border:1px solid #d5d5d5;font-size:11px;">${escHtml(c)}</th>`)
              .join("");
            const trs = body
              .map(
                (r) =>
                  `<tr>${header.map((_, ci) => `<td style="border:1px solid #d5d5d5;padding:6px 8px;color:#1a1a1a;font-size:11px;">${escHtml(r[ci] ?? "")}</td>`).join("")}</tr>`
              )
              .join("");
            return `<table width="100%" style="margin-bottom:20px;border-collapse:collapse;">
              <tr><td colspan="${Math.max(header.length, 1)}" style="font-size:12px;font-weight:600;color:#2494d4;padding:6px 0;">${escHtml(sheet.name)}</td></tr>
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
                  <td style="border:1px solid #d5d5d5;padding:6px 8px;font-size:11px;">${i + 1}</td>
                  <td style="border:1px solid #d5d5d5;padding:6px 8px;font-size:11px;">${escHtml(r.item)}</td>
                  <td style="border:1px solid #d5d5d5;padding:6px 8px;font-size:11px;">${escHtml(r.unit)}</td>
                  <td style="border:1px solid #d5d5d5;padding:6px 8px;text-align:right;font-size:11px;">${Number(r.qty) || 0}</td>
                  <td style="border:1px solid #d5d5d5;padding:6px 8px;text-align:right;font-size:11px;">${Number(r.rate) || 0}</td>
                  <td style="border:1px solid #d5d5d5;padding:6px 8px;text-align:right;font-weight:600;font-size:11px;">${(Number(r.qty) || 0) * (Number(r.rate) || 0)}</td>
                </tr>`
              )
              .join("");
            return `<table width="100%" style="margin-bottom:20px;border-collapse:collapse;">
              <tr><td colspan="6" style="font-size:12px;font-weight:600;color:#2494d4;padding:6px 0;">${escHtml(sheet.name)}</td></tr>
              <tr style="background:#1a1a1a;color:#ffffff;font-weight:600;font-size:11px;">
                <th style="padding:7px 8px;text-align:left;">#</th>
                <th style="padding:7px 8px;text-align:left;">Item / Role</th>
                <th style="padding:7px 8px;text-align:left;">Unit / Shift</th>
                <th style="padding:7px 8px;text-align:right;">Qty</th>
                <th style="padding:7px 8px;text-align:right;">Rate (INR)</th>
                <th style="padding:7px 8px;text-align:right;">Amount (INR)</th>
              </tr>
              ${trs}
              <tr><td colspan="5" style="border:1px solid #d5d5d5;padding:6px 8px;text-align:right;font-weight:600;font-size:11px;">Subtotal</td><td style="border:1px solid #d5d5d5;padding:6px 8px;text-align:right;font-weight:600;font-size:11px;">${subtotal}</td></tr>
              <tr><td colspan="5" style="border:1px solid #d5d5d5;padding:6px 8px;text-align:right;font-size:11px;">GST (${opts.gstPct}%)</td><td style="border:1px solid #d5d5d5;padding:6px 8px;text-align:right;font-size:11px;">${gstAmt}</td></tr>
              <tr style="background:#edf6fc;font-weight:600;font-size:11px;"><td colspan="5" style="border:1px solid #d5d5d5;padding:7px 8px;text-align:right;">Grand Total (INR)</td><td style="border:1px solid #d5d5d5;padding:7px 8px;text-align:right;">${grandTotal}</td></tr>
            </table>`;
          })
          .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escHtml(opts.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0; background: #ffffff; color: #1a1a1a; font-family: 'Poppins', sans-serif; }
  .lh-page { width: 794px; min-height: 1123px; position: relative; overflow: hidden; background: #ffffff; color: #1a1a1a; font-family: 'Poppins', sans-serif; margin: 0 auto; }
  .lh-body { padding: 156px 64px 136px 64px; position: relative; z-index: 1; }
</style>
</head>
<body>
<div class="lh-page" data-canvas-width="794" data-canvas-height="1123" data-document-role="page" data-label="A4 letterhead">
  <img src="${logoUrl}" alt="${escHtml(logoAlt)}" style="position:absolute;left:64px;top:48px;width:184px;height:auto;">
  <div style="position:absolute;right:64px;top:52px;text-align:right;font-size:11px;line-height:18px;color:#4d4d4d;">
    <div style="font-weight:600;color:#1a1a1a;">${escHtml(LETTERHEAD.phone)}</div>
    <div>${escHtml(LETTERHEAD.email)}</div>
    <div>${escHtml(contactWeb)}</div>
  </div>
  <div style="position:absolute;left:64px;right:64px;top:132px;height:1px;background:#d5d5d5;"></div>
  <div style="position:absolute;left:64px;top:131px;width:56px;height:3px;background:#2494d4;"></div>

  <div class="lh-body">
    <div style="font-size:15px;font-weight:600;color:#1a1a1a;margin:0 0 14px;">${escHtml(opts.title)}</div>
    ${sections}
  </div>

  <img src="${watermarkUrl}" alt="" style="position:absolute;right:0;bottom:0;width:88px;height:auto;pointer-events:none;">
  <div style="position:absolute;left:64px;right:150px;bottom:40px;">
    <div style="display:flex;gap:28px;font-size:13px;font-weight:300;color:#6b6b6b;padding-bottom:12px;border-bottom:1px solid #d5d5d5;">
      <span><span style="letter-spacing:3px;">design</span><b style="font-weight:600;color:#1a1a1a;">works</b></span>
      <span><span style="letter-spacing:3px;">build</span><b style="font-weight:600;color:#1a1a1a;">works</b></span>
      <span><span style="letter-spacing:3px;">manage</span><b style="font-weight:600;color:#1a1a1a;">works</b></span>
      <span><span style="letter-spacing:3px;">care</span><b style="font-weight:600;color:#1a1a1a;">works</b></span>
    </div>
    <div style="margin-top:10px;font-size:10.5px;line-height:17px;color:#4d4d4d;">${escHtml(LETTERHEAD.address)}<br><b style="font-weight:600;color:#1a1a1a;">${escHtml(isIsw ? LETTERHEAD.subline : COMPANY.legalName)}</b></div>
  </div>
</div>
</body>
</html>`;
}
