import { describe, expect, it } from "vitest";
import {
  symbolFontCharacter,
  symbolFontCharacterOfPrivateUse,
  symbolFontOf,
  withSymbolFontCharacters,
} from "./symbol-font";

describe("symbolFontOf", () => {
  it.each([
    ["Symbol", "symbol"],
    ["SymbolMT", "symbol"],
    ["SymbolOOEnc", "symbol"],
    ["EuclidSymbol", "symbol"],
    ["Wingdings", "wingdings"],
    ["Wingdings 2", "wingdings2"],
    ["Wingdings2", "wingdings2"],
    ["Wingdings-2", "wingdings2"],
    ["Wingdings_2", "wingdings2"],
    ["Wingdings 3", "wingdings3"],
    ["Wingdings3", "wingdings3"],
    ["Webdings", "webdings"],
    ["MT Extra", "mtextra"],
    ["MT-Extra", "mtextra"],
    ["MTExtra", "mtextra"],
    ["RrrmtfMT-Extra", "mtextra"],
    ["WINGDINGS", "wingdings"],
    ["SymbolMT-OV-JQGJHA", "symbol"],
    ["Symbol-OV-UQGJHA", "symbol"],
    ["SmmfqrSymbol", "symbol"],
    ["VvdtfySymbolMT", "symbol"],
    ["AbcdefWingdings", "wingdings"],
    ["AbcdefWingdings3", "wingdings3"],
    ["Wingdings-OV-ABCDEF", "wingdings"],
  ])("reads %s as the %s font", (family, font) => {
    expect(symbolFontOf(family)).toBe(font);
  });

  it.each([
    "Arial",
    "Calibri",
    "ZapfDingbats",
    "Wingdings4",
    "Wingdings 23",
    "SymbolicSans",
    "SegoeUISymbol",
    "OpenSymbol",
    "SYMBOLS+Symbol",
    "Symbol-OV-JQGJ",
    "SmmfqrSymbolic",
    "SmmFqrSymbol",
    "Symbol-OV-JQGJHA-Extra",
    "Lucida Symbol",
    "Tahoma-Symbol",
    "Abcdef_Symbol",
    "Impact Webdings",
    "MT",
    "Extra",
    "MT Extra Sans",
    "Symbol-OV-ABCDEF ",
    "SymAbcdefBol",
    "",
  ])("leaves %s alone", (family) => {
    expect(symbolFontOf(family)).toBeUndefined();
  });
});

describe("symbolFontCharacter", () => {
  it.each([
    ["symbol", 0xb7, "\u2022"],
    ["symbol", 0x61, "\u03b1"],
    ["wingdings", 0xfc, "\u2713"],
    ["wingdings", 0xa7, "\u25aa"],
    ["symbol", 0x20, " "],
    ["wingdings", 0x20, " "],
  ] as const)("reads %s code 0x%s as %s", (font, code, character) => {
    expect(symbolFontCharacter(font, code)).toBe(character);
  });

  it("reads the same code differently in each font, as each draws it", () => {
    const characters = (
      ["symbol", "wingdings", "wingdings2", "wingdings3", "webdings"] as const
    ).map((font) => symbolFontCharacter(font, 0x41));
    expect(new Set(characters).size).toBe(characters.length);
  });

  it("gives nothing for a code the font draws no character at", () => {
    expect(symbolFontCharacter("wingdings", 0x7f)).toBeUndefined();
    expect(symbolFontCharacter("wingdings", 0xff)).toBeUndefined();
  });

  it("gives nothing for a code outside the font's 8-bit range, in any font", () => {
    for (const font of [
      "symbol",
      "wingdings",
      "wingdings2",
      "wingdings3",
      "webdings",
    ] as const) {
      for (let code = 0; code < 0x20; code++) {
        expect(symbolFontCharacter(font, code)).toBeUndefined();
      }
      expect(symbolFontCharacter(font, 0x100)).toBeUndefined();
      expect(symbolFontCharacter(font, -1)).toBeUndefined();
    }
  });

  it("holds no private-use code point in any font's table", () => {
    const privateUse = /\p{Co}/u;
    for (const font of [
      "symbol",
      "wingdings",
      "wingdings2",
      "wingdings3",
      "webdings",
    ] as const) {
      for (let code = 0x20; code <= 0xff; code++) {
        expect(privateUse.test(symbolFontCharacter(font, code) ?? "")).toBe(
          false,
        );
      }
    }
  });
});

describe("symbolFontCharacterOfPrivateUse", () => {
  it("reads a code point that is the font's code plus 0xF000", () => {
    expect(symbolFontCharacterOfPrivateUse("wingdings", 0xf0fc)).toBe("\u2713");
    expect(symbolFontCharacterOfPrivateUse("symbol", 0xf0b7)).toBe("\u2022");
    expect(symbolFontCharacterOfPrivateUse("symbol", 0xf020)).toBe(" ");
  });

  it("gives nothing for a code point below 0xF020 or above 0xF0FF", () => {
    expect(symbolFontCharacterOfPrivateUse("symbol", 0xf01f)).toBeUndefined();
    expect(symbolFontCharacterOfPrivateUse("symbol", 0xf100)).toBeUndefined();
    expect(symbolFontCharacterOfPrivateUse("symbol", 0x00b7)).toBeUndefined();
    expect(symbolFontCharacterOfPrivateUse("symbol", 0x0061)).toBeUndefined();
  });

  it("gives nothing where the font draws no character", () => {
    expect(
      symbolFontCharacterOfPrivateUse("wingdings", 0xf07f),
    ).toBeUndefined();
  });
});

describe("withSymbolFontCharacters", () => {
  it("replaces each of the font's own private-use codes and keeps every other character", () => {
    expect(withSymbolFontCharacters("wingdings", "a\uf0fcb\uf0a7")).toBe(
      "a\u2713b\u25aa",
    );
  });

  it("reads the same text differently in a different font", () => {
    expect(withSymbolFontCharacters("symbol", "\uf0fc")).toBe("\u23ab");
    expect(withSymbolFontCharacters("wingdings", "\uf0fc")).toBe("\u2713");
  });

  it("reads MathType's MT Extra codes as the mathematical characters they draw", () => {
    expect(
      withSymbolFontCharacters("mtextra", "\uf04b\uf04c\uf04d\uf04f\uf06c"),
    ).toBe("\u2026\u22ef\u22ee\u22f1\u2113");
  });

  it("keeps an MT Extra code whose character is a StarSymbol private-use point or outside the codes read", () => {
    expect(withSymbolFontCharacters("mtextra", "\uf031\uf0e8")).toBe(
      "\uf031\uf0e8",
    );
  });

  it("returns the text as it is for a font that is not a symbol font", () => {
    expect(withSymbolFontCharacters(undefined, "\uf0fcx")).toBe("\uf0fcx");
  });

  it("keeps a private-use code point that is not one of the font's codes, and a code the font draws nothing at", () => {
    expect(withSymbolFontCharacters("wingdings", "\ue000\uf07f\uf100")).toBe(
      "\ue000\uf07f\uf100",
    );
  });

  it("keeps a character outside the Basic Multilingual Plane whole", () => {
    expect(withSymbolFontCharacters("wingdings", "\u{1f600}\uf0fc")).toBe(
      "\u{1f600}\u2713",
    );
  });
});
