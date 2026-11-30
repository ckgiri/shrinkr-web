/** "1.4 MB", "820 KB", "512 B". Uses 1000-based units, like most operating systems show file sizes. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(bytes < 10_000 ? 1 : 0)} KB`;
  return `${(bytes / 1_000_000).toFixed(bytes < 10_000_000 ? 2 : 1)} MB`;
}

/** "4032×3024", or "" when unknown. */
export function formatSize(width?: number, height?: number): string {
  return width && height ? `${width}×${height}` : "";
}

/** Percentage saved going from `before` to `after` bytes; negative when the file grew. */
export function percentSaved(before: number, after: number): number {
  if (before <= 0) return 0;
  return Math.round((1 - after / before) * 100);
}

/** Makes every name in the list unique: "photo.webp", "photo (2).webp"... */
export function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const key = name.toLowerCase();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count === 1) return name;
    const dot = name.lastIndexOf(".");
    return dot > 0 ? `${name.slice(0, dot)} (${count})${name.slice(dot)}` : `${name} (${count})`;
  });
}

const PRIVATE_LABELS: Record<string, string> = {
  gps: "GPS location",
  date: "Date taken",
  serial: "Serial number",
  "unique-id": "Unique ID",
  author: "Author",
  software: "Software",
  comment: "Comment",
  description: "Description",
  thumbnail: "Thumbnail",
  "maker-notes": "Maker notes",
  xmp: "XMP",
  iptc: "IPTC",
  text: "Text chunks",
  camera: "Camera",
  icc: "Color profile",
  copyright: "Copyright",
  other: "Other",
};

/** A readable label for a shrinkr private-data or removed kind. */
export function privateLabel(kind: string): string {
  return PRIVATE_LABELS[kind] ?? kind;
}

/** Short label for the removed-data chips: "GPS", "Camera", "Date". */
export function shortLabel(kind: string): string {
  if (kind === "gps") return "GPS";
  if (kind === "date") return "Date";
  return privateLabel(kind);
}

/** OpenStreetMap link for a coordinate. */
export function osmLink(lat: number, lon: number): string {
  const la = lat.toFixed(6);
  const lo = lon.toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=16/${la}/${lo}`;
}
