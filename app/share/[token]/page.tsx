import Link from "next/link";
import type { Metadata } from "next";
import { Wordmark } from "@/components/Brand";
import { ExcelIcon, WordIcon } from "@/components/M365Icons";
import ShareViewerActions from "@/components/ShareViewerActions";
import ExcelShareViewer from "@/components/ExcelShareViewer";
import { COMPANY, ISW_BRAND } from "@/lib/config";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { getDocumentShare } from "@/lib/store";
import { sanitizeDocHtml, type ExcelShareContent, type WordShareContent } from "@/lib/document-brand";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { token: string } }): Promise<Metadata> {
  const share = await getDocumentShare(params.token);
  if (!share || share.revokedAt) {
    return { title: "Shared document | Ina TechFM", robots: { index: false, follow: false } };
  }
  const kind = share.fileType === "excel" ? "Excel Workbook" : "Word Document";
  // Do NOT include document body content in public social previews.
  return {
    title: `${share.title} | Ina TechFM`,
    description: `${kind} shared via Ina TechFM.`,
    robots: { index: false, follow: false },
    openGraph: {
      title: share.title,
      description: `${kind} · ${COMPANY.legalName}`,
      siteName: COMPANY.shortName,
      type: "article"
    }
  };
}

function StatusCard({ title, message, actionHref, actionLabel }: { title: string; message: string; actionHref?: string; actionLabel?: string }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--itf-ground)" }}>
      <header className="itf-header">
        <div className="itf-prop__w itf-header__in" style={{ justifyContent: "space-between" }}>
          <Wordmark />
          <a href={`https://${COMPANY.web}`} target="_blank" rel="noopener" style={{ fontSize: 14 }}>{COMPANY.web}</a>
        </div>
      </header>
      <main className="itf-prop__w" style={{ flex: 1, display: "grid", placeItems: "center", paddingBlock: 56 }}>
        <div className="itf-card" style={{ maxWidth: 520, width: "100%", borderTop: "4px solid var(--itf-alert)", padding: 32 }}>
          <p className="itf-eyebrow">Shared document</p>
          <h1 style={{ fontSize: 28 }}>{title}</h1>
          <p style={{ margin: 0, color: "var(--itf-body)", fontSize: 15 }}>{message}</p>
          {actionHref && actionLabel && (
            <div style={{ paddingTop: 8 }}>
              <Link href={actionHref} className="itf-btn">{actionLabel}</Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default async function SharedDocumentPage({ params }: { params: { token: string } }) {
  const share = await getDocumentShare(params.token);
  if (!share) {
    return (
      <StatusCard
        title="Document not found"
        message="This share link is invalid or the document has been removed."
        actionHref={`https://${COMPANY.web}`}
        actionLabel={`Visit ${COMPANY.web}`}
      />
    );
  }
  if (share.revokedAt) {
    return (
      <StatusCard
        title="Link revoked"
        message="The owner has revoked access to this shared document. Contact the sender for an updated link."
      />
    );
  }
  if (share.expiresAt && Date.now() > Date.parse(share.expiresAt)) {
    return (
      <StatusCard
        title="Link expired"
        message="This share link has passed its expiry date. Contact the sender to share a fresh link."
      />
    );
  }

  if (share.accessMode !== "link") {
    const s = await getSession();
    if (!s) {
      return (
        <StatusCard
          title="Sign in required"
          message="This Ina TechFM document is restricted to signed-in employees."
          actionHref={`/login?callbackUrl=${encodeURIComponent(`/share/${share.shareToken}`)}`}
          actionLabel="Sign in with Microsoft 365"
        />
      );
    }
    if (
      share.accessMode === "private" &&
      s.user.email !== share.ownerEmail &&
      !can(s.user.roles, "admin")
    ) {
      return (
        <StatusCard
          title="Access denied"
          message="This document is set to private (owner only). Ask the creator to update its sharing permissions."
          actionHref="/"
          actionLabel="Go to portal"
        />
      );
    }
  }

  const isExcel = share.fileType === "excel";
  const ground = share.brand === "ISW" ? "var(--itf-isw-ground)" : "var(--itf-ground)";
  const brandLine = share.brand === "ISW" ? ISW_BRAND.line : COMPANY.tagline;
  const createdLabel = new Date(share.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  });
  const expiryLabel = share.expiresAt
    ? new Date(share.expiresAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata"
      })
    : null;
  const clientName = (share.content as { client?: string } | undefined)?.client;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: ground }}>
      {/* 1. Company header */}
      <header className="itf-header">
        <div className="itf-prop__w itf-header__in" style={{ justifyContent: "space-between" }}>
          <Wordmark />
          <nav style={{ display: "flex", gap: 20, fontSize: 14, flexWrap: "wrap" }}>
            <a href="#about">About</a>
            <a href="#document">{isExcel ? "Workbook" : "Document"}</a>
            <a href={`https://${COMPANY.web}`} target="_blank" rel="noopener">{COMPANY.web}</a>
          </nav>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {/* 2. Document hero & metadata */}
        <section style={{ paddingBlock: "clamp(32px, 5vw, 56px)" }}>
          <div className="itf-prop__w" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
              <span className="itf-pill itf-pill--new" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                {isExcel ? <ExcelIcon size={14} /> : <WordIcon size={14} />}
                {isExcel ? "EXCEL WORKBOOK" : "WORD DOCUMENT"}
              </span>
              <span className="itf-pill itf-pill--info">
                {share.accessMode === "link" ? "Anyone with link" : share.accessMode === "private" ? "Private" : "Ina TechFM staff"}
              </span>
            </div>

            <div>
              <p className="itf-eyebrow" style={{ marginBottom: 10 }}>{brandLine}</p>
              <h1 style={{ fontSize: "clamp(30px, 4.2vw, 48px)", lineHeight: 1.08, color: "var(--itf-navy)" }}>
                {share.title}
              </h1>
              {share.description && (
                <p style={{ margin: "12px 0 0", fontSize: 16, color: "var(--itf-body)", maxWidth: "68ch" }}>
                  {share.description}
                </p>
              )}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 28px", fontSize: 13, color: "var(--itf-muted)" }}>
              {clientName && <span>Prepared for <b style={{ color: "var(--itf-navy)", fontWeight: 600 }}>{clientName}</b></span>}
              <span>Shared by <b style={{ color: "var(--itf-navy)", fontWeight: 600 }}>{share.ownerName}</b></span>
              <span>Created <b style={{ color: "var(--itf-navy)", fontWeight: 500 }}>{createdLabel}</b></span>
              {expiryLabel && <span>Valid until <b style={{ color: "var(--itf-navy)", fontWeight: 500 }}>{expiryLabel}</b></span>}
            </div>

            <ShareViewerActions
              downloadUrl={`/api/shares/${share.shareToken}/download`}
              allowDownload={share.allowDownload}
              fileLabel={isExcel ? "Excel (.xls)" : "Word (.doc)"}
            />
          </div>
        </section>

        {/* 3. About Ina TechFM */}
        <section id="about" style={{ background: "#fff", borderTop: "1px solid var(--itf-line)", borderBottom: "1px solid var(--itf-line)", paddingBlock: 28 }}>
          <div className="itf-prop__w" style={{ display: "flex", flexWrap: "wrap", gap: "12px 36px", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ maxWidth: "70ch" }}>
              <p className="itf-eyebrow" style={{ marginBottom: 6 }}>About {COMPANY.shortName}</p>
              <p style={{ margin: 0, fontSize: 14, color: "var(--itf-body)", lineHeight: 1.6 }}>
                Ina TechFM runs the technical side of buildings: the engineers, technicians and systems that keep offices, plants and residences working. Interior works come from our own brand, Ina SpaceWorks.
              </p>
            </div>
            <span style={{ padding: "8px 14px", background: "var(--itf-navy)", color: "#fff", fontSize: 12, fontWeight: 500, whiteSpace: "nowrap" }}>
              {COMPANY.badge}
            </span>
          </div>
        </section>

        {/* 4. Dedicated Document / Spreadsheet Viewer */}
        <section id="document" style={{ paddingBlock: "clamp(28px, 5vw, 52px)" }}>
          <div className="itf-prop__w">
            {isExcel ? (
              <ExcelShareViewer content={share.content as ExcelShareContent} />
            ) : (
              <article
                className="itf-card"
                style={{
                  borderTop: "4px solid var(--itf-blue)",
                  padding: "clamp(24px, 4vw, 44px)",
                  maxWidth: 880,
                  margin: "0 auto",
                  fontSize: 15,
                  lineHeight: 1.75,
                  color: "var(--itf-body)"
                }}
              >
                <div style={{ paddingBottom: 16, marginBottom: 20, borderBottom: "1px solid var(--itf-line-2)" }}>
                  <Wordmark size={18} />
                  <div className="itf-muted" style={{ fontSize: 12, marginTop: 4 }}>{brandLine}</div>
                </div>
                {(share.content as WordShareContent).format === "html" ? (
                  <div
                    dangerouslySetInnerHTML={{
                      __html: sanitizeDocHtml((share.content as WordShareContent).body)
                    }}
                  />
                ) : (
                  <div style={{ whiteSpace: "pre-line" }}>
                    {(share.content as WordShareContent).body}
                  </div>
                )}
              </article>
            )}
          </div>
        </section>
      </main>

      {/* 5. Footer */}
      <footer className="itf-footer">
        <div className="itf-prop__w">
          <span>© {new Date().getFullYear()} {COMPANY.legalName}. {COMPANY.tagline}.</span>
          <a href={`https://${COMPANY.web}`} target="_blank" rel="noopener" style={{ color: "#fff" }}>{COMPANY.web}</a>
        </div>
      </footer>
    </div>
  );
}

