import { withAuth } from "next-auth/middleware";

const MOCK = process.env.MOCK_MODE === "true" || !process.env.AZURE_AD_CLIENT_ID || !process.env.AZURE_AD_TENANT_ID;

export default withAuth({
  pages: { signIn: "/login" },
  secret: process.env.NEXTAUTH_SECRET || (MOCK ? "itf-portal-mock-secret-not-for-production" : undefined)
});

/** Everything needs a signed-in employee except the login page, NextAuth itself,
 *  client proposal links (/p/...) and their acceptance API. */
export const config = {
  matcher: ["/((?!login|p/|api/auth|api/proposals|_next|favicon.ico|templates).*)"]
};
