import { NextResponse } from "next/server";
import { headers } from "next/headers";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import { getSession, getGraphToken } from "@/lib/session";
import { createDocumentShare } from "@/lib/store";
import { sanitizeDocHtml, type ShareAccessMode } from "@/lib/document-brand";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const contentType = req.headers.get("content-type") ?? "";
  let fileName = "";
  let buffer: Buffer | null = null;
  let brand: "ITF" | "ISW" = "ITF";
  let accessMode: ShareAccessMode = "authenticated";
  let allowDownload = true;
  let expiresInDays: number | null = null;

  if (contentType.includes("multipart/form-data")) {
    const fd = await req.formData();
    const file = fd.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a .docx or .xlsx file." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 10 MB limit." }, { status: 400 });
    }
    fileName = file.name;
    buffer = Buffer.from(await file.arrayBuffer());
    brand = fd.get("brand") === "ISW" ? "ISW" : "ITF";
    const am = String(fd.get("accessMode") ?? "authenticated");
    accessMode = am === "link" || am === "private" ? am : "authenticated";
    allowDownload = fd.get("allowDownload") !== "false";
    const exp = Number(fd.get("expiresInDays"));
    expiresInDays = exp === 7 || exp === 30 ? exp : null;
  } else {
    const body = (await req.json().catch(() => ({}))) as {
      itemId?: string;
      fileName?: string;
      brand?: "ITF" | "ISW";
      accessMode?: ShareAccessMode;
      allowDownload?: boolean;
      expiresInDays?: number | null;
    };
    if (!body.itemId) {
      return NextResponse.json({ error: "Missing OneDrive itemId or file." }, { status: 400 });
    }
    const token = await getGraphToken();
    if (!token) {
      return NextResponse.json({ error: "No Microsoft Graph token. Sign out and sign back in." }, { status: 401 });
    }
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(body.itemId)}/content`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      return NextResponse.json(
        { error: res.status === 403 ? "Grant Files.ReadWrite permission to import directly from OneDrive." : `OneDrive returned HTTP ${res.status}.` },
        { status: res.status }
      );
    }
    const arr = await res.arrayBuffer();
    if (arr.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 10 MB limit." }, { status: 400 });
    }
    buffer = Buffer.from(arr);
    fileName = body.fileName || "document.docx";
    brand = body.brand === "ISW" ? "ISW" : "ITF";
    accessMode = body.accessMode === "link" || body.accessMode === "private" ? body.accessMode : "authenticated";
    allowDownload = body.allowDownload !== false;
    expiresInDays = body.expiresInDays === 7 || body.expiresInDays === 30 ? body.expiresInDays : null;
  }

  const lower = fileName.toLowerCase();
  const title = fileName.replace(/\.(docx|xlsx)$/i, "").replace(/[-_]+/g, " ").trim() || "Shared Document";

  if (lower.endsWith(".docx")) {
    const result = await mammoth.convertToHtml({ buffer });
    const cleanHtml = sanitizeDocHtml(result.value || "<p>(Empty document)</p>");
    const record = await createDocumentShare({
      title,
      description: `Imported from Microsoft Word (${fileName})`,
      fileType: "word",
      brand,
      content: { body: cleanHtml, format: "html" },
      ownerEmail: s.user.email,
      ownerName: s.user.name || s.user.email,
      accessMode,
      allowDownload,
      expiresInDays
    });
    const h = headers();
    const shareUrl = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "inaverse.vercel.app"}/share/${record.shareToken}`;
    return NextResponse.json({ ok: true, shareToken: record.shareToken, shareUrl, title: record.title, fileType: "word" }, { status: 201 });
  }

  if (lower.endsWith(".xlsx")) {
    const wb = XLSX.read(buffer, { type: "buffer", cellDates: false });
    const rawSheets = wb.SheetNames.slice(0, 15).map((name) => {
      const sheet = wb.Sheets[name];
      const matrix = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
        header: 1,
        defval: "",
        raw: false
      });
      const rows = matrix.slice(0, 300).map((r) => r.slice(0, 30).map((cell) => String(cell ?? "")));
      return { name, rows };
    });
    const record = await createDocumentShare({
      title,
      description: `Imported from Microsoft Excel (${fileName})`,
      fileType: "excel",
      brand,
      content: { gstPct: 18, sheets: [], rawSheets },
      ownerEmail: s.user.email,
      ownerName: s.user.name || s.user.email,
      accessMode,
      allowDownload,
      expiresInDays
    });
    const h = headers();
    const shareUrl = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "inaverse.vercel.app"}/share/${record.shareToken}`;
    return NextResponse.json({ ok: true, shareToken: record.shareToken, shareUrl, title: record.title, fileType: "excel" }, { status: 201 });
  }

  return NextResponse.json({ error: "Only .docx (Word) and .xlsx (Excel) files are supported." }, { status: 400 });
}

