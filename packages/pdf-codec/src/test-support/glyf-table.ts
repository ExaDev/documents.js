// Simple glyphs as a 'glyf' and a short-format 'loca' table: each glyph is a list of contours, each contour a list of [x, y] on-curve points (the shapes the tests compare, not outlines to draw). Coordinates are written as 16-bit deltas, the long form every reader must accept.

export type TestContour = readonly (readonly [number, number])[];

const GLYPH_HEADER_BYTES = 10;
const INT16_BYTES = 2;
const ON_CURVE_FLAG = 0x01;

function simpleGlyph(
  contours: readonly TestContour[],
): Uint8Array<ArrayBuffer> {
  const points = contours.flat();
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const lowest = (values: readonly number[]): number =>
    values.reduce((least, value) => Math.min(least, value), Infinity);
  const highest = (values: readonly number[]): number =>
    values.reduce((most, value) => Math.max(most, value), -Infinity);
  const size =
    GLYPH_HEADER_BYTES +
    INT16_BYTES * contours.length +
    INT16_BYTES + // instructionLength
    points.length * (1 + 2 * INT16_BYTES);
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  view.setInt16(0, contours.length);
  view.setInt16(2, lowest(xs));
  view.setInt16(4, lowest(ys));
  view.setInt16(6, highest(xs));
  view.setInt16(8, highest(ys));
  let at = GLYPH_HEADER_BYTES;
  let last = -1;
  for (const contour of contours) {
    last += contour.length;
    view.setUint16(at, last);
    at += INT16_BYTES;
  }
  at += INT16_BYTES; // no instructions
  for (let index = 0; index < points.length; index++) {
    view.setUint8(at + index, ON_CURVE_FLAG);
  }
  at += points.length;
  let previous = 0;
  for (const x of xs) {
    view.setInt16(at, x - previous);
    previous = x;
    at += INT16_BYTES;
  }
  previous = 0;
  for (const y of ys) {
    view.setInt16(at, y - previous);
    previous = y;
    at += INT16_BYTES;
  }
  return bytes;
}

/**
 * The 'glyf' and short-format 'loca' tables of a font whose glyph N is `glyphs[N]`, an empty glyph where the entry is `undefined`.
 * @param glyphs - Each glyph's contours.
 * @returns The two tables.
 */
export function buildGlyfTables(
  glyphs: readonly (readonly TestContour[] | undefined)[],
): {
  readonly glyf: Uint8Array<ArrayBuffer>;
  readonly loca: Uint8Array<ArrayBuffer>;
} {
  const encoded = glyphs.map((contours) =>
    contours === undefined ? new Uint8Array(0) : simpleGlyph(contours),
  );
  const padded = encoded.map((bytes) => {
    const out = new Uint8Array(bytes.length + (bytes.length % 2));
    out.set(bytes);
    return out;
  });
  const glyf = new Uint8Array(
    padded.reduce((total, bytes) => total + bytes.length, 0),
  );
  const loca = new Uint8Array(INT16_BYTES * (glyphs.length + 1));
  const locaView = new DataView(loca.buffer);
  let offset = 0;
  padded.forEach((bytes, index) => {
    locaView.setUint16(INT16_BYTES * index, offset / 2);
    glyf.set(bytes, offset);
    offset += bytes.length;
  });
  locaView.setUint16(INT16_BYTES * glyphs.length, offset / 2);
  return { glyf, loca };
}
