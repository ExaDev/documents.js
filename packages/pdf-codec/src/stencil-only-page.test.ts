import { base64ToBytes, decodePng } from "byte-codec";
import { describe, expect, it } from "vitest";
import type { LayoutImage } from "./layout";
import { readPdf } from "./read";
import {
  CONTENT_OBJ,
  enc,
  EMPTY_DICT,
  FixtureBuilder,
  PDF_1_4,
} from "./test-support/pdf";

const MASK_OBJ = CONTENT_OBJ + 1;

// A one-page PDF whose /Mask is an 8 by 1 stencil painting its left half (sample 0 paints under the default /Decode).
function pagePdf(content: string, decode = ""): Uint8Array<ArrayBuffer> {
  const b = new FixtureBuilder().header(PDF_1_4);
  b.object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  b.object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  b.object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 100] /Resources << /Font << /F1 4 0 R >> /XObject << /Mask ${String(MASK_OBJ)} 0 R >> >> /Contents ${String(CONTENT_OBJ)} 0 R >>`,
  );
  b.object(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  b.stream(CONTENT_OBJ, EMPTY_DICT, enc(content));
  b.stream(
    MASK_OBJ,
    `<< /Type /XObject /Subtype /Image /Width 8 /Height 1 /ImageMask true /BitsPerComponent 1 ${decode} >>`,
    new Uint8Array([0x0f]),
  );
  b.classicXrefAndTrailer(MASK_OBJ, "/Root 1 0 R");
  return b.bytes();
}

const DRAW_MASK = "q 1 0 0 rg 200 0 0 100 0 0 cm /Mask Do Q";

// Each pixel of the page's only image as [r, g, b, alpha].
function paintedPixels(bytes: Uint8Array<ArrayBuffer>): number[][] {
  const document = readPdf(bytes);
  const [image] = (document.pages[0]?.items ?? []).filter(
    (item): item is LayoutImage => item.kind === "image",
  );
  const asset = document.images[image?.imageId ?? ""];
  if (asset === undefined) {
    return [];
  }
  const png = decodePng(base64ToBytes(asset.base64));
  return Array.from({ length: png.width }, (_, x) => [
    ...png.data.slice(x * png.channels, (x + 1) * png.channels),
    png.alpha?.[x] ?? 255,
  ]);
}

const PAINTED = [255, 0, 0, 255];
const CLEAR = [255, 0, 0, 0];

describe("a page painted only by stencils", () => {
  it("reports each stencil, painted in the fill colour where the mask paints", () => {
    expect(paintedPixels(pagePdf(DRAW_MASK))).toEqual([
      ...Array.from({ length: 4 }, () => PAINTED),
      ...Array.from({ length: 4 }, () => CLEAR),
    ]);
  });

  it("paints the other samples under /Decode [1 0]", () => {
    expect(paintedPixels(pagePdf(DRAW_MASK, "/Decode [1 0]"))).toEqual([
      ...Array.from({ length: 4 }, () => CLEAR),
      ...Array.from({ length: 4 }, () => PAINTED),
    ]);
  });

  it("reports an inline stencil too", () => {
    const inline = "q 200 0 0 100 0 0 cm BI /W 8 /H 1 /IM true ID \x0f EI Q";
    expect(paintedPixels(pagePdf(inline))).toHaveLength(8);
  });
});

describe("a stencil on a page with words of its own", () => {
  it("is left out", () => {
    const bytes = pagePdf(`${DRAW_MASK} BT /F1 12 Tf 10 50 Td (Words) Tj ET`);
    expect(paintedPixels(bytes)).toEqual([]);
  });
});
