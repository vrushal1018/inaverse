/** The Ina "i" mark, one colour. Never place lines over or capping it. */
export function IMark({ size = 16, color = "var(--itf-blue)", label }: { size?: number; color?: string; label?: string }) {
  return (
    <svg viewBox="0 0 44.41 69.37" width={size} height={size * 1.562} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path fill={color} d="M23.5 15.35H0l.49.41L27.2 38.98v30.39h16.33V31.9zM35.34 0a9.07 9.07 0 1 1 0 18.14a9.07 9.07 0 0 1 0-18.14z" />
    </svg>
  );
}

/** "Ina TechFM" set in Poppins next to the i mark. TODO: swap for the official ITF logo SVG from the brand folder. */
export function Wordmark({ size = 19 }: { size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <IMark size={size * 0.84} />
      <span style={{ fontSize: size, fontWeight: 700, color: "var(--itf-blue-text)", letterSpacing: "-0.02em" }}>
        Ina <span style={{ fontWeight: 300 }}>TechFM</span>
      </span>
    </span>
  );
}

/** Dot, the Ina SpaceWorks mascot. Once per screen, never near the logo. */
export function Dot({ size = 58 }: { size?: number }) {
  return (
    <svg viewBox="-6 -2 66 74" width={size} height={size * 1.14} role="img" aria-label="Dot, the Ina SpaceWorks assistant, says hello">
      <path d="M23.5 15.35L0 15.35L0.49 15.76L27.2 38.98L27.2 69.37L43.53 69.37L43.53 31.9Z" fill="#2495D3" />
      <circle cx="35.34" cy="9.07" r="9.07" fill="#2495D3" />
      <rect x="30.95" y="7.5" width="2.1" height="3.8" rx="1.05" fill="#fff" />
      <rect x="37.15" y="7.5" width="2.1" height="3.8" rx="1.05" fill="#fff" />
      <path d="M-3.2 9.6 L-1.4 12.2 M-0.2 6.8 L0.6 10.6 M3.4 6.4 L3 10.4" fill="none" stroke="#2495D3" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/** ITF brand swoosh lines. Kept along the page bottom, away from the logo. */
export function Swoosh() {
  return (
    <svg viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: 48, width: "100%", height: 200, zIndex: 0, pointerEvents: "none" }}>
      <path d="M0 170 C 320 60, 620 230, 980 120 S 1340 40, 1440 90" fill="none" stroke="#2495D3" strokeOpacity=".22" strokeWidth="2" />
      <path d="M0 200 C 360 110, 660 250, 1020 150 S 1360 80, 1440 120" fill="none" stroke="#2495D3" strokeOpacity=".14" strokeWidth="2" />
      <path d="M0 140 C 280 40, 600 200, 940 100 S 1320 20, 1440 60" fill="none" stroke="#0B2A4A" strokeOpacity=".08" strokeWidth="1.5" />
    </svg>
  );
}

export function PhaseTag({ n, label }: { n?: 1 | 2 | 3 | 4; label?: string }) {
  if (process.env.NEXT_PUBLIC_SHOW_PHASES === "false") return null;
  return <span className="itf-phase">{label ?? `PHASE ${n}`}</span>;
}

export function SampleTag({ show }: { show: boolean }) {
  return show ? <span className="itf-sample" title="Sample data: connect Microsoft 365 to see live data">SAMPLE</span> : null;
}
