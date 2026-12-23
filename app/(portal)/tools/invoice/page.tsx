import Link from "next/link";
import Header from "@/components/Header";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { can } from "@/lib/roles";
import { listInvoices } from "@/lib/store";
import { PhaseTag } from "@/components/Brand";
import InvoiceTool from "./InvoiceTool";
import FinanceQueue from "./FinanceQueue";

export const dynamic = "force-dynamic";
export const metadata = { title: "Proforma and tax invoice" };

export default async function InvoicePage() {
  const s = (await getSession())!;
  const [me, invoices] = await Promise.all([getMe(s.user.name), listInvoices()]);
  const canIssue = can(s.user.roles, "finance", "admin");
  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ gap: 24 }}>
        <div>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <p className="itf-eyebrow" style={{ marginTop: 14 }}>Work tools · Finance</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>Proforma &amp; <b style={{ color: "var(--itf-blue-text)" }}>tax invoice</b><PhaseTag n={3} /></h1>
          <p style={{ margin: 0, fontSize: 15, color: "var(--itf-body)", maxWidth: "70ch" }}>Start from an accepted offer or a blank form. Numbers run per financial year, all under Ina TechFM, and nothing goes out before Finance checks it.</p>
        </div>
        <InvoiceTool />
        <FinanceQueue initial={invoices} canIssue={canIssue} />
      </main>
    </>
  );
}
