import type { NextAuthOptions } from "next-auth";
import AzureADProvider from "next-auth/providers/azure-ad";
import CredentialsProvider from "next-auth/providers/credentials";
import { MOCK, assertLiveAuthConfig } from "./config";
import { ALL_ROLES, rolesFromClaims, rolesFromEnvEmails, type Role } from "./roles";

/** Delegated Graph scopes. Admin consent is granted once by the M365 Global Admin. */
export const GRAPH_SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "User.Read",
  "User.ReadBasic.All",
  "User.Read.All",
  "Mail.ReadBasic",
  ...(process.env.ENABLE_M365_WRITE === "true" ? ["Mail.Send", "Calendars.ReadWrite", "Files.ReadWrite"] : []),
  ...(process.env.ENABLE_M365_CHAT === "true" ? ["Chat.ReadWrite"] : []),
  "Calendars.Read",
  "Team.ReadBasic.All",
  "Channel.ReadBasic.All",
  "ChannelMessage.Read.All",
  "Sites.Read.All"
].join(" ");

declare module "next-auth" {
  interface Session {
    user: { name: string; email: string; jobTitle?: string; roles: Role[]; oid?: string };
    mock: boolean;
  }
}
declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
    roles?: Role[];
    oid?: string;
    error?: string;
  }
}

export async function refreshGraphToken(token: import("next-auth/jwt").JWT) {
  if (!token.refreshToken || !process.env.AZURE_AD_CLIENT_ID || !process.env.AZURE_AD_CLIENT_SECRET || !process.env.AZURE_AD_TENANT_ID) {
    return { ...token, error: "RefreshFailed" };
  }
  try {
    const res = await fetch(
      `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/oauth2/v2.0/token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.AZURE_AD_CLIENT_ID,
          client_secret: process.env.AZURE_AD_CLIENT_SECRET,
          grant_type: "refresh_token",
          refresh_token: token.refreshToken,
          scope: GRAPH_SCOPES
        })
      }
    );
    const data = await res.json();
    if (!res.ok) throw data;
    return {
      ...token,
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? token.refreshToken,
      expiresAt: Math.floor(Date.now() / 1000) + data.expires_in,
      error: undefined
    };
  } catch {
    return { ...token, error: "RefreshFailed" };
  }
}

const demoProvider = CredentialsProvider({
  id: "demo",
  name: "Demo user",
  credentials: {},
  async authorize() {
    return { id: "demo", name: "Jaisalil Shilewant", email: "demo@inatechfm.local" };
  }
});

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET || (MOCK ? "itf-portal-mock-secret-not-for-production" : undefined),
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: MOCK
    ? [demoProvider]
    : (() => {
        if (process.env.NEXT_PHASE !== "phase-production-build") {
          assertLiveAuthConfig();
        }
        return [
          AzureADProvider({
            clientId: process.env.AZURE_AD_CLIENT_ID ?? "",
            clientSecret: process.env.AZURE_AD_CLIENT_SECRET ?? "",
            tenantId: process.env.AZURE_AD_TENANT_ID ?? "",
            authorization: { params: { scope: GRAPH_SCOPES } }
          })
        ];
      })(),
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account) {
        if (MOCK) {
          token.roles = ALL_ROLES;
          return token;
        }
        const p = profile as { groups?: string[]; roles?: string[]; oid?: string; email?: string; preferred_username?: string } | undefined;
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt = account.expires_at;
        token.roles = rolesFromClaims(p?.groups, p?.roles, token.email ?? p?.email ?? p?.preferred_username);
        token.oid = p?.oid;
        return token;
      }
      if (MOCK || !token.expiresAt) return token;
      if (Date.now() / 1000 < token.expiresAt - 60) return token;
      return refreshGraphToken(token);
    },
    async session({ session, token }) {
      // The Graph access token is deliberately NOT copied into the session (it would reach the browser).
      const email = session.user?.email ?? token.email ?? "";
      const mergedRoles = Array.from(new Set<Role>([...(token.roles ?? ["staff"]), ...rolesFromEnvEmails(email)]));
      session.user = {
        name: session.user?.name ?? "",
        email,
        roles: mergedRoles,
        oid: token.oid
      };
      session.mock = MOCK;
      return session;
    }
  }
};
