import { describe, expect, it } from "vitest";
import { createFontResolver } from "./font-read";
import type { PdfDict } from "./objects";
import { asDict, pdfArray, pdfDict, pdfName, pdfNum } from "./objects";
import { unbudgetedResolver } from "./test-support/resolver";

// "Hello World" as Arial numbers it, with the face's own widths in thousandths of an em.
const ARIAL_GLYPHS = [
  { id: 3, width: 278 },
  { id: 43, width: 722 },
  { id: 58, width: 944 },
  { id: 71, width: 556 },
  { id: 72, width: 556 },
  { id: 79, width: 222 },
  { id: 82, width: 556 },
  { id: 85, width: 333 },
] as const;
const HELLO_WORLD = [43, 72, 79, 79, 82, 3, 58, 82, 85, 79, 71];

interface Glyph {
  readonly id: number;
  readonly width: number;
}

function decode(options: {
  readonly baseFont?: string;
  readonly subtype?: string;
  readonly encoding?: string;
  readonly glyphs?: readonly Glyph[];
  readonly codes?: readonly number[];
}): string | undefined {
  const baseFont = options.baseFont ?? "ABCDEF+Arial";
  const encoding = options.encoding ?? "Identity-H";
  const descendant = pdfDict({
    Subtype: pdfName(options.subtype ?? "CIDFontType0"),
    BaseFont: pdfName(baseFont),
    W: pdfArray(
      (options.glyphs ?? ARIAL_GLYPHS).flatMap(({ id, width }) => [
        pdfNum(id),
        pdfArray([pdfNum(width)]),
      ]),
    ),
  });
  const fontDict: PdfDict = pdfDict({
    Subtype: pdfName("Type0"),
    BaseFont: pdfName(`${baseFont}-${encoding}`),
    Encoding: pdfName(encoding),
    DescendantFonts: pdfArray([descendant]),
  });
  const { resolve } = createFontResolver({
    resolver: unbudgetedResolver({
      resolve: (object) => object,
      resolveDict: (object) => asDict(object),
    }),
    sink: () => undefined,
  });
  const codes = (options.codes ?? HELLO_WORLD).flatMap((code) => [0, code]);
  return resolve(
    "F1",
    pdfDict({ Font: pdfDict({ F1: fontDict }) }),
  )?.decodeToUnicode(new Uint8Array(codes));
}

const UNREADABLE = "�".repeat(HELLO_WORLD.length);

describe("createFontResolver: a composite font that keeps a core face's glyph ids and carries nothing else", () => {
  it.each(["CIDFontType0", "CIDFontType2"])(
    "reads a %s through the face its widths agree with",
    (subtype) => {
      expect(decode({ subtype })).toBe("Hello World");
    },
  );

  it("leaves a subset that renumbered the face's glyphs unread", () => {
    const renumbered = ARIAL_GLYPHS.map(({ width }, index) => ({
      id: index + 1,
      width,
    }));
    expect(
      decode({ glyphs: renumbered, codes: renumbered.map(({ id }) => id) }),
    ).toBe("�".repeat(renumbered.length));
  });

  it("leaves a font showing too few widths to tell unread", () => {
    expect(decode({ glyphs: ARIAL_GLYPHS.slice(0, 4), codes: [43] })).toBe("�");
  });

  it("leaves a face it carries no order for unread", () => {
    expect(decode({ baseFont: "ABCDEF+Frutiger" })).toBe(UNREADABLE);
  });

  it("leaves a font whose codes are not its CIDs unread", () => {
    expect(decode({ encoding: "90ms-RKSJ-H" })).toBe(UNREADABLE);
  });
});
