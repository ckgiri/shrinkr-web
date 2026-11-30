/**
 * Copies the EXIF block of an original JPEG into a re-encoded JPEG. Used only when the
 * visitor unticks "Remove metadata": re-encoding through a canvas drops all metadata, so
 * keeping it means putting it back. The output pixels are already upright, so the EXIF
 * orientation tag is reset to 1 (otherwise viewers would rotate the image twice).
 *
 * Returns null when either file isn't a JPEG or the original has no EXIF.
 */
export function copyExif(original: Uint8Array, output: Uint8Array): Uint8Array | null {
  if (!isJpeg(original) || !isJpeg(output)) return null;
  const exif = findExif(original);
  if (!exif) return null;
  const segment = original.slice(exif.start, exif.end);
  resetOrientation(segment);

  // Insert after SOI and any APP0 (JFIF) segment, where EXIF normally lives.
  let at = 2;
  if (output[2] === 0xff && output[3] === 0xe0 && output.length > 6) {
    at = 4 + ((output[4]! << 8) | output[5]!);
  }
  const result = new Uint8Array(output.length + segment.length);
  result.set(output.subarray(0, at), 0);
  result.set(segment, at);
  result.set(output.subarray(at), at + segment.length);
  return result;
}

function isJpeg(b: Uint8Array): boolean {
  return b.length > 4 && b[0] === 0xff && b[1] === 0xd8;
}

/** Finds the first APP1 segment that starts with "Exif\0\0". */
function findExif(b: Uint8Array): { start: number; end: number } | null {
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1]!;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return null; // image data starts: no more metadata
    const length = (b[i + 2]! << 8) | b[i + 3]!;
    const end = i + 2 + length;
    if (length < 2 || end > b.length) return null;
    if (
      marker === 0xe1 &&
      length >= 8 &&
      b[i + 4] === 0x45 && // E
      b[i + 5] === 0x78 && // x
      b[i + 6] === 0x69 && // i
      b[i + 7] === 0x66 // f
    ) {
      return { start: i, end };
    }
    i = end;
  }
  return null;
}

/** Sets the Orientation tag (0x0112) in IFD0 of an APP1 Exif segment to 1, in place. */
function resetOrientation(seg: Uint8Array): void {
  const tiff = 10; // FF E1 len(2) "Exif\0\0"
  if (seg.length < tiff + 8) return;
  const little = seg[tiff] === 0x49 && seg[tiff + 1] === 0x49;
  const big = seg[tiff] === 0x4d && seg[tiff + 1] === 0x4d;
  if (!little && !big) return;
  const u16 = (o: number) => (little ? seg[o]! | (seg[o + 1]! << 8) : (seg[o]! << 8) | seg[o + 1]!);
  const u32 = (o: number) =>
    little
      ? (seg[o]! | (seg[o + 1]! << 8) | (seg[o + 2]! << 16) | (seg[o + 3]! << 24)) >>> 0
      : ((seg[o]! << 24) | (seg[o + 1]! << 16) | (seg[o + 2]! << 8) | seg[o + 3]!) >>> 0;
  const ifd = tiff + u32(tiff + 4);
  if (ifd + 2 > seg.length) return;
  const count = u16(ifd);
  for (let n = 0; n < count; n++) {
    const entry = ifd + 2 + n * 12;
    if (entry + 12 > seg.length) return;
    if (u16(entry) === 0x0112 && u16(entry + 2) === 3) {
      const v = entry + 8;
      if (little) {
        seg[v] = 1;
        seg[v + 1] = 0;
      } else {
        seg[v] = 0;
        seg[v + 1] = 1;
      }
      return;
    }
  }
}
