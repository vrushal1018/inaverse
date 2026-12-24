import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag } from "@/components/Brand";
import { getSession } from "@/lib/session";
import { getMe } from "@/lib/graph";
import TeamRequestForm from "./TeamRequestForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Request a Team or Workspace" };

export default async function TeamRequestPage({ searchParams }: { searchParams: { kind?: string; member?: string } }) {
  const s = (await getSession())!;
  const me = await getMe(s.user.name);
  const kind = searchParams.kind === "workspace" ? "workspace" : "team";

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main" style={{ maxWidth: 840 }}>
        <div>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <p className="itf-eyebrow" style={{ marginTop: 14 }}>Microsoft Teams</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
            New <b style={{ color: "var(--itf-blue-text)" }}>Team or workspace</b><PhaseTag n={2} />
          </h1>
          <p className="itf-muted" style={{ margin: 0 }}>
            Follows ITF naming (Dept · City · Purpose), includes a SharePoint library and Planner board, and routes to a manager for approval.
          </p>
        </div>
        <TeamRequestForm defaultKind={kind} defaultMember={searchParams.member} />
      </main>
    </>
  );
}
