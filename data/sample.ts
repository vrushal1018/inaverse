/** Sample data shown in MOCK_MODE and as a fallback. Every tile that uses it is labelled "Sample". */
export const mails = [
  { id: "m1", from: "Lipson Paul", initials: "LP", time: "14:12", subject: "ISW pitch deck for BD heads", preview: "Please share the latest deck before Monday so the team can carry it to client meetings.", unread: true },
  { id: "m2", from: "HR & Admin", initials: "HR", time: "12:40", subject: "Leave request: 2 awaiting your approval", preview: "Two team members have applied for leave between 22 and 31 December.", unread: true },
  { id: "m3", from: "Santosh", initials: "SD", time: "11:05", subject: "Re: Proposal for Flat 1306", preview: "Thanks for the link. We went through the suggestions and have a few questions on the kitchen.", unread: false },
  { id: "m4", from: "Finance", initials: "FN", time: "Yesterday", subject: "Proforma format for ISW invoices", preview: "Sharing the GST fields we need on every proforma before it is raised.", unread: false }
];
export const meetings = [
  { id: "c1", time: "16:00", subject: "BD review: ISW pitches for ITF clients", detail: "Teams · 30 min" },
  { id: "c2", time: "17:30", subject: "Site call, Sunrays 1306 measurements", detail: "Teams · 20 min" }
];
export const teams = [
  { id: "t1", initials: "ISW", name: "ISW · Projects", description: "Sunrays 1306, site channel" },
  { id: "t2", initials: "BD", name: "ITF · Business heads", description: "Leads and client meetings" },
  { id: "t3", initials: "HR", name: "ITF · All staff", description: "Notices and Samachar" },
  { id: "t4", initials: "EHS", name: "ITF · Site safety", description: "46 sites, toolbox talks" }
];
export const kpis = {
  leave: { remaining: 14, taken: 8, pending: 1, split: { CL: 4, SL: 5, EL: 5 } },
  hours: { week: "38h 20m", target: 45, firstIn: "9:52", days: [["M", 8.3], ["T", 7.9], ["W", 8.6], ["T", 8.2], ["F", 5.3]] as [string, number][] },
  attendance: { pct: 96, late: 1, regularise: 0 },
  holiday: { date: "25 Dec · Thu", name: "Christmas · then 1 Jan" }
};
export const announcements = [
  { tag: "NEW", tone: "new", title: "Ina SpaceWorks is now live.", body: "Ina TechFM's interior works brand starts full operations this month. Business heads, bring office fit-out and repair leads to the ISW tab.", meta: "HR & Admin · 1 Dec" },
  { tag: "ACTION", tone: "action", title: "Year-end leave lapse.", body: "Up to 10 EL carry forward; plan the rest before 31 Dec.", meta: "HR · 8 Dec" },
  { tag: "INFO", tone: "info", title: "Safety week at all 46 sites,", body: "15–20 Dec. Site leads, upload toolbox-talk photos in Teams.", meta: "EHS · 5 Dec" }
];
export const kras = [
  { name: "Launch ISW and win first projects", weight: 35, pct: 72 },
  { name: "Proposal platform live", weight: 25, pct: 60 },
  { name: "Brand rollout, ITF and ISW", weight: 20, pct: 90 },
  { name: "Team hiring", weight: 20, pct: 40 }
];
export const people = [
  { initials: "AK", name: "Anita Kulkarni", detail: "Accounts, Thane", when: "Birthday today" },
  { initials: "VS", name: "Vikram Singh", detail: "Site lead, Pune", when: "5 years · Mon" },
  { initials: "NM", name: "Neha More", detail: "Joined HR this week", when: "Say hello" },
  { initials: "EV", name: "Year-end get-together", detail: "Thane office · 4 pm", when: "24 Dec" }
];
export const employeeOfMonth = { month: "November", name: "Rahul Patil", role: "Shift Engineer, HVAC · Powai site", why: "Zero-downtime chiller changeover, client appreciation mail." };
export const copilotPrompts = ["Summarise my unread mail", "Draft a reply to Santosh", "What is our leave carry-forward rule?", "Make slides from this BOQ", "Notes from today’s Teams calls"];
export const moreLinks = ["Payslips & Form 16", "Expense claims", "People directory & org chart", "Site attendance (geo)", "Training & certificates", "Asset & ID card requests", "Visitor passes", "Brand kit: ITF & ISW"];
export const proposals = [
  { client: "[Client]", site: "[Site, city]", scope: "Technical FM manpower", brand: "Ina TechFM", value: "[₹ / month]", status: "Draft", href: "/p/itf-sample-7f3k9q2m" },
  { client: "Santosh & Divya", site: "Flat 1306, Sunrays, Thane", scope: "3BHK interiors", brand: "Ina SpaceWorks", value: "₹18,90,100", status: "Sent", href: "https://claude.ai/artifact/ATuA8wFJ3rrGv3zRE1oZY6" }
];
