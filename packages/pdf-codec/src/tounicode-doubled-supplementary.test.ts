import { describe, expect, it } from "vitest";
import type { PdfDiagnosticSink } from "./diagnostics";
import { parseToUnicodeCMap } from "./cmap";
import { FixtureBuilder, enc } from "./test-support/pdf";
import { pageText } from "./test-support/page-text";

const NO_DIAGNOSTICS: PdfDiagnosticSink = () => undefined;

// Mathematical italic capital E, R and small d (U+1D438, U+1D445, U+1D451), each written as its UTF-16BE surrogate pair.
const ITALIC_E = "D835DC38";
const ITALIC_R = "D835DC45";
const ITALIC_D = "D835DC51";

function cmapOf(body: string): ReturnType<typeof parseToUnicodeCMap> {
  return parseToUnicodeCMap(enc(body), NO_DIAGNOSTICS);
}

/**
 * A one-page PDF showing `shown` (hex two-byte codes) in a Type0 /Identity-H font whose /ToUnicode CMap is `cmapBody`.
 * @param cmapBody - The CMap's bfchar and bfrange sections.
 * @param shown - The codes the page shows, as one hex string.
 * @returns The PDF's bytes.
 */
function compositeFontPdf(
  cmapBody: string,
  shown: string,
): Uint8Array<ArrayBuffer> {
  const b = new FixtureBuilder().header();
  b.object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  b.object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  b.object(
    3,
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 100] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
  );
  b.object(
    4,
    "<< /Type /Font /Subtype /Type0 /BaseFont /ABCDEF+MathFace /Encoding /Identity-H /DescendantFonts [7 0 R] /ToUnicode 6 0 R >>",
  );
  b.stream(5, "<< >>", enc(`BT /F1 12 Tf 10 50 Td <${shown}> Tj ET`));
  b.stream(
    6,
    "<< >>",
    enc(
      `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${cmapBody}\nendcmap\nend end`,
    ),
  );
  b.object(
    7,
    "<< /Type /Font /Subtype /CIDFontType2 /BaseFont /ABCDEF+MathFace /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 600 >>",
  );
  b.classicXrefAndTrailer(7, "/Root 1 0 R");
  return b.bytes();
}

describe("a /ToUnicode CMap that writes every supplementary-plane destination twice", () => {
  const doubled = `3 beginbfchar\n<0001> <${ITALIC_E}${ITALIC_E}>\n<0002> <${ITALIC_R}${ITALIC_R}>\n<0003> <0064>\nendbfchar`;

  it("reads each such destination as the one character its glyph draws", () => {
    const cmap = cmapOf(doubled);
    expect(cmap.lookup(1)).toBe("\u{1D438}");
    expect(cmap.lookup(2)).toBe("\u{1D445}");
    expect(cmap.lookup(3)).toBe("d");
  });

  it("reads a glyph drawn once as one letter and a letter drawn twice as two", () => {
    // R subscript d, then E twice: two codes, two glyphs, two letters.
    expect(pageText(compositeFontPdf(doubled, "0002000300010001"))).toBe(
      "\u{1D445}d\u{1D438}\u{1D438}",
    );
  });

  it("reads a doubled destination in a bfrange's single destination and in its array the same way", () => {
    const cmap = cmapOf(
      `1 beginbfrange\n<0010> <0010> <${ITALIC_D}${ITALIC_D}>\nendbfrange\n1 beginbfrange\n<0020> <0021> [<${ITALIC_E}${ITALIC_E}> <${ITALIC_R}${ITALIC_R}>]\nendbfrange`,
    );
    expect(cmap.lookup(0x10)).toBe("\u{1D451}");
    expect(cmap.lookup(0x20)).toBe("\u{1D438}");
    expect(cmap.lookup(0x21)).toBe("\u{1D445}");
  });

  it("keeps a repeated supplementary destination when the same CMap also writes one supplementary character once", () => {
    // The producer's shape is every supplementary destination doubled; a CMap that also writes one singly does not have it, so a repeated pair there may be a genuine two-character glyph and is read as written.
    const cmap = cmapOf(
      `2 beginbfchar\n<0001> <${ITALIC_E}${ITALIC_E}>\n<0002> <${ITALIC_R}>\nendbfchar`,
    );
    expect(cmap.lookup(1)).toBe("\u{1D438}\u{1D438}");
    expect(cmap.lookup(2)).toBe("\u{1D445}");
  });

  it("keeps a destination of two different supplementary characters as written", () => {
    const cmap = cmapOf(
      `2 beginbfchar\n<0001> <${ITALIC_E}${ITALIC_E}>\n<0002> <${ITALIC_E}${ITALIC_R}>\nendbfchar`,
    );
    expect(cmap.lookup(1)).toBe("\u{1D438}\u{1D438}");
    expect(cmap.lookup(2)).toBe("\u{1D438}\u{1D445}");
  });

  it("never collapses a repeated Basic Multilingual Plane destination, which a ligature glyph legitimately has", () => {
    const cmap = cmapOf(
      `2 beginbfchar\n<0001> <${ITALIC_E}${ITALIC_E}>\n<0002> <00660066>\nendbfchar`,
    );
    expect(cmap.lookup(1)).toBe("\u{1D438}");
    expect(cmap.lookup(2)).toBe("ff");
  });

  it.each([
    ["a pair written three times", `${ITALIC_E}${ITALIC_E}${ITALIC_E}`],
    ["a reversed pair", "DC38D835DC38D835"],
    [
      "a high surrogate before a character that is not a low one",
      "D835E000D835E000",
    ],
    ["a character below the surrogates before a low one", "D7FFDC38D7FFDC38"],
    ["a different high surrogate the second time", "D835DC38D836DC38"],
    ["a lone low surrogate", "DFFF"],
    ["an odd trailing byte that would start a surrogate", "0041D8"],
  ])(
    "reads a CMap holding %s as written, its doubled destinations included",
    (_shape, destination) => {
      const cmap = cmapOf(
        `2 beginbfchar\n<0001> <${ITALIC_E}${ITALIC_E}>\n<0002> <${destination}>\nendbfchar`,
      );
      expect(cmap.lookup(1)).toBe(
        destination === "0041D8" ? "\u{1D438}" : "\u{1D438}\u{1D438}",
      );
    },
  );

  it("reads characters either side of the surrogates as ordinary, and the first and last pair as doubled", () => {
    const cmap = cmapOf(
      `4 beginbfchar\n<0001> <D800DC00D800DC00>\n<0002> <DBFFDFFFDBFFDFFF>\n<0003> <D7FFD7FF>\n<0004> <E000E000006600660069>\nendbfchar`,
    );
    expect(cmap.lookup(1)).toBe("\u{10000}");
    expect(cmap.lookup(2)).toBe("\u{10FFFF}");
    expect(cmap.lookup(3)).toBe("퟿퟿");
    expect(cmap.lookup(4)).toBe("ffi");
  });

  it("keeps a CMap with no supplementary destination exactly as written", () => {
    const cmap = cmapOf(`1 beginbfchar\n<0001> <00660066>\nendbfchar`);
    expect(cmap.lookup(1)).toBe("ff");
  });
});
