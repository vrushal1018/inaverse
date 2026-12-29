import Link from "next/link";
import type { Metadata } from "next";
import { IMark, Wordmark } from "@/components/Brand";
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
    <div className="itf-prop" style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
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

/** Split a title into two balanced lines so it mirrors the proposal hero headline style. */
function splitHeadline(title: string): [string, string] {
  const words = title.trim().split(/\s+/);
  if (words.length <= 2) return [words[0] ?? title, words.slice(1).join(" ")];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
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
  const ground = share.brand === "ISW" ? "var(--itf-isw-ground)" : undefined;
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
  const accessLabel =
    share.accessMode === "link"
      ? "Anyone with this link"
      : share.accessMode === "private"
        ? "Private (owner only)"
        : "Signed-in Ina TechFM staff";
  const [line1, line2] = splitHeadline(share.title);

  return (
    <div className="itf-prop" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: ground }}>
      {/* 1. Sticky Proposal-Style Header */}
      <header className="itf-header">
        <div className="itf-prop__w itf-header__in" style={{ justifyContent: "space-between" }}>
          <Wordmark />
          <nav style={{ display: "flex", flexWrap: "wrap", gap: "6px 20px", fontSize: 14 }}>
            <a href="#about">About</a>
            <a href="#document">{isExcel ? "Workbook" : "Document"}</a>
            <a href="#details">Details</a>
            <a href={`https://${COMPANY.web}`} target="_blank" rel="noopener" style={{ fontWeight: 600 }}>
              {COMPANY.web}
            </a>
          </nav>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {/* 2. Signature Two-Column Proposal Hero */}
        <section className="itf-prop__band">
          <div className="itf-prop__w" style={{ display: "flex", flexWrap: "wrap", gap: 40, alignItems: "center" }}>
            <div style={{ flex: "999 1 460px" }}>
              <p className="itf-prop__for" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                {isExcel ? <ExcelIcon size={15} /> : <WordIcon size={15} />}
                {clientName
                  ? `${isExcel ? "Excel workbook" : "Word document"} for ${clientName}`
                  : `${isExcel ? "Excel workbook" : "Word document"} · ${brandLine}`}
              </p>
              <h1 style={{ fontSize: "clamp(36px, 4.6vw, 56px)", lineHeight: 1.06 }}>
                {line1}
                {line2 && (
                  <>
                    <br />
                    <b style={{ color: "var(--itf-blue-text)" }}>{line2}</b>
                  </>
                )}
              </h1>
              {share.description && (
                <p style={{ margin: "18px 0 22px", fontSize: 17, maxWidth: "46ch", color: "var(--itf-body)" }}>
                  {share.description}
                </p>
              )}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px 28px",
                  fontSize: 14,
                  color: "var(--itf-muted)",
                  marginTop: share.description ? 0 : 20,
                  marginBottom: 22
                }}
              >
                <span>
                  Shared by <b style={{ fontWeight: 500, color: "var(--itf-navy)" }}>{share.ownerName}</b>
                </span>
                <span>
                  Date <b style={{ fontWeight: 500, color: "var(--itf-navy)" }}>{createdLabel}</b>
                </span>
                {expiryLabel && (
                  <span>
                    Valid until <b style={{ fontWeight: 500, color: "var(--itf-navy)" }}>{expiryLabel}</b>
                  </span>
                )}
              </div>
              <ShareViewerActions
                downloadUrl={`/api/shares/${share.shareToken}/download`}
                allowDownload={share.allowDownload}
                fileLabel={isExcel ? "Excel (.xls)" : "Word (.doc)"}
              />
            </div>

            <div style={{ flex: "1 1 280px", display: "flex", justifyContent: "center" }}>
              <div className="itf-login__hero" style={{ width: "min(280px, 70vw)" }}>
                <IMark size={280} />
                <div className="itf-login__badge" style={{ left: "-10%" }}>
                  {COMPANY.badge}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Centered White "About us" Band (matches Proposal page) */}
        <section id="about" className="itf-prop__band" style={{ background: "#fff" }}>
          <div className="itf-prop__w itf-prop__narrow" style={{ textAlign: "center" }}>
            <p className="itf-prop__eb">About us</p>
            <h2 className="itf-prop__t2">
              Empowering people, <b>enriching assets.</b>
            </h2>
            <p style={{ margin: "0 auto", fontSize: 17, maxWidth: "60ch", color: "var(--itf-body)" }}>
              Ina TechFM runs the technical side of buildings: the engineers, technicians and systems that keep offices, plants and residences working. Interior works come from our own brand, Ina SpaceWorks.
            </p>
          </div>
        </section>

        {/* 4. Document / Workbook Content Band (matches Proposal Scope/Quotation styling) */}
        <section id="document" className="itf-prop__band" style={{ background: "#E9EFF5" }}>
          <div className="itf-prop__w" style={{ maxWidth: isExcel ? 1120 : 920 }}>
            <p className="itf-prop__eb">{isExcel ? "Workbook" : "Document content"}</p>
            <h2 className="itf-prop__t2">
              {isExcel ? (
                <>
                  Your <b>spreadsheet</b>
                </>
              ) : (
                <>
                  Read the <b>full document</b>
                </>
              )}
            </h2>

            {isExcel ? (
              <ExcelShareViewer content={share.content as ExcelShareContent} />
            ) : (
              <article
                className="itf-card"
                style={{
                  borderTop: "4px solid var(--itf-blue)",
                  padding: "clamp(24px, 4vw, 48px)",
                  fontSize: 15,
                  lineHeight: 1.75,
                  color: "var(--itf-body)"
                }}
              >
                <div style={{ paddingBottom: 16, marginBottom: 24, borderBottom: "1px solid var(--itf-line-2)" }}>
                  <Wordmark size={18} />
                  <div className="itf-muted" style={{ fontSize: 12, marginTop: 4 }}>
                    {brandLine}
                  </div>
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

        {/* 5. Blue "Document details" Band (mirrors Proposal Terms band) */}
        <section id="details" className="itf-prop__band" style={{ background: "var(--itf-blue-text)", color: "#fff" }}>
          <div className="itf-prop__w itf-prop__narrow">
            <p className="itf-prop__eb" style={{ color: "#D8E9F5" }}>
              Document details
            </p>
            <h2 className="itf-prop__t2" style={{ color: "#fff" }}>
              Shared securely via <b>{COMPANY.shortName}</b>
            </h2>
            <ol style={{ margin: 0, paddingLeft: "1.4em", fontSize: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              <li>
                <b>Access:</b> {accessLabel}.
              </li>
              <li>
                <b>Owner:</b> {share.ownerName} ({share.ownerEmail}).
              </li>
              <li>
                <b>Format:</b> {isExcel ? "Microsoft Excel workbook converted to Ina TechFM web view" : "Microsoft Word document converted to Ina TechFM web view"}.
              </li>
              <li>
                <b>Downloads:</b> {share.allowDownload ? `Enabled (${isExcel ? ".xls" : ".doc"} copy and print available above).` : "View-only — downloads are disabled by the owner."}
              </li>
              {expiryLabel && (
                <li>
                  <b>Link expiry:</b> Valid until {expiryLabel}.
                </li>
              )}
            </ol>
          </div>
        </section>
      </main>

      {/* 6. Dark Navy Footer (exact Proposal footer) */}
      <footer style={{ background: "var(--itf-navy)", color: "#D3DEE9" }}>
        <div
          className="itf-prop__w"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px 24px",
            justifyContent: "space-between",
            paddingBlock: 22,
            fontSize: 13
          }}
        >
          <span>
            <b style={{ color: "#fff" }}>{COMPANY.legalName}</b> · {COMPANY.tagline}
          </span>
          <span>
            {COMPANY.web} · [phone] · [email]
          </span>
        </div>
      </footer>
    </div>
  );
}
