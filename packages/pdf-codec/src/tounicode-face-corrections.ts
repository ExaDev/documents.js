import type { ToUnicodeCMap } from "./cmap";
import { coreFaceNameOfFontName } from "./core-font-glyph-orders";

// Some producers write a composite font's /ToUnicode with a few glyphs mapped to a character another glyph of the same font draws: a Cambria Math subset maps the glyph of 𝑒 to 𝑅, the destination it also gives the glyph of 𝑅, so 𝑅𝑒 reads 𝑅𝑅. The CMap alone cannot show which of the two codes is wrong, but a program whose glyph order is known (a core face, checked glyph by glyph against the program's own advance widths) can: it says which glyph draws the destination and what the other one draws instead.
//
// A code is read through the program only when all of these hold, so a CMap that means what it says is never overridden:
// - its destination is shared with at least one other code, a collision, since a glyph is otherwise the only one the CMap gives that character and nothing else in the font contradicts it (a micro sign mapped to Greek mu, say);
// - the program says at least one of those other codes draws the destination, so the destination is accounted for by its own glyph;
// - the program says this code's glyph draws something else, a single graphic character, as does the destination: a control or space character the program records for a glyph (a tab sharing the space glyph) is not a reading of what it draws, and a multi-character destination is the CMap describing a ligature, which the program's single glyph cannot contradict.
// A code whose glyph the program says nothing about, or whose width disagrees with the face, keeps the CMap's destination.

const SINGLE_GRAPHIC_CHARACTER = /^[^\p{C}\p{Z}]$/u;

function isSingleGraphicCharacter(text: string): boolean {
  return SINGLE_GRAPHIC_CHARACTER.test(text);
}

/**
 * The codes of a /ToUnicode CMap whose destination the font's program contradicts, by the rule above, with what the program says each draws. The program is asked only about codes whose destination another code shares, so a CMap with no shared destination never has the program read.
 * @param cmap - The font's /ToUnicode CMap.
 * @param programTextOf - What the font's program says the glyph a code reaches draws, or `undefined` where it says nothing (or where its width disagrees with the face it is read through).
 * @returns The corrected text of each code the rule applies to; a code not in the map keeps the CMap's destination.
 */
export function toUnicodeFaceCorrections(
  cmap: Readonly<ToUnicodeCMap>,
  programTextOf: (code: number) => string | undefined,
): ReadonlyMap<number, string> {
  const codesOf = new Map<string, number[]>();
  for (const [code, destination] of cmap.entries()) {
    const codes = codesOf.get(destination);
    if (codes === undefined) {
      codesOf.set(destination, [code]);
    } else {
      codes.push(code);
    }
  }
  const corrections = new Map<number, string>();
  for (const [destination, codes] of codesOf) {
    if (codes.length < 2 || !isSingleGraphicCharacter(destination)) {
      continue;
    }
    const readings = codes.map((code) => [code, programTextOf(code)] as const);
    if (!readings.some(([, text]) => text === destination)) {
      continue;
    }
    for (const [code, text] of readings) {
      if (
        text !== undefined &&
        text !== destination &&
        isSingleGraphicCharacter(text)
      ) {
        corrections.set(code, text);
      }
    }
  }
  return corrections;
}

/**
 * The corrections `toUnicodeFaceCorrections` makes to a composite font's /ToUnicode, worked out the first time they are asked for and only for a font whose /BaseFont names a core face, the fonts whose program can be read through a known glyph order; any other font, or one with no /ToUnicode, has none.
 * @param baseFont - The font's /BaseFont.
 * @param toUnicode - Its /ToUnicode CMap, if it has one.
 * @param programTextOf - What the font's program says the glyph a code reaches draws, or `undefined` where it says nothing.
 * @returns A function answering the corrections, by code.
 */
export function lazyToUnicodeFaceCorrections(
  baseFont: string,
  toUnicode: Readonly<ToUnicodeCMap> | undefined,
  programTextOf: (code: number) => string | undefined,
): () => ReadonlyMap<number, string> {
  let corrections: ReadonlyMap<number, string> | undefined;
  return () => {
    corrections ??=
      toUnicode !== undefined && coreFaceNameOfFontName(baseFont) !== undefined
        ? toUnicodeFaceCorrections(toUnicode, programTextOf)
        : new Map<number, string>();
    return corrections;
  };
}
