"use client";

import { useRef, useState } from "react";

type Props = {
  name: string;
  initialPhotoUrl: string | null;
  initialLinkedinUrl: string | null;
};

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** Resize & square-crop any uploaded image client-side to 320×320 JPEG. */
function resizeToSquareJpeg(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable."));
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfileAvatarCard({ name, initialPhotoUrl, initialLinkedinUrl }: Props) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(initialPhotoUrl);
  const [linkedinUrl, setLinkedinUrl] = useState<string>(initialLinkedinUrl ?? "");
  const [draftUrl, setDraftUrl] = useState<string>(initialLinkedinUrl ?? "");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "note" | "err"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const initials = getInitials(name);

  async function saveLinkedin() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/profile/photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkedinUrl: draftUrl })
      });
      const d = (await res.json().catch(() => ({}))) as {
        photoUrl?: string | null;
        linkedinUrl?: string | null;
        note?: string;
        error?: string;
      };
      if (!res.ok) {
        setMsg({ kind: "err", text: d.error || "Could not save LinkedIn profile." });
        return;
      }
      if (d.linkedinUrl) {
        setLinkedinUrl(d.linkedinUrl);
        setDraftUrl(d.linkedinUrl);
      }
      if (d.photoUrl) setPhotoUrl(d.photoUrl);
      if (d.note) {
        setMsg({ kind: "note", text: d.note });
      } else {
        setMsg({ kind: "ok", text: "Profile photo synced from LinkedIn!" });
      }
    } finally {
      setBusy(false);
    }
  }

  async function onUploadFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      const dataUrl = await resizeToSquareJpeg(file);
      const res = await fetch("/api/profile/photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoDataUrl: dataUrl })
      });
      const d = (await res.json().catch(() => ({}))) as { photoUrl?: string | null; error?: string };
      if (!res.ok) {
        setMsg({ kind: "err", text: d.error || "Could not upload photo." });
        return;
      }
      setPhotoUrl(d.photoUrl ?? dataUrl);
      setMsg({ kind: "ok", text: "Profile photo updated!" });
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removePhoto() {
    setBusy(true);
    setMsg(null);
    try {
      await fetch("/api/profile/photo", { method: "DELETE" });
      setPhotoUrl(null);
      setMsg({ kind: "ok", text: "Photo removed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ position: "relative", flex: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setMsg(null);
        }}
        title="Update profile photo / LinkedIn URL"
        style={{
          position: "relative",
          width: 96,
          height: 96,
          borderRadius: "50%",
          padding: 3,
          border: "2px solid var(--itf-blue)",
          background: "#fff",
          cursor: "pointer",
          boxShadow: "0 6px 20px rgba(11,42,74,0.10)"
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            overflow: "hidden",
            display: "grid",
            placeItems: "center",
            background: "var(--itf-tint)",
            color: "var(--itf-navy)",
            fontSize: 28,
            fontWeight: 700
          }}
        >
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={name}
              onError={() => setPhotoUrl(null)}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : (
            initials
          )}
        </div>
        <span
          style={{
            position: "absolute",
            right: 2,
            bottom: 2,
            width: 26,
            height: 26,
            borderRadius: "50%",
            background: "var(--itf-navy)",
            color: "#fff",
            border: "2px solid #fff",
            display: "grid",
            placeItems: "center",
            fontSize: 12,
            lineHeight: 1
          }}
        >
          ✎
        </span>
      </button>

      {linkedinUrl ? (
        <a
          href={linkedinUrl}
          target="_blank"
          rel="noopener"
          style={{ fontSize: 11, fontWeight: 600, color: "var(--itf-blue-text)", textDecoration: "none" }}
        >
          in Profile ↗
        </a>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            fontSize: 11,
            fontWeight: 600,
            color: "var(--itf-blue-text)",
            cursor: "pointer"
          }}
        >
          Add LinkedIn photo
        </button>
      )}

      {open && (
        <div
          style={{
            position: "absolute",
            top: 122,
            right: 0,
            zIndex: 40,
            width: 300,
            padding: 14,
            background: "#fff",
            border: "1px solid var(--itf-line)",
            boxShadow: "0 14px 36px rgba(11,42,74,0.16)",
            display: "flex",
            flexDirection: "column",
            gap: 10
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <b style={{ fontSize: 13, color: "var(--itf-navy)" }}>Profile photo</b>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: "var(--itf-muted)" }}
              aria-label="Close"
            >
              ×
            </button>
          </div>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--itf-body)" }}>
            LinkedIn profile URL
            <input
              type="url"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://www.linkedin.com/in/your-name"
              style={{
                padding: "8px 10px",
                border: "1px solid var(--itf-line)",
                fontSize: 12,
                color: "var(--itf-navy)"
              }}
            />
          </label>

          <button
            type="button"
            className="itf-btn"
            style={{ minHeight: 36, fontSize: 12 }}
            disabled={busy || !draftUrl.trim()}
            onClick={saveLinkedin}
          >
            {busy ? "Fetching..." : "Save & Fetch from LinkedIn"}
          </button>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              onChange={(e) => onUploadFile(e.target.files?.[0])}
            />
            <button
              type="button"
              className="itf-btn itf-btn--ghost"
              style={{ flex: 1, minHeight: 34, fontSize: 12 }}
              disabled={busy}
              onClick={() => fileRef.current?.click()}
            >
              Upload photo
            </button>
            {photoUrl && (
              <button
                type="button"
                className="itf-btn itf-btn--ghost"
                style={{ minHeight: 34, fontSize: 12, color: "#9A3E1C" }}
                disabled={busy}
                onClick={removePhoto}
              >
                Remove
              </button>
            )}
          </div>

          {msg && (
            <p
              style={{
                margin: 0,
                fontSize: 11.5,
                lineHeight: 1.45,
                color: msg.kind === "err" ? "#9A3E1C" : msg.kind === "note" ? "#7C5200" : "var(--itf-blue-text)"
              }}
            >
              {msg.text}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
