import {
  symbolFontCharacterOfPrivateUse,
  symbolFontOf,
  type SymbolFont,
} from "byte-codec";
import { symbolPieceOfAdobePrivateUse } from "./glyph-names";

/**
 * `text`, the Unicode a font's /ToUnicode CMap gave for a run of its codes, with each Private Use Area code point that is one of the font's own 8-bit codes (0xF020 to 0xF0FF) replaced by the character the font's glyph at that code is, and, for Symbol, each code point the Adobe Glyph List gives one of Symbol's bracket, brace and sign pieces (U+F8E6 to U+F8FE, U+F6D9 to U+F6DB) replaced by the piece's Unicode character. Nothing else changes: any other code point, one the font has no character at, and every character of a font that is not a symbol font stay as they were.
 * @param font - The symbol font the text was read through, `undefined` for any other font, whose text is returned as it is.
 * @param text - The text a CMap gave for one or more codes.
 * @returns The text with the font's own characters in place of its private-use code points.
 */
export function withSymbolFontCharacters(
  font: SymbolFont | undefined,
  text: string,
): string {
  if (font === undefined) {
    return text;
  }
  const replacement = (codePoint: number): string | undefined =>
    symbolFontCharacterOfPrivateUse(font, codePoint) ??
    // A producer that maps Symbol's glyphs to text through the Adobe Glyph List writes a piece's private-use code point from that list, not the font's own code plus 0xF000.
    (font === "symbol" ? symbolPieceOfAdobePrivateUse(codePoint) : undefined);
  let out = "";
  for (const char of text) {
    const codePoint = char.codePointAt(0);
    out +=
      (codePoint === undefined ? undefined : replacement(codePoint)) ?? char;
  }
  return out;
}

/** Whether `text` holds a private-use code point. */
export function hasPrivateUse(text: string): boolean {
  return /\p{Co}/u.test(text);
}

/**
 * A reader of the text a font's /ToUnicode CMap gives, through `withSymbolFontCharacters`, for the symbol font the font is: the one its family names, else the one its embedded program's own PostScript name names (a producer can give `/BaseFont` a placeholder such as `CIDFont+F1` and leave the real name only in the program). The program's name is read only for text holding a private-use code point, and at most once, since reading it decodes the program.
 * @param family - The font's family as `styleFromBaseFontName` reads it from `/BaseFont`.
 * @param programFamily - The family `styleFromBaseFontName` reads from the embedded program's PostScript name, `undefined` for a font with no program or a program that states no name.
 * @returns The reader.
 */
export function symbolFontTextReader(
  family: string,
  programFamily: () => string | undefined,
): (text: string) => string {
  const resolve = (): SymbolFont | undefined => {
    const named = symbolFontOf(family);
    if (named !== undefined) {
      return named;
    }
    const fromProgram = programFamily();
    return fromProgram === undefined ? undefined : symbolFontOf(fromProgram);
  };
  let font: { readonly symbolFont: SymbolFont | undefined } | undefined;
  return (text) => {
    if (!hasPrivateUse(text)) {
      return text;
    }
    font ??= { symbolFont: resolve() };
    return withSymbolFontCharacters(font.symbolFont, text);
  };
}
