export function OutlookIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" fill="#0078D4" />
      <path d="M2 6l10 7 10-7" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function WordIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="2" width="18" height="20" rx="2" fill="#185ABD" />
      <path d="M7 8l2 8 3-6 3 6 2-8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ExcelIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="2" width="18" height="20" rx="2" fill="#107C41" />
      <path d="M8.5 8l7 8M15.5 8l-7 8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function TeamsMeetingIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" fill="#5059C9" />
      <circle cx="10" cy="11" r="2.5" fill="#fff" />
      <path d="M6 17c0-2 1.8-3.2 4-3.2s4 1.2 4 3.2" fill="#fff" />
      <path d="M16 10l4-2v8l-4-2z" fill="#fff" />
    </svg>
  );
}

export function OneDriveIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 18h10.5a3.5 3.5 0 0 0 .6-6.95A5 5 0 0 0 8.5 9.5a4 4 0 0 0-1.5 8.5z" fill="#0364B8" />
    </svg>
  );
}

