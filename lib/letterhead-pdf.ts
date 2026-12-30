import fs from "fs";
import path from "path";
import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, rgb } from "pdf-lib";
import { COMPANY } from "./config";

const LETTERHEAD = {
  phone: "+91 9156 802 555",
  email: "evolve@inaspaceworks.com",
  web: "inaspaceworks.com",
  address: "1st Floor, C-Wing, MBC Park, G.B. Road, Kasarvadavli, Thane West 400 615",
  subline: "An interior vertical of Ina TechFM"
};

// A4 dimensions in PDF points (794px x 1123px scaled by ~0.75)
const A4_W = 595.28;
const A4_H = 841.89;
const S = A4_W / 794; // 0.74972

const MARGIN_X = 64 * S; // ~48pt
const CONTENT_W = A4_W - MARGIN_X * 2; // ~499.3pt
const BODY_TOP_Y = A4_H - 160 * S; // ~722pt
const BODY_BOTTOM_Y = 136 * S; // ~102pt

const WHITE = rgb(1, 1, 1);
const DARK = rgb(0x1a / 255, 0x1a / 255, 0x1a / 255);
const BODY = rgb(0x4d / 255, 0x4d / 255, 0x4d / 255);
const MUTED = rgb(0x6b / 255, 0x6b / 255, 0x6b / 255);
const RULE = rgb(0xd5 / 255, 0xd5 / 255, 0xd5 / 255);
const BLUE = rgb(0x24 / 255, 0x94 / 255, 0xd4 / 255);
const HEADER_FILL = rgb(0xf3 / 255, 0xf6 / 255, 0xf9 / 255);

function readPublicAsset(fileName: string): Buffer | null {
  try {
    return fs.readFileSync(path.join(process.cwd(), "public", fileName));
  } catch {
    return null;
  }
}

/** Standard PDF fonts (Helvetica) only encode WinAnsi — normalize unsupported glyphs safely. */
function pdfSafe(text: string): string {
  return text
    .replace(/\u20B9/g, "Rs. ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/\u00D7/g, "x")
    .replace(/[^\x20-\x7E\xA1-\xFF]/g, " ");
}

function decodeHtml(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const safe = pdfSafe(text).replace(/\s+/g, " ").trim();
  if (!safe) return [];
  const words = safe.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Hard-break single ultra-long words
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        let chunk = "";
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawTrackedText(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  font: PDFFont,
  size: number,
  color: ReturnType<typeof rgb>,
  letterSpacing: number
): number {
  let cursor = x;
  for (const ch of text) {
    page.drawText(ch, { x: cursor, y, size, font, color });
    cursor += font.widthOfTextAtSize(ch, size) + letterSpacing;
  }
  return cursor;
}

type LetterheadContext = {
  pdf: PDFDocument;
  fontRegular: PDFFont;
  fontBold: PDFFont;
  logoImg: PDFImage | null;
  watermarkImg: PDFImage | null;
  isIsw: boolean;
  contactEmail: string;
  contactWeb: string;
  subline: string;
};

function addLetterheadPage(ctx: LetterheadContext): PDFPage {
  const page = ctx.pdf.addPage([A4_W, A4_H]);

  // Explicit pure white page background so no viewer dark mode turns the sheet black
  page.drawRectangle({ x: 0, y: 0, width: A4_W, height: A4_H, color: WHITE });

  // Header left logo (left: 64px, top: 48px, width: 184px)
  if (ctx.logoImg) {
    const targetW = (ctx.isIsw ? 184 : 104) * S;
    const scale = targetW / ctx.logoImg.width;
    const targetH = ctx.logoImg.height * scale;
    page.drawImage(ctx.logoImg, {
      x: MARGIN_X,
      y: A4_H - 48 * S - targetH,
      width: targetW,
      height: targetH
    });
  } else {
    page.drawText(ctx.isIsw ? "ina space works" : "ina TECH FM", {
      x: MARGIN_X,
      y: A4_H - 72 * S,
      size: 16,
      font: ctx.fontBold,
      color: BLUE
    });
  }

  // Header right contact block (right: 64px, top: 52px, size: 11px, line-height: 18px)
  const contactLines = [
    { text: pdfSafe(LETTERHEAD.phone), font: ctx.fontBold, color: DARK },
    { text: pdfSafe(ctx.contactEmail), font: ctx.fontRegular, color: BODY },
    { text: pdfSafe(ctx.contactWeb), font: ctx.fontRegular, color: BODY }
  ];
  const contactSize = 11 * S;
  const contactLeading = 18 * S;
  contactLines.forEach((line, idx) => {
    const tw = line.font.widthOfTextAtSize(line.text, contactSize);
    page.drawText(line.text, {
      x: A4_W - MARGIN_X - tw,
      y: A4_H - 52 * S - contactSize - idx * contactLeading,
      size: contactSize,
      font: line.font,
      color: line.color
    });
  });

  // Divider rule (top: 132px, height: 1px, #d5d5d5) + short blue accent bar (width: 56px, height: 3px, #2494d4)
  page.drawRectangle({
    x: MARGIN_X,
    y: A4_H - 132 * S,
    width: CONTENT_W,
    height: Math.max(0.75, 1 * S),
    color: RULE
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: A4_H - 133 * S,
    width: 56 * S,
    height: 3 * S,
    color: BLUE
  });

  // Bottom-right watermark (right: 0, bottom: 0, width: 88px)
  if (ctx.watermarkImg) {
    const wmW = 88 * S;
    const wmH = wmW * (ctx.watermarkImg.height / ctx.watermarkImg.width);
    page.drawImage(ctx.watermarkImg, {
      x: A4_W - wmW,
      y: 0,
      width: wmW,
      height: wmH
    });
  }

  // Footer (left: 64px, right: 150px, bottom: 40px)
  const footerRightX = A4_W - 150 * S;
  const footerW = footerRightX - MARGIN_X;
  const sublineY = 40 * S;
  const addressY = sublineY + 17 * S;
  const footerRuleY = addressY + 10 * S + 7 * S;
  const pillarsY = footerRuleY + 12 * S;

  // Pillars row: design works  build works  manage works  care works
  const pillarSize = 13 * S;
  const pillars = ["design", "build", "manage", "care"];
  let px = MARGIN_X;
  for (const label of pillars) {
    px = drawTrackedText(page, label, px, pillarsY, ctx.fontRegular, pillarSize, MUTED, 2.2 * S);
    page.drawText("works", { x: px, y: pillarsY, size: pillarSize, font: ctx.fontBold, color: DARK });
    px += ctx.fontBold.widthOfTextAtSize("works", pillarSize) + 28 * S;
  }

  // Footer border rule
  page.drawRectangle({
    x: MARGIN_X,
    y: footerRuleY,
    width: footerW,
    height: Math.max(0.75, 1 * S),
    color: RULE
  });

  // Address + bold subline
  const addrSize = 10.5 * S;
  page.drawText(pdfSafe(LETTERHEAD.address), {
    x: MARGIN_X,
    y: addressY,
    size: addrSize,
    font: ctx.fontRegular,
    color: BODY
  });
  page.drawText(pdfSafe(ctx.subline), {
    x: MARGIN_X,
    y: sublineY,
    size: addrSize,
    font: ctx.fontBold,
    color: DARK
  });

  return page;
}

async function initContext(opts: {
  title: string;
  brand: "ITF" | "ISW";
  authorEmail?: string;
}): Promise<LetterheadContext> {
  const isIsw = opts.brand === "ISW";
  const pdf = await PDFDocument.create();
  pdf.setTitle(opts.title);
  pdf.setCreator("Ina TechFM Portal");
  pdf.setProducer("Ina TechFM Portal");

  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const logoBuf = readPublicAsset(isIsw ? "ina-spaceworks-logo.png" : "ina-techfm-logo.png");
  const wmBuf = readPublicAsset("ina-i-watermark.png");

  const logoImg = logoBuf ? await pdf.embedPng(logoBuf).catch(() => null) : null;
  const watermarkImg = wmBuf ? await pdf.embedPng(wmBuf).catch(() => null) : null;

  return {
    pdf,
    fontRegular,
    fontBold,
    logoImg,
    watermarkImg,
    isIsw,
    contactEmail: isIsw ? LETTERHEAD.email : opts.authorEmail || LETTERHEAD.email,
    contactWeb: isIsw ? LETTERHEAD.web : COMPANY.web,
    subline: isIsw ? LETTERHEAD.subline : COMPANY.legalName
  };
}

function drawTableMatrix(
  ctx: LetterheadContext,
  state: { page: PDFPage; y: number },
  matrix: string[][],
  hasHeaderRow: boolean
) {
  if (matrix.length === 0) return;
  const colCount = Math.max(...matrix.map((r) => r.length), 1);
  const colW = CONTENT_W / colCount;
  const fontSize = colCount > 8 ? 6.2 : colCount > 5 ? 7.2 : 8.2;
  const lineH = fontSize + 2.4;
  const padX = 4;
  const padY = 4;

  const ensureSpace = (needed: number) => {
    if (state.y - needed < BODY_BOTTOM_Y) {
      state.page = addLetterheadPage(ctx);
      state.y = BODY_TOP_Y;
    }
  };

  for (let rIdx = 0; rIdx < matrix.length; rIdx++) {
    const row = matrix[rIdx];
    const isHeader = hasHeaderRow && rIdx === 0;
    const font = isHeader ? ctx.fontBold : ctx.fontRegular;

    const wrappedCells = Array.from({ length: colCount }, (_, cIdx) => {
      const val = String(row[cIdx] ?? "");
      return wrapText(val, font, fontSize, Math.max(colW - padX * 2, 16));
    });
    const maxLines = Math.max(...wrappedCells.map((l) => Math.max(l.length, 1)), 1);
    const rowH = maxLines * lineH + padY * 2;

    ensureSpace(rowH);

    // Draw row background + borders
    if (isHeader) {
      state.page.drawRectangle({
        x: MARGIN_X,
        y: state.y - rowH,
        width: CONTENT_W,
        height: rowH,
        color: HEADER_FILL
      });
    }
    state.page.drawRectangle({
      x: MARGIN_X,
      y: state.y - rowH,
      width: CONTENT_W,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.6
    });

    for (let cIdx = 0; cIdx < colCount; cIdx++) {
      const cellX = MARGIN_X + cIdx * colW;
      if (cIdx > 0) {
        state.page.drawLine({
          start: { x: cellX, y: state.y },
          end: { x: cellX, y: state.y - rowH },
          thickness: 0.5,
          color: RULE
        });
      }
      const lines = wrappedCells[cIdx];
      lines.forEach((line, lIdx) => {
        state.page.drawText(line, {
          x: cellX + padX,
          y: state.y - padY - fontSize - lIdx * lineH,
          size: fontSize,
          font,
          color: DARK
        });
      });
    }

    state.y -= rowH;
  }

  state.y -= 10;
}

/**
 * Generates a real A4 PDF on the exact Ina letterhead from Word (.docx) HTML.
 */
export async function buildLetterheadPdfFromHtml(opts: {
  title: string;
  brand: "ITF" | "ISW";
  bodyHtml: string;
  authorEmail?: string;
}): Promise<Buffer> {
  const ctx = await initContext(opts);
  const state = { page: addLetterheadPage(ctx), y: BODY_TOP_Y };

  const ensureSpace = (needed: number) => {
    if (state.y - needed < BODY_BOTTOM_Y) {
      state.page = addLetterheadPage(ctx);
      state.y = BODY_TOP_Y;
    }
  };

  const sanitized = opts.bodyHtml
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/\r?\n/g, " ");

  const blockRe = /<(h[1-6]|p|li|table)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  let matchedAny = false;

  while ((match = blockRe.exec(sanitized)) !== null) {
    matchedAny = true;
    const tag = match[1].toLowerCase();
    const inner = match[2];

    if (tag === "table") {
      const matrix: string[][] = [];
      let hasHeader = false;
      const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
      let trMatch: RegExpExecArray | null;
      while ((trMatch = trRe.exec(inner)) !== null) {
        const rowCells: string[] = [];
        const cellRe = /<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi;
        let cMatch: RegExpExecArray | null;
        while ((cMatch = cellRe.exec(trMatch[1])) !== null) {
          if (cMatch[1].toLowerCase() === "th" && matrix.length === 0) hasHeader = true;
          rowCells.push(decodeHtml(cMatch[2].replace(/<[^>]+>/g, " ")).trim());
        }
        if (rowCells.length > 0) matrix.push(rowCells);
      }
      drawTableMatrix(ctx, state, matrix, hasHeader);
    } else if (tag.startsWith("h")) {
      const lvl = Number(tag[1]);
      const size = lvl === 1 ? 14 : lvl === 2 ? 12 : 10.5;
      const lineH = size + 5;
      const text = decodeHtml(inner.replace(/<[^>]+>/g, " ")).trim();
      const lines = wrapText(text, ctx.fontBold, size, CONTENT_W);
      state.y -= lvl === 1 ? 6 : 8;
      for (const line of lines) {
        ensureSpace(lineH);
        state.page.drawText(line, { x: MARGIN_X, y: state.y - size, size, font: ctx.fontBold, color: DARK });
        state.y -= lineH;
      }
      state.y -= 4;
    } else if (tag === "li") {
      const size = 9.5;
      const lineH = 14;
      const text = decodeHtml(inner.replace(/<[^>]+>/g, " ")).trim();
      const lines = wrapText(text, ctx.fontRegular, size, CONTENT_W - 14);
      lines.forEach((line, idx) => {
        ensureSpace(lineH);
        if (idx === 0) {
          state.page.drawText("-", { x: MARGIN_X + 3, y: state.y - size, size, font: ctx.fontBold, color: BLUE });
        }
        state.page.drawText(line, { x: MARGIN_X + 14, y: state.y - size, size, font: ctx.fontRegular, color: DARK });
        state.y -= lineH;
      });
      state.y -= 2;
    } else {
      const isBoldOnly = /^\s*<(?:strong|b)>[\s\S]*<\/(?:strong|b)>\s*$/i.test(inner);
      const font = isBoldOnly ? ctx.fontBold : ctx.fontRegular;
      const size = 9.5;
      const lineH = 14.5;
      const text = decodeHtml(inner.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).trim();
      if (!text) {
        state.y -= 6;
        continue;
      }
      for (const paraLine of text.split(/\n+/)) {
        const lines = wrapText(paraLine, font, size, CONTENT_W);
        for (const line of lines) {
          ensureSpace(lineH);
          state.page.drawText(line, { x: MARGIN_X, y: state.y - size, size, font, color: DARK });
          state.y -= lineH;
        }
      }
      state.y -= 6;
    }
  }

  if (!matchedAny) {
    const plain = decodeHtml(sanitized.replace(/<[^>]+>/g, " ")).trim();
    const lines = wrapText(plain || opts.title, ctx.fontRegular, 9.5, CONTENT_W);
    for (const line of lines) {
      ensureSpace(14.5);
      state.page.drawText(line, { x: MARGIN_X, y: state.y - 9.5, size: 9.5, font: ctx.fontRegular, color: DARK });
      state.y -= 14.5;
    }
  }

  return Buffer.from(await ctx.pdf.save());
}

/**
 * Generates a real A4 PDF on the exact Ina letterhead from Excel (.xlsx) sheets.
 */
export async function buildLetterheadPdfFromSheets(opts: {
  title: string;
  brand: "ITF" | "ISW";
  sheets: Array<{ name: string; rows: string[][] }>;
  authorEmail?: string;
}): Promise<Buffer> {
  const ctx = await initContext(opts);
  const state = { page: addLetterheadPage(ctx), y: BODY_TOP_Y };

  const ensureSpace = (needed: number) => {
    if (state.y - needed < BODY_BOTTOM_Y) {
      state.page = addLetterheadPage(ctx);
      state.y = BODY_TOP_Y;
    }
  };

  // Title
  const titleLines = wrapText(opts.title, ctx.fontBold, 13, CONTENT_W);
  for (const line of titleLines) {
    ensureSpace(18);
    state.page.drawText(line, { x: MARGIN_X, y: state.y - 13, size: 13, font: ctx.fontBold, color: DARK });
    state.y -= 18;
  }
  state.y -= 6;

  for (const sheet of opts.sheets) {
    if (sheet.rows.length === 0) continue;
    ensureSpace(26);
    state.page.drawText(pdfSafe(sheet.name), {
      x: MARGIN_X,
      y: state.y - 10,
      size: 10,
      font: ctx.fontBold,
      color: BLUE
    });
    state.y -= 16;
    drawTableMatrix(ctx, state, sheet.rows, true);
  }

  return Buffer.from(await ctx.pdf.save());
}
