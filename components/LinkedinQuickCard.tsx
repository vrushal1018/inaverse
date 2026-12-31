"use client";

import React, { useEffect, useState } from "react";

type ConnectedProfile = {
  name?: string;
  email?: string;
  picture?: string;
  connectedAt?: string;
};

type Props = {
  linkedinUrl: string | null;
};

function getHandle(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/linkedin\.com\/in\/([^/?#]+)/i);
  return m ? m[1] : null;
}

function readProfileCookie(): ConnectedProfile | null {
  try {
    const match = document.cookie.match(/(?:^|;\s*)itf_li_profile=([^;]+)/);
    if (!match) return null;
    return JSON.parse(decodeURIComponent(match[1])) as ConnectedProfile;
  } catch {
    return null;
  }
}

function openPhoneWindow(targetUrl: string) {
  const width = 410;
  const height = Math.min(780, Math.max(600, window.screen.availHeight - 60));
  const left = Math.max(0, window.screen.availWidth - width - 18);
  const top = 36;
  window.open(
    targetUrl,
    "ina_linkedin_phone",
    `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
  );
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
  cursor: "pointer",
  whiteSpace: "nowrap"
};

export default function LinkedinQuickCard({ linkedinUrl }: Props) {
  const [connected, setConnected] = useState<ConnectedProfile | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handle = getHandle(linkedinUrl);
  const companyUrl =
    process.env.NEXT_PUBLIC_LINKEDIN_URL || "https://www.linkedin.com/company/ina-techfm/";
  const profileHref = linkedinUrl || "https://www.linkedin.com/in/";

  useEffect(() => {
    setConnected(readProfileCookie());
    const params = new URLSearchParams(window.location.search);
    const li = params.get("linkedin");
    if (li === "connected") {
      setStatusMsg("LinkedIn connected!");
      setPanelOpen(true);
    } else if (li === "missing_keys") {
      setStatusMsg("Add LINKEDIN_CLIENT_ID & LINKEDIN_CLIENT_SECRET in Vercel first.");
    } else if (li === "denied") {
      setStatusMsg("LinkedIn sign-in was cancelled.");
    } else if (li === "token_error" || li === "profile_error" || li === "state_mismatch") {
      setStatusMsg("Could not complete LinkedIn sign-in. Check Redirect URL & OpenID product.");
    }
  }, []);

  async function disconnect() {
    await fetch("/api/auth/linkedin/disconnect", { method: "POST" });
    setConnected(null);
    setPanelOpen(false);
    setStatusMsg("Disconnected.");
  }

  return (
    <>
      <div
        aria-label="LinkedIn panel"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          padding: "14px 16px",
          background: "#FFFFFF",
          border: "1px solid var(--itf-line)",
          borderLeft: "3px solid #0A66C2",
          width: 292,
          maxWidth: "100%",
          boxShadow: "0 4px 14px rgba(11,42,74,0.05)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {connected?.picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={connected.picture}
              alt={connected.name || "LinkedIn"}
              style={{
                flex: "none",
                width: 30,
                height: 30,
                borderRadius: "50%",
                objectFit: "cover",
                border: "1.5px solid #0A66C2"
              }}
            />
          ) : (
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
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--itf-navy)", lineHeight: 1.2 }}>
                {connected?.name || "LinkedIn"}
              </span>
              {connected && (
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    color: "#0F6B3A",
                    background: "#E6F6EC",
                    padding: "1px 6px",
                    borderRadius: 99
                  }}
                >
                  Connected
                </span>
              )}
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
              {connected?.email || (handle ? `in/${handle}` : "Sign in to connect")}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          {connected ? (
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              style={{
                flex: 1,
                padding: "7px 10px",
                fontSize: 12,
                fontWeight: 600,
                color: "#FFFFFF",
                background: "#0A66C2",
                border: "none",
                cursor: "pointer"
              }}
            >
              Open LinkedIn Panel
            </button>
          ) : (
            <a
              href="/api/auth/linkedin"
              style={{
                flex: 1,
                padding: "7px 10px",
                fontSize: 12,
                fontWeight: 600,
                color: "#FFFFFF",
                background: "#0A66C2",
                textDecoration: "none",
                textAlign: "center"
              }}
            >
              Connect LinkedIn
            </a>
          )}
          <button
            type="button"
            onClick={() => openPhoneWindow("https://www.linkedin.com/feed/")}
            title="Open docked phone-sized LinkedIn window"
            style={{
              ...PILL_STYLE,
              background: "#EDF4FB",
              borderColor: "#B7D3EE",
              color: "#0A66C2",
              padding: "6px 10px"
            }}
          >
            Phone view ↗
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <button type="button" onClick={() => openPhoneWindow("https://www.linkedin.com/feed/")} style={PILL_STYLE}>
            Feed ↗
          </button>
          <button type="button" onClick={() => openPhoneWindow("https://www.linkedin.com/messaging/")} style={PILL_STYLE}>
            Messages ↗
          </button>
          <button type="button" onClick={() => openPhoneWindow("https://www.linkedin.com/notifications/")} style={PILL_STYLE}>
            Notifications ↗
          </button>
          <button type="button" onClick={() => openPhoneWindow(profileHref)} style={PILL_STYLE}>
            My Profile ↗
          </button>
          <button
            type="button"
            onClick={() => openPhoneWindow(companyUrl)}
            style={{ ...PILL_STYLE, background: "#EDF4FB", borderColor: "#B7D3EE", color: "#0A66C2" }}
          >
            Ina TechFM Page ↗
          </button>
        </div>

        {statusMsg && (
          <div style={{ fontSize: 11, color: statusMsg.includes("Add") || statusMsg.includes("Could") ? "#9A3E1C" : "#1A6FA3" }}>
            {statusMsg}
          </div>
        )}
      </div>

      {/* In-portal LinkedIn Side Panel */}
      {panelOpen && (
        <div
          role="dialog"
          aria-label="LinkedIn panel"
          style={{
            position: "fixed",
            top: 0,
            right: 0,
            bottom: 0,
            width: 390,
            maxWidth: "96vw",
            background: "#FFFFFF",
            borderLeft: "2px solid #0A66C2",
            boxShadow: "-12px 0 40px rgba(11,42,74,0.18)",
            zIndex: 90,
            display: "flex",
            flexDirection: "column"
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 18px",
              background: "#0A66C2",
              color: "#FFFFFF"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontWeight: 800, fontSize: 16 }}>in</span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>LinkedIn Workspace</span>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              style={{ background: "none", border: "none", color: "#FFFFFF", fontSize: 22, cursor: "pointer", lineHeight: 1 }}
              aria-label="Close LinkedIn panel"
            >
              ×
            </button>
          </div>

          <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", flex: 1 }}>
            {connected && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: 14,
                  background: "#F5F9FD",
                  border: "1px solid #CFE1F3"
                }}
              >
                {connected.picture && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={connected.picture}
                    alt={connected.name || "LinkedIn"}
                    style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover", border: "2px solid #0A66C2" }}
                  />
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--itf-navy)" }}>{connected.name}</div>
                  <div style={{ fontSize: 12, color: "var(--itf-muted)", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {connected.email}
                  </div>
                </div>
              </div>
            )}

            <div style={{ fontSize: 12, color: "var(--itf-body)", lineHeight: 1.5 }}>
              Launch any LinkedIn section in a <b>docked phone-sized window</b> right alongside your portal:
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                ["Home Feed", "Scroll posts, like & comment", "https://www.linkedin.com/feed/"],
                ["Messaging", "Read and reply to LinkedIn DMs", "https://www.linkedin.com/messaging/"],
                ["Notifications", "See reactions, mentions & requests", "https://www.linkedin.com/notifications/"],
                ["My Profile", "Open your personal LinkedIn profile", profileHref],
                ["Ina TechFM Page", "Open company page & updates", companyUrl]
              ].map(([label, desc, url]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => openPhoneWindow(url)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 14px",
                    background: "#FFFFFF",
                    border: "1px solid var(--itf-line)",
                    textAlign: "left",
                    cursor: "pointer"
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--itf-navy)" }}>{label}</div>
                    <div style={{ fontSize: 11.5, color: "var(--itf-muted)" }}>{desc}</div>
                  </div>
                  <span style={{ color: "#0A66C2", fontWeight: 700, fontSize: 14 }}>↗</span>
                </button>
              ))}
            </div>

            <p style={{ margin: "auto 0 0", fontSize: 11, color: "var(--itf-muted)", lineHeight: 1.5 }}>
              LinkedIn blocks embedding its full site inside iframes (<code>X-Frame-Options: SAMEORIGIN</code>), so each view opens in a clean mobile-width window using your real LinkedIn login.
            </p>

            {connected && (
              <button
                type="button"
                onClick={disconnect}
                style={{
                  padding: "8px 12px",
                  border: "1px solid #E4C5B8",
                  background: "#FFF8F5",
                  color: "#9A3E1C",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                Disconnect LinkedIn
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
