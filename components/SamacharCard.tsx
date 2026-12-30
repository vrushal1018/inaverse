"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PhaseTag, SampleTag } from "./Brand";

type SamacharEdition = {
  id: string;
  platform: string;
  title: string;
  caption?: string;
  postUrl: string;
  imageUrl?: string;
  createdAt?: string;
};

export default function SamacharCard({ canManage = false }: { canManage?: boolean }) {
  const [editions, setEditions] = useState<SamacharEdition[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [coverData, setCoverData] = useState("");
  const [pdfData, setPdfData] = useState("");
  const [pdfName, setPdfName] = useState("");

  useEffect(() => {
    fetch("/api/social", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { items?: SamacharEdition[] }) => {
        const list = Array.isArray(d.items) ? d.items.filter((x) => x.platform === "samachar") : [];
        setEditions(list);
      })
      .catch(() => setEditions([]))
      .finally(() => setLoaded(true));
  }, []);

  const latest = editions[0];
  const readHref = latest
    ? /^data:application\/pdf;base64,/i.test(latest.postUrl)
      ? `/api/social/${encodeURIComponent(latest.id)}/file`
      : latest.postUrl
    : "#";

  function handlePdfFile(file?: File) {
    setErr("");
    if (!file) {
      setPdfData("");
      setPdfName("");
      return;
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setErr("Choose a valid .pdf file.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setErr("PDF is larger than 3 MB. Upload it to SharePoint / OneDrive and paste the link above instead.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPdfData(String(reader.result || ""));
      setPdfName(file.name);
    };
    reader.readAsDataURL(file);
  }

  function handleCoverFile(file?: File) {
    if (!file) {
      setCoverData("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        const maxW = 700;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setCoverData(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  }

  async function publish(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setErr("");
    try {
      const f = new FormData(form);
      const linkValue = String(f.get("postUrl") ?? "").trim();
      const targetUrl = pdfData || linkValue;
      if (!targetUrl) {
        setErr("Paste an edition/PDF link or upload a PDF file.");
        setBusy(false);
        return;
      }
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: "samachar",
          title: String(f.get("title") ?? "").trim() || "Samachar Edition",
          postUrl: targetUrl,
          imageUrl: coverData || undefined,
          caption: pdfName ? `Uploaded PDF: ${pdfName}` : "Company newsletter edition."
        })
      });
      const d = (await res.json()) as SamacharEdition & { error?: string };
      if (res.ok) {
        setEditions((prev) => [d, ...prev]);
        form.reset();
        setCoverData("");
        setPdfData("");
        setPdfName("");
        setShowForm(false);
      } else {
        setErr(d.error ?? "Could not publish Samachar edition.");
      }
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeEdition(id: string) {
    const res = await fetch(`/api/social/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setEditions((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <section className="itf-card" aria-label="Samachar newsletter">
      <div className="itf-card-head" style={{ gap: 8 }}>
        <div>
          <p className="itf-eyebrow">Newsletter</p>
          <h2 className="itf-card-title">
            <b>Samachar</b> · {latest ? latest.title : "November 2026"}
            <PhaseTag n={1} />
            <SampleTag show={loaded && !latest} />
          </h2>
        </div>
        {canManage && (
          <button
            type="button"
            className="itf-btn itf-btn--ghost"
            style={{ minHeight: 32, padding: "0 10px", fontSize: 12 }}
            onClick={() => { setShowForm((v) => !v); setErr(""); }}
          >
            {showForm ? "Cancel" : "+ Post"}
          </button>
        )}
      </div>

      {showForm && canManage && (
        <form
          onSubmit={publish}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            padding: 12,
            background: "var(--itf-ground)",
            border: "1px solid var(--itf-line)",
            borderLeft: "4px solid var(--itf-blue)"
          }}
        >
          <label className="itf-field">Edition name
            <input className="itf-input" name="title" placeholder="e.g. December 2026" required style={{ minHeight: 36, fontSize: 13 }} />
          </label>
          <label className="itf-field">Edition / PDF link {pdfData ? "(optional)" : ""}
            <input className="itf-input" type="url" name="postUrl" placeholder="SharePoint / OneDrive / PDF URL…" required={!pdfData} style={{ minHeight: 36, fontSize: 13 }} />
          </label>
          <label className="itf-field">Upload PDF (optional, max 3 MB)
            <input
              className="itf-input"
              type="file"
              accept="application/pdf,.pdf"
              style={{ minHeight: 36, padding: "5px 8px", fontSize: 12 }}
              onChange={(e) => handlePdfFile(e.target.files?.[0])}
            />
            {pdfName && <span className="itf-muted" style={{ fontSize: 11 }}>Selected: {pdfName}</span>}
          </label>
          <label className="itf-field">Cover image (optional)
            <input
              className="itf-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              style={{ minHeight: 36, padding: "5px 8px", fontSize: 12 }}
              onChange={(e) => handleCoverFile(e.target.files?.[0])}
            />
          </label>
          {err && <p role="alert" style={{ margin: 0, color: "var(--itf-alert)", fontSize: 12 }}>{err}</p>}
          <button type="submit" className="itf-btn" style={{ minHeight: 36, fontSize: 13 }} disabled={busy}>
            {busy ? "Publishing…" : "Publish edition"}
          </button>
        </form>
      )}

      {latest?.imageUrl ? (
        <a href={readHref} target="_blank" rel="noopener" style={{ display: "block", border: "1px solid var(--itf-line)", background: "#fff", overflow: "hidden" }}>
          <img
            src={latest.imageUrl}
            alt={`Samachar ${latest.title}`}
            style={{ width: "100%", maxHeight: 300, objectFit: "contain", display: "block", background: "#fff" }}
          />
        </a>
      ) : (
        <div style={{ width: "100%", aspectRatio: "210 / 297", maxHeight: 280, background: "var(--itf-tint)", display: "grid", placeItems: "center", fontSize: 13, color: "var(--itf-blue-text)" }}>
          {latest ? `Samachar · ${latest.title}` : "Samachar cover, A4"}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {latest ? (
          <a href={readHref} target="_blank" rel="noopener" className="itf-btn" style={{ minHeight: 40 }}>
            Read this edition
          </a>
        ) : (
          <a href="#" className="itf-btn" style={{ minHeight: 40 }}>
            Read this edition
          </a>
        )}
        <Link href="/announcements" className="itf-btn itf-btn--ghost" style={{ minHeight: 40 }}>
          Share a story
        </Link>
        {canManage && latest && (
          <button
            type="button"
            onClick={() => removeEdition(latest.id)}
            style={{ border: 0, background: "transparent", color: "var(--itf-alert)", fontSize: 11, cursor: "pointer", marginLeft: "auto", padding: 0 }}
          >
            Delete
          </button>
        )}
      </div>
    </section>
  );
}
