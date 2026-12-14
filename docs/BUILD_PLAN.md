# ITF Employee Portal: build plan and feasibility

*As of 14 Dec 2026. A copy of the shared plan at https://claude.ai/artifact/XQnCZyRQg8LutjGhThTDHs, adapted for this repo.*

## Verdict

One in-house full-stack developer can build the portal. The first usable version takes about 8 weeks and the full scope about 6 months, released in four phases. This repo already covers the screens, the sign-in wiring and the API shape, so phase 1 starts from working code.

- **Easy, well documented:** about 60% of the screen. Sign-in, inbox preview, calendar, Teams, announcements, Samachar, birthdays and policies come from Microsoft 365 through Microsoft Graph, using licences ITF already has.
- **Medium, needs an ITF decision first:** leave, attendance and login hours. They need one source of truth for HR data: an existing HRMS with an API, or the leave module built in the portal.
- **Hard, later phases:**
  - Copilot inside the portal: the Copilot APIs need a Microsoft 365 Copilot licence for each user.
  - GST tax invoices: they need an IRN and QR code from the government invoice portal (IRP) if Ina TechFM's turnover has ever crossed ₹5 crore.
- **Already half built:** client proposals. The ISW proposal platform becomes this module, with two templates:
  - ITF: site photos, scope, quotation, terms, no 3D
  - ISW: 2D and 3D

  Every proposal, contract and invoice, ISW included, is issued by Ina TechFM. Ina SpaceWorks is a brand line only.

## How it fits together

```mermaid
flowchart TB
  U["ITF and ISW employees<br/>browser · phone · Teams tab<br/>Entra ID SSO + MFA"] -->|sign in with M365| P
  P -->|offer links| C["Clients<br/>proposal links, acceptance<br/>no login"]
  P["ITF portal · Next.js 14<br/>role check on every API route · tokens on the server<br/>ITF and ISW tabs · tools · admin screens"]
  P <--> M["Microsoft 365 via Graph<br/>Outlook, calendar, Teams,<br/>SharePoint, Entra profiles,<br/>Copilot (licensed)"]
  P <--> D["Portal database (Postgres)<br/>leave, attendance, KRA,<br/>recognition, announcements,<br/>proposals, invoices, audit"]
  P <--> H["HRMS (optional)<br/>leave balances, payroll"]
  P <--> G["GST and accounts<br/>accounting system or GSP<br/>IRN + QR on tax invoices"]
```

Only the portal is new code. Microsoft 365 already holds mail, calendar, Teams, files and profiles. The database holds what M365 has no place for.

## Module by module

| # | Module | Data source | Graph permission or service | Extra licence | Difficulty | Phase | Effort (weeks) | In this repo |
|---|---|---|---|---|---|---|---|---|
| 0 | M365 sign-in | Entra ID | OpenID Connect, User.Read | None | Easy | 1 | 1 | Done (needs app registration) |
| 1 | Personal welcome | Entra profile + portal rules | User.Read | None | Easy | 1 | 0.5 | Done |
| 3 | Email previews | Outlook | Mail.ReadBasic | None | Easy | 1 | 1 | Done, with sample fallback |
| 4 | Samachar | SharePoint library | Sites.Read.All | None | Easy | 1 | 0.5 | Layout only |
| 5 | Announcements | Portal table + admin form | None | None | Easy | 1 | 1 | Layout + sample data |
| 6 | Birthdays and events | Entra profiles, group calendar | User.Read.All, Calendars.Read | None | Easy | 1 | 0.5 | Layout + sample data |
| 10 | Policies + "I have read this" | SharePoint library + portal table | Sites.Read.All | None | Easy | 1 | 1 | Layout only |
| 9 | Teams and workspaces | Microsoft Teams | Team.ReadBasic.All; Team.Create via approval | None | Medium | 2 | 2 | Joined teams list done |
| 2 | Leave, attendance, login hours | HRMS API or portal module | Not Graph | HRMS cost, if any | Medium | 2 | 3 to 5 | Punch in/out done (memory store) |
| 7 | Employee of the month | Portal: nominations, votes, KRA | None | None | Medium | 2 | 1.5 | Layout only |
| 11 | KRA / KPI | Portal: goals, weights, check-ins | None | None | Medium | 2 | 3 | Layout + sample data |
| 12 | Client estimate / offer | Proposal platform, two templates: ITF (site photos, no 3D) and ISW (2D, 3D) | Mail.Send to send offers | None | Medium | 2 | 3 | ITF client page + acceptance done |
| 13 | Proforma and tax invoice | Portal for proforma; tax invoice via GSP or accounting | Not Graph | GSP fee | Hard | 3 | 4 | Proforma maths + numbering done |
| 8 | AI space (Copilot) | Link to Copilot Chat; Chat API later | Copilot APIs | Microsoft 365 Copilot per user | Medium to hard | 1 (link), 4 (API) | 0.5, then 3 | Link-out done |

- **Login hours:** don't take these from Entra sign-in logs. Reading them through Graph needs a Microsoft Entra ID P1 licence, and signing in is not the same as being at work. Use the portal punch (with GPS for site staff) or the office biometric export.
- **Copilot:** every Copilot developer API needs a Microsoft 365 Copilot licence for each calling user. Phase 1 opens Copilot Chat with the prompt copied, which works for every M365 user.
- **Tax invoice:** since 1 August 2023, e-invoicing applies to any business whose aggregate turnover crossed ₹5 crore in any year since 2017-18. If that applies to Ina TechFM, which issues all invoices including Ina SpaceWorks work, every B2B tax invoice needs an IRN and QR code.

## What IT and management provide first

Items 1 to 3 block phase 1. Items 4 to 7 can follow before phase 2.

| # | Item | Who | Why |
|---|---|---|---|
| 1 | Register the portal app in Entra ID, with test and live redirect URLs | M365 Global Admin | Sign-in and Graph run through it (see README) |
| 2 | Admin consent for the delegated permissions above | M365 Global Admin | Otherwise staff are asked to approve or are blocked |
| 3 | Security groups: All staff, Managers, HR, Finance, ISW, Business heads, Portal admins | M365 admin + HR | Decides who sees approvals, invoices, ISW pricing and admin |
| 4 | Birthday, joining date, department, city and manager on every Entra profile | HR | Welcome, birthdays, org chart and approval routing |
| 5 | Leave and attendance source: HRMS (with API) or portal module | Management + HR | 3 weeks with an HRMS API, 5 if built |
| 6 | Copilot: link-out only, or licences for a pilot group | Management | Licences are needed for Copilot inside the portal |
| 7 | Finance owner; Ina TechFM's GSTIN, invoice series per financial year, e-invoicing applicability | Finance | Legal requirements for invoices |
| 8 | Hosting: Vercel or Azure App Service (India region), plus Postgres | IT + developer | Azure keeps data in the tenant's cloud and region |

## Roadmap

Phase 1 goes live in about 8 weeks. The dates below assume a start on 4 January 2027, with items 1 to 3 done by then.

| Phase | Dates (2027) | Weeks | Scope | Gate before the next phase |
|---|---|---|---|---|
| 1 · Launch | 4 Jan – 26 Feb | 8 | M365 sign-in and roles, inbox and calendar, Teams list, announcements, Samachar and policies, birthdays, Copilot link-out, phone layout and Teams app | 10-user UAT, then go live |
| 2 · People | 1 Mar – 7 May | 10 | Leave and approvals, attendance with geo punch, login hours, new Teams on approval, KRA / KPI, Employee of the month, estimate / offer tool (ITF + ISW templates) | HR signs off leave balances |
| 3 · Money | 10 May – 4 Jun | 4 | Proforma invoices, tax invoice through accounting or GSP, payslip and Form 16 links, expense claims | Finance signs off the invoice format |
| 4 · Insight | 7 Jun – 2 Jul | 4 | Copilot Chat API for licensed users, management dashboard, pulse surveys, usage analytics | Copilot licences decided |

If the developer also works on the ISW website, add about half again to each phase. Without an HRMS API, phase 2 grows by about 2 weeks.

## Security, privacy and compliance

- **Delegated permissions only.** The portal reads Graph as the employee, so no one can open another person's mailbox through it.
- **Role checks on the server.** Every API route checks the user's security group (`lib/roles.ts#can`).
- **Tokens stay on the server.** NextAuth keeps them in an encrypted cookie, and they are never sent to the browser.
- **DPDP Act 2023:**
  - collect only what each module needs
  - show a first-login notice
  - keep HR records for the period HR policy sets
  - log access to sensitive data
- **Invoices are legal documents.** Numbers run in sequence per financial year, all under Ina TechFM, and are never reused. An issued invoice is cancelled with a credit note, never edited.
- **Client offers:**
  - use unguessable links
  - lock after acceptance
  - record the time and IP of acceptance
- **Audit log** for approvals, invoice actions, policy sign-offs and admin changes.
- **Before go-live:**
  - an OWASP top-10 test
  - daily database backups
  - Conditional Access requiring MFA

## Risks

| Risk | Effect | How to cut it |
|---|---|---|
| One developer, many projects | Phases slip | Freeze each phase's scope; ship phase 1 before starting phase 2 |
| No clear HR data source | Wrong leave numbers, lost trust | Decide item 5 first; show leave tiles as "coming soon" until then |
| Entra profiles incomplete | Wrong birthdays, managers, approvals | HR fills profiles before launch; portal flags gaps |
| Permissions not consented | Tiles empty after sign-in | Admin consent before UAT; a test account per group |
| Site staff without laptops or M365 mail | 46+ sites can't use it | Phone-first layout; check licences (Frontline F1/F3 are cheaper) |
| Invoice rules missed | GST and legal exposure | Finance signs off; tax invoices through accounting or GSP |
| Copilot expectations | People expect AI answers without licences | Phase 1 is a clearly labelled link |
| Brand drift | ITF and ISW screens drift apart | One token file shared by the ISW site, proposal platform and portal |

## Phase 1 checklist

- [ ] Entra app registration, redirect URLs, admin consent, groups claim
- [x] Sign-in overlay, session, sign-out, roles from groups (code done)
- [x] Portal shell: header, ITF / ISW switch, search box, notifications, profile
- [x] Welcome, inbox preview, today's calendar, Teams list (Graph, with sample fallback)
- [ ] Announcements admin form; Samachar and policies from SharePoint
- [ ] Birthdays and work anniversaries from Entra profiles
- [x] Copilot link-out with ready prompts
- [ ] Teams personal-app manifest, install as an app (PWA)
- [ ] Persist the Graph token refresh (see README, Known limits)
- [ ] UAT with 10 users from office, site and ISW, then launch

## Decisions needed from Jaisalil

- [ ] HRMS: which system, and does it have an API?
- [ ] Copilot: link-out only, or licences for a pilot group?
- [ ] Hosting: Vercel or Azure (India region)?
- [ ] Who approves new Teams and workspaces: IT, the department head, or both?
- [ ] Employee of the month: KRA score, panel vote, or both?
- [ ] Is the ISW tab visible to all ITF staff, or only to ISW and business heads?
