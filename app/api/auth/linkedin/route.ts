import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const s = await getSession();
  const baseUrl = (process.env.NEXTAUTH_URL || new URL(req.url).origin).replace(/\/$/, "");
  if (!s?.user?.email) {
    return NextResponse.redirect(`${baseUrl}/login`);
  }

  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${baseUrl}/?linkedin=missing_keys`);
  }

  const state = crypto.randomBytes(16).toString("hex");
  const redirectUri = `${baseUrl}/api/auth/callback/linkedin`;
  const authUrl = new URL("https://www.linkedin.com/oauth/v2/authorization");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("scope", "openid profile email");

  const res = NextResponse.redirect(authUrl.toString());
  res.cookies.set("itf_li_state", state, {
    httpOnly: true,
    secure: baseUrl.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: 600
  });
  return res;
}
