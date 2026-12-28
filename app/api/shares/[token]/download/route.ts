import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { getDocumentShare } from "@/lib/store";
import {
  buildExcelWorkbookHtml,
  buildWordDocumentHtml,
  safeFileSlug,
  type ExcelShareContent,
  type WordShareContent
} from "@/lib/document-brand";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { token: string } }) {
  const share = await getDocumentShare(params.token);
  if (!share) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  if (share.revokedAt) return NextResponse.json({ error: "This share link has been revoked." }, { status: 410 });
  if (share.expiresAt && Date.now() > Date.parse(share.expiresAt)) {
    return NextResponse.json({ error: "This share link has expired." }, { status: 410 });
  }
  if (!share.allowDownload) {
    return NextResponse.json({ error: "Downloads are disabled for this link." }, { status: 403 });
  }

  // Server-side access check matching /share/[token]
  if (share.accessMode !== "link") {
    const s = await getSession();
    if (!s) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    if (
      share.accessMode === "private" &&
      s.user.email !== share.ownerEmail &&
      !can(s.user.roles, "admin")
    ) {
      return NextResponse.json({ error: "You do not have access to this document." }, { status: 403 });
    }
  }

  const slug = safeFileSlug(share.title);
  if (share.fileType === "word") {
    const c = share.content as WordShareContent;
    const html = buildWordDocumentHtml({
      title: share.title,
      brand: share.brand,
      client: c.client,
      body: c.body,
      format: c.format,
      authorName: share.ownerName,
      authorEmail: share.ownerEmail
    });
    return new NextResponse("\ufeff" + html, {
      status: 200,
      headers: {
        "Content-Type": "application/msword; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}.doc"`,
        "Cache-Control": "no-store"
      }
    });
  }

  const c = share.content as ExcelShareContent;
  const html = buildExcelWorkbookHtml({
    title: share.title,
    brand: share.brand,
    client: c.client,
    gstPct: c.gstPct ?? 18,
    sheets: c.sheets ?? [],
    rawSheets: c.rawSheets,
    authorName: share.ownerName
  });
  return new NextResponse("\ufeff" + html, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.ms-excel; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.xls"`,
      "Cache-Control": "no-store"
    }
  });
}

