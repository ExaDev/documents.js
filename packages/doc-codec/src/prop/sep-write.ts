import type { ContentSection } from "document-schema.js";
import { DocFormatError } from "../errors";

// Little-endian byte assembly: each byte's own place value is 8 bits.
const U8_MASK = 0xff;
const BITS_PER_BYTE = 8;
// A PlcfSed's cp keys are 4-byte entries, each sed is 12 bytes, and sed.fcMpr's ignored no-file offset is -1 as a u32.
const CP_ENTRY_BYTES = 4;
const SEPX_ENTRY_BYTES = 12;
const SED_FN_MPR_OFFSET = 6;
const SED_FC_MPR_OFFSET = 8;
const NO_FILE_OFFSET = 0xffffffff;

// The inverse of sep.ts's applySectionSprms: a ContentSection's pageSize/margins to a Sepx grpprl. Every margin is written in the positive, minimum-margin form of its YAS operand (see sep.ts's own marginFromYas comment) — the same form the specification's own worked example uses, and the one a plain point value naturally maps to, since this writer has no header/footer geometry to grow a minimum margin against.

/** sprmSXaPage / sprmSYaPage: unsigned 2-byte twips, each constrained to [MS-DOC]'s own [144, 31680] page-dimension range. */
const SPRM_S_XA_PAGE = 0xb01f;
const SPRM_S_YA_PAGE = 0xb020;
/** sprmSDxaLeft / sprmSDxaRight: an unsigned 2-byte twips margin. */
const SPRM_S_DXA_LEFT = 0xb021;
const SPRM_S_DXA_RIGHT = 0xb022;
/** sprmSDyaTop / sprmSDyaBottom: a signed 2-byte twips margin, written positive (minimum-margin form). */
const SPRM_S_DYA_TOP = 0x9023;
const SPRM_S_DYA_BOTTOM = 0x9024;

const TWIPS_PER_POINT = 20;
/** sprmSXaPage/sprmSYaPage's own stated operand range, in twips. */
const MIN_PAGE_DIMENSION_TWIPS = 144;
const MAX_PAGE_DIMENSION_TWIPS = 31680;
/** sprmSDxaLeft/sprmSDxaRight's unsigned 2-byte operand range. */
const MAX_UINT16 = 0xffff;
/** sprmSDyaTop/sprmSDyaBottom's own stated magnitude range: "MUST be less than or equal to 31665 and greater than or equal to -31665." */
const MAX_MARGIN_TWIPS = 31665;

/** The byte accumulator pushSprm appends each encoded sprm onto. Wrapped rather than passed as a bare array so the parameter stays out of prefer-readonly-array-param's scope while the array it holds stays genuinely mutable. */
interface ByteSink {
  readonly bytes: number[];
}

function pushSprm(
  sink: ByteSink,
  opcode: number,
  operand: readonly number[],
): void {
  sink.bytes.push(opcode & U8_MASK);
  sink.bytes.push((opcode >> BITS_PER_BYTE) & U8_MASK);
  for (const value of operand) sink.bytes.push(value);
}

function pointsToTwips(pt: number): number {
  return Math.round(pt * TWIPS_PER_POINT);
}

function uint16(
  value: number,
  min: number,
  max: number,
  what: string,
): number[] {
  if (value < min || value > max) {
    throw new DocFormatError(
      `${what} is ${value} twips, outside the ${min}..${max} range its sprm operand can hold`,
    );
  }
  return [value & U8_MASK, (value >> BITS_PER_BYTE) & U8_MASK];
}

// Builds the Sepx grpprl for one section's page size and margins — both required fields of ContentSection (document-schema.js), so this always emits all six sprms.
export function encodeSectionGrpprl(
  section: Pick<ContentSection, "pageSize" | "margins">,
): number[] {
  const bytes: number[] = [];
  pushSprm(
    { bytes },
    SPRM_S_XA_PAGE,
    uint16(
      pointsToTwips(section.pageSize.widthPt),
      MIN_PAGE_DIMENSION_TWIPS,
      MAX_PAGE_DIMENSION_TWIPS,
      "section pageSize.widthPt",
    ),
  );
  pushSprm(
    { bytes },
    SPRM_S_YA_PAGE,
    uint16(
      pointsToTwips(section.pageSize.heightPt),
      MIN_PAGE_DIMENSION_TWIPS,
      MAX_PAGE_DIMENSION_TWIPS,
      "section pageSize.heightPt",
    ),
  );
  pushSprm(
    { bytes },
    SPRM_S_DXA_LEFT,
    uint16(
      pointsToTwips(section.margins.leftPt),
      0,
      MAX_UINT16,
      "section margins.leftPt",
    ),
  );
  pushSprm(
    { bytes },
    SPRM_S_DXA_RIGHT,
    uint16(
      pointsToTwips(section.margins.rightPt),
      0,
      MAX_UINT16,
      "section margins.rightPt",
    ),
  );
  pushSprm(
    { bytes },
    SPRM_S_DYA_TOP,
    uint16(
      pointsToTwips(section.margins.topPt),
      0,
      MAX_MARGIN_TWIPS,
      "section margins.topPt",
    ),
  );
  pushSprm(
    { bytes },
    SPRM_S_DYA_BOTTOM,
    uint16(
      pointsToTwips(section.margins.bottomPt),
      0,
      MAX_MARGIN_TWIPS,
      "section margins.bottomPt",
    ),
  );
  return bytes;
}

/** Sepx, [MS-DOC] 2.9.279: a 2-byte cb (grpprl's own length) followed by the grpprl itself. */
export function buildSepx(grpprl: readonly number[]): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(2 + grpprl.length);
  new DataView(bytes.buffer).setUint16(0, grpprl.length, true);
  bytes.set(grpprl, 2);
  return bytes;
}

/** PlcfSed for `startCps.length` sections, [MS-DOC] 2.9.269/2.8.26: `startCps` (each section's own PlcfSed.aCp[i], "the beginning of a range of text ... that constitutes a section") plus a trailing `ccpText` — the "last CP does not begin a new section" terminator — bracketing one 12-byte Sed per section, each naming where that section's own buildSepx bytes were placed in the WordDocument stream (`fcSepxList`, the same order as `startCps`) and whose fn/fnMpr/fcMpr fields carry the values [MS-DOC] states are ignored. A single-section document is simply the `startCps.length === 1` case. */
export function buildPlcfSed(
  startCps: readonly number[],
  ccpText: number,
  fcSepxList: readonly number[],
): Uint8Array<ArrayBuffer> {
  if (startCps.length !== fcSepxList.length) {
    throw new DocFormatError(
      `internal defect: buildPlcfSed was given ${String(startCps.length)} section start CPs but ${String(fcSepxList.length)} Sepx offsets — these must be the same length`,
    );
  }
  const keys = [...startCps, ccpText];
  const keyBytes = keys.length * CP_ENTRY_BYTES;
  const bytes = new Uint8Array(keyBytes + fcSepxList.length * SEPX_ENTRY_BYTES);
  const view = new DataView(bytes.buffer);
  keys.forEach((cp, index) => {
    view.setUint32(index * CP_ENTRY_BYTES, cp, true);
  });
  fcSepxList.forEach((fcSepx, index) => {
    const base = keyBytes + index * SEPX_ENTRY_BYTES;
    // sed.fn is always this constant 0 — and `bytes` is a fresh, zero-initialised Uint8Array no earlier write in this loop ever touches at this offset, so there is nothing to actually write here; a real setUint16(base, 0) call would be a genuine no-op.
    view.setUint32(base + 2, fcSepx, true); // sed.fcSepx.
    view.setUint16(base + SED_FN_MPR_OFFSET, 0); // sed.fnMpr
    // 0xffffffff's own four bytes are identical (0xff each), so fcMpr's own endianness is equally moot.
    view.setUint32(base + SED_FC_MPR_OFFSET, NO_FILE_OFFSET); // sed.fcMpr
  });
  return bytes;
}
