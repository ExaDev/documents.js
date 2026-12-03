import { describe, expect, it } from "vitest";
import { buildFib } from "../test-support/fib";
import { parseFib } from "../fib/fib";
import { readNumberingDefinitions } from "./numbering";

// Hand-built PlfLst/PlfLfo byte sequences, assembled directly from [MS-DOC] 2.9.201 (PlfLst)/2.9.147 (LSTF)/2.9.149 (LVL)/2.9.150 (LVLF)/2.9.353 (Xst)/2.9.200 (PlfLfo)/2.9.181 (LFO)'s own field tables, independently of numbering.ts's own reader — so a test asserting against these bytes is checking the reader's understanding of the spec, not agreement with a second copy of the same layout (the identical convention table/decoration.test.ts states for its own hand-built Brc80/Shd80 fixtures).

function u16(value: number): number[] {
  return [value & 0xff, (value >>> 8) & 0xff];
}
function u32(value: number): number[] {
  return [
    value & 0xff,
    (value >>> 8) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 24) & 0xff,
  ];
}
function i32(value: number): number[] {
  return u32(value >>> 0);
}

/** One LSTF ([MS-DOC] 2.9.147): lsid(4) + tplc(4, zero — UI-only) + rgistdPara(18, all 0x0FFF — "no style linked") + a flags byte (only fSimpleList, bit 0) + grfhic(1, zero). */
function buildLstf(lsid: number, fSimpleList: boolean): number[] {
  const rgistdPara: number[] = [];
  for (let index = 0; index < 9; index += 1) {
    for (const value of u16(0x0fff)) rgistdPara.push(value);
  }
  return [
    ...i32(lsid),
    ...u32(0), // tplc
    ...rgistdPara,
    fSimpleList ? 0x01 : 0x00, // A-F flags byte: only fSimpleList set
    0x00, // grfhic
  ];
}

interface XstPart {
  readonly char?: string;
  readonly placeholderLevel?: number;
}

/** An Xst ([MS-DOC] 2.9.353) plus the rgbxchNums positions a caller's own placeholder parts land at — cch(2) then that many raw 16-bit code units, where a `{ placeholderLevel }` part writes the RAW zero-based level index as its own code unit rather than a literal character, exactly what [MS-DOC] 2.9.149's own LVL field text describes, not Xst's own (Xst is a generic length-prefixed string used all over the format for unrelated fields too): "Each placeholder is an unsigned 2-byte integer that specifies the zero-based level". */
function buildXst(parts: readonly XstPart[]): {
  readonly bytes: number[];
  readonly rgbxchNums: number[];
} {
  const rgtchar: number[] = [];
  const rgbxchNums: number[] = [];
  parts.forEach((part, index) => {
    if (part.placeholderLevel !== undefined) {
      for (const value of u16(part.placeholderLevel)) rgtchar.push(value);
      rgbxchNums.push(index + 1);
    } else {
      for (const value of u16((part.char ?? " ").charCodeAt(0)))
        rgtchar.push(value);
    }
  });
  return { bytes: [...u16(parts.length), ...rgtchar], rgbxchNums };
}

interface LvlSpec {
  readonly startAt?: number;
  readonly nfc: number;
  readonly restart?: number; // sets fNoRestart and ilvlRestartLim together
  readonly text: readonly XstPart[];
}

/** One LVL ([MS-DOC] 2.9.149): a 28-byte LVLF (iStartAt, nfc, the jc/flags byte, rgbxchNums, ixchFollow, dxaIndentSav, unused2, cbGrpprlChpx=0, cbGrpprlPapx=0, ilvlRestartLim, grfhic=0) with grpprlPapx/grpprlChpx both empty (this reader never decodes them, and a real 0-length case is the simplest fixture that still exercises the Xst offset arithmetic correctly) followed immediately by its own Xst. */
function buildLvl(spec: LvlSpec): number[] {
  const { bytes: xstBytes, rgbxchNums } = buildXst(spec.text);
  const rgbxchNumsPadded = [...rgbxchNums];
  while (rgbxchNumsPadded.length < 9) {
    rgbxchNumsPadded.push(0);
  }
  const fNoRestart = spec.restart !== undefined;
  const flags = fNoRestart ? 0x02 : 0x00;
  const lvlf = [
    ...i32(spec.startAt ?? 1),
    spec.nfc,
    flags,
    ...rgbxchNumsPadded,
    0x02, // ixchFollow: nothing follows the number text
    ...i32(0), // dxaIndentSav
    ...u32(0), // unused2
    0x00, // cbGrpprlChpx
    0x00, // cbGrpprlPapx
    spec.restart ?? 0, // ilvlRestartLim
    0x00, // grfhic
  ];
  return [...lvlf, ...xstBytes];
}

interface LstfWithLevels {
  readonly lsid: number;
  readonly levels: readonly LvlSpec[]; // 1 entry for a simple list, 9 for a multi-level one
}

/** PlfLst ([MS-DOC] 2.9.201): cLst(2, signed) then that many 28-byte LSTF entries, followed IMMEDIATELY (not accounted for by lcbPlfLst) by the appended LVL array in LSTF order — exactly what FibRgFcLcb97's own fcPlfLst field text describes. Returns the two pieces separately since the caller has to place them at fc and fc+lcb respectively, with nothing in between. */
function buildPlfLst(entries: readonly LstfWithLevels[]): {
  readonly plfLst: number[];
  readonly appendedLvls: number[];
} {
  const cLst = i32(entries.length).slice(0, 2); // cLst is a signed 16-bit count per the spec's own field table
  const rgLstf = entries.flatMap((entry) =>
    buildLstf(entry.lsid, entry.levels.length === 1),
  );
  const appendedLvls = entries.flatMap((entry) =>
    entry.levels.flatMap((level) => buildLvl(level)),
  );
  return { plfLst: [...cLst, ...rgLstf], appendedLvls };
}

/** PlfLfo ([MS-DOC] 2.9.200), rgLfo only ([MS-DOC] 2.9.181's own LFO: lsid(4) + unused1(4) + unused2(4) + clfolvl(1)=0 + ibstFltAutoNum(1)=0 + grfhic(1)=0 + unused3(1)) — this reader never reads rgLfoData (see numbering.ts's own top comment), so the fixture never builds one either; a real file's own lcbPlfLfo would cover rgLfoData too, but nothing in this reader's own contract depends on that extra length being present. */
function buildPlfLfo(lsids: readonly number[]): number[] {
  const rgLfo = lsids.flatMap((lsid) => [
    ...i32(lsid),
    ...u32(0), // unused1
    ...u32(0), // unused2
    0x00, // clfolvl
    0x00, // ibstFltAutoNum
    0x00, // grfhic
    0x00, // unused3
  ]);
  return [...i32(lsids.length), ...rgLfo];
}

/** Assembles a Table stream carrying exactly one PlfLst and one PlfLfo, back to back at arbitrary (but real) offsets, and a Fib whose fcPlfLst/fcPlfLfo point at them — the minimum a real document needs for readNumberingDefinitions to have anything to resolve. */
function tableStreamWithNumbering(
  entries: readonly LstfWithLevels[],
  lsids: readonly number[],
): { readonly table: Uint8Array; readonly fib: ReturnType<typeof parseFib> } {
  const { plfLst, appendedLvls } = buildPlfLst(entries);
  const plfLfo = buildPlfLfo(lsids);

  const plfLstOffset = 16; // arbitrary non-zero start, proving the reader honours fc rather than assuming 0
  const plfLstBytes = [...plfLst, ...appendedLvls];
  const plfLfoOffset = plfLstOffset + plfLstBytes.length + 8; // a gap, proving the reader does not assume PlfLfo immediately follows PlfLst's own appended LVLs

  const table = new Uint8Array(plfLfoOffset + plfLfo.length);
  table.set(plfLstBytes, plfLstOffset);
  table.set(plfLfo, plfLfoOffset);

  const fib = parseFib(
    buildFib({
      fcPlfLst: plfLstOffset,
      lcbPlfLst: plfLst.length, // NOT including appendedLvls, matching lcbPlfLst's own documented meaning
      fcPlfLfo: plfLfoOffset,
      lcbPlfLfo: plfLfo.length,
    }),
  );
  return { table, fib };
}

describe("readNumberingDefinitions", () => {
  it("returns no definitions at all for a document with no PlfLst/PlfLfo (the common case)", () => {
    const fib = parseFib(buildFib());
    expect(readNumberingDefinitions(new Uint8Array(0), fib)).toEqual({});
  });

  it("resolves a simple one-level bulleted list", () => {
    const { table, fib } = tableStreamWithNumbering(
      [
        {
          lsid: 1000,
          levels: [
            {
              nfc: 0x17, // msonfcBullet
              text: [{ char: "•" }],
            },
          ],
        },
      ],
      [1000],
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions).toEqual({
      "1": { levels: { "0": { format: "bullet", text: "•", startAt: 1 } } },
    });
  });

  it("reads an LVLF.nfc outside MSONFC's table as decimal rather than refusing the document", () => {
    // The genuine in-the-wild shape: a real .doc readable end to end by LibreOffice carries nfc 0x92, far outside MSONFC's 0x00-0x3B and 0xFF range — one byte of one level's number format, not structural corruption, so the whole document no longer refuses over it (see numberFormatFor's own note for the independent implementation's matching default).
    const { table, fib } = tableStreamWithNumbering(
      [
        {
          lsid: 3000,
          levels: [
            {
              nfc: 0x92,
              text: [{ placeholderLevel: 0 }, { char: "." }],
            },
          ],
        },
      ],
      [3000],
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions).toEqual({
      "1": { levels: { "0": { format: "decimal", text: "%1.", startAt: 1 } } },
    });
  });

  it("resolves a simple one-level decimal list with a '%1.' placeholder template", () => {
    const { table, fib } = tableStreamWithNumbering(
      [
        {
          lsid: 2000,
          levels: [
            {
              nfc: 0x00, // msonfcArabic
              startAt: 3,
              text: [{ placeholderLevel: 0 }, { char: "." }],
            },
          ],
        },
      ],
      [2000],
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions).toEqual({
      "1": { levels: { "0": { format: "decimal", text: "%1.", startAt: 3 } } },
    });
  });

  it("resolves a nine-level multi-level list, each level its own format and placeholder level", () => {
    const levels: LvlSpec[] = [
      { nfc: 0x00, text: [{ placeholderLevel: 0 }, { char: ")" }] }, // decimal
      {
        nfc: 0x01, // upperRoman
        text: [
          { placeholderLevel: 0 },
          { char: "." },
          { placeholderLevel: 1 },
          { char: ")" },
        ],
      },
      ...Array.from(
        { length: 7 },
        (): LvlSpec => ({ nfc: 0x02, text: [{ placeholderLevel: 2 }] }), // lowerRoman, one placeholder each for levels 2-8
      ),
    ];
    const { table, fib } = tableStreamWithNumbering(
      [{ lsid: 3000, levels }],
      [3000],
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(Object.keys(definitions["1"]?.levels ?? {})).toHaveLength(9);
    expect(definitions["1"]?.levels["0"]).toEqual({
      format: "decimal",
      text: "%1)",
      startAt: 1,
    });
    expect(definitions["1"]?.levels["1"]).toEqual({
      format: "upperRoman",
      text: "%1.%2)",
      startAt: 1,
    });
    expect(definitions["1"]?.levels["8"]).toEqual({
      format: "lowerRoman",
      text: "%3",
      startAt: 1,
    });
  });

  it("resolves ilvlRestartLim only when fNoRestart is set, and leaves it absent otherwise", () => {
    // A non-simple LSTF always carries exactly nine LVLs ([MS-DOC]'s own fSimpleList field text), even though only the first two are asserted on here — levels 2-8 are trivial filler with no restart state of their own.
    const levels: LvlSpec[] = [
      { nfc: 0x00, restart: 2, text: [{ placeholderLevel: 0 }] },
      { nfc: 0x00, text: [{ placeholderLevel: 1 }] }, // no restart field: fNoRestart clear
      ...Array.from({ length: 7 }, (): LvlSpec => ({
        nfc: 0x00,
        text: [{ char: "." }],
      })),
    ];
    const { table, fib } = tableStreamWithNumbering(
      [{ lsid: 4000, levels }],
      [4000],
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions["1"]?.levels["0"]?.restart).toBe(2);
    expect(definitions["1"]?.levels["1"]?.restart).toBeUndefined();
  });

  it("maps nfc 0xFF to format 'none' for a level with no number sequence at all", () => {
    const { table, fib } = tableStreamWithNumbering(
      [{ lsid: 5000, levels: [{ nfc: 0xff, text: [] }] }],
      [5000],
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions["1"]?.levels["0"]?.format).toBe("none");
  });

  it("keys definitions by the one-based ilfo (rgLfo's own array position), not by lsid", () => {
    // Two lists; the second LFO entry (ilfo 2) points at the FIRST LSTF's lsid, proving resolution goes through lsid matching rather than positional coincidence.
    const { table, fib } = tableStreamWithNumbering(
      [
        { lsid: 10, levels: [{ nfc: 0x00, text: [{ char: "A" }] }] },
        { lsid: 20, levels: [{ nfc: 0x00, text: [{ char: "B" }] }] },
      ],
      [20, 10],
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions["1"]?.levels["0"]?.text).toBe("B");
    expect(definitions["2"]?.levels["0"]?.text).toBe("A");
  });

  it("reads another out-of-table MSONFC value as decimal too, not just the one a real file was caught carrying", () => {
    const { table, fib } = tableStreamWithNumbering(
      [{ lsid: 6000, levels: [{ nfc: 0x50, text: [] }] }],
      [6000],
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions["1"]?.levels["0"]?.format).toBe("decimal");
  });

  it("skips an LFO entry whose own lsid matches no LSTF at all, rather than throwing", () => {
    const { table, fib } = tableStreamWithNumbering(
      [{ lsid: 10, levels: [{ nfc: 0x00, text: [{ char: "A" }] }] }],
      [999], // No LSTF carries lsid 999.
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions).toEqual({});
  });

  it("names 'PlfLst' when lcbPlfLst runs past the Table stream", () => {
    const { table, fib } = tableStreamWithNumbering([], []);
    expect(() =>
      readNumberingDefinitions(table, { ...fib, lcbPlfLst: 0x7fffffff }),
    ).toThrow(/PlfLst/);
  });

  it("names 'PlfLfo' when lcbPlfLfo runs past the Table stream", () => {
    const { table, fib } = tableStreamWithNumbering([], []);
    expect(() =>
      readNumberingDefinitions(table, { ...fib, lcbPlfLfo: 0x7fffffff }),
    ).toThrow(/PlfLfo/);
  });

  it("rejects a negative PlfLst.cLst", () => {
    const { table, fib } = tableStreamWithNumbering([], []);
    const view = new DataView(table.buffer, table.byteOffset, table.byteLength);
    view.setInt16(fib.fcPlfLst, -1, true);
    expect(() => readNumberingDefinitions(table, fib)).toThrow(
      /negative LSTF count/,
    );
  });

  it("rejects a negative PlfLfo.lfoMac", () => {
    const { table, fib } = tableStreamWithNumbering([], []);
    const view = new DataView(table.buffer, table.byteOffset, table.byteLength);
    view.setInt32(fib.fcPlfLfo, -1, true);
    expect(() => readNumberingDefinitions(table, fib)).toThrow(
      /negative LFO count/,
    );
  });

  it("rejects a PlfLfo whose own declared lfoMac names more LFO entries than its buffer has room for", () => {
    const { table, fib } = tableStreamWithNumbering([], [1]);
    const view = new DataView(table.buffer, table.byteOffset, table.byteLength);
    view.setInt32(fib.fcPlfLfo, 2, true); // lfoMac 2, but lcbPlfLfo only sized for 1.
    expect(() => readNumberingDefinitions(table, fib)).toThrow(
      /has room for only 1/,
    );
  });

  it("names the correct entry capacity for a PlfLfo buffer whose own length isn't a clean multiple of one LFO plus the header", () => {
    // A physically real 2-entry PlfLfo (4 + 2*16 = 36 bytes), but declared as 35 bytes — one byte short of two full entries, so only 1 fits; 35 is not of the form 16k + 4, the only shape floor((length-4)/16) and a length+4 mistake would ever agree on.
    const { table, fib } = tableStreamWithNumbering([], [1, 2]);
    const view = new DataView(table.buffer, table.byteOffset, table.byteLength);
    view.setInt32(fib.fcPlfLfo, 3, true); // lfoMac 3, declaring more than even the full 36 bytes hold.
    expect(() =>
      readNumberingDefinitions(table, { ...fib, lcbPlfLfo: 35 }),
    ).toThrow(/has room for only 1\b/);
  });

  it("accepts PlfLfo.lfoMac 0, an empty rgLfo naming no lists at all", () => {
    const { table, fib } = tableStreamWithNumbering([], []);
    expect(() => readNumberingDefinitions(table, fib)).not.toThrow();
  });

  it("returns no definitions when only lcbPlfLst is 0, even though lcbPlfLfo names real bytes", () => {
    const { fib } = tableStreamWithNumbering(
      [{ lsid: 1, levels: [{ nfc: 0x00, text: [] }] }],
      [1],
    );
    expect(
      readNumberingDefinitions(new Uint8Array(0), { ...fib, lcbPlfLst: 0 }),
    ).toEqual({});
  });

  it("returns no definitions when only lcbPlfLfo is 0, even though lcbPlfLst names real bytes", () => {
    const { fib } = tableStreamWithNumbering(
      [{ lsid: 1, levels: [{ nfc: 0x00, text: [] }] }],
      [1],
    );
    expect(
      readNumberingDefinitions(new Uint8Array(0), { ...fib, lcbPlfLfo: 0 }),
    ).toEqual({});
  });

  it("reads rgbxchNums' own full nine-entry array when none of the nine is zero, without reading a tenth byte past it", () => {
    // Nine placeholders at odd character positions (1,3,...,17), a literal "." at every even position in between — if the reader ever read a tenth, out-of-range entry, it would land on ixchFollow (always 0x02 in this fixture builder) and wrongly turn position 2's literal "." into a placeholder too.
    const parts: XstPart[] = [];
    for (let level = 0; level < 9; level += 1) {
      parts.push({ placeholderLevel: level });
      parts.push({ char: "." });
    }
    parts.pop(); // drop the trailing literal after the ninth placeholder.
    const { table, fib } = tableStreamWithNumbering(
      [{ lsid: 7000, levels: [{ nfc: 0x00, text: parts }] }],
      [7000],
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions["1"]?.levels["0"]?.text).toBe(
      "%1.%2.%3.%4.%5.%6.%7.%8.%9",
    );
  });

  it("stops rgbxchNums at its first zero entry, ignoring anything that follows it in the fixed nine-byte array", () => {
    const { table, fib } = tableStreamWithNumbering(
      [
        {
          lsid: 8000,
          levels: [
            {
              nfc: 0x00,
              text: [
                { char: "A" },
                { char: "B" },
                { char: "C" },
                { char: "D" },
                { char: "E" },
              ],
            },
          ],
        },
      ],
      [8000],
    );
    // Every rgbxchNums entry is genuinely 0 in this fixture (no placeholders at all) — corrupt the second entry to a nonzero value that must still be ignored, since the format's own zero-terminated rule means nothing after the first zero entry counts.
    const lvlOffset = fib.fcPlfLst + fib.lcbPlfLst;
    const rgbxchNumsSecondEntryOffset = lvlOffset + 6 + 1; // LVLF: iStartAt(4) + nfc(1) + flags(1), then rgbxchNums.
    table[rgbxchNumsSecondEntryOffset] = 5;
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions["1"]?.levels["0"]?.text).toBe("ABCDE");
  });

  it("never reads one character past xstText's own length, even when rgbxchNums names an out-of-range position", () => {
    const { table, fib } = tableStreamWithNumbering(
      [
        {
          lsid: 8500,
          levels: [{ nfc: 0x00, text: [{ char: "A" }, { char: "B" }] }],
        },
      ],
      [8500],
    );
    const lvlOffset = fib.fcPlfLst + fib.lcbPlfLst;
    const rgbxchNumsFirstEntryOffset = lvlOffset + 6; // LVLF: iStartAt(4) + nfc(1) + flags(1).
    table[rgbxchNumsFirstEntryOffset] = 3; // position 3 — one past this 2-character Xst.
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions["1"]?.levels["0"]?.text).toBe("AB");
  });

  it("names 'PlfLst' with the exact offset and remaining bytes when the appended LVL array itself runs past the Table stream", () => {
    const { table, fib } = tableStreamWithNumbering(
      [{ lsid: 9000, levels: [{ nfc: 0x00, text: [{ char: "A" }] }] }],
      [9000],
    );
    const lvlOffset = fib.fcPlfLst + fib.lcbPlfLst;
    const truncated = table.subarray(0, lvlOffset + 10); // 10 bytes into the 28-byte LVLF, short of the fixed LVLF_SIZE it needs.
    expect(() => readNumberingDefinitions(truncated, fib)).toThrow(
      new RegExp(
        `PlfLst's own appended LVL array runs past the end of its ${truncated.length}-byte buffer at offset ${lvlOffset}, 28 bytes short of one LVLF`,
      ),
    );
  });

  it("does not treat an appended LVL array that fits exactly within its own 28-byte LVLF as running past the buffer", () => {
    const { table, fib } = tableStreamWithNumbering(
      [{ lsid: 9500, levels: [{ nfc: 0x00, text: [{ char: "A" }] }] }],
      [9500],
    );
    const lvlOffset = fib.fcPlfLst + fib.lcbPlfLst;
    const truncated = table.subarray(0, lvlOffset + 28); // exactly one LVLF, no Xst bytes at all.
    expect(() => readNumberingDefinitions(truncated, fib)).not.toThrow(
      /LVL array runs past/,
    );
  });

  it("advances past a level's own grpprlPapx/grpprlChpx by their own combined byte length before reading the next level", () => {
    // A hand-built LVL, bypassing buildLvl (which always writes both as 0-length), so cbGrpprlPapx (3) and cbGrpprlChpx (2) are genuinely distinct nonzero values — any offset arithmetic that swapped a + for a - would land the Xst read, and the next level's own cursor, somewhere else entirely.
    const grpprlPapxBytes = [0xbb, 0xbb, 0xbb];
    const grpprlChpxBytes = [0xaa, 0xaa];
    const { bytes: xstBytes0 } = buildXst([{ char: "Z" }]);
    const level0 = [
      ...i32(1), // iStartAt
      0x00, // nfc
      0x00, // flags
      ...new Array<number>(9).fill(0), // rgbxchNums
      0x02, // ixchFollow
      ...i32(0), // dxaIndentSav
      ...u32(0), // unused2
      grpprlChpxBytes.length,
      grpprlPapxBytes.length,
      0x00, // ilvlRestartLim
      0x00, // grfhic
      ...grpprlPapxBytes,
      ...grpprlChpxBytes,
      ...xstBytes0,
    ];
    const otherLevels = Array.from({ length: 8 }, () =>
      buildLvl({ nfc: 0x00, text: [{ char: "Y" }] }),
    ).flat();
    const rgLstf = buildLstf(9998, false); // non-simple: nine LVLs.
    const plfLst = [...u16(1), ...rgLstf];
    const plfLfo = buildPlfLfo([9998]);
    const plfLstOffset = 16;
    const plfLstBytes = [...plfLst, ...level0, ...otherLevels];
    const plfLfoOffset = plfLstOffset + plfLstBytes.length + 8;
    const table = new Uint8Array(plfLfoOffset + plfLfo.length);
    table.set(plfLstBytes, plfLstOffset);
    table.set(plfLfo, plfLfoOffset);
    const fib = parseFib(
      buildFib({
        fcPlfLst: plfLstOffset,
        lcbPlfLst: plfLst.length,
        fcPlfLfo: plfLfoOffset,
        lcbPlfLfo: plfLfo.length,
      }),
    );
    const definitions = readNumberingDefinitions(table, fib);
    expect(definitions["1"]?.levels["0"]?.text).toBe("Z");
    expect(definitions["1"]?.levels["1"]?.text).toBe("Y");
  });
});
