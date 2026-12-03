import { createHash } from "node:crypto";
import * as zlib from "node:zlib";
import { describe, expect, it } from "vitest";
import { crc32 } from "../bytes/crc32";
import { decodePng } from "./png-decode";
import type { RawImage } from "./png-decode";
import {
  PNG_MAX_DIMENSION,
  PNG_MAX_PIXELS,
  encodePng,
  exceedsMaxPixelCount,
} from "./png-encode";

// Walks a PNG's own chunk stream (ignoring CRC verification, unlike decodePng's own reader) so tests can assert directly on which chunks and IHDR fields encodePng actually wrote, independent of what decodePng chooses to expose in a RawImage.
function readChunks(png: Uint8Array): Map<string, Uint8Array> {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const chunks = new Map<string, Uint8Array>();
  let offset = 8; // past the 8-byte PNG signature
  while (offset + 8 <= png.length) {
    const length = view.getUint32(offset);
    const type = new TextDecoder("latin1").decode(
      png.subarray(offset + 4, offset + 8),
    );
    const dataStart = offset + 8;
    chunks.set(type, png.subarray(dataStart, dataStart + length));
    offset = dataStart + length + 4; // skip the trailing CRC
    if (type === "IEND") {
      break;
    }
  }
  return chunks;
}

function colorTypeOf(png: Uint8Array): number {
  const ihdr = readChunks(png).get("IHDR");
  if (ihdr === undefined) {
    throw new Error("PNG has no IHDR chunk");
  }
  return ihdr[9]!;
}

// Independently re-walks the chunk stream and checks the PNG chunk stream's own structural constraints — deliberately never routing through decodePng, since decodePng is this repo's own reader and is exactly what let a zero-length tRNS chunk (an invalid PNG a strict external decoder rejects or silently mis-reads) pass every existing round-trip test undetected. Verifies every chunk's CRC-32 (catching any chunk-framing bug, not just tRNS) and, for an indexed (colour type 3) image carrying a tRNS chunk, the two bounds this repo's encoder must respect on it: a present tRNS chunk must carry at least one entry (the PNG spec itself places no lower bound here, but strict decoders such as libpng reject an empty tRNS chunk outright — see libpng's pngrutil.c, png_handle_tRNS), and the PNG spec's own upper bound — never more than one alpha value per PLTE colour.
function assertSpecCompliantPng(png: Uint8Array): void {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  expect(Array.from(png.subarray(0, 8))).toEqual([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);

  let offset = 8;
  let width: number | undefined;
  let height: number | undefined;
  let colorType: number | undefined;
  let paletteEntryCount: number | undefined;
  let trnsLength: number | undefined;
  while (offset + 8 <= png.length) {
    const length = view.getUint32(offset);
    const type = new TextDecoder("latin1").decode(
      png.subarray(offset + 4, offset + 8),
    );
    const dataStart = offset + 8;
    const data = png.subarray(dataStart, dataStart + length);
    const storedCrc = view.getUint32(dataStart + length);
    const typeBytes = png.subarray(offset + 4, offset + 8);
    const computedCrc = crc32(Uint8Array.from([...typeBytes, ...data]));
    expect(computedCrc).toBe(storedCrc); // every chunk's own CRC-32 must match its declared bytes

    if (type === "IHDR") {
      width = view.getUint32(dataStart);
      height = view.getUint32(dataStart + 4);
      colorType = data[9];
    } else if (type === "PLTE") {
      expect(data.length % 3).toBe(0); // PLTE is a whole number of RGB triples
      paletteEntryCount = data.length / 3;
    } else if (type === "tRNS") {
      trnsLength = data.length;
    }

    offset = dataStart + length + 4;
    if (type === "IEND") {
      break;
    }
  }

  expect(width).toBeDefined();
  expect(height).toBeDefined();
  expect(width!).toBeGreaterThan(0); // PNG spec section 11.2.1 (IHDR): zero is an invalid value for width
  expect(height!).toBeGreaterThan(0); // PNG spec section 11.2.1 (IHDR): zero is an invalid value for height

  if (colorType === 3) {
    expect(paletteEntryCount).toBeDefined();
    expect(paletteEntryCount!).toBeGreaterThan(0); // an indexed image's PLTE must carry at least one entry — a zero-length PLTE is not a valid PNG chunk
    expect(paletteEntryCount!).toBeLessThanOrEqual(256); // colour type 3 cannot address more than 256 palette entries
  }
  if (colorType === 3 && trnsLength !== undefined) {
    expect(trnsLength).toBeGreaterThan(0); // a present tRNS chunk may never be empty — strict decoders such as libpng reject it outright, even though the PNG spec itself states no lower bound
    expect(trnsLength).toBeLessThanOrEqual(paletteEntryCount!); // and never more than one alpha value per palette entry
  }
}

// Builds a channels=3 RawImage from a flat list of [r, g, b] pixels, row-major, `width` pixels per row.
function rgbImage(width: number, height: number, pixels: readonly number[]) {
  return {
    width,
    height,
    channels: 3 as const,
    data: new Uint8Array(pixels),
  };
}

// Cycles through `rows` (each a flat [r, g, b, ...] pixel row of exactly `width` pixels) for `repeats` full passes, building a channels=3 RawImage tall enough that indexed colour's per-pixel IDAT savings outweigh its own PLTE (+ tRNS) chunk overhead — see encodePng's own comment on why that crossover exists — without changing how many distinct colours the image contains. Small, hand-verifiable colour patterns stay hand-verifiable; only the height grows.
function repeatRows(
  width: number,
  rows: readonly (readonly number[])[],
  repeats: number,
) {
  const pixels: number[] = [];
  for (let i = 0; i < repeats; i++) {
    for (const row of rows) {
      for (const value of row) pixels.push(value);
    }
  }
  return rgbImage(width, rows.length * repeats, pixels);
}

// Same idea as repeatRows, but also tiles a matching per-pixel alpha row alongside the colour rows, for tests that exercise the tRNS path at a size where indexed colour actually wins.
function repeatRowsWithAlpha(
  width: number,
  rows: readonly (readonly number[])[],
  alphaRows: readonly (readonly number[])[],
  repeats: number,
) {
  const image = repeatRows(width, rows, repeats);
  const alpha: number[] = [];
  for (let i = 0; i < repeats; i++) {
    for (const row of alphaRows) {
      for (const value of row) alpha.push(value);
    }
  }
  return { ...image, alpha: new Uint8Array(alpha) };
}

describe("encodePng basic round-trip (truecolour/greyscale)", () => {
  it("round-trips a gray+alpha image (colour type 4)", () => {
    const image = {
      width: 2,
      height: 1,
      channels: 1 as const,
      data: new Uint8Array([10, 200]),
      alpha: new Uint8Array([255, 0]),
    };
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(4);
    const decoded = decodePng(png);
    expect(decoded.channels).toBe(1);
    expect(Array.from(decoded.data)).toEqual(Array.from(image.data));
    expect(Array.from(decoded.alpha!)).toEqual(Array.from(image.alpha));
  });

  it("round-trips a larger varied image under both filter strategies", () => {
    const width = 13;
    const height = 7;
    const data = new Uint8Array(width * height * 3);
    for (let i = 0; i < data.length; i++) {
      data[i] = (i * 53 + 7) % 256;
    }
    const image = rgbImage(width, height, Array.from(data));
    for (const filter of ["none", "adaptive"] as const) {
      const png = encodePng(image, { filter });
      assertSpecCompliantPng(png);
      expect(Array.from(decodePng(png).data)).toEqual(Array.from(image.data));
    }
  });

  it("emits an IDAT chunk that Node's own zlib.inflateSync (an external decoder, not this repo's own inflate) accepts, for the plain (non-indexed) path", () => {
    // channels 1 (greyscale) never takes the indexed path, so this exercises writeTruecolorPng's raw-byte-per-sample IDAT layout specifically.
    const image = {
      width: 3,
      height: 2,
      channels: 1 as const,
      data: new Uint8Array([1, 2, 3, 4, 5, 6]),
    };
    const png = encodePng(image, { filter: "none" });
    const idat = readChunks(png).get("IDAT");
    expect(idat).toBeDefined();
    const inflated = zlib.inflateSync(Buffer.from(idat!));
    // Each row is a leading filter-type byte (0, 'none') followed by 3 raw grey samples.
    expect(Array.from(inflated)).toEqual([0, 1, 2, 3, 0, 4, 5, 6]);
  });
});

describe("encodePng indexed-colour (colour type 3)", () => {
  it("emits colour type 3 with a real PLTE chunk for a small-palette image, and decodePng reads it back exactly", () => {
    // Tiled to a height where indexed colour's per-pixel savings outweigh its own PLTE overhead — see encodePng's own comment on that crossover. Still exactly the same 4 distinct colours (red, green, blue, yellow) as a bare 2x2 tile of this pattern would have.
    const repeats = 5000;
    const image = repeatRows(
      2,
      [
        [255, 0, 0, 0, 255, 0],
        [0, 0, 255, 255, 255, 0],
      ],
      repeats,
    );
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(3);
    const plte = readChunks(png).get("PLTE");
    expect(plte).toBeDefined();
    expect(plte!.length).toBe(4 * 3); // 4 distinct colours, one RGB triple each
    expect(readChunks(png).has("tRNS")).toBe(false); // no alpha plane on the source image

    const decoded = decodePng(png);
    expect(decoded.width).toBe(2);
    expect(decoded.height).toBe(2 * repeats);
    expect(decoded.channels).toBe(3);
    expect(decoded.alpha).toBeUndefined();
    expect(Array.from(decoded.data)).toEqual(Array.from(image.data));
  });

  it("round-trips a palette image with genuine per-pixel transparency via tRNS", () => {
    // Tiled tall enough that indexed colour wins on size — see repeatRowsWithAlpha's own comment.
    const image = repeatRowsWithAlpha(
      2,
      [[255, 0, 0, 0, 255, 0]], // opaque red, fully transparent green
      [[255, 0]],
      5000,
    );
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(3);
    const trns = readChunks(png).get("tRNS");
    expect(trns).toBeDefined();
    assertSpecCompliantPng(png);

    const decoded = decodePng(png);
    expect(Array.from(decoded.data)).toEqual(Array.from(image.data));
    expect(decoded.alpha).toBeDefined();
    expect(Array.from(decoded.alpha!)).toEqual(Array.from(image.alpha));
  });

  it("preserves a defined-but-fully-opaque alpha plane through the indexed path", () => {
    // Tiled tall enough that indexed colour wins on size — see repeatRowsWithAlpha's own comment.
    const image = repeatRowsWithAlpha(
      2,
      [[10, 20, 30, 40, 50, 60]],
      [[255, 255]],
      5000,
    );
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(3);
    const trns = readChunks(png).get("tRNS");
    expect(trns).toBeDefined(); // presence preserved even though every value is opaque
    expect(trns!.length).toBeGreaterThan(0); // regression guard: trimming every opaque entry away must never reach a zero-length (spec-invalid) tRNS chunk
    assertSpecCompliantPng(png); // independent structural check (CRC + PNG's own tRNS length constraints), not routed through this repo's own decodePng

    const decoded = decodePng(png);
    expect(decoded.alpha).toBeDefined();
    expect(Array.from(decoded.alpha!)).toEqual(Array.from(image.alpha));
  });

  it("trims every trailing opaque entry off tRNS, not just a single one, stopping at exactly one retained entry", () => {
    // Three distinct colours in first-seen order red(transparent), green(opaque), blue(opaque): paletteAlpha = [0, 255, 255]. The two trailing opaque entries must both be trimmed, leaving only the leading transparent entry — a single-entry-only test can't tell a real multi-step trim loop apart from one that never runs at all, since both start and end at length 1.
    const image = repeatRowsWithAlpha(
      3,
      [[255, 0, 0, 0, 255, 0, 0, 0, 255]], // red, green, blue
      [[0, 255, 255]],
      5000,
    );
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(3);
    const trns = readChunks(png).get("tRNS");
    expect(trns).toBeDefined();
    expect(trns!.length).toBe(1); // both trailing opaque entries trimmed away
    expect(Array.from(trns!)).toEqual([0]); // only the leading transparent entry survives
    assertSpecCompliantPng(png);

    const decoded = decodePng(png);
    expect(Array.from(decoded.data)).toEqual(Array.from(image.data));
    expect(Array.from(decoded.alpha!)).toEqual(Array.from(image.alpha));
  });

  it("keeps two trailing pixels' own differing RGB values when an alpha plane shorter than width*height leaves both without a real sample, rather than colliding them onto one shared palette entry", () => {
    // Simulates the shape pdf-codec's own tolerant-recovery paths can produce for real (a short-streamed /SMask, or inflateTolerant's by-design partial inflate on a truncated stream): an alpha plane shorter than width*height, so the trailing pixels' alpha[i] reads run past the end of the array. Two trailing pixels are dropped, not one, because the two rows alternate colour — the bug this guards against only shows up once a second, differently-coloured out-of-range pixel reuses the first one's palette entry instead of getting its own.
    const image = repeatRowsWithAlpha(
      2,
      [[10, 20, 30, 40, 50, 60]],
      [[255, 128]],
      5000,
    );
    const shortAlpha = image.alpha.slice(0, image.alpha.length - 2);
    const png = encodePng({ ...image, alpha: shortAlpha });

    expect(colorTypeOf(png)).toBe(3); // confirms this exercises the indexed path the bug lives in, not a truecolour fallback
    const decoded = decodePng(png);
    // Every pixel, including the two whose own alpha sample ran out of range, decodes back to its own real RGB — never an unrelated palette entry's.
    expect(Array.from(decoded.data)).toEqual(Array.from(image.data));
    // Each out-of-range alpha sample defaults to 0, exactly what writeTruecolorPng's own Uint8Array write already coerces a missing sample to (ToUint8(ToNumber(undefined))) — so the indexed and truecolour candidate encodings can never disagree about a malformed image's actual content.
    expect(Array.from(decoded.alpha!.slice(-2))).toEqual([0, 0]);
  });

  it("keeps two trailing pixels' own differing alpha values when a data plane shorter than width*height*channels leaves both without a real RGB sample, rather than collapsing them onto one shared palette entry's alpha", () => {
    // Same real-world shape as the alpha case above, but on the colour plane instead: a data buffer shorter than width*height*channels, so the trailing pixels' r/g/b reads run past the end of the array while their own alpha sample (untouched here) stays intact and genuinely differs between the two.
    const image = repeatRowsWithAlpha(
      2,
      [[10, 20, 30, 40, 50, 60]],
      [[255, 128]],
      5000,
    );
    const shortData = image.data.slice(0, image.data.length - 6); // drop both trailing pixels' RGB triples
    const png = encodePng({ ...image, data: shortData });

    expect(colorTypeOf(png)).toBe(3); // confirms this exercises the indexed path the bug lives in, not a truecolour fallback
    const decoded = decodePng(png);
    // Both out-of-range pixels default their missing RGB to (0, 0, 0), exactly what writeTruecolorPng's own Uint8Array write already coerces a missing sample to.
    expect(Array.from(decoded.data.slice(-6))).toEqual([0, 0, 0, 0, 0, 0]);
    // Each keeps its own real alpha (255, then 128) — not collapsed onto the first out-of-range pixel's alpha the way a shared NaN palette key would.
    expect(Array.from(decoded.alpha!.slice(-2))).toEqual([255, 128]);
  });

  it("chooses indexed colour at exactly 256 distinct colours", () => {
    const row: number[] = [];
    for (let i = 0; i < 256; i++) {
      row.push(i, 0, 0); // 256 distinct shades of red
    }
    // Tiled down to a height where indexed colour's per-pixel savings outweigh its own PLTE overhead — see repeatRows' own comment. A full 256-entry palette carries much more fixed overhead than a small one, so this needs far more repetition than the smaller-palette tests above before indexed colour wins. Every row repeats the same 256 colours, so the palette stays at exactly 256 entries regardless of height. A longer explicit timeout (matching the convention document.test.ts already uses for its own heavier tests): encoding this many pixels twice over, once for each candidate encoding, comfortably clears vitest's 5s default without coverage instrumentation but not under it, where v8's per-statement counters make the same deflate-heavy loops run several times slower, and a CI runner under contention needs more headroom still than a quiet local machine.
    const image = repeatRows(256, [row], 2000);
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(3);
    expect(readChunks(png).get("PLTE")!.length).toBe(256 * 3);
    expect(Array.from(decodePng(png).data)).toEqual(Array.from(image.data));
  }, 60000);

  it("falls back to truecolour at 257 distinct colours", () => {
    const pixels: number[] = [];
    for (let i = 0; i < 257; i++) {
      pixels.push(i % 256, Math.floor(i / 256), 0);
    }
    const image = rgbImage(257, 1, pixels);
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(2); // truecolour, no alpha
    expect(readChunks(png).has("PLTE")).toBe(false);
    expect(Array.from(decodePng(png).data)).toEqual(Array.from(image.data));
  });

  it("falls back to truecolour at 257 distinct colours even when tiled tall enough that indexed colour would otherwise win on size", () => {
    // The bare 257-distinct-colour test above is a single row: indexed colour's own fixed PLTE overhead already loses to truecolour there regardless of whether the 256-entry cap is enforced, so it can't actually observe the cap being bypassed. Tiling the same 257-colour row tall enough that indexed colour's per-pixel savings would normally win (as the 256-colour test above does) forces the choice to depend on the cap firing correctly: if it didn't, a 257th palette entry would be assigned index 256, which silently wraps to 0 in the indices' Uint8Array, colliding two genuinely different colours onto one palette slot.
    const row: number[] = [];
    for (let i = 0; i < 257; i++) {
      row.push(i % 256, Math.floor(i / 256), 0);
    }
    const image = repeatRows(257, [row], 2000);
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(2); // truecolour, no alpha — indexed colour must never be chosen
    expect(readChunks(png).has("PLTE")).toBe(false);
    expect(Array.from(decodePng(png).data)).toEqual(Array.from(image.data));
  }, 60000);

  it("never emits indexed colour for a grayscale (channels 1) image, since a palette would come back from decodePng as channels 3", () => {
    const image = {
      width: 2,
      height: 1,
      channels: 1 as const,
      data: new Uint8Array([10, 20]),
    };
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(0); // plain grayscale, not indexed
    expect(readChunks(png).has("PLTE")).toBe(false);
    const decoded = decodePng(png);
    expect(decoded.channels).toBe(1);
    expect(Array.from(decoded.data)).toEqual(Array.from(image.data));
  });

  it("never even attempts indexed colour for a large, highly-repetitive grayscale image, where a mistaken attempt would actually win on size", () => {
    // The bare 2-pixel test above can't observe channels === 3 being ignored: even if detectPalette were wrongly invoked on a channels === 1 image (reinterpreting consecutive gray bytes as fake RGB triples), a 2-pixel image is far too small for indexed colour's own PLTE overhead to beat truecolour, so the buggy palette would just lose the size comparison and never be chosen anyway. A large, single-value image removes that safety net: reinterpreted 3 bytes at a time, a solid value still collapses to exactly one fake "colour" (every byte is identical, so any 3-byte grouping is that same value three times over, regardless of alignment) — the smallest possible palette, which *would* win decisively at this size if wrongly attempted.
    const width = 300;
    const height = 300;
    const image = {
      width,
      height,
      channels: 1 as const,
      data: new Uint8Array(width * height).fill(42),
    };
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(0); // plain grayscale — colour type 3 would mean the bug fired
    expect(readChunks(png).has("PLTE")).toBe(false);
    const decoded = decodePng(png);
    expect(decoded.channels).toBe(1); // an indexed round-trip would come back as channels 3
    expect(Array.from(decoded.data)).toEqual(Array.from(image.data));
  });

  it("falls back to truecolour+alpha for a high-colour-count image with an alpha plane", () => {
    const pixels: number[] = [];
    const alpha: number[] = [];
    for (let i = 0; i < 300; i++) {
      pixels.push(i % 256, Math.floor(i / 256) * 10, i % 128);
      alpha.push(i % 256);
    }
    const image = {
      ...rgbImage(300, 1, pixels),
      alpha: new Uint8Array(alpha),
    };
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(6); // truecolour + alpha
    const decoded = decodePng(png);
    expect(Array.from(decoded.data)).toEqual(Array.from(image.data));
    expect(Array.from(decoded.alpha!)).toEqual(Array.from(image.alpha));
  });

  it("respects the 'none' filter option on the indexed path", () => {
    // Tiled tall enough that indexed colour wins on size — see repeatRows' own comment.
    const image = repeatRows(
      2,
      [
        [255, 0, 0, 0, 255, 0],
        [0, 0, 255, 255, 255, 0],
      ],
      5000,
    );
    const png = encodePng(image, { filter: "none" });

    expect(colorTypeOf(png)).toBe(3);
    expect(Array.from(decodePng(png).data)).toEqual(Array.from(image.data));
  });

  it("retains partial (non-boolean) per-entry alpha values in tRNS, not just fully-opaque/fully-transparent", () => {
    // Tiled tall enough that indexed colour wins on size — see repeatRowsWithAlpha's own comment.
    const image = repeatRowsWithAlpha(
      2,
      [[10, 20, 30, 40, 50, 60]],
      [[128, 200]],
      5000,
    );
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(3);
    assertSpecCompliantPng(png);

    const decoded = decodePng(png);
    expect(Array.from(decoded.data)).toEqual(Array.from(image.data));
    expect(Array.from(decoded.alpha!)).toEqual(Array.from(image.alpha));
  });

  it("emits a real PNG signature and correct IHDR dimensions/colour type for a single-colour (indexed) image", () => {
    // A wide-enough solid-colour image that indexed colour's single-entry PLTE overhead is repaid by its one-byte-per-pixel IDAT — see repeatRows' own comment on the same crossover; a bare 4x3 tile of a single colour is smaller as truecolour.
    const width = 100;
    const height = 100;
    const image = rgbImage(
      width,
      height,
      new Array(width * height * 3).fill(0),
    ); // one solid colour -> the indexed path
    const png = encodePng(image);
    assertSpecCompliantPng(png);

    const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
    expect(view.getUint32(8 + 8)).toBe(width); // IHDR data starts after signature + length/type
    expect(view.getUint32(8 + 8 + 4)).toBe(height);
    expect(png[8 + 8 + 9]).toBe(3); // colour type 3: indexed — a single distinct colour always reduces to a 1-entry palette
  });

  it("emits an indexed-colour IDAT that Node's own zlib.inflateSync (an external decoder, not this repo's own inflate) accepts, containing genuine one-byte-per-pixel palette indices rather than raw RGB samples", () => {
    // Row-major: red, green, blue — palette assignment order is first-seen, so red/green/blue become indices 0/1/2. Tiled tall enough that indexed colour wins on size — see repeatRows' own comment.
    const repeats = 5000;
    const image = repeatRows(3, [[255, 0, 0, 0, 255, 0, 0, 0, 255]], repeats);
    const png = encodePng(image, { filter: "none" });
    expect(colorTypeOf(png)).toBe(3);

    const idat = readChunks(png).get("IDAT");
    expect(idat).toBeDefined();
    const inflated = zlib.inflateSync(Buffer.from(idat!));
    // Each row is a leading filter-type byte (0, 'none') followed by one palette-index byte per pixel — 4 bytes per row, not the 10 a raw-RGB truecolour row of the same width would need.
    const expectedRow = [0, 0, 1, 2];
    const expected = Array.from({ length: repeats }, () => expectedRow).flat();
    expect(Array.from(inflated)).toEqual(expected);
  });

  it.each([
    ["zero width", 0, 3],
    ["zero height", 3, 0],
    ["both zero", 0, 0],
    ["NaN width", Number.NaN, 3],
    ["NaN height", 3, Number.NaN],
    ["fractional width", 1.5, 3],
    ["fractional height", 3, 1.5],
    ["negative width", -1, 3],
    ["negative height", 3, -1],
    ["Infinity width", Number.POSITIVE_INFINITY, 3],
    ["Infinity height", 3, Number.POSITIVE_INFINITY],
    ["width at the PNG four-byte-unsigned-integer ceiling (2^31)", 2 ** 31, 1],
    ["height at the PNG four-byte-unsigned-integer ceiling (2^31)", 1, 2 ** 31],
  ])(
    "rejects an invalid-dimension image (%s) outright, since no valid PNG (indexed or truecolour) can represent one",
    (_label, width, height) => {
      const image = rgbImage(width, height, []);
      expect(() => encodePng(image)).toThrow(/invalid dimension/);
    },
  );

  it.each([
    ["46341 x 46341", 46341, 46341],
    ["65536 x 65536", 65536, 65536],
  ])(
    "rejects a %s image outright even though each dimension individually is within the PNG spec's own per-dimension limit, since their product would hang the per-pixel scan",
    (_label, width, height) => {
      const image = rgbImage(width, height, []);
      expect(() => encodePng(image)).toThrow(/pixels/);
    },
  );

  it("accepts a width of exactly PNG_MAX_DIMENSION, rejecting only on the pixel-count guard beyond it", () => {
    // height=1 keeps the pixel count itself tiny (well under PNG_MAX_PIXELS), isolating the dimension guard: if it wrongly rejected the boundary value itself (>= instead of >), this would throw an "invalid dimension" error instead of ever reaching the pixel-count guard.
    const image = rgbImage(PNG_MAX_DIMENSION, 1, []);
    expect(() => encodePng(image)).toThrow(/pixels/);
    expect(() => encodePng(image)).not.toThrow(/invalid dimension/);
  });

  it("accepts a height of exactly PNG_MAX_DIMENSION, rejecting only on the pixel-count guard beyond it", () => {
    const image = rgbImage(1, PNG_MAX_DIMENSION, []);
    expect(() => encodePng(image)).toThrow(/pixels/);
    expect(() => encodePng(image)).not.toThrow(/invalid dimension/);
  });

  it("exceedsMaxPixelCount accepts exactly PNG_MAX_PIXELS, rejecting only one pixel beyond it", () => {
    // Exercising this exact boundary through a real encodePng() call would mean actually allocating and filtering/deflating a genuine 100-million-pixel image — tens of seconds even in the cheapest configuration, and untenable under Stryker's per-mutant instrumented reruns (see exceedsMaxPixelCount's own comment). Testing the extracted predicate directly exercises the identical comparison encodePng's own guard calls, at zero cost.
    expect(exceedsMaxPixelCount(PNG_MAX_PIXELS)).toBe(false);
    expect(exceedsMaxPixelCount(PNG_MAX_PIXELS + 1)).toBe(true);
  });

  it("never chooses indexed colour for a small, single-colour image, since its fixed PLTE overhead outweighs a handful of pixels' per-pixel savings", () => {
    const image = rgbImage(
      2,
      2,
      [10, 20, 30, 10, 20, 30, 10, 20, 30, 10, 20, 30],
    );
    const png = encodePng(image);

    expect(colorTypeOf(png)).toBe(2); // truecolour — indexed colour would be colour type 3
    expect(readChunks(png).has("PLTE")).toBe(false);
    expect(Array.from(decodePng(png).data)).toEqual(Array.from(image.data));
  });

  it("breaks an exact size tie between the two candidates in favour of indexed colour", () => {
    // Found by direct search (not hand-derived): at exactly 985 repeats of this 2x2 4-colour tile, the indexed and truecolour candidates compress to the identical byte length under deflate. A tie-break of `<=` (favouring indexed) versus a strict `<` (favouring truecolour) can only ever be distinguished at a genuine size tie — any input where one candidate is decisively smaller gives the same winner under either comparison.
    const image = repeatRows(
      2,
      [
        [255, 0, 0, 0, 255, 0],
        [0, 0, 255, 255, 255, 0],
      ],
      985,
    );
    const png = encodePng(image, { filter: "none" });

    expect(colorTypeOf(png)).toBe(3); // indexed colour wins the tie
    expect(Array.from(decodePng(png).data)).toEqual(Array.from(image.data));
  });
});

// Known-answer regression for the whole encode and decode path over seeded images: each row is the SHA-256 of encodePng's exact output bytes, and of what decodePng reads back, recorded from the implementation before its scanline loops were rewritten to avoid per-row index arrays. Every stage is deterministic (the filter choice, the palette decision and the deflate encoder), so any change to those bytes is a change of behaviour, not of representation.
function seededBytes(length: number, seed: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(length);
  let state = seed >>> 0;
  for (let index = 0; index < length; index += 1) {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    out[index] = (mixed ^ (mixed >>> 14)) & 0xff;
  }
  return out;
}

function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

const GOLDEN_WIDTH = 37;
const GOLDEN_HEIGHT = 23;

function goldenImages(): Record<string, RawImage> {
  const pixels = GOLDEN_WIDTH * GOLDEN_HEIGHT;
  const noise3: RawImage = {
    width: GOLDEN_WIDTH,
    height: GOLDEN_HEIGHT,
    channels: 3,
    data: seededBytes(pixels * 3, 1),
  };
  const noise1: RawImage = {
    width: GOLDEN_WIDTH,
    height: GOLDEN_HEIGHT,
    channels: 1,
    data: seededBytes(pixels, 4),
  };
  const fewColours = seededBytes(pixels, 7).map((value) => (value % 4) * 60);
  return {
    noise3,
    noise3a: {
      ...noise3,
      data: seededBytes(pixels * 3, 2),
      alpha: seededBytes(pixels, 3),
    },
    noise1,
    noise1a: {
      ...noise1,
      data: seededBytes(pixels, 5),
      alpha: seededBytes(pixels, 6),
    },
    paletted: {
      width: GOLDEN_WIDTH,
      height: GOLDEN_HEIGHT,
      channels: 3,
      data: Uint8Array.from(
        { length: pixels * 3 },
        (_unused, index) => fewColours[Math.floor(index / 3)]!,
      ),
    },
    flat: {
      width: 64,
      height: 32,
      channels: 3,
      data: new Uint8Array(64 * 32 * 3).fill(255),
    },
    smooth: {
      width: 48,
      height: 20,
      channels: 3,
      data: Uint8Array.from(
        { length: 48 * 20 * 3 },
        (_unused, index) => (Math.floor(index / 3) % 48) * 5 + (index % 3),
      ),
    },
  };
}

const GOLDEN_ROWS: readonly {
  readonly name: string;
  readonly filter: "adaptive" | "none";
  readonly png: string;
  readonly decoded: string;
  readonly alpha: string | undefined;
}[] = [
  {
    name: "noise3",
    filter: "adaptive",
    png: "03286760e30ae4d164c61ca0333760d16fd15ef3c5ca8c532d7bf59b819f15b9",
    decoded: "c6ed34fd6c6ea37236c67896e86ff4ab58cf99312038155ada88f0ce614e0916",
    alpha: undefined,
  },
  {
    name: "noise3",
    filter: "none",
    png: "44eee96670351458d5adc3e947bdb3e873412637bd02b466f07b56992e891a99",
    decoded: "c6ed34fd6c6ea37236c67896e86ff4ab58cf99312038155ada88f0ce614e0916",
    alpha: undefined,
  },
  {
    name: "noise3a",
    filter: "adaptive",
    png: "c8a322ebe213a7562b2f3d196e0d50a08cd1896f3aaaaf6fa906d309294550ae",
    decoded: "5c2e1463fdda17962b41a4982dd9c3803adb3ffad8162bd629bb147e63beb1dd",
    alpha: "48d377b6529612227715238cbf7dde9bc86907b35b3b376f24283ea6940ee55d",
  },
  {
    name: "noise3a",
    filter: "none",
    png: "82fd824ca12ae030b5d9e2e7c4189f212d9ace31ad53d30b4553969ad4e9c357",
    decoded: "5c2e1463fdda17962b41a4982dd9c3803adb3ffad8162bd629bb147e63beb1dd",
    alpha: "48d377b6529612227715238cbf7dde9bc86907b35b3b376f24283ea6940ee55d",
  },
  {
    name: "noise1",
    filter: "adaptive",
    png: "1637b16f093b72f1d4920be20dc421ce1bbd480764b9a04675743184f37c0bf6",
    decoded: "f8db1e5c0e33afc06bab22fc26f4bf86cf3efcc96737a86dfb90491072c940d5",
    alpha: undefined,
  },
  {
    name: "noise1",
    filter: "none",
    png: "dc5ea944b4f628368969253ac6e73a2ca1b16cdfed6f1673e0509e9c873f2795",
    decoded: "f8db1e5c0e33afc06bab22fc26f4bf86cf3efcc96737a86dfb90491072c940d5",
    alpha: undefined,
  },
  {
    name: "noise1a",
    filter: "adaptive",
    png: "dcc9f24d7e5c87567b4aeb3555e1476e9391bd9f2176dd0af52f878c4cd305ac",
    decoded: "a998a64def4294ad3e7ee4a4a41d0ab5655eadd0aea24b3c3488944f25d00888",
    alpha: "1ddf764399deea8ac4889772430b6edae60077fe86bfddac3b75f872a157dc17",
  },
  {
    name: "noise1a",
    filter: "none",
    png: "4b60beec863862dc68b868700d4177d49e008486e9143264b29a9f507fc8f12e",
    decoded: "a998a64def4294ad3e7ee4a4a41d0ab5655eadd0aea24b3c3488944f25d00888",
    alpha: "1ddf764399deea8ac4889772430b6edae60077fe86bfddac3b75f872a157dc17",
  },
  {
    name: "paletted",
    filter: "adaptive",
    png: "acaf84ed51749ecd6104d5794a2a2978251b64c5d8e7973c1d547a4202560143",
    decoded: "7fe791f94f7dcb63e01f5054460ee3421c0f8c75263b2c6bc19323167bee19bb",
    alpha: undefined,
  },
  {
    name: "paletted",
    filter: "none",
    png: "98c583f42e160b16e61bdb2d8754a471af511897f8c2f465466bb92d926154ae",
    decoded: "7fe791f94f7dcb63e01f5054460ee3421c0f8c75263b2c6bc19323167bee19bb",
    alpha: undefined,
  },
  {
    name: "flat",
    filter: "adaptive",
    png: "57c221352c7782acb99364a8f2b722c6e8ae0a0c83367e12b031e15454cbfee8",
    decoded: "884929e08ec0c709c085488ca1b0c61bb9749b0f38bd253c97c073657116f5be",
    alpha: undefined,
  },
  {
    name: "flat",
    filter: "none",
    png: "57c221352c7782acb99364a8f2b722c6e8ae0a0c83367e12b031e15454cbfee8",
    decoded: "884929e08ec0c709c085488ca1b0c61bb9749b0f38bd253c97c073657116f5be",
    alpha: undefined,
  },
  {
    name: "smooth",
    filter: "adaptive",
    png: "1db43cc9731744f49b21c3afa53e685a91dcb224063c463bc29366071a88396f",
    decoded: "6ebd58d0fb6cd909811b15a2a4454569fa41ae57710e955d1086378286a347f3",
    alpha: undefined,
  },
  {
    name: "smooth",
    filter: "none",
    png: "12e7ca387300c407e81902804bac56d4a8c02d550e346a79ae7e1de6b188ff68",
    decoded: "6ebd58d0fb6cd909811b15a2a4454569fa41ae57710e955d1086378286a347f3",
    alpha: undefined,
  },
];

describe("encodePng and decodePng known answers over seeded images", () => {
  it.each(GOLDEN_ROWS)(
    "reproduces the recorded bytes for $name under the $filter filter",
    ({ name, filter, png, decoded, alpha }) => {
      const image = goldenImages()[name]!;
      const encoded = encodePng(image, { filter });
      expect(sha256Hex(encoded)).toBe(png);
      const back = decodePng(encoded);
      expect(sha256Hex(back.data)).toBe(decoded);
      expect(back.alpha === undefined ? undefined : sha256Hex(back.alpha)).toBe(
        alpha,
      );
    },
  );
});

// The edge cases the row-at-a-time truecolour encoder and the two-pass palette search must reproduce byte for byte: a raster and alpha plane shorter than the image (each missing sample reads as 0), a short grey raster, and a palette with alpha. Each SHA-256 was recorded from the encoder as it was before either change, which built one interleaved copy of the image and stored palette indices as it searched.
describe("encodePng reproduces its earlier bytes for short planes and a palette with alpha", () => {
  const pixels = GOLDEN_WIDTH * GOLDEN_HEIGHT;
  const fewColours = seededBytes(pixels, 7).map((value) => (value % 4) * 60);
  const images: Record<string, RawImage> = {
    short3a: {
      width: GOLDEN_WIDTH,
      height: GOLDEN_HEIGHT,
      channels: 3,
      data: seededBytes(pixels * 3 - 100, 8),
      alpha: seededBytes(pixels - 50, 9),
    },
    short1: {
      width: GOLDEN_WIDTH,
      height: GOLDEN_HEIGHT,
      channels: 1,
      data: seededBytes(pixels - 77, 10),
    },
    palettedAlpha: {
      width: GOLDEN_WIDTH,
      height: GOLDEN_HEIGHT,
      channels: 3,
      data: Uint8Array.from(
        { length: pixels * 3 },
        (_unused, index) => fewColours[Math.floor(index / 3)]!,
      ),
      alpha: fewColours.map((value) => (value === 60 ? 128 : 255)),
    },
  };
  it.each([
    [
      "short3a",
      "adaptive",
      "0ca94aa2c9200e70112786d538ea7160bd26a3822a33165adeea7bbc6d6bfffd",
    ],
    [
      "short3a",
      "none",
      "bcb89064f49ed3f0de54cefc3ff28c35a38f748c579f9d6a206019164e5828e9",
    ],
    [
      "short1",
      "adaptive",
      "e8683d85b61ad2a5facf843805d03eb1f8c12f8c77a9d78f58c6315954e819d9",
    ],
    [
      "short1",
      "none",
      "af560fde86b7a1ddc4bd793bd91d9b4def6023f62d3db67463f14add0ee8d261",
    ],
    [
      "palettedAlpha",
      "adaptive",
      "e611d66702ba9ed26b6cb2a28ef631c8b4f1327539bc1dd56f0918dfef3453b8",
    ],
    [
      "palettedAlpha",
      "none",
      "a4218aafe1d8f832f55ec19c340664e464bdbcab3fa66dcd6fc22db4fc805603",
    ],
  ] as const)("%s under the %s filter", (name, filter, png) => {
    expect(sha256Hex(encodePng(images[name]!, { filter }))).toBe(png);
  });
});
