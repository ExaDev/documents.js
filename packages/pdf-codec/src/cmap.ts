import { ByteReader } from "./bytes/reader";
import type { PdfDiagnosticSink } from "./diagnostics";
import { nextToken } from "./lexer";

// A /ToUnicode CMap (ISO 32000-1 9.10.3) is written in a PostScript-derived syntax, but the only two constructs that matter for text extraction — bfchar (single-code mappings) and bfrange (contiguous-range mappings) — use exactly PDF's own token vocabulary (hex strings, arrays, numbers, keywords), so the shared lexer tokenizes it directly. Everything else in the stream (begincmap/endcmap, codespacerange, the surrounding PostScript dict/findresource/defineresource boilerplate) is simply skipped rather than interpreted — this is a CMap *reader*, not a PostScript interpreter.

export interface ToUnicodeCMap {
  lookup: (code: number) => string | undefined;
  /** Every code the CMap maps, with its destination as `lookup` reads it, each code once. */
  entries: () => IterableIterator<[number, string]>;
}

const BYTE_RADIX = 256;
const BITS_PER_BYTE = 8;

function hexBytesToNumber(bytes: Uint8Array<ArrayBuffer>): number {
  let value = 0;
  for (const byte of bytes) {
    value = value * BYTE_RADIX + byte;
  }
  return value;
}

// CMap destination values are UTF-16BE (ISO 32000-1 9.10.3); building the JS string directly from the raw 16-bit code units is correct even for surrogate pairs, since a JS string's own internal representation already is UTF-16.
function decodeUtf16BEString(bytes: Uint8Array<ArrayBuffer>): string {
  const units: number[] = [];
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    units.push(((bytes[i] ?? 0) << BITS_PER_BYTE) | (bytes[i + 1] ?? 0));
  }
  return units.map((unit) => String.fromCharCode(unit)).join("");
}

// One mapping as the CMap writes it, kept with its destination's raw UTF-16BE bytes so the whole stream can be read before any destination is decoded (see `writesEverySupplementaryDestinationTwice`).
type CMapEntry =
  | {
      readonly kind: "char";
      readonly code: number;
      readonly destination: Uint8Array<ArrayBuffer>;
    }
  | {
      readonly kind: "range";
      readonly lo: number;
      readonly hi: number;
      readonly destination: Uint8Array<ArrayBuffer>;
    }
  | {
      readonly kind: "rangeArray";
      readonly lo: number;
      readonly destinations: readonly Uint8Array<ArrayBuffer>[];
    };

export function parseToUnicodeCMap(
  bytes: Uint8Array<ArrayBuffer>,
  sink: PdfDiagnosticSink,
): ToUnicodeCMap {
  const reader = new ByteReader(bytes);
  const entries: CMapEntry[] = [];
  for (;;) {
    const token = nextToken(reader);
    if (token === undefined) {
      break;
    }
    if (token.kind === "keyword" && token.value === "beginbfchar") {
      for (const pushed of readBfChar(reader, sink)) entries.push(pushed);
    } else if (token.kind === "keyword" && token.value === "beginbfrange") {
      for (const pushed of readBfRange(reader, sink)) entries.push(pushed);
    }
  }
  const destination = writesEverySupplementaryDestinationTwice(entries)
    ? undoubleSupplementaryDestination
    : (written: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> => written;
  const map = new Map<number, string>();
  for (const entry of entries) {
    if (entry.kind === "char") {
      map.set(entry.code, decodeUtf16BEString(destination(entry.destination)));
    } else if (entry.kind === "range") {
      registerBfRangeSingle(
        map,
        entry.lo,
        entry.hi,
        destination(entry.destination),
      );
    } else {
      entry.destinations.forEach((written, offset) => {
        map.set(entry.lo + offset, decodeUtf16BEString(destination(written)));
      });
    }
  }
  return { lookup: (code) => map.get(code), entries: () => map.entries() };
}

const UTF16_UNIT_BYTES = 2;
const SURROGATE_PAIR_BYTES = 2 * UTF16_UNIT_BYTES;
const HIGH_SURROGATE_FIRST = 0xd800;
const LOW_SURROGATE_FIRST = 0xdc00;
const LOW_SURROGATE_LAST = 0xdfff;

function utf16Unit(bytes: Uint8Array<ArrayBuffer>, byteOffset: number): number {
  return (
    ((bytes[byteOffset] ?? 0) << BITS_PER_BYTE) | (bytes[byteOffset + 1] ?? 0)
  );
}

function holdsSurrogate(bytes: Uint8Array<ArrayBuffer>): boolean {
  for (let i = 0; i + 1 < bytes.length; i += UTF16_UNIT_BYTES) {
    const unit = utf16Unit(bytes, i);
    if (unit >= HIGH_SURROGATE_FIRST && unit <= LOW_SURROGATE_LAST) {
      return true;
    }
  }
  return false;
}

// Exactly one supplementary-plane character written twice: a high surrogate, its low surrogate, and the same two units again.
function isDoubledSupplementaryCharacter(
  bytes: Uint8Array<ArrayBuffer>,
): boolean {
  if (bytes.length !== 2 * SURROGATE_PAIR_BYTES) {
    return false;
  }
  const high = utf16Unit(bytes, 0);
  const low = utf16Unit(bytes, UTF16_UNIT_BYTES);
  return (
    high >= HIGH_SURROGATE_FIRST &&
    high < LOW_SURROGATE_FIRST &&
    low >= LOW_SURROGATE_FIRST &&
    low <= LOW_SURROGATE_LAST &&
    utf16Unit(bytes, SURROGATE_PAIR_BYTES) === high &&
    utf16Unit(bytes, SURROGATE_PAIR_BYTES + UTF16_UNIT_BYTES) === low
  );
}

// Some producers write every destination outside the Basic Multilingual Plane with its surrogate pair repeated, so one glyph of a mathematical italic letter, drawn once with one advance, maps to that letter twice and an equation's R reads as RR. A genuinely repeated letter is two glyphs, two codes and two mappings, never one destination, so the only thing a repeated destination could otherwise mean is a ligature glyph standing for two identical characters. That is told apart by the whole stream, not the one entry: the defect is recognised only when every destination holding a surrogate is one supplementary character written twice and there is at least one, so a CMap that writes any supplementary character once (or two different ones) is read exactly as written. Destinations in the Basic Multilingual Plane are never touched, since an ff or ll ligature legitimately maps one glyph to two identical characters there.
function writesEverySupplementaryDestinationTwice(
  entries: readonly CMapEntry[],
): boolean {
  let doubled = 0;
  for (const entry of entries) {
    const destinations =
      entry.kind === "rangeArray" ? entry.destinations : [entry.destination];
    for (const written of destinations) {
      if (!holdsSurrogate(written)) {
        continue;
      }
      if (!isDoubledSupplementaryCharacter(written)) {
        return false;
      }
      doubled++;
    }
  }
  return doubled > 0;
}

function undoubleSupplementaryDestination(
  written: Uint8Array<ArrayBuffer>,
): Uint8Array<ArrayBuffer> {
  return isDoubledSupplementaryCharacter(written)
    ? written.subarray(0, SURROGATE_PAIR_BYTES)
    : written;
}

function readBfChar(reader: ByteReader, sink: PdfDiagnosticSink): CMapEntry[] {
  const entries: CMapEntry[] = [];
  for (;;) {
    const srcTok = nextToken(reader);
    if (srcTok === undefined) {
      sink({
        code: "pdf/cmap-truncated",
        severity: "warning",
        message: "bfchar section was truncated before endbfchar",
      });
      return entries;
    }
    if (srcTok.kind === "keyword" && srcTok.value === "endbfchar") {
      return entries;
    }
    if (srcTok.kind !== "hexString") {
      continue;
    }
    const dstTok = nextToken(reader);
    if (dstTok?.kind !== "hexString") {
      sink({
        code: "pdf/cmap-entry-invalid",
        severity: "warning",
        message: "bfchar entry had no valid destination hex string",
      });
      continue;
    }
    entries.push({
      kind: "char",
      code: hexBytesToNumber(srcTok.value),
      destination: dstTok.value,
    });
  }
}

function readBfRange(reader: ByteReader, sink: PdfDiagnosticSink): CMapEntry[] {
  const entries: CMapEntry[] = [];
  for (;;) {
    const loTok = nextToken(reader);
    if (loTok === undefined) {
      sink({
        code: "pdf/cmap-truncated",
        severity: "warning",
        message: "bfrange section was truncated before endbfrange",
      });
      return entries;
    }
    if (loTok.kind === "keyword" && loTok.value === "endbfrange") {
      return entries;
    }
    if (loTok.kind !== "hexString") {
      continue;
    }
    const hiTok = nextToken(reader);
    if (hiTok?.kind !== "hexString") {
      sink({
        code: "pdf/cmap-entry-invalid",
        severity: "warning",
        message: "bfrange entry had no valid high-end hex string",
      });
      continue;
    }
    const lo = hexBytesToNumber(loTok.value);
    const hi = hexBytesToNumber(hiTok.value);
    const dstTok = nextToken(reader);
    if (dstTok?.kind === "hexString") {
      entries.push({ kind: "range", lo, hi, destination: dstTok.value });
    } else if (dstTok?.kind === "arrayStart") {
      entries.push({
        kind: "rangeArray",
        lo,
        destinations: readBfRangeArray(reader, sink),
      });
    } else {
      sink({
        code: "pdf/cmap-entry-invalid",
        severity: "warning",
        message: "bfrange entry had no valid destination",
      });
    }
  }
}

// A single-hex-string destination applies to every code in [lo, hi] by incrementing only the LAST UTF-16 code unit — any preceding code units are a fixed prefix, per ISO 32000-1 9.7.5.3, which is what lets a range still express e.g. a shared-prefix ligature run.
function registerBfRangeSingle(
  map: Map<number, string>,
  lo: number,
  hi: number,
  dstBytes: Uint8Array<ArrayBuffer>,
): void {
  if (dstBytes.length < 2) {
    return;
  }
  const prefix = decodeUtf16BEString(dstBytes.subarray(0, dstBytes.length - 2));
  const baseUnit =
    ((dstBytes[dstBytes.length - 2] ?? 0) << BITS_PER_BYTE) |
    (dstBytes[dstBytes.length - 1] ?? 0);
  for (let code = lo; code <= hi; code++) {
    map.set(code, prefix + String.fromCharCode(baseUnit + (code - lo)));
  }
}

// An array destination gives each code in the range its own independent, non-incrementing string, returned in code order from the range's low end. A truncated array keeps the destinations read before the cut.
function readBfRangeArray(
  reader: ByteReader,
  sink: PdfDiagnosticSink,
): Uint8Array<ArrayBuffer>[] {
  const destinations: Uint8Array<ArrayBuffer>[] = [];
  for (;;) {
    const token = nextToken(reader);
    if (token === undefined) {
      sink({
        code: "pdf/cmap-truncated",
        severity: "warning",
        message: "bfrange array destination was truncated",
      });
      return destinations;
    }
    if (token.kind === "arrayEnd") {
      return destinations;
    }
    if (token.kind !== "hexString") {
      continue;
    }
    destinations.push(token.value);
  }
}
