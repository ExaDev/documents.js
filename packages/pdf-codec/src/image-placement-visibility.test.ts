import { describe, expect, it } from "vitest";
import type { LayoutImage } from "./layout";
import { readPdf } from "./read";
import { listPdfImages } from "./read-images";
import {
  CONTENT_OBJ,
  enc,
  EMPTY_DICT,
  FixtureBuilder,
  PDF_1_4,
} from "./test-support/pdf";

const IMAGE_OBJ = CONTENT_OBJ + 1;

// A page of 200 by 100 points drawing one 1 by 1 grey image through `matrix`.
function imagePagePdf(matrix: string, rotate: number): Uint8Array<ArrayBuffer> {
  const b = new FixtureBuilder().header(PDF_1_4);
  b.object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  b.object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  b.object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 100] /Rotate ${String(rotate)} /Resources << /XObject << /Im ${String(IMAGE_OBJ)} 0 R >> >> /Contents ${String(CONTENT_OBJ)} 0 R >>`,
  );
  b.object(4, "<< >>");
  b.stream(CONTENT_OBJ, EMPTY_DICT, enc(`q ${matrix} cm /Im Do Q`));
  b.stream(
    IMAGE_OBJ,
    "<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8 >>",
    new Uint8Array([128]),
  );
  b.classicXrefAndTrailer(IMAGE_OBJ, "/Root 1 0 R");
  return b.bytes();
}

function pageImages(bytes: Uint8Array<ArrayBuffer>): LayoutImage[] {
  return (readPdf(bytes).pages[0]?.items ?? []).filter(
    (item): item is LayoutImage => item.kind === "image",
  );
}

// The page's footprint of an image item: the hull of its frame turned about its anchor.
function hull(item: Readonly<LayoutImage>): number[] {
  const radians = ((item.rotationDeg ?? 0) * Math.PI) / 180;
  const corners = [
    [0, 0],
    [item.widthPt, 0],
    [0, item.heightPt],
    [item.widthPt, item.heightPt],
  ].map(([x = 0, y = 0]) => [
    item.xPt + x * Math.cos(radians) - y * Math.sin(radians),
    item.yPt + x * Math.sin(radians) + y * Math.cos(radians),
  ]);
  const bound = (pick: typeof Math.min, axis: 0 | 1): number =>
    Math.round(
      corners.map((corner) => corner[axis] ?? 0).reduce((a, b) => pick(a, b)),
    ) + 0;
  return [
    bound(Math.min, 0),
    bound(Math.min, 1),
    bound(Math.max, 0),
    bound(Math.max, 1),
  ];
}

// A scanner's page image, a little larger than the 200 by 100 media box on every side.
const OVERSCAN = "202 0 0 102 -1 -1";
const DISPLAYED_HULL = new Map([
  [0, [-1, -1, 201, 101]],
  [90, [-1, -1, 101, 201]],
  [180, [-1, -1, 201, 101]],
  [270, [-1, -1, 101, 201]],
]);

describe("an image overhanging its page", () => {
  it.each([0, 90, 180, 270])(
    "is read and listed where it shows at /Rotate %i",
    (rotate) => {
      const bytes = imagePagePdf(OVERSCAN, rotate);
      expect(pageImages(bytes).map(hull)).toEqual([DISPLAYED_HULL.get(rotate)]);
      expect(listPdfImages(bytes)).toHaveLength(1);
    },
  );

  it.each([
    ["mirrored top to bottom", "202 0 0 -102 -1 101"],
    ["mirrored left to right", "-202 0 0 102 201 -1"],
    ["turned a quarter by its own matrix", "0 102 -202 0 201 -1"],
    ["turned a half by its own matrix", "-202 0 0 -102 201 101"],
  ])("is read where it shows when %s", (_, matrix) => {
    const bytes = imagePagePdf(matrix, 0);
    expect(pageImages(bytes).map(hull)).toEqual([[-1, -1, 201, 101]]);
    expect(listPdfImages(bytes)).toHaveLength(1);
  });
});

describe("an image wholly off its page", () => {
  it.each([0, 90, 180, 270])("is left out at /Rotate %i", (rotate) => {
    const bytes = imagePagePdf("50 0 0 50 300 0", rotate);
    expect(pageImages(bytes)).toEqual([]);
    expect(listPdfImages(bytes)).toEqual([]);
  });
});
