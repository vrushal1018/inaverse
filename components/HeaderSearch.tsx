"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type PersonHit = {
  id: string;
  name: string;
  email: string;
  initials: string;
  jobTitle: string;
  department: string;
};

export default function HeaderSearch() {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<PersonHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const clean = q.trim();
    if (clean.length < 2) {
      setItems([]);
      setLoading(false);
      return;
    }

    const ac = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search/people?q=${encodeURIComponent(clean)}`, { signal: ac.signal });
        if (res.ok) {
          const data = (await res.json()) as { items?: PersonHit[] };
          setItems(data.items ?? []);
          setOpen(true);
        }
      } catch {
        /* ignore aborted requests */
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      ac.abort();
    };
  }, [q]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const showMenu = open && q.trim().length >= 2;

  return (
    <div ref={wrapRef} style={{ position: "relative", flex: "1 1 160px" }}>
      <form
        action="/search"
        className="itf-header__search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const clean = q.trim();
          setOpen(false);
          router.push(clean ? `/search?q=${encodeURIComponent(clean)}` : "/search");
        }}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#4F6275" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input
          type="search"
          name="q"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (q.trim().length >= 2) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          autoComplete="off"
          placeholder="Search people, policies, files, mail"
          aria-label="Search the portal"
        />
      </form>

      {showMenu && (
        <div
          role="listbox"
          aria-label="People suggestions"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            background: "#fff",
            border: "1px solid var(--itf-line)",
            boxShadow: "0 12px 28px rgba(11, 42, 74, 0.12)",
            zIndex: 40,
            maxHeight: 340,
            overflowY: "auto"
          }}
        >
          {loading && items.length === 0 ? (
            <div className="itf-muted" style={{ padding: "12px 14px" }}>Searching…</div>
          ) : items.length === 0 ? (
            <div className="itf-muted" style={{ padding: "12px 14px" }}>No matching people found.</div>
          ) : (
            items.map((p) => (
              <Link
                key={p.id}
                href={`/people/${encodeURIComponent(p.id)}`}
                onClick={() => setOpen(false)}
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  padding: "10px 12px",
                  borderBottom: "1px solid var(--itf-line-2)",
                  textDecoration: "none",
                  color: "var(--itf-navy)"
                }}
              >
                <span className="itf-avatar" style={{ width: 32, height: 32, fontSize: 12, background: "var(--itf-navy)", color: "#fff" }}>
                  {p.initials}
                </span>
                <span style={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: 1.35 }}>
                  <b style={{ fontWeight: 600, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</b>
                  <span className="itf-muted" style={{ fontSize: 12, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {p.jobTitle}{p.department ? ` · ${p.department}` : ""}
                  </span>
                </span>
              </Link>
            ))
          )}
          <Link
            href={`/search?q=${encodeURIComponent(q.trim())}`}
            onClick={() => setOpen(false)}
            style={{
              display: "block",
              padding: "10px 12px",
              fontSize: 12,
              fontWeight: 600,
              color: "var(--itf-blue-text)",
              background: "var(--itf-ground)",
              textDecoration: "none"
            }}
          >
            See all results for &ldquo;{q.trim()}&rdquo; →
          </Link>
        </div>
      )}
    </div>
  );
}

