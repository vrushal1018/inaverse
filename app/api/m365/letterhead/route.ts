import { NextResponse } from "next/server";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import { getSession, getGraphToken } from "@/lib/session";
import { safeFileSlug, sanitizeDocHtml } from "@/lib/document-brand";
import { buildLetterheadPdfFromHtml, buildLetterheadPdfFromSheets } from "@/lib/letterhead-pdf";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Directly converts an autosaved OneDrive .docx / .xlsx into a pure-white A4 PDF
 * on the exact Ina letterhead for immediate download or email attachment — NO share link created.
 */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as {
    itemId?: string;
    fileName?: string;
    brand?: "ITF" | "ISW";
    mode?: "download" | "attachment";
  };

  if (!body.itemId) {
    return NextResponse.json({ error: "Missing OneDrive file ID." }, { status: 400 });
  }

  const token = await getGraphToken();
  if (!token) {
    return NextResponse.json({ error: "No Microsoft Graph token. Sign out and sign back in." }, { status: 401 });
  }

  const graphRes = await fetch(
    `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(body.itemId)}/content`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!graphRes.ok) {
    return NextResponse.json(
      { error: graphRes.status === 403 ? "Grant Files.ReadWrite consent to convert OneDrive files." : `OneDrive returned HTTP ${graphRes.status}.` },
      { status: graphRes.status }
    );
  }

  const arr = await graphRes.arrayBuffer();
  if (arr.byteLength > MAX_BYTES) {
    return NextResponse.json({ error: "File exceeds 10 MB limit." }, { status: 400 });
  }

  const buffer = Buffer.from(arr);
  const fileName = body.fileName || "document.docx";
  const lower = fileName.toLowerCase();
  const title = fileName.replace(/\.(docx|xlsx)$/i, "").replace(/[-_]+/g, " ").trim() || "Document";
  const brand: "ITF" | "ISW" = body.brand === "ISW" ? "ISW" : "ITF";
  const slug = safeFileSlug(title);

  let pdfBuffer: Buffer;
  if (lower.endsWith(".docx")) {
    const result = await mammoth.convertToHtml({ buffer });
    const cleanHtml = sanitizeDocHtml(result.value || "<p></p>");
    pdfBuffer = await buildLetterheadPdfFromHtml({
      title,
      brand,
      bodyHtml: cleanHtml,
      authorEmail: s.user.email
    });
  } else if (lower.endsWith(".xlsx")) {
    const wb = XLSX.read(buffer, { type: "buffer", cellDates: false });
    const sheets = wb.SheetNames.slice(0, 15).map((name) => {
      const sheet = wb.Sheets[name];
      const matrix = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
        header: 1,
        defval: "",
        raw: false
      });
      const rows = matrix.slice(0, 300).map((r) => r.slice(0, 20).map((cell) => String(cell ?? "")));
      return { name, rows };
    });
    pdfBuffer = await buildLetterheadPdfFromSheets({
      title,
      brand,
      sheets,
      authorEmail: s.user.email
    });
  } else {
    return NextResponse.json({ error: "Only .docx and .xlsx files are supported." }, { status: 400 });
  }

  const outName = `${slug}-ina.pdf`;
  const contentType = "application/pdf";

  if (body.mode === "attachment") {
    return NextResponse.json({
      fileName: outName,
      contentType,
      contentBase64: pdfBuffer.toString("base64"),
      title
    });
  }

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${outName}"`
    }
  });
}
