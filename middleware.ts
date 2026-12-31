import { withAuth } from "next-auth/middleware";

const MOCK = process.env.MOCK_MODE === "true" || !process.env.AZURE_AD_CLIENT_ID || !process.env.AZURE_AD_TENANT_ID;

export default withAuth({
  pages: { signIn: "/login" },
  secret: process.env.NEXTAUTH_SECRET || (MOCK ? "itf-portal-mock-secret-not-for-production" : undefined)
});

/** Everything needs a signed-in employee except the login page, NextAuth itself,
 *  client proposal links (/p/...), and document share links (/share/...) which
 *  enforce link/authenticated/private access on the server. */
export const config = {
  matcher: ["/((?!login|p/|share/|api/auth|api/proposals|api/shares|_next|favicon\\.ico|manifest\\.json|ina-techfm-logo\\.png|ina-spaceworks-logo\\.png|ina-i-watermark\\.png|outlook-addin/|templates|teams/).*)"]
};
