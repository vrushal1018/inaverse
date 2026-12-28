const CACHE = new Map<string, string>();

/** Reverse-geocode lat/lng to a short human-readable area name using OpenStreetMap Nominatim (no API key required). */
export async function resolveLocationName(lat: number, lng: number): Promise<string | undefined> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = CACHE.get(key);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=14&addressdetails=1`,
      {
        headers: { "User-Agent": "InaTechFM-Portal/1.0", Accept: "application/json" },
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 86400 }
      }
    );
    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      display_name?: string;
      address?: {
        neighbourhood?: string;
        suburb?: string;
        city_district?: string;
        city?: string;
        town?: string;
        village?: string;
        state_district?: string;
        state?: string;
      };
    };
    const a = data.address;
    const local = a?.suburb || a?.neighbourhood || a?.city_district;
    const city = a?.city || a?.town || a?.village || a?.state_district;
    const parts = [local, city, a?.state].filter((x, i, arr): x is string => Boolean(x) && arr.indexOf(x) === i);
    const label =
      parts.length > 0
        ? parts.slice(0, 2).join(", ")
        : data.display_name?.split(",").slice(0, 2).join(",").trim();
    if (label) CACHE.set(key, label);
    return label || undefined;
  } catch {
    return undefined;
  }
}

/** Resolve a map of "lat.toFixed(3),lng.toFixed(3)" -> readable place name in parallel (deduplicated). */
export async function resolveLocationMap(coords: { lat: number; lng: number }[]): Promise<Map<string, string>> {
  const unique = new Map<string, { lat: number; lng: number }>();
  for (const c of coords) {
    if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) continue;
    const key = `${c.lat.toFixed(3)},${c.lng.toFixed(3)}`;
    if (!unique.has(key)) unique.set(key, c);
  }
  const out = new Map<string, string>();
  await Promise.all(
    Array.from(unique.entries()).map(async ([key, c]) => {
      const name = await resolveLocationName(c.lat, c.lng);
      if (name) out.set(key, name);
    })
  );
  return out;
}

export const coordKey = (lat: number, lng: number) => `${lat.toFixed(3)},${lng.toFixed(3)}`;

