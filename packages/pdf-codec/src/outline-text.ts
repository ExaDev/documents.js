import { readCmapSubtables } from "./cmap-table";
import { parseGlyf } from "./glyf";
import { decodeGlyphOutline } from "./glyf-contours";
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

/**
 * What each 8-bit code of an embedded TrueType program draws, read from the glyph's outline instead of any name or CMap: the program's glyph for the code is decoded, and its outline signature is looked up in `characters`.
 *
 * A code is read through the program's Macintosh Roman cmap, else its Windows symbol cmap (the code plus 0xF000). A glyph with no outline, one the signatures do not hold, and a code the program does not map are left out.
 * @param program - The embedded TrueType program, decoded.
 * @param characters - The character each known outline signature draws.
 * @returns The character each code draws, or `undefined` where the program has no readable cmap, head, maxp or glyf table.
 */
export function outlineTextsOfProgram(
  program: Uint8Array<ArrayBuffer>,
  characters: ReadonlyMap<string, string>,
): ReadonlyMap<number, string> | undefined {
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
  if (
    glyf === undefined ||
    (macintosh === undefined && windows === undefined)
  ) {
    return undefined;
  }
  const texts = new Map<number, string>();
  const read = (code: number, glyphId: number | undefined): void => {
    if (glyphId === undefined || code < 0 || code > MAX_CODE) {
      return;
    }
    const outline = decodeGlyphOutline(glyf, glyphId);
    const character =
      outline === undefined
        ? undefined
        : characters.get(outlineSignature(outline));
    if (character !== undefined) {
      texts.set(code, character);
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
  return texts;
}

/** The faces whose embedded subsets carry no glyph names and number their codes as the producer pleased, so that only a glyph's outline says what a code draws: LibreOffice's OpenSymbol, which stands in for Symbol and Wingdings and keeps the original private-use code point in its /ToUnicode CMap. Each maps an outline signature to the character that outline draws, by the face's family. */
export const OUTLINE_CHARACTER_FACES: ReadonlyMap<
  string,
  ReadonlyMap<string, string>
> = new Map([["OpenSymbol", OPEN_SYMBOL_OUTLINE_CHARACTERS]]);

/**
 * What each code of an embedded program draws by its glyph's outline, read once the first time it is asked for, so a font whose text never needs it never decodes its program.
 * @param characters - The character each outline signature draws for the font's face, `undefined` for a face not read by outline.
 * @param program - Reads the decoded embedded program, `undefined` where the font has none.
 * @returns The reader: the character each code draws, or `undefined` for a face not read by outline or a program that cannot be read.
 */
export function lazyOutlineTexts(
  characters: ReadonlyMap<string, string> | undefined,
  program: () => Uint8Array<ArrayBuffer> | undefined,
): () => ReadonlyMap<number, string> | undefined {
  let read:
    { readonly texts: ReadonlyMap<number, string> | undefined } | undefined;
  return () => {
    if (characters === undefined) {
      return undefined;
    }
    read ??= {
      texts: (() => {
        const bytes = program();
        return bytes === undefined
          ? undefined
          : outlineTextsOfProgram(bytes, characters);
      })(),
    };
    return read.texts;
  };
}
