import { describe, expect, it } from "vitest";
import { lazyOutlineTexts, outlineTextsOfProgram } from "./outline-text";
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

describe("outlineTextsOfProgram", () => {
  const characters = new Map([
    [outlineSignatureOfContours(SQUARE), "\u25a0"],
    [outlineSignatureOfContours(TRIANGLE), "\u25b2"],
  ]);

  it("reads each code as the character its glyph's outline is known to draw", () => {
    expect(outlineTextsOfProgram(program(), characters)).toEqual(
      new Map([
        [0x01, "\u25b2"],
        [0x02, "\u25a0"],
      ]),
    );
  });

  it("reads a Windows symbol cmap through its code plus 0xF000", () => {
    expect(
      outlineTextsOfProgram(program({ windowsSymbol: true }), characters),
    ).toEqual(
      new Map([
        [0x01, "\u25b2"],
        [0x02, "\u25a0"],
      ]),
    );
  });

  it("leaves out a glyph whose outline is not known", () => {
    expect(outlineTextsOfProgram(program(), new Map())).toEqual(new Map());
  });

  it("reads nothing from bytes that are not a font", () => {
    expect(
      outlineTextsOfProgram(new Uint8Array([1, 2, 3, 4]), characters),
    ).toBeUndefined();
  });
});

describe("lazyOutlineTexts", () => {
  const characters = new Map([[outlineSignatureOfContours(SQUARE), "\u25a0"]]);

  it("never reads the program of a face that is not read by outline", () => {
    let reads = 0;
    const texts = lazyOutlineTexts(undefined, () => {
      reads++;
      return program();
    });
    expect(texts()).toBeUndefined();
    expect(reads).toBe(0);
  });

  it("reads the program once however often the texts are asked for", () => {
    let reads = 0;
    const texts = lazyOutlineTexts(characters, () => {
      reads++;
      return program();
    });
    expect(texts()).toEqual(new Map([[0x02, "\u25a0"]]));
    expect(texts()).toBe(texts());
    expect(reads).toBe(1);
  });

  it("reads nothing from a font that has no program", () => {
    expect(lazyOutlineTexts(characters, () => undefined)()).toBeUndefined();
  });
});
