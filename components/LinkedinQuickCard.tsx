import React from "react";

type Props = {
  linkedinUrl: string | null;
};

function getHandle(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/linkedin\.com\/in\/([^/?#]+)/i);
  return m ? m[1] : null;
}

const PILL_STYLE: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  padding: "5px 10px",
  fontSize: 11.5,
  fontWeight: 600,
  color: "#0B2A4A",
  background: "#FFFFFF",
  border: "1px solid var(--itf-line)",
  textDecoration: "none",
  whiteSpace: "nowrap"
};

export default function LinkedinQuickCard({ linkedinUrl }: Props) {
  const handle = getHandle(linkedinUrl);
  const companyUrl =
    process.env.NEXT_PUBLIC_LINKEDIN_URL || "https://www.linkedin.com/company/ina-techfm/";
  const profileHref = linkedinUrl || "https://www.linkedin.com/in/";

  return (
    <div
      aria-label="LinkedIn quick access"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 10,
        padding: "14px 16px",
        background: "#FFFFFF",
        border: "1px solid var(--itf-line)",
        borderLeft: "3px solid #0A66C2",
        width: 280,
        maxWidth: "100%",
        boxShadow: "0 4px 14px rgba(11,42,74,0.05)"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span
          aria-hidden="true"
          style={{
            flex: "none",
            width: 28,
            height: 28,
            borderRadius: 4,
            background: "#0A66C2",
            color: "#FFFFFF",
            display: "grid",
            placeItems: "center",
            fontWeight: 800,
            fontSize: 15,
            lineHeight: 1
          }}
        >
          in
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--itf-navy)", lineHeight: 1.2 }}>
            LinkedIn
          </div>
          <div
            style={{
              fontSize: 11,
              color: "var(--itf-muted)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis"
            }}
          >
            {handle ? `in/${handle}` : "Add URL in profile circle"}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        <a href="https://www.linkedin.com/feed/" target="_blank" rel="noopener" style={PILL_STYLE}>
          Feed ↗
        </a>
        <a href="https://www.linkedin.com/messaging/" target="_blank" rel="noopener" style={PILL_STYLE}>
          Messages ↗
        </a>
        <a href="https://www.linkedin.com/notifications/" target="_blank" rel="noopener" style={PILL_STYLE}>
          Notifications ↗
        </a>
        <a href={profileHref} target="_blank" rel="noopener" style={PILL_STYLE}>
          My Profile ↗
        </a>
        <a
          href={companyUrl}
          target="_blank"
          rel="noopener"
          style={{
            ...PILL_STYLE,
            background: "#EDF4FB",
            borderColor: "#B7D3EE",
            color: "#0A66C2"
          }}
        >
          Ina TechFM Page ↗
        </a>
      </div>
    </div>
  );
}
