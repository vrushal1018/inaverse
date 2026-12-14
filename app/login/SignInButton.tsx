"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";

export default function SignInButton({ mock }: { mock: boolean }) {
  const [busy, setBusy] = useState(false);
  const [keep, setKeep] = useState(false);
  return (
    <>
      <button
        type="button"
        className="itf-btn itf-btn--ghost"
        style={{ minHeight: 52, fontSize: 16, fontWeight: 600 }}
        disabled={busy}
        onClick={() => {
          setBusy(true);
          signIn(mock ? "demo" : "azure-ad", { callbackUrl: "/" });
        }}
      >
        <svg viewBox="0 0 21 21" width="21" height="21" aria-hidden="true">
          <rect width="10" height="10" fill="#F25022" /><rect x="11" width="10" height="10" fill="#7FBA00" />
          <rect y="11" width="10" height="10" fill="#00A4EF" /><rect x="11" y="11" width="10" height="10" fill="#FFB900" />
        </svg>
        {busy ? "Opening Microsoft sign-in…" : mock ? "Sign in as demo user (sample data)" : "Sign in with Microsoft"}
      </button>
      <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, color: "var(--itf-body)", cursor: "pointer" }}>
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} style={{ width: 18, height: 18, accentColor: "#2495D3", margin: 0 }} />
        Keep me signed in on this device
      </label>
    </>
  );
}
