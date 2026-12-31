"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  name: string;
  title: string;
  mock: boolean;
  initials: string;
};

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

export default function HeaderProfileMenu({ name, title, mock, initials }: Props) {
  const [open, setOpen] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [gender, setGender] = useState<"" | "male" | "female">("");
  const [age, setAge] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/profile/photo")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { photoUrl?: string | null; gender?: string | null; age?: number | null } | null) => {
        if (!alive || !d) return;
        setPhotoUrl(d.photoUrl ?? null);
        if (d.gender === "male" || d.gender === "female") setGender(d.gender);
        if (typeof d.age === "number") setAge(String(d.age));
      })
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  async function onUploadPhoto(file: File | undefined) {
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
      setMsg({ kind: "ok", text: "Photo saved!" });
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/profile/photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gender,
          age: age.trim() === "" ? null : Number(age)
        })
      });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMsg({ kind: "err", text: d.error || "Could not save profile." });
        return;
      }
      setMsg({ kind: "ok", text: "Profile updated!" });
    } finally {
      setBusy(false);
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
    <div ref={wrapRef} style={{ position: "relative", display: "flex", alignItems: "center" }}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setMsg(null);
        }}
        title="Edit profile photo, gender & age"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          background: "transparent",
          border: "none",
          padding: "4px 6px",
          borderRadius: 6,
          cursor: "pointer",
          textAlign: "left"
        }}
      >
        <span
          className="itf-avatar"
          style={{
            background: "var(--itf-navy)",
            color: "#fff",
            overflow: "hidden",
            display: "grid",
            placeItems: "center",
            border: photoUrl ? "2px solid var(--itf-blue)" : undefined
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
        </span>
        <span style={{ fontSize: 13, lineHeight: 1.3 }}>
          <b style={{ fontWeight: 600, color: "var(--itf-navy)" }}>{name}</b>
          <br />
          <span className="itf-muted" style={{ fontSize: 12 }}>
            {title}
            {mock ? " · demo" : ""}
          </span>
        </span>
      </button>

      {open && (
        <form
          onSubmit={saveProfile}
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            zIndex: 60,
            width: 280,
            padding: 16,
            background: "#fff",
            border: "1px solid var(--itf-line)",
            boxShadow: "0 14px 36px rgba(11,42,74,0.16)",
            display: "flex",
            flexDirection: "column",
            gap: 12
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <b style={{ fontSize: 14, color: "var(--itf-navy)" }}>My profile</b>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "var(--itf-muted)" }}
              aria-label="Close"
            >
              ×
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                overflow: "hidden",
                flex: "none",
                display: "grid",
                placeItems: "center",
                background: "var(--itf-navy)",
                color: "#fff",
                fontWeight: 700,
                fontSize: 18,
                border: "2px solid var(--itf-blue)"
              }}
            >
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt={name}
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              ) : (
                initials
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: "none" }}
                onChange={(e) => onUploadPhoto(e.target.files?.[0])}
              />
              <button
                type="button"
                className="itf-btn itf-btn--ghost"
                style={{ minHeight: 32, fontSize: 12 }}
                disabled={busy}
                onClick={() => fileRef.current?.click()}
              >
                Upload photo
              </button>
              {photoUrl && (
                <button
                  type="button"
                  onClick={removePhoto}
                  disabled={busy}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    fontSize: 11,
                    color: "#9A3E1C",
                    cursor: "pointer",
                    textAlign: "left"
                  }}
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <div style={{ fontSize: 12, color: "var(--itf-muted)" }}>
            Name: <b style={{ color: "var(--itf-navy)" }}>{name}</b> <span style={{ fontSize: 11 }}>(from M365)</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "var(--itf-body)" }}>
            <span>Gender</span>
            <div style={{ display: "flex", gap: 10 }}>
              {(["male", "female"] as const).map((g) => (
                <label
                  key={g}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 10px",
                    border: gender === g ? "1px solid var(--itf-blue)" : "1px solid var(--itf-line)",
                    background: gender === g ? "var(--itf-tint)" : "#fff",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: gender === g ? 600 : 400,
                    color: "var(--itf-navy)"
                  }}
                >
                  <input
                    type="radio"
                    name="profile-gender"
                    checked={gender === g}
                    onChange={() => setGender(g)}
                  />
                  {g === "male" ? "Male" : "Female"}
                </label>
              ))}
            </div>
          </div>

          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--itf-body)" }}>
            Age
            <input
              type="number"
              min={16}
              max={100}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="Enter age"
              style={{
                padding: "8px 10px",
                border: "1px solid var(--itf-line)",
                fontSize: 12,
                color: "var(--itf-navy)"
              }}
            />
          </label>

          <button type="submit" className="itf-btn" style={{ minHeight: 36, fontSize: 12 }} disabled={busy}>
            {busy ? "Saving..." : "Save profile"}
          </button>

          {msg && (
            <p
              style={{
                margin: 0,
                fontSize: 11.5,
                color: msg.kind === "err" ? "#9A3E1C" : "var(--itf-blue-text)"
              }}
            >
              {msg.text}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
