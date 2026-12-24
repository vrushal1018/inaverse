import Link from "next/link";
import Header from "@/components/Header";
import { PhaseTag } from "@/components/Brand";
import { getSession, getGraphToken } from "@/lib/session";
import { getMe } from "@/lib/graph";
import { MOCK } from "@/lib/config";
import M365Studio, { type DriveFile } from "./M365Studio";

export const dynamic = "force-dynamic";
export const metadata = { title: "Microsoft 365 Studio" };

async function getRecentFiles(): Promise<DriveFile[]> {
  if (MOCK) {
    return [
      { id: "f1", name: "ITF Scope & Rates Template.xlsx", webUrl: "/templates/itf-scope-template.xlsx", modified: "Portal template", kind: "Excel" },
      { id: "f2", name: "Sample ITF Client Proposal", webUrl: "/p/itf-sample-7f3k9q2m", modified: "Sample proposal", kind: "Proposal" }
    ];
  }
  const token = await getGraphToken();
  if (!token) return [];
  try {
    const res = await fetch("https://graph.microsoft.com/v1.0/me/drive/recent?$top=10", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store"
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      value?: { id: string; name: string; webUrl: string; lastModifiedDateTime?: string; file?: { mimeType?: string } }[];
    };
    return (data.value ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      webUrl: f.webUrl,
      modified: f.lastModifiedDateTime
        ? new Date(f.lastModifiedDateTime).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })
        : "",
      kind: f.name.split(".").pop()?.toUpperCase() || "FILE"
    }));
  } catch {
    return [];
  }
}

export default async function M365ToolsPage({ searchParams }: { searchParams: { tool?: string } }) {
  const s = (await getSession())!;
  const [me, files] = await Promise.all([getMe(s.user.name), getRecentFiles()]);
  const t = searchParams.tool;
  const initialTool = t === "word" || t === "excel" || t === "meeting" || t === "files" ? t : "mail";

  return (
    <>
      <Header name={me.name} title={me.jobTitle} mock={s.mock} />
      <main className="itf-wrap itf-main">
        <div>
          <Link href="/" style={{ fontSize: 13 }}>← Back to dashboard</Link>
          <p className="itf-eyebrow" style={{ marginTop: 14 }}>Work tools · In-portal M365</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
            Microsoft 365 <b style={{ color: "var(--itf-blue-text)" }}>studio</b><PhaseTag n={1} />
          </h1>
          <p style={{ margin: 0, fontSize: 15, color: "var(--itf-body)", maxWidth: "72ch" }}>
            Write client emails, generate branded Word documents, and prepare meeting invites directly inside the portal—using Ina TechFM &amp; Ina SpaceWorks colours, letterhead, and Poppins typography.
          </p>
        </div>
        <M365Studio initialTool={initialTool} userName={me.name} userEmail={s.user.email} files={files} />
      </main>
    </>
  );
}

