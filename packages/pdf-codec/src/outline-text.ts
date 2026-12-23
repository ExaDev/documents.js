import { readCmapSubtables } from "./cmap-table";
import { parseGlyf } from "./glyf";
import { decodeGlyphOutline } from "./glyf-contours";
import { BSSYMB10_OUTLINE_CHARACTERS } from "./glyph-data/bssymb10-outline-characters";
import { parseHead, parseMaxp } from "./font-tables";
import { OPEN_SYMBOL_OUTLINE_CHARACTERS } from "./glyph-data/open-symbol-outline-characters";
import { outlineSignature } from "./outline-signature";
import { parseSfnt } from "./sfnt";

const MACINTOSH_PLATFORM = 1;
const MACINTOSH_ROMAN_ENCODING = 0;
const WINDOWS_PLATFORM = 3;
const WINDOWS_SYMBOL_ENCODING = 0;
// A Windows symbol cmap holds a symbol font's 8-bit code plus 0xF000 (the OpenType recommendation for symbol fonts).
const WINDOWS_SYMBOL_BASE = 0xf000;
const MAX_CODE = 0xff;

// The glyph table of an embedded TrueType program with the program's own tables, or `undefined` where the program has no readable head, maxp or glyf table.
function outlineTables(program: Uint8Array<ArrayBuffer>):
  | {
      readonly font: NonNullable<ReturnType<typeof parseSfnt>>;
      readonly glyf: NonNullable<ReturnType<typeof parseGlyf>>;
    }
  | undefined {
  const font = parseSfnt(program);
  const head = font === undefined ? undefined : parseHead(font);
  const maxp = font === undefined ? undefined : parseMaxp(font);
  if (font === undefined || head === undefined || maxp === undefined) {
    return undefined;
  }
  const glyf = parseGlyf(font, {
    numGlyphs: maxp.numGlyphs,
    indexToLocFormat: head.indexToLocFormat,
  });
  return glyf === undefined ? undefined : { font, glyf };
}

/**
 * The outline signature of the glyph each 8-bit code of an embedded TrueType program draws, read from the glyph's outline instead of any name or CMap.
 *
 * A code is read through the program's Macintosh Roman cmap, else its Windows symbol cmap (the code plus 0xF000). A glyph with no outline and a code the program does not map are left out.
 * @param program - The embedded TrueType program, decoded.
 * @returns The signature of each code's glyph, or `undefined` where the program has no readable cmap, head, maxp or glyf table.
 */
export function outlineSignaturesOfProgram(
  program: Uint8Array<ArrayBuffer>,
): ReadonlyMap<number, string> | undefined {
  const tables = outlineTables(program);
  if (tables === undefined) {
    return undefined;
  }
  const { font, glyf } = tables;
  const subtables = readCmapSubtables(font);
  const macintosh = subtables.find(
    (subtable) =>
      subtable.platformId === MACINTOSH_PLATFORM &&
      subtable.encodingId === MACINTOSH_ROMAN_ENCODING,
  );
  const windows = subtables.find(
    (subtable) =>
      subtable.platformId === WINDOWS_PLATFORM &&
      subtable.encodingId === WINDOWS_SYMBOL_ENCODING,
  );
  if (macintosh === undefined && windows === undefined) {
    return undefined;
  }
  const signatures = new Map<number, string>();
  const read = (code: number, glyphId: number | undefined): void => {
    if (glyphId === undefined || code < 0 || code > MAX_CODE) {
      return;
    }
    const outline = decodeGlyphOutline(glyf, glyphId);
    if (outline !== undefined) {
      signatures.set(code, outlineSignature(outline));
    }
  };
  if (macintosh !== undefined) {
    macintosh.forEachMapping((code, glyphId) => {
      read(code, glyphId);
    });
  } else if (windows !== undefined) {
    windows.forEachMapping((code, glyphId) => {
      read(code - WINDOWS_SYMBOL_BASE, glyphId);
    });
  }
  return signatures;
}

/** The faces whose embedded subsets only a glyph's outline can read, by family: LibreOffice's OpenSymbol, which stands in for Symbol and Wingdings and keeps the original private-use code point in its /ToUnicode CMap, and BSI's BSsymb10, whose amendment markers draw the amendment number inside a bracket that no code or name carries. Each maps an outline signature to the text that outline draws. */
export const OUTLINE_CHARACTER_FACES: ReadonlyMap<
  string,
  ReadonlyMap<string, string>
> = new Map([
  ["OpenSymbol", OPEN_SYMBOL_OUTLINE_CHARACTERS],
  ["BSsymb10", BSSYMB10_OUTLINE_CHARACTERS],
]);

// A symbol font's 8-bit code, as a /ToUnicode CMap keeps it: the code plus 0xF000, a Private Use Area code point.
// A symbol font's codes start at the space, 0x20.
const FIRST_SYMBOL_CODE = 0x20;
const HEXADECIMAL = 16;
const SYMBOL_CODE_FIRST = WINDOWS_SYMBOL_BASE + FIRST_SYMBOL_CODE;
const SYMBOL_CODE_LAST = WINDOWS_SYMBOL_BASE + MAX_CODE;

/**
 * The character a glyph draws, from its outline signature: the entry the signature has for the symbol font code the producer's /ToUnicode kept (`<signature>:<code in hex>`, which tells apart the characters of a signature several characters share), else the signature's own entry.
 * @param characters - The character each outline signature, and each ambiguous signature and symbol font code, draws.
 * @param signature - The glyph's outline signature.
 * @param privateUse - The text the font's /ToUnicode CMap gave the code, a private-use code point where the producer kept a symbol font's code.
 * @returns The character, or `undefined` where the tables do not hold the outline.
 */
export function outlineCharacterOf(
  characters: ReadonlyMap<string, string>,
  signature: string,
  privateUse: string,
): string | undefined {
  const point = privateUse.codePointAt(0);
  const symbolCode =
    point !== undefined &&
    privateUse.length === 1 &&
    point >= SYMBOL_CODE_FIRST &&
    point <= SYMBOL_CODE_LAST
      ? point - WINDOWS_SYMBOL_BASE
      : undefined;
  return (
    (symbolCode === undefined
      ? undefined
      : characters.get(`${signature}:${symbolCode.toString(HEXADECIMAL)}`)) ??
    characters.get(signature)
  );
}

/**
 * What a code of an embedded program draws by its glyph's outline, reading the program the first time it is asked, so a font whose text never needs it never decodes its program.
 * @param characters - The character each outline signature draws for the font's face, `undefined` for a face not read by outline.
 * @param program - Reads the decoded embedded program, `undefined` where the font has none.
 * @returns The reader: the character a code's glyph draws given the text the font's /ToUnicode gave it, or `undefined` for a face not read by outline, a program that cannot be read, or an outline the tables do not hold.
 */
export function lazyOutlineReader(
  characters: ReadonlyMap<string, string> | undefined,
  program: () => Uint8Array<ArrayBuffer> | undefined,
): (code: number, privateUse: string) => string | undefined {
  let read:
    | { readonly signatures: ReadonlyMap<number, string> | undefined }
    | undefined;
  return (code, privateUse) => {
    if (characters === undefined) {
      return undefined;
    }
    read ??= {
      signatures: (() => {
        const bytes = program();
        return bytes === undefined
          ? undefined
          : outlineSignaturesOfProgram(bytes);
      })(),
    };
    const signature = read.signatures?.get(code);
    return signature === undefined
      ? undefined
      : outlineCharacterOf(characters, signature, privateUse);
  };
}

/**
 * What a glyph of an embedded program draws by its outline, for a composite font, whose codes reach glyph ids and not a cmap's 8-bit codes. The program is read the first time it is asked and each glyph's signature is computed only when its text is.
 * @param characters - The text each outline signature draws for the font's face, `undefined` for a face not read by outline.
 * @param program - Reads the decoded embedded program, `undefined` where the font has none.
 * @returns The reader: the text the glyph draws given the text the font's /ToUnicode gave its code, or `undefined` for a face not read by outline, a program that cannot be read, or an outline the tables do not hold.
 */
export function lazyGlyphOutlineReader(
  characters: ReadonlyMap<string, string> | undefined,
  program: () => Uint8Array<ArrayBuffer> | undefined,
): (glyphId: number, privateUse: string) => string | undefined {
  let read: { readonly tables: ReturnType<typeof outlineTables> } | undefined;
  return (glyphId, privateUse) => {
    if (characters === undefined) {
      return undefined;
    }
    read ??= {
      tables: (() => {
        const bytes = program();
        return bytes === undefined ? undefined : outlineTables(bytes);
      })(),
    };
    const outline =
      read.tables === undefined
        ? undefined
        : decodeGlyphOutline(read.tables.glyf, glyphId);
    return outline === undefined
      ? undefined
      : outlineCharacterOf(characters, outlineSignature(outline), privateUse);
  };
}
