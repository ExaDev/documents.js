import { describe, expect, it } from "vitest";
import { OPEN_SYMBOL_OUTLINE_CHARACTERS } from "./glyph-data/open-symbol-outline-characters";
import {
  lazyOutlineReader,
  outlineCharacterOf,
  outlineSignaturesOfProgram,
} from "./outline-text";
import { buildCmapTable, buildSfnt } from "./test-support/sfnt";
import { buildHeadTable, buildMaxpTable } from "./test-support/sfnt-tables";
import { outlineSignatureOfContours } from "./test-support/outline-glyph";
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
const BULLET: readonly TestContour[] = [
  [
    [100, 100],
    [100, 400],
    [400, 400],
    [400, 100],
  ],
  [
    [200, 200],
    [300, 200],
    [300, 300],
    [200, 300],
  ],
];

// A program of glyphs 0 (.notdef, empty), 1 (square), 2 (triangle) and 3 (a hollow square), with a Macintosh Roman cmap sending code 0x01 to glyph 2, 0x02 to glyph 1 and 0x03 to glyph 3.
function program(
  options: { readonly windowsSymbol?: boolean } = {},
): Uint8Array<ArrayBuffer> {
  const { glyf, loca } = buildGlyfTables([undefined, SQUARE, TRIANGLE, BULLET]);
  const mappings = new Map([
    [0x01, 2],
    [0x02, 1],
    [0x03, 3],
  ]);
  const windowsMappings = new Map(
    [...mappings].map(([code, glyph]) => [0xf000 + code, glyph] as const),
  );
  return buildSfnt(
    new Map([
      ["head", buildHeadTable(1000)],
      ["maxp", buildMaxpTable(4)],
      ["glyf", glyf],
      ["loca", loca],
      [
        "cmap",
        buildCmapTable(
          options.windowsSymbol === true
            ? [
                {
                  platformId: 3,
                  encodingId: 0,
                  format: 4,
                  mappings: windowsMappings,
                },
              ]
            : [{ platformId: 1, encodingId: 0, format: 0, mappings }],
        ),
      ],
    ]),
  );
}

describe("outlineSignature", () => {
  it("is sixteen hexadecimal digits, the same for the same outline and different for another", () => {
    expect(outlineSignatureOfContours(SQUARE)).toMatch(/^[0-9a-f]{16}$/u);
    expect(outlineSignatureOfContours(SQUARE)).toBe(
      outlineSignatureOfContours(SQUARE),
    );
    expect(outlineSignatureOfContours(SQUARE)).not.toBe(
      outlineSignatureOfContours(TRIANGLE),
    );
  });

  it("tells a contour's points from the same points split into two contours", () => {
    const [first] = BULLET;
    expect(first).toBeDefined();
    expect(outlineSignatureOfContours(BULLET)).not.toBe(
      outlineSignatureOfContours(first === undefined ? [] : [first]),
    );
  });
});

describe("outlineSignaturesOfProgram", () => {
  it("reads each code as the signature of its glyph's outline", () => {
    expect(outlineSignaturesOfProgram(program())).toEqual(
      new Map([
        [0x01, outlineSignatureOfContours(TRIANGLE)],
        [0x02, outlineSignatureOfContours(SQUARE)],
        [0x03, outlineSignatureOfContours(BULLET)],
      ]),
    );
  });

  it("reads a Windows symbol cmap through its code plus 0xF000", () => {
    expect(
      outlineSignaturesOfProgram(program({ windowsSymbol: true })),
    ).toEqual(
      new Map([
        [0x01, outlineSignatureOfContours(TRIANGLE)],
        [0x02, outlineSignatureOfContours(SQUARE)],
        [0x03, outlineSignatureOfContours(BULLET)],
      ]),
    );
  });

  it("reads nothing from bytes that are not a font", () => {
    expect(
      outlineSignaturesOfProgram(new Uint8Array([1, 2, 3, 4])),
    ).toBeUndefined();
  });
});

describe("outlineCharacterOf", () => {
  const square = outlineSignatureOfContours(SQUARE);
  const characters = new Map([
    [square, "\u25a0"],
    ["shared:6c", "\u26ab"],
    ["shared:97", "\u2981"],
  ]);

  it("reads a signature by its own entry", () => {
    expect(outlineCharacterOf(characters, square, "\uf06c")).toBe("\u25a0");
  });

  it("tells the characters of a shared signature apart by the symbol font code the CMap kept", () => {
    expect(outlineCharacterOf(characters, "shared", "\uf06c")).toBe("\u26ab");
    expect(outlineCharacterOf(characters, "shared", "\uf097")).toBe("\u2981");
  });

  it("leaves a shared signature unread when the CMap kept no code that tells them apart", () => {
    expect(outlineCharacterOf(characters, "shared", "\uf041")).toBeUndefined();
    expect(outlineCharacterOf(characters, "shared", "\ue437")).toBeUndefined();
    expect(
      outlineCharacterOf(characters, "shared", "\uf06c\uf06c"),
    ).toBeUndefined();
  });
});

describe("OPEN_SYMBOL_OUTLINE_CHARACTERS", () => {
  it("holds exactly one character for each entry", () => {
    const wrong = [...OPEN_SYMBOL_OUTLINE_CHARACTERS].filter(
      ([, character]) => [...character].length !== 1,
    );
    expect(wrong).toEqual([]);
  });
});

describe("lazyOutlineReader", () => {
  const characters = new Map([[outlineSignatureOfContours(SQUARE), "\u25a0"]]);

  it("never reads the program of a face that is not read by outline", () => {
    let reads = 0;
    const read = lazyOutlineReader(undefined, () => {
      reads++;
      return program();
    });
    expect(read(0x02, "\uf06c")).toBeUndefined();
    expect(reads).toBe(0);
  });

  it("reads the program once however often a code is asked for", () => {
    let reads = 0;
    const read = lazyOutlineReader(characters, () => {
      reads++;
      return program();
    });
    expect(read(0x02, "\uf06c")).toBe("\u25a0");
    expect(read(0x01, "\uf06c")).toBeUndefined();
    expect(read(0x02, "\uf06c")).toBe("\u25a0");
    expect(reads).toBe(1);
  });

  it("reads nothing from a font that has no program", () => {
    expect(
      lazyOutlineReader(characters, () => undefined)(0x02, "\uf06c"),
    ).toBeUndefined();
  });
});
