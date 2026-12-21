import {
  WEBDINGS_CHARACTERS,
  WINGDINGS_2_CHARACTERS,
  WINGDINGS_3_CHARACTERS,
} from "./dingbat-characters";
import { MT_EXTRA_CHARACTERS } from "./mt-extra-characters";
import { SYMBOL_CHARACTERS } from "./symbol-characters";
import { WINGDINGS_CHARACTERS } from "./wingdings-characters";

// A symbol font's glyphs have no Unicode of their own, so a producer that writes a /ToUnicode CMap for one (Word does, when it embeds Symbol or Wingdings as a CID font) gives each glyph the font's 8-bit code added to 0xF000, the Private Use Area code point the OpenType recommendations for symbol fonts derive from a code (https://learn.microsoft.com/en-us/typography/opentype/spec/recom, "Non-Standard (Symbol) Fonts", archived at https://web.archive.org/web/20261011050748/https://learn.microsoft.com/en-us/typography/opentype/spec/recom). That code point names the glyph only within its font: 0xFC is a check mark in Wingdings (U+2713) and a piece of a right brace in Symbol, and text that has left the font cannot say which. So the mapping is made here, where the font is known, and is keyed by it.
const SYMBOL_FONT_PRIVATE_USE_BASE = 0xf000;

/** The symbol fonts whose 8-bit codes are mapped: Symbol, the four Windows dingbat fonts Unicode's Wingdings document covers (Wingdings, Wingdings 2, Wingdings 3 and Webdings), and MathType's MT Extra. ZapfDingbats is read through its own standard encoding (ISO 32000-1 Annex D.6) instead, and any other font's text is left as the producer wrote it. */
export type SymbolFont =
  "symbol" | "wingdings" | "wingdings2" | "wingdings3" | "webdings" | "mtextra";

// The symbol font each family spelling stands for, compared with spaces, underscores and hyphens removed and case folded. `SymbolOOEnc` is a name producers give the Symbol font itself. `EuclidSymbol` is MathType's Euclid Symbol, which is read in Symbol's encoding on the evidence of three glyphs whose codes were checked against Symbol's (the equals sign, the bullet and a bracket extension); the rest of its layout is assumed to follow Symbol's, not checked.
function symbolFontOfSpelling(name: string): SymbolFont | undefined {
  switch (name.replace(/[\s_-]/gu, "").toLowerCase()) {
    case "symbol":
    case "symbolmt":
    case "symbolooenc":
    case "euclidsymbol":
      return "symbol";
    case "wingdings":
      return "wingdings";
    case "wingdings2":
      return "wingdings2";
    case "wingdings3":
      return "wingdings3";
    case "webdings":
      return "webdings";
    case "mtextra":
      return "mtextra";
    default:
      return undefined;
  }
}

/**
 * The symbol font a font family name stands for, whichever way the producer spells it ("Symbol", "SymbolMT", "SymbolOOEnc", "EuclidSymbol", "Wingdings", "Wingdings 2" or "Wingdings2", "Wingdings 3", "Webdings", "MT Extra" or "MT-Extra"), or `undefined` for any other font.
 *
 * Two decorations some producers add to a name are looked past. A variant tag of `-OV-` and six capital letters at the end (`SymbolMT-OV-JQGJHA`). And a pseudo subset tag of one capital and five small letters run straight onto the name, with no `+` (`SmmfqrSymbol`), which is read off only when a capital follows it directly and what follows is itself one of the spellings above, so a family that merely contains one of them (`SymbolicSans`, `SegoeUISymbol`, `OpenSymbol`, `Lucida Symbol`) is never taken for it.
 * @param family - The font's family as `styleFromBaseFontName` reads it from `/BaseFont` or from an embedded program's PostScript name: the subset tag and style suffix already removed.
 * @returns The symbol font the family names, or `undefined`.
 */
export function symbolFontOf(family: string): SymbolFont | undefined {
  // Declared here rather than at module scope so each is ordinary executable code a test of this function distinguishes (see `ignoreStatic` in ../../stryker.shared.ts).
  const variantTag = /-OV-[A-Z]{6}$/u;
  // The name follows the tag directly, so a capital comes next: a separator there (`Lucida Symbol`, `Tahoma-Symbol`) marks a family word, not a tag, and the spelling comparison below would otherwise drop it.
  const pseudoSubsetTag = /^[A-Z][a-z]{5}(?=[A-Z])/u;
  const untagged = family.replace(variantTag, "");
  return (
    symbolFontOfSpelling(untagged) ??
    symbolFontOfSpelling(untagged.replace(pseudoSubsetTag, ""))
  );
}

// Each font's table of the character its glyph at each code is: symbol-characters.ts, wingdings-characters.ts and dingbat-characters.ts.
const FONT_TABLES: Readonly<Record<SymbolFont, readonly string[]>> = {
  symbol: SYMBOL_CHARACTERS,
  wingdings: WINGDINGS_CHARACTERS,
  wingdings2: WINGDINGS_2_CHARACTERS,
  wingdings3: WINGDINGS_3_CHARACTERS,
  webdings: WEBDINGS_CHARACTERS,
  mtextra: MT_EXTRA_CHARACTERS,
};

/**
 * The character a symbol font draws for one of its 8-bit codes.
 * @param font - The symbol font.
 * @param code - The font's 8-bit code, 0x20 to 0xFF.
 * @returns The character, or `undefined` where the font draws none Unicode encodes or the code is outside the font's range.
 */
export function symbolFontCharacter(
  font: SymbolFont,
  code: number,
): string | undefined {
  // A table holds an empty entry at every code below 0x20 and none above 0xFF, so a code outside the font's range reads the same as one the font draws nothing at.
  const character = FONT_TABLES[font][code];
  return character === "" ? undefined : character;
}

/**
 * The character a symbol font draws for a private-use code point that is one of the font's own codes plus 0xF000, as Word stores a symbol font's character in a `w:t` or a `w:sym` and as a /ToUnicode CMap gives it.
 * @param font - The symbol font.
 * @param codePoint - A code point.
 * @returns The character, or `undefined` for a code point outside 0xF020 to 0xF0FF or one the font draws no character for.
 */
export function symbolFontCharacterOfPrivateUse(
  font: SymbolFont,
  codePoint: number,
): string | undefined {
  const code = codePoint - SYMBOL_FONT_PRIVATE_USE_BASE;
  return symbolFontCharacter(font, code);
}

/**
 * `text` with each code point that is one of a symbol font's own codes plus 0xF000 replaced by the character the font draws; every other character is kept.
 * @param font - The symbol font the text is set in, `undefined` for any other font, whose text is returned as it is.
 * @param text - The text.
 * @returns The text with the font's own characters in place of its private-use code points.
 */
export function withSymbolFontCharacters(
  font: SymbolFont | undefined,
  text: string,
): string {
  if (font === undefined) {
    return text;
  }
  let out = "";
  for (const char of text) {
    const codePoint = char.codePointAt(0);
    out +=
      (codePoint === undefined
        ? undefined
        : symbolFontCharacterOfPrivateUse(font, codePoint)) ?? char;
  }
  return out;
}
