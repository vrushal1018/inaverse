"use client";
import { useState } from "react";

export default function ShareViewerActions({
  downloadUrl,
  allowDownload,
  fileLabel
}: {
  downloadUrl: string;
  allowDownload: boolean;
  fileLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }} className="itf-no-print">
      {allowDownload && (
        <a href={downloadUrl} className="itf-btn">
          Download {fileLabel}
        </a>
      )}
      <button type="button" className="itf-btn itf-btn--ghost" onClick={() => window.print()}>
        Print / Save PDF
      </button>
      <button type="button" className="itf-btn itf-btn--ghost" onClick={copyLink}>
        {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}

