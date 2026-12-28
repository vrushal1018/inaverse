import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { createDocumentShare, listDocumentSharesByOwner } from "@/lib/store";

export const dynamic = "force-dynamic";

const WordContent = z.object({
  client: z.string().trim().max(120).optional(),
  body: z.string().max(100_000),
  format: z.enum(["text", "html"]).optional()
});

const SheetRow = z.object({
  item: z.string().max(200),
  unit: z.string().max(80),
  qty: z.number().finite().min(0),
  rate: z.number().finite().min(0)
});

const ExcelContent = z.object({
  client: z.string().trim().max(120).optional(),
  gstPct: z.number().finite().min(0).max(28),
  sheets: z.array(z.object({ name: z.string().trim().min(1).max(60), rows: z.array(SheetRow).min(1) })).min(1).max(20)
});

const Body = z.object({
  title: z.string().trim().min(2, "Enter a document title.").max(140),
  description: z.string().trim().max(300).optional(),
  fileType: z.enum(["word", "excel"]),
  brand: z.enum(["ITF", "ISW"]).default("ITF"),
  accessMode: z.enum(["authenticated", "link", "private"]).default("authenticated"),
  allowDownload: z.boolean().default(true),
  expiresInDays: z.number().int().min(1).max(365).nullable().optional(),
  content: z.union([WordContent, ExcelContent])
});

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const items = await listDocumentSharesByOwner(s.user.email);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  // Validate content shape matches fileType
  const contentCheck =
    parsed.data.fileType === "word"
      ? WordContent.safeParse(parsed.data.content)
      : ExcelContent.safeParse(parsed.data.content);
  if (!contentCheck.success) {
    return NextResponse.json({ error: "Document content does not match the selected file type." }, { status: 400 });
  }

  const record = await createDocumentShare({
    title: parsed.data.title,
    description: parsed.data.description,
    fileType: parsed.data.fileType,
    brand: parsed.data.brand,
    content: contentCheck.data,
    ownerEmail: s.user.email,
    ownerName: s.user.name || s.user.email,
    accessMode: parsed.data.accessMode,
    allowDownload: parsed.data.allowDownload,
    expiresInDays: parsed.data.expiresInDays ?? null
  });

  const h = headers();
  const proto = h.get("x-forwarded-proto") ?? "https";
  const host = h.get("host") ?? "inaverse.vercel.app";
  const path = `/share/${record.shareToken}`;

  return NextResponse.json(
    {
      id: record.id,
      shareToken: record.shareToken,
      path,
      shareUrl: `${proto}://${host}${path}`,
      accessMode: record.accessMode,
      expiresAt: record.expiresAt,
      createdAt: record.createdAt
    },
    { status: 201 }
  );
}

