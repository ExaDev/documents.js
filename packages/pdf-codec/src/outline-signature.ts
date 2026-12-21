import { sha256 } from "./crypto/sha2";
import type { GlyphOutline } from "./glyf-contours";

// A glyph's outline signature is the first eight bytes of the SHA-256 of its decoded contours, so two glyphs share one only where every contour, point, coordinate and on-curve flag agrees. Eight bytes are far more than the few thousand glyphs a face holds can collide in.
const SIGNATURE_BYTES = 8;
const HEX_RADIX = 16;
const HEX_DIGITS_PER_BYTE = 2;
const INT32_BYTES = 4;
const POINT_BYTES = 2 * INT32_BYTES + 1;

/**
 * The signature of a glyph's outline: the same for the glyph in a face and in a subset of it that kept the glyph's own point data, whatever glyph id and code the subset gave it.
 * @param outline - The glyph's decoded outline, composites resolved.
 * @returns The signature, sixteen lowercase hexadecimal digits.
 */
export function outlineSignature(outline: GlyphOutline): string {
  const pointCount = outline.contours.reduce(
    (total, contour) => total + contour.length,
    0,
  );
  const bytes = new Uint8Array(
    INT32_BYTES * (1 + outline.contours.length) + POINT_BYTES * pointCount,
  );
  const view = new DataView(bytes.buffer);
  let at = 0;
  view.setInt32(at, outline.contours.length);
  at += INT32_BYTES;
  for (const contour of outline.contours) {
    view.setInt32(at, contour.length);
    at += INT32_BYTES;
    for (const point of contour) {
      view.setInt32(at, Math.round(point.x));
      view.setInt32(at + INT32_BYTES, Math.round(point.y));
      view.setUint8(at + 2 * INT32_BYTES, point.onCurve ? 1 : 0);
      at += POINT_BYTES;
    }
  }
  return Array.from(sha256(bytes).subarray(0, SIGNATURE_BYTES), (byte) =>
    byte.toString(HEX_RADIX).padStart(HEX_DIGITS_PER_BYTE, "0"),
  ).join("");
}
