import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function normalizeLinkedinUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (!/(^|\.)linkedin\.com$/i.test(u.hostname)) return null;
    if (!/^\/in\/[^/?#]+/i.test(u.pathname)) return null;
    return `https://www.linkedin.com${u.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

async function tryFetchLinkedinPhoto(url: string): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml"
      }
    });
    if (!res.ok) return null;
    const html = await res.text();
    const match =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    const imgUrl = match?.[1]?.replace(/&amp;/g, "&");
    if (!imgUrl) return null;
    // Ignore generic LinkedIn placeholder logo images
    if (/static\.licdn\.com\/.*(?:logo|default|aero)/i.test(imgUrl)) return null;
    if (!/^https:\/\//i.test(imgUrl)) return null;
    return imgUrl;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  const s = await getSession();
  if (!s?.user?.email) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const db = getPrisma();
  if (!db) return NextResponse.json({ linkedinUrl: null, photoUrl: null });
  const email = s.user.email.toLowerCase();
  const emp = await db.employee.findUnique({
    where: { email },
    select: { linkedinUrl: true, photoUrl: true, gender: true, age: true }
  });
  return NextResponse.json({
    linkedinUrl: emp?.linkedinUrl ?? null,
    photoUrl: emp?.photoUrl ?? null,
    gender: emp?.gender ?? null,
    age: emp?.age ?? null
  });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s?.user?.email) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const db = getPrisma();
  if (!db) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  const body = (await req.json().catch(() => ({}))) as {
    linkedinUrl?: string;
    photoDataUrl?: string;
    gender?: string;
    age?: number | string | null;
  };
  const email = s.user.email.toLowerCase();
  const displayName = s.user.name || email.split("@")[0];

  const data: {
    linkedinUrl?: string | null;
    photoUrl?: string | null;
    gender?: string | null;
    age?: number | null;
  } = {};
  let note: string | undefined;

  if (body.gender !== undefined) {
    const g = String(body.gender || "").toLowerCase().trim();
    if (g === "") {
      data.gender = null;
    } else if (g === "male" || g === "female") {
      data.gender = g;
    } else {
      return NextResponse.json({ error: "Select Male or Female." }, { status: 400 });
    }
  }

  if (body.age !== undefined) {
    if (body.age === null || String(body.age).trim() === "") {
      data.age = null;
    } else {
      const parsedAge = Number(body.age);
      if (!Number.isInteger(parsedAge) || parsedAge < 16 || parsedAge > 100) {
        return NextResponse.json({ error: "Enter a valid age (16–100)." }, { status: 400 });
      }
      data.age = parsedAge;
    }
  }

  if (typeof body.photoDataUrl === "string" && body.photoDataUrl.trim()) {
    const val = body.photoDataUrl.trim();
    if (!/^data:image\/(jpeg|png|webp);base64,/i.test(val)) {
      return NextResponse.json({ error: "Upload a JPG, PNG, or WebP image." }, { status: 400 });
    }
    if (val.length > 420_000) {
      return NextResponse.json({ error: "Image is too large. Please pick a smaller photo." }, { status: 400 });
    }
    data.photoUrl = val;
  }

  if (typeof body.linkedinUrl === "string" && body.linkedinUrl.trim()) {
    const cleanUrl = normalizeLinkedinUrl(body.linkedinUrl);
    if (!cleanUrl) {
      return NextResponse.json(
        { error: "Paste a valid LinkedIn profile URL like https://www.linkedin.com/in/your-name" },
        { status: 400 }
      );
    }
    data.linkedinUrl = cleanUrl;

    if (!data.photoUrl) {
      const fetched = await tryFetchLinkedinPhoto(cleanUrl);
      if (fetched) {
        data.photoUrl = fetched;
      } else {
        note = "LinkedIn blocked automatic photo fetch. Your profile link is saved — click Upload photo below to display your picture.";
      }
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Paste a LinkedIn profile URL or upload a photo." }, { status: 400 });
  }

  const emp = await db.employee.upsert({
    where: { email },
    update: data,
    create: {
      email,
      entraOid: s.user.oid || `portal-${email}`,
      name: displayName,
      linkedinUrl: data.linkedinUrl ?? null,
      photoUrl: data.photoUrl ?? null,
      gender: data.gender ?? null,
      age: data.age ?? null
    },
    select: { linkedinUrl: true, photoUrl: true, gender: true, age: true }
  });

  return NextResponse.json({
    linkedinUrl: emp.linkedinUrl,
    photoUrl: emp.photoUrl,
    gender: emp.gender,
    age: emp.age,
    note
  });
}

export async function DELETE() {
  const s = await getSession();
  if (!s?.user?.email) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const db = getPrisma();
  if (!db) return NextResponse.json({ ok: true });
  const email = s.user.email.toLowerCase();
  await db.employee
    .update({
      where: { email },
      data: { photoUrl: null }
    })
    .catch(() => null);
  return NextResponse.json({ ok: true });
}
