import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const baseUrl = (process.env.NEXTAUTH_URL || url.origin).replace(/\/$/, "");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errParam = url.searchParams.get("error");

  if (errParam || !code || !state) {
    return NextResponse.redirect(`${baseUrl}/?linkedin=denied`);
  }

  const cookieStore = cookies();
  const expectedState = cookieStore.get("itf_li_state")?.value;
  if (!expectedState || expectedState !== state) {
    return NextResponse.redirect(`${baseUrl}/?linkedin=state_mismatch`);
  }

  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${baseUrl}/?linkedin=missing_keys`);
  }

  const redirectUri = `${baseUrl}/api/auth/callback/linkedin`;
  const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret
    }).toString()
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${baseUrl}/?linkedin=token_error`);
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return NextResponse.redirect(`${baseUrl}/?linkedin=token_error`);
  }

  const userRes = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` }
  });
  if (!userRes.ok) {
    return NextResponse.redirect(`${baseUrl}/?linkedin=profile_error`);
  }

  const profile = (await userRes.json()) as {
    sub?: string;
    name?: string;
    email?: string;
    picture?: string;
  };

  // Sync LinkedIn picture into Employee if they don't already have a photo saved
  const s = await getSession();
  const db = getPrisma();
  if (s?.user?.email && db && profile.picture) {
    const email = s.user.email.toLowerCase();
    const existing = await db.employee.findUnique({ where: { email }, select: { photoUrl: true } }).catch(() => null);
    if (!existing?.photoUrl) {
      await db.employee
        .upsert({
          where: { email },
          update: { photoUrl: profile.picture },
          create: {
            email,
            entraOid: s.user.oid || `portal-${email}`,
            name: s.user.name || profile.name || email.split("@")[0],
            photoUrl: profile.picture
          }
        })
        .catch(() => null);
    }
  }

  const payload = JSON.stringify({
    name: profile.name || "",
    email: profile.email || "",
    picture: profile.picture || "",
    connectedAt: new Date().toISOString()
  });

  const res = NextResponse.redirect(`${baseUrl}/?linkedin=connected`);
  res.cookies.delete("itf_li_state");
  res.cookies.set("itf_li_profile", payload, {
    httpOnly: false,
    secure: baseUrl.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 24 * 60 * 60 // 60 days
  });
  return res;
}
