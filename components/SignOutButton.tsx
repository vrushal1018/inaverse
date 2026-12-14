"use client";
import { signOut } from "next-auth/react";

export default function SignOutButton() {
  return (
    <button type="button" onClick={() => signOut({ callbackUrl: "/login" })} style={{ border: 0, background: "none", color: "var(--itf-blue-text)", font: "500 13px Poppins, Arial, sans-serif", cursor: "pointer", minHeight: 44, padding: "0 4px" }}>
      Sign out
    </button>
  );
}
