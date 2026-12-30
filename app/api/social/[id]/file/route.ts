import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getPrisma } from "@/lib/prisma";
import { listSocialPosts } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  let postUrl: string | undefined;
  let title = "samachar";
  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.socialPost.findUnique({
      where: { id: params.id },
      select: { postUrl: true, title: true }
    });
    postUrl = row?.postUrl;
    if (row?.title) title = row.title;
  } else {
    const item = (await listSocialPosts(s.user.email)).find((x) => x.id === params.id);
    postUrl = item?.postUrl;
    if (item?.title) title = item.title;
  }

  if (!postUrl) return NextResponse.json({ error: "Edition not found." }, { status: 404 });

  if (/^data:application\/pdf;base64,/i.test(postUrl)) {
    const b64 = postUrl.replace(/^data:application\/pdf;base64,/i, "");
    const buf = Buffer.from(b64, "base64");
    const safeName =
      title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "samachar";
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${safeName}.pdf"`,
        "Cache-Control": "private, max-age=3600"
      }
    });
  }

  return NextResponse.redirect(postUrl);
}
