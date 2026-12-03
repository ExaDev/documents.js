import { describe, expect, it } from "vitest";
import type { PdfDiagnostic } from "./diagnostics";
import { readPdf } from "./read";
import { compositeFontProgramPdf } from "./test-support/pdf-font-programs";
import { buildSfnt } from "./test-support/sfnt";
import {
  buildHeadTable,
  buildHheaTable,
  buildHmtxTable,
  buildMaxpTable,
  buildNameTable,
} from "./test-support/sfnt-tables";

// A composite font whose /ToUnicode maps glyphs to U+FFFD, the replacement character, read against a program numbered like Cambria Math with no 'cmap', 'post' or 'MATH' table of its own. The glyph ids and advance widths are the face's own, on its 2048-unit grid: glyph 1844 is the mathematical italic 𝑅 (U+1D445); 4672 and 4676 are size variants its 'MATH' table lists for the parenthesis and the left brace, 4677 one for the right brace; 4616 is the bottom part of the assembly it builds a tall radical sign from; 4591 is the extender of the assemblies of both the upwards and the downwards arrow.

const UNITS_PER_EM = 2048;

const CAMBRIA_MATH_ADVANCES: ReadonlyMap<number, number> = new Map([
  [1844, 1305],
  [4591, 959],
  [4616, 1317],
  [4672, 1004],
  [4676, 868],
  [4677, 868],
]);

const REPLACEMENT = "FFFD";

/**
 * A TrueType program that keeps Cambria Math's glyph numbering and carries only 'head', 'hhea', 'hmtx', 'maxp' and 'name', as a subsetter that drops 'cmap', 'post' and 'MATH' leaves it. A glyph not listed takes advance 0.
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
          {
            platformId: 3,
            encodingId: 1,
            nameId: 6,
            text: postScriptName,
          },
        ]),
      ],
    ]),
  );
}

function read(options: {
  readonly cids: readonly number[];
  readonly toUnicode: readonly (readonly [number, string])[];
  readonly advances?: ReadonlyMap<number, number>;
  readonly baseFont?: string;
}): { readonly text: string; readonly diagnostics: readonly PdfDiagnostic[] } {
  const lines = options.toUnicode.map(
    ([code, destination]) =>
      `<${code.toString(16).padStart(4, "0")}> <${destination}>`,
  );
  const diagnostics: PdfDiagnostic[] = [];
  const document = readPdf(
    compositeFontProgramPdf({
      baseFont: options.baseFont ?? "ABCDEF+CambriaMath",
      program: program(
        options.baseFont ?? "ABCDEF+CambriaMath",
        new Map([...CAMBRIA_MATH_ADVANCES, ...(options.advances ?? [])]),
      ),
      cids: options.cids,
      toUnicode: `${String(lines.length)} beginbfchar ${lines.join(" ")} endbfchar`,
    }),
    {
      sink: (diagnostic) => {
        diagnostics.push(diagnostic);
      },
    },
  );
  const text =
    document.pages[0]?.items
      .flatMap((item) => (item.kind === "text" ? [item.text] : []))
      .join("") ?? "";
  return { text, diagnostics };
}

const unmapped = (diagnostics: readonly PdfDiagnostic[]): boolean =>
  diagnostics.some((d) => d.code === "text/unmapped-encoding");

describe("a /ToUnicode destination of U+FFFD in a font whose program has a known glyph order", () => {
  it("reads a size variant of a delimiter as the delimiter the face's MATH table stretches", () => {
    const { text, diagnostics } = read({
      cids: [4676, 4672, 1844, 4677],
      toUnicode: [
        [4672, REPLACEMENT],
        [4676, REPLACEMENT],
        [4677, REPLACEMENT],
        [1844, "D835DC45"],
      ],
    });
    expect(text).toBe("{(\u{1D445}}");
    expect(unmapped(diagnostics)).toBe(false);
  });

  it("reads an assembly part as the character of the one glyph the face assembles from it", () => {
    expect(read({ cids: [4616], toUnicode: [[4616, REPLACEMENT]] }).text).toBe(
      "√",
    );
  });

  it("leaves a part the face shares between assemblies of different characters unread, and reports it", () => {
    const { text, diagnostics } = read({
      cids: [4591],
      toUnicode: [[4591, REPLACEMENT]],
    });
    expect(text).toBe("�");
    expect(unmapped(diagnostics)).toBe(true);
  });

  it("leaves a glyph whose width is not the face's unread, and reports it", () => {
    const { text, diagnostics } = read({
      cids: [4676],
      toUnicode: [[4676, REPLACEMENT]],
      advances: new Map([[4676, 900]]),
    });
    expect(text).toBe("�");
    expect(unmapped(diagnostics)).toBe(true);
  });

  it("leaves the replacement character of a font whose /BaseFont and program name no core face", () => {
    expect(
      read({
        cids: [4676],
        toUnicode: [[4676, REPLACEMENT]],
        baseFont: "ABCDEF+SomeOtherFace",
      }).text,
    ).toBe("�");
  });

  it("keeps a destination that is not the replacement character, even where the face draws something else", () => {
    expect(read({ cids: [4676], toUnicode: [[4676, "0028"]] }).text).toBe("(");
  });
});
