import { describe, expect, it } from "vitest";
import { pageText } from "./test-support/page-text";
import { compositeFontProgramPdf } from "./test-support/pdf-font-programs";
import { buildSfnt } from "./test-support/sfnt";
import {
  buildHeadTable,
  buildHheaTable,
  buildHmtxTable,
  buildMaxpTable,
  buildNameTable,
} from "./test-support/sfnt-tables";

// A composite font's /ToUnicode that maps a glyph to the character another of the font's glyphs draws, read against a program numbered like a core face. The glyph ids and advance widths are each face's own, on its 2048-unit grid: in Arial the space is glyph 3 and A to C are 36 to 38, all 1366 wide but the space (569); in Cambria Math, glyphs 1844, 1857 and 1874 are the mathematical italic 𝑅, 𝑒 and 𝑣 (U+1D445, U+1D452, U+1D463), and glyph 3032 is the variant of 𝑒 the face substitutes for it in script sizes.

const UNITS_PER_EM = 2048;

const ARIAL_ADVANCES: ReadonlyMap<number, number> = new Map([
  [3, 569],
  [36, 1366],
  [37, 1366],
  [38, 1366],
]);

const CAMBRIA_MATH_ADVANCES: ReadonlyMap<number, number> = new Map([
  [1844, 1305],
  [1857, 1016],
  [1874, 1114],
  [3032, 1111],
]);

const ITALIC_R = "D835DC45";
const ITALIC_V = "D835DC63";

/**
 * A TrueType program that keeps a face's glyph numbering and carries only 'head', 'hhea', 'hmtx', 'maxp' and 'name', as a subsetter that drops 'cmap' and 'post' leaves it. A glyph not listed takes advance 0.
 * @param postScriptName - The PostScript name its 'name' table states.
 * @param advances - Each listed glyph's advance width.
 * @returns The program's bytes.
 */
function program(
  postScriptName: string,
  advances: ReadonlyMap<number, number>,
): Uint8Array<ArrayBuffer> {
  const glyphCount =
    [...advances.keys()].reduce(
      (greatest, value) => Math.max(greatest, value),
      -Infinity,
    ) + 1;
  const widths = Array.from(
    { length: glyphCount },
    (_, glyphId) => advances.get(glyphId) ?? 0,
  );
  return buildSfnt(
    new Map([
      ["head", buildHeadTable(UNITS_PER_EM)],
      ["hhea", buildHheaTable(glyphCount)],
      ["hmtx", buildHmtxTable(widths)],
      ["maxp", buildMaxpTable(glyphCount)],
      [
        "name",
        buildNameTable([
          { platformId: 3, encodingId: 1, nameId: 6, text: postScriptName },
        ]),
      ],
    ]),
  );
}

function bfchar(entries: readonly (readonly [number, string])[]): string {
  const lines = entries.map(
    ([code, destination]) =>
      `<${code.toString(16).padStart(4, "0")}> <${destination}>`,
  );
  return `${String(entries.length)} beginbfchar ${lines.join(" ")} endbfchar`;
}

function arialText(options: {
  readonly toUnicode: readonly (readonly [number, string])[];
  readonly cids: readonly number[];
  readonly baseFont?: string;
  readonly advances?: ReadonlyMap<number, number>;
}): string {
  return pageText(
    compositeFontProgramPdf({
      baseFont: options.baseFont ?? "ABCDEF+ArialMT",
      program: program(
        "ABCDEF+ArialMT",
        new Map([...ARIAL_ADVANCES, ...(options.advances ?? [])]),
      ),
      cids: options.cids,
      toUnicode: bfchar(options.toUnicode),
    }),
  );
}

describe("a /ToUnicode destination the font's core-face program contradicts", () => {
  it("reads a glyph mapped to a character another glyph draws as the face draws it", () => {
    expect(
      arialText({
        toUnicode: [
          [36, "0041"],
          [37, "0041"],
        ],
        cids: [36, 37],
      }),
    ).toBe("AB");
  });

  it("keeps the destination of a glyph whose width is not the face's", () => {
    expect(
      arialText({
        toUnicode: [
          [36, "0041"],
          [37, "0041"],
        ],
        cids: [36, 37],
        advances: new Map([[37, 1000]]),
      }),
    ).toBe("AA");
  });

  it("keeps a destination no other code shares, even where the face draws something else", () => {
    expect(
      arialText({
        toUnicode: [
          [36, "0041"],
          [37, "0043"],
        ],
        cids: [36, 37],
      }),
    ).toBe("AC");
  });

  it("keeps a shared destination the face says none of its codes draws", () => {
    expect(
      arialText({
        toUnicode: [
          [36, "0043"],
          [37, "0043"],
        ],
        cids: [36, 37],
      }),
    ).toBe("CC");
  });

  it("keeps a shared destination of more than one character, as a ligature's is", () => {
    expect(
      arialText({
        toUnicode: [
          [36, "00410042"],
          [37, "00410042"],
          [38, "0041"],
        ],
        cids: [36, 37],
      }),
    ).toBe("ABAB");
  });

  it("keeps a shared space destination", () => {
    expect(
      arialText({
        toUnicode: [
          [3, "0020"],
          [36, "0020"],
        ],
        cids: [3, 36],
      }),
    ).toBe("  ");
  });

  it("keeps the destinations of a font whose /BaseFont names no core face", () => {
    expect(
      arialText({
        toUnicode: [
          [36, "0041"],
          [37, "0041"],
        ],
        cids: [36, 37],
        baseFont: "ABCDEF+SomeOtherFace",
      }),
    ).toBe("AA");
  });

  it("reads a Cambria Math glyph mapped to the letter of the glyph beside it as the face draws it", () => {
    const text = pageText(
      compositeFontProgramPdf({
        baseFont: "ABCDEF+CambriaMath",
        program: program("ABCDEF+CambriaMath", CAMBRIA_MATH_ADVANCES),
        cids: [1844, 1857],
        toUnicode: bfchar([
          [1844, ITALIC_R],
          [1857, ITALIC_R],
        ]),
      }),
    );
    expect(text).toBe("\u{1D445}\u{1D452}");
  });

  it("reads a Cambria Math script-size variant as the letter the face substitutes it for", () => {
    const text = pageText(
      compositeFontProgramPdf({
        baseFont: "ABCDEF+CambriaMath",
        program: program("ABCDEF+CambriaMath", CAMBRIA_MATH_ADVANCES),
        cids: [3032, 1874],
        toUnicode: bfchar([
          [1874, ITALIC_V],
          [3032, ITALIC_V],
        ]),
      }),
    );
    expect(text).toBe("\u{1D452}\u{1D463}");
  });
});
