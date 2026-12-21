import { parseGlyf } from "../glyf";
import { decodeGlyphOutline } from "../glyf-contours";
import { outlineSignature } from "../outline-signature";
import { parseSfnt } from "../sfnt";
import type { TestContour } from "./glyf-table";
import { buildGlyfTables } from "./glyf-table";
import { buildSfnt } from "./sfnt";
import { buildHeadTable, buildMaxpTable } from "./sfnt-tables";

/**
 * The outline signature of a glyph drawn as `contours`, computed by building it into a one-glyph font and reading it back the way a PDF's embedded program is read.
 * @param contours - The glyph's contours.
 * @returns The signature `outlineSignature` gives its decoded outline.
 */
export function outlineSignatureOfContours(
  contours: readonly TestContour[],
): string {
  const { glyf, loca } = buildGlyfTables([contours]);
  const font = parseSfnt(
    buildSfnt(
      new Map([
        ["head", buildHeadTable(1000)],
        ["maxp", buildMaxpTable(1)],
        ["glyf", glyf],
        ["loca", loca],
      ]),
    ),
  );
  const table =
    font === undefined
      ? undefined
      : parseGlyf(font, { numGlyphs: 1, indexToLocFormat: 0 });
  const outline =
    table === undefined ? undefined : decodeGlyphOutline(table, 0);
  if (outline === undefined) {
    throw new Error("the test glyph did not decode");
  }
  return outlineSignature(outline);
}
