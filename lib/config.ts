/** True only when MOCK_MODE=true is explicitly set. Never silently fall back to demo mode in production. */
export const MOCK = process.env.MOCK_MODE === "true";

export function assertLiveAuthConfig() {
  if (MOCK) return;
  const missing = ["AZURE_AD_CLIENT_ID", "AZURE_AD_CLIENT_SECRET", "AZURE_AD_TENANT_ID", "NEXTAUTH_SECRET"].filter(
    (k) => !process.env[k]
  );
  if (missing.length > 0) {
    throw new Error(`Missing required auth env vars when MOCK_MODE is not "true": ${missing.join(", ")}`);
  }
}

export const COMPANY = {
  legalName: "Ina TechFM Global Solution Pvt. Ltd.",
  shortName: "Ina TechFM",
  tagline: "Empowering people, enriching assets",
  web: "inatechfm.com",
  badge: "8 years · 12 cities · 46+ sites",
  gstin: process.env.ITF_GSTIN || "[GSTIN]",
  stateCode: process.env.ITF_STATE_CODE || "27"
} as const;

/** Ina SpaceWorks is a brand of Ina TechFM. All billing, contracts and legal documents are issued by Ina TechFM. */
export const ISW_BRAND = {
  name: "Ina SpaceWorks",
  line: "Ina SpaceWorks · interior works by Ina TechFM",
  campaign: "Make space work."
} as const;
