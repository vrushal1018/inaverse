import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import { getSession, getGraphToken } from "@/lib/session";
import { audit } from "@/lib/store";
import { MOCK } from "@/lib/config";

const Body = z.object({
  kind: z.enum(["word", "excel"]),
  brand: z.enum(["ITF", "ISW"]).default("ITF"),
  title: z.string().trim().max(80).optional()
});

function templateItemId(kind: "word" | "excel", brand: "ITF" | "ISW") {
  if (kind === "word") {
    return brand === "ISW" ? process.env.SP_TEMPLATE_ISW_DOCX_ID : process.env.SP_TEMPLATE_ITF_DOCX_ID;
  }
  return brand === "ISW" ? process.env.SP_TEMPLATE_ISW_XLSX_ID : process.env.SP_TEMPLATE_ITF_XLSX_ID;
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { kind, brand, title } = parsed.data;
  const ext = kind === "word" ? "docx" : "xlsx";
  const safeBase = (title || `${brand}-${kind}-${new Date().toISOString().slice(0, 10)}`)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .slice(0, 48);
  const filename = `${safeBase}-${Date.now().toString().slice(-4)}.${ext}`;

  if (MOCK) {
    return NextResponse.json({
      ok: false,
      message: "Demo mode: connect M365 with Files.ReadWrite (ENABLE_M365_WRITE=true) to create files in OneDrive & open Word/Excel 365."
    });
  }

  const token = await getGraphToken();
  if (!token) {
    return NextResponse.json({ ok: false, message: "No Graph token found. Sign out and sign back in." }, { status: 401 });
  }

  const siteId = process.env.SP_TEMPLATE_SITE_ID?.trim();
  const itemId = templateItemId(kind, brand)?.trim();

  let fileBytes: Buffer | null = null;
  if (siteId && itemId) {
    const spRes = await fetch(`https://graph.microsoft.com/v1.0/sites/${siteId}/drive/items/${itemId}/content`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (spRes.ok) {
      fileBytes = Buffer.from(await spRes.arrayBuffer());
    }
  } else if (kind === "excel") {
    try {
      fileBytes = await fs.readFile(path.join(process.cwd(), "public", "templates", "itf-scope-template.xlsx"));
    } catch {
      fileBytes = null;
    }
  }

  if (!fileBytes) {
    return NextResponse.json({
      ok: false,
      message:
        kind === "word"
          ? "Set SP_TEMPLATE_SITE_ID and SP_TEMPLATE_ITF_DOCX_ID (your SharePoint .docx template) in Vercel to clone into Word 365, or use the in-portal Word editor below."
          : "Template file not found."
    });
  }

  const contentType =
    kind === "word"
      ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

  const uploadRes = await fetch(
    `https://graph.microsoft.com/v1.0/me/drive/root:/ITF%20Portal/${encodeURIComponent(filename)}:/content`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": contentType },
      body: new Uint8Array(fileBytes)
    }
  );

  if (!uploadRes.ok) {
    return NextResponse.json({
      ok: false,
      needsConsent: uploadRes.status === 403,
      message:
        uploadRes.status === 403
          ? "OneDrive Files.ReadWrite permission is not consented yet (enable ENABLE_M365_WRITE=true after admin consent)."
          : `Could not create file in OneDrive (HTTP ${uploadRes.status}).`
    });
  }

  const uploaded = (await uploadRes.json()) as { id: string; name: string; webUrl: string };
  await audit(s.user.email, `m365.${kind}_template_created`, uploaded.name);
  return NextResponse.json({ ok: true, name: uploaded.name, webUrl: uploaded.webUrl });
}

