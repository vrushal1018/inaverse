import Link from "next/link";
import Header from "@/components/Header";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { PhaseTag } from "@/components/Brand";
import NewProposalForm from "./NewProposalForm";

export const metadata = { title: "New proposal" };

export default async function NewProposal({ searchParams }: { searchParams: { brand?: string } }) {
  const s = (await getSession())!;
  const me = await getMe(s.user.name);
  const isw = searchParams.brand === "isw";
  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 900 }}>
        <div>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <p className="itf-eyebrow" style={{ marginTop: 14 }}>Client proposals</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>New <b style={{ color: "var(--itf-blue-text)" }}>{isw ? "Ina SpaceWorks" : "Ina TechFM"}</b> proposal<PhaseTag n={2} /></h1>
          <p style={{ margin: 0, color: "var(--itf-body)" }}>Issued by Ina TechFM Global Solution Pvt. Ltd. {isw ? "Uses the ISW layout with 2D and 3D views." : "Uses the ITF layout: site photos, scope, quotation, terms, no 3D."}</p>
        </div>
        <NewProposalForm isw={isw} />
      </main>
    </>
  );
}
