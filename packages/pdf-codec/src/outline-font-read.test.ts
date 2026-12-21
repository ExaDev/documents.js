import { describe, expect, it } from "vitest";
import { createFontResolver } from "./font-read";
import type { PdfObjectResolver } from "./interpret-types";
import type { PdfDict, PdfObject } from "./objects";
import {
  asDict,
  pdfArray,
  pdfDict,
  pdfName,
  pdfNum,
  pdfRef,
  pdfStream,
} from "./objects";
import { outlineSignatureOfContours } from "./test-support/outline-glyph";
import { unbudgetedResolver } from "./test-support/resolver";
import { buildCmapTable, buildSfnt } from "./test-support/sfnt";
import { buildHeadTable, buildMaxpTable } from "./test-support/sfnt-tables";
import type { TestContour } from "./test-support/glyf-table";
import { buildGlyfTables } from "./test-support/glyf-table";

const SQUARE: readonly TestContour[] = [
  [
    [0, 0],
    [0, 500],
    [500, 500],
    [500, 0],
  ],
];
const TRIANGLE: readonly TestContour[] = [
  [
    [0, 0],
    [250, 500],
    [500, 0],
  ],
];

// A TrueType subset of two glyphs, a square at code 0x01 and a triangle at code 0x02, as a producer that keeps no glyph names and numbers its codes itself writes one.
function subset(): Uint8Array<ArrayBuffer> {
  const { glyf, loca } = buildGlyfTables([undefined, SQUARE, TRIANGLE]);
  return buildSfnt(
    new Map([
      ["head", buildHeadTable(1000)],
      ["maxp", buildMaxpTable(3)],
      ["glyf", glyf],
      ["loca", loca],
      [
        "cmap",
        buildCmapTable([
          {
            platformId: 1,
            encodingId: 0,
            format: 0,
            mappings: new Map([
              [0x01, 1],
              [0x02, 2],
            ]),
          },
        ]),
      ],
    ]),
  );
}

// A /ToUnicode CMap sending code 0x01 and 0x02 to the private-use code points a producer that renames a symbol font keeps, and code 0x03 to a letter.
const TO_UNICODE: PdfObject = pdfStream(
  pdfDict({}),
  new TextEncoder().encode(
    "beginbfchar\n<01> <F0B7>\n<02> <F06E>\n<03> <0041>\nendbfchar",
  ),
);

function makeResolver(objects: Map<number, PdfObject>): PdfObjectResolver {
  const resolve = (obj: PdfObject | undefined): PdfObject | undefined =>
    obj?.kind === "ref" ? objects.get(obj.num) : obj;
  const resolveDict = (obj: PdfObject | undefined): PdfDict | undefined =>
    asDict(resolve(obj));
  return unbudgetedResolver({ resolve, resolveDict });
}

function decode(
  baseFont: string,
  characters: ReadonlyMap<string, ReadonlyMap<string, string>>,
  codes: readonly number[],
): string | undefined {
  const objects = new Map<number, PdfObject>([
    [8, TO_UNICODE],
    [
      9,
      pdfDict({
        Type: pdfName("FontDescriptor"),
        FontName: pdfName(baseFont),
        Flags: pdfNum(4),
        FontFile2: pdfRef(10, 0),
      }),
    ],
    [10, pdfStream(pdfDict({}), subset())],
  ]);
  const fontDict = pdfDict({
    Type: pdfName("Font"),
    Subtype: pdfName("TrueType"),
    BaseFont: pdfName(baseFont),
    FirstChar: pdfNum(1),
    LastChar: pdfNum(3),
    Widths: pdfArray([pdfNum(500), pdfNum(500), pdfNum(500)]),
    FontDescriptor: pdfRef(9, 0),
    ToUnicode: pdfRef(8, 0),
  });
  const { resolve } = createFontResolver({
    resolver: makeResolver(objects),
    sink: () => undefined,
    outlineCharacters: characters,
  });
  return resolve(
    "F1",
    pdfDict({ Font: pdfDict({ F1: fontDict }) }),
  )?.decodeToUnicode(new Uint8Array(codes));
}

const CHARACTERS: ReadonlyMap<string, ReadonlyMap<string, string>> = new Map([
  [
    "OpenSymbol",
    new Map([
      [outlineSignatureOfContours(SQUARE), "\u25a0"],
      [outlineSignatureOfContours(TRIANGLE), "\u25b2"],
    ]),
  ],
]);

describe("a font whose glyphs are read by their outlines", () => {
  it("reads a code whose /ToUnicode is a private-use code point as what its glyph draws", () => {
    expect(decode("ABCDEF+OpenSymbol", CHARACTERS, [0x01, 0x02])).toBe(
      "\u25a0\u25b2",
    );
  });

  it("keeps a /ToUnicode that is not a private-use code point", () => {
    expect(decode("ABCDEF+OpenSymbol", CHARACTERS, [0x03])).toBe("A");
  });

  it("keeps the private-use code point where the glyph's outline is not known", () => {
    expect(
      decode("ABCDEF+OpenSymbol", new Map([["OpenSymbol", new Map()]]), [0x01]),
    ).toBe("\uf0b7");
  });

  it("reads no font of another family by its outlines", () => {
    expect(decode("ABCDEF+Calibri", CHARACTERS, [0x01])).toBe("\uf0b7");
  });

  it("tells the characters of a shared outline apart by the symbol font code the /ToUnicode kept", () => {
    const shared: ReadonlyMap<string, ReadonlyMap<string, string>> = new Map([
      [
        "OpenSymbol",
        new Map([
          [`${outlineSignatureOfContours(SQUARE)}:b7`, "\u2022"],
          [`${outlineSignatureOfContours(TRIANGLE)}:6e`, "\u25b2"],
        ]),
      ],
    ]);
    expect(decode("ABCDEF+OpenSymbol", shared, [0x01, 0x02])).toBe(
      "\u2022\u25b2",
    );
  });

  it("keeps the private-use code point where no entry of a shared outline is for the code the /ToUnicode kept", () => {
    const shared: ReadonlyMap<string, ReadonlyMap<string, string>> = new Map([
      [
        "OpenSymbol",
        new Map([[`${outlineSignatureOfContours(TRIANGLE)}:41`, "\u25b2"]]),
      ],
    ]);
    expect(decode("ABCDEF+OpenSymbol", shared, [0x02])).toBe("\uf06e");
  });
});
