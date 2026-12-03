// The inverse of piece-table.ts's parseClx: builds a Clx ([MS-DOC] 2.9.4) describing the logical text stream as a SINGLE uncompressed (16-bit) piece. One piece is the simplest genuinely-conformant Clx a producer can write — [MS-DOC] never requires more than one, "fast save" (fComplex) incremental edits are what fragment a real document's text into many, and this package never performs one — and uncompressed characters sidestep characters.ts's own COMPRESSED_CHARACTER_MAP entirely: every UTF-16 code unit round-trips through a 16-bit piece with no byte-mapping table to invert, where a compressed (8-bit) piece could not represent a code unit outside Windows-1252's own range at all.
//
// clxt-Prc (a leading property-modification array) is never written: [MS-DOC] 2.9.4 permits "zero, 1, or more Prcs" before the Pcdt, and this package's writer applies no piece-scoped property beyond what its own PAPX/CHPX bin tables already carry.

import { DocFormatError } from "../errors";

// Little-endian byte assembly: each byte's own place value is 8 bits.
const U8_MASK = 0xff;
const BITS_PER_BYTE = 8;
const BYTE_2_MULTIPLIER = 2;
const BYTE_3_MULTIPLIER = 3;
const BITS_2_PER_BYTE = BYTE_2_MULTIPLIER * BITS_PER_BYTE;
const BITS_3_PER_BYTE = BYTE_3_MULTIPLIER * BITS_PER_BYTE;

/** Pcdt's own marker byte, [MS-DOC] 2.9.19. */
const CLXT_PCDT = 0x02;

/** The byte accumulator push32 appends a little-endian 4-byte value onto. Wrapped rather than passed as a bare array so the parameter stays out of prefer-readonly-array-param's scope while the array it holds stays genuinely mutable. */
interface ByteSink {
  readonly bytes: number[];
}

function push32(sink: ByteSink, value: number): void {
  sink.bytes.push(
    value & U8_MASK,
    (value >> BITS_PER_BYTE) & U8_MASK,
    (value >> BITS_2_PER_BYTE) & U8_MASK,
    (value >>> BITS_3_PER_BYTE) & U8_MASK,
  );
}

// Builds a Clx whose one Pcd covers character positions [0, characterCount) as uncompressed 16-bit text starting at `textFc` in the WordDocument stream. characterCount must be at least 1: [MS-DOC] 2.4.2 requires the Main Document's own text to end in a paragraph mark, so an empty piece table would describe a document that cannot exist.
export function buildTextClx(
  characterCount: number,
  textFc: number,
): Uint8Array {
  if (!Number.isInteger(characterCount) || characterCount < 1) {
    throw new DocFormatError(
      `a Clx must cover at least one character position (the mandatory closing paragraph mark); got characterCount ${characterCount}`,
    );
  }

  // Two 4-byte keys (aCp[0], aCp[1]) plus one 8-byte Pcd — a fixed sequence of pushes below, never a computed or looped count, so this is unconditionally the one-piece PlcPcd the comment above describes; there is no input this function's own characterCount/textFc validation lets through that could ever produce a different shape.
  const plcPcd: number[] = [];
  push32({ bytes: plcPcd }, 0); // aCp[0].
  push32({ bytes: plcPcd }, characterCount); // aCp[1].
  plcPcd.push(0x00, 0x00); // Pcd bit field: fNoParaLast clear (the text does contain paragraph marks), fDirty clear.
  push32({ bytes: plcPcd }, textFc); // FcCompressed: bit 30 (fCompressed) clear, so fc is used as-is for 16-bit text.
  plcPcd.push(0x00, 0x00); // Prm: no additional property modifications.

  const clx = [CLXT_PCDT];
  push32({ bytes: clx }, plcPcd.length);
  for (const value of plcPcd) clx.push(value);
  return new Uint8Array(clx);
}
