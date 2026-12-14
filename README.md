# Ina TechFM employee portal

The ITF employee portal. Staff sign in with their ITF Microsoft 365 account and land on one dashboard, with an **Ina TechFM | Ina SpaceWorks** switch. Ina SpaceWorks (ISW) is Ina TechFM's brand for interior works: **every proposal, contract and invoice is issued by Ina TechFM Global Solution Pvt. Ltd.** ISW only changes the look.

- Design canvas (source of truth for the look): https://claude.ai/artifact/8nbjj1Va1Sdm4uR3nWL5Qt
- Build plan (phases, effort, prerequisites): [`docs/BUILD_PLAN.md`](docs/BUILD_PLAN.md) and the shared doc https://claude.ai/artifact/XQnCZyRQg8LutjGhThTDHs
- Design rules and tokens: [`docs/DESIGN.md`](docs/DESIGN.md)

## Run it in 2 minutes (sample data)

```bash
npm install
cp .env.example .env.local      # MOCK_MODE=true by default
npm run dev                     # http://localhost:3000
```

The login page shows **"Sign in as demo user (sample data)"**. Every tile running on sample data carries a small **SAMPLE** tag. **PHASE n** tags show which phase each module ships in. Set `NEXT_PUBLIC_SHOW_PHASES=false` to hide them.

Built and tested on Node 22 with Next.js 14.2.35. `npm run build` passes with no type errors.

## What is already built

| Screen (canvas) | Route | State |
|---|---|---|
| 1 · Sign-in overlay | `/login` | Done. Entra ID sign-in through NextAuth, or the demo user in mock mode |
| 2 · Welcome dashboard, ITF tab | `/` | Done: layout, live Graph calls for inbox, today's calendar and Teams (with sample fallback), approvals with Approve/Decline, punch in/out, Copilot link-out, ITF proposals desk |
| 2 · Welcome dashboard, ISW tab | `/?tab=isw` | Done: layout and the Sunrays 1306 proposal link |
| 3 · Proforma / tax invoice | `/tools/invoice` | Proforma works: GST maths (CGST+SGST or IGST), amount in words, number reserved on "Send to Finance". Issuing tax invoices with an IRN is phase 3 |
| 4 · ITF client proposal | `/p/[slug]` | Done for the ITF template: site photos, scope, quotation, terms, validated acceptance that locks the proposal. Sample: `/p/itf-sample-7f3k9q2m` |
| New proposal form | `/proposals/new` | Form layout only; the upload and import are phase 2 |

APIs (each checks the session and role on the server):

| Route | What it does |
|---|---|
| `POST /api/attendance/punch` | Toggles punch in/out for today |
| `POST /api/approvals/:id` | `{decision: "approved" \| "declined"}`. Managers, HR and Finance only; 409 if already decided |
| `POST /api/invoices` | Reserves the next number (`ITF/PI/26-27/0001`) and sends the draft to Finance |
| `POST /api/proposals/:slug/accept` | Public. Validates name, designation, company, GSTIN, email and Indian mobile; 409 after acceptance |

## Project layout

```
app/
  login/                 sign-in overlay (screen 1)
  (portal)/page.tsx      dashboard, ITF + ISW tabs (screen 2)
  (portal)/tools/invoice proforma / tax invoice (screen 3)
  (portal)/proposals/new new proposal form (phase 2)
  p/[slug]/              client-facing ITF proposal + acceptance (screen 4)
  api/...                route handlers
components/              Brand (i mark, wordmark, Dot, swoosh, phase tags), Header, Approvals, PunchButton, CopilotBox
lib/
  auth.ts                NextAuth + Entra ID, Graph scopes, token refresh, roles from groups
  graph.ts               Microsoft Graph calls with sample fallback
  store.ts               in-memory store -> replace with Prisma (phase 2)
  invoice.ts             number series, FY label, GST split, IRN rule, GSTIN regex
  format.ts              ₹ formatting, rupees in words (lakh/crore), greeting
  roles.ts, config.ts, proposals.ts, session.ts
data/                    sample data + proposals/*.json
prisma/schema.prisma     database schema for phase 2
public/templates/        ITF scope and rates Excel template
docs/                    BUILD_PLAN.md, DESIGN.md
```

## Going live with Microsoft 365 (phase 1)

1. **Register the app** (M365 Global Admin): Entra admin centre → App registrations → New registration.
   - Name: `ITF Portal`. Supported accounts: this organisation only.
   - Redirect URI (Web): `https://<portal-domain>/api/auth/callback/azure-ad` and `http://localhost:3000/api/auth/callback/azure-ad`.
   - Certificates & secrets → new client secret.
2. **API permissions** (Microsoft Graph, delegated): `User.Read`, `Mail.ReadBasic`, `Calendars.Read`, `Team.ReadBasic.All`, `Sites.Read.All`, `offline_access`, `openid`, `profile`, `email`. Then **Grant admin consent**.
3. **Groups claim**: Token configuration → Add groups claim → Security groups. Create the groups (All staff, Managers, HR, Finance, ISW, Business heads, Portal admins) and put their object IDs in `GROUP_*`.
4. Set `.env.local` (or the hosting env): `MOCK_MODE=false`, `AZURE_AD_CLIENT_ID`, `AZURE_AD_CLIENT_SECRET`, `AZURE_AD_TENANT_ID`, `NEXTAUTH_URL`, and `NEXTAUTH_SECRET` (`openssl rand -base64 32`).
5. Conditional Access: require MFA for the `ITF Portal` app.

Tokens stay on the server. `lib/auth.ts` deliberately does not copy the Graph token into the session. `lib/session.ts#getGraphToken` reads it from the encrypted cookie.

## What to build next (by phase)

Search the code for `PHASE 2`, `PHASE 3` and `PHASE 4`. Each comment marks where work goes.

- **Phase 1:**
  - Announcements admin form.
  - Samachar and policies from SharePoint libraries.
  - Birthdays from Entra profiles.
  - Microsoft Search in the header.
  - Teams personal-app manifest and PWA.
  - Persist the token refresh.
- **Phase 2:**
  - Swap `lib/store.ts` for Prisma (`prisma/schema.prisma`).
  - Leave: apply, approve, balances.
  - Geo-punch for site staff.
  - Create Teams through an approval flow.
  - KRA/KPI and Employee of the month.
  - New-proposal import (photos plus Excel, using the `exceljs` library), PDF on ITF letterhead (reuse `lib/pdf` from the ISW proposal project), and email through Graph `sendMail`.
  - Rate limiting and a bot check on `/api/proposals/*/accept`.
- **Phase 3:** Finance "issue" step, tax invoice IRN and QR through a GSP or the accounting system, credit notes, payslip links.
- **Phase 4:** Copilot Chat API for licensed users, management dashboard, pulse surveys.

## Known limits of this starter

- The in-memory store resets on restart and isn't shared across servers. Use Postgres before UAT.
- Graph token refresh happens in the NextAuth JWT callback. Server components read the cookie as-is, so after an hour a server-component Graph call falls back to sample data until the next `/api/auth/session` refresh. Fix in phase 1 by refreshing in `getGraphToken` and persisting through a route handler.
- The official ITF logo SVG is not in the repo. `components/Brand.tsx#Wordmark` sets "Ina TechFM" in Poppins next to the i mark. Drop in the logo from the brand folder.
