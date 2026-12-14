import { getServerSession } from "next-auth";
import { cookies, headers } from "next/headers";
import { getToken } from "next-auth/jwt";
import { authOptions, refreshGraphToken } from "./auth";

export async function getSession() {
  return getServerSession(authOptions);
}

/** Server-only: read the Graph access token from the encrypted session cookie (supports chunked cookies). */
export async function getGraphToken(): Promise<string | undefined> {
  if (!authOptions.secret) return undefined;
  const req = {
    headers: Object.fromEntries(headers().entries()),
    cookies: Object.fromEntries(cookies().getAll().map((c) => [c.name, c.value]))
  } as unknown as Parameters<typeof getToken>[0]["req"];
  const token = await getToken({ req, secret: authOptions.secret });
  if (!token) return undefined;
  if (token.expiresAt && Date.now() / 1000 >= token.expiresAt - 60 && token.refreshToken) {
    const refreshed = await refreshGraphToken(token);
    return refreshed.error ? undefined : refreshed.accessToken;
  }
  return token.accessToken;
}
