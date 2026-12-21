#!/usr/bin/env node
// Regenerates src/glyph-data/open-symbol-outline-characters.ts: the character each glyph of LibreOffice's OpenSymbol draws, keyed by the glyph's outline signature, so a PDF's embedded OpenSymbol subset (which carries no glyph names and a cmap of its own numbering) can be read by what its glyphs look like.
//
// Run with `node scripts/generate-outline-glyph-characters.mjs <OpenSymbol .ttf file> <LibreOffice unotools/source/misc/fontcvt.cxx>` after `pnpm build` (it reads the font through this package's own dist/ readers, so a signature is computed by the code that later compares it).
//
// A glyph is listed with the character the face's Windows Unicode cmap sends to it when that is not a Private Use Area code point; where several characters reach one glyph the lowest is kept. A glyph the face holds only at a Private Use Area point (most of OpenSymbol's symbols, a bullet and a square among them, are StarSymbol's own) is listed with the character LibreOffice's conversion tables send to that point from a symbol font's code, as byte-codec reads that font's code (Symbol, Wingdings, Wingdings 2, Wingdings 3, Webdings, MT Extra), when every font that reaches the point reads it as the same character. A signature two different characters share is listed per symbol font code instead (`<signature>:<code in hex>`, the characters the fonts' tables read at that code), since only the code a /ToUnicode CMap keeps can say which a subset's glyph draws; a code that reaches both is left out. Glyphs that draw nothing (spaces) are left out too.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist');
const load = (name) => import(pathToFileURL(join(dist, `${name}.js`)).href);
const { parseSfnt } = await load('sfnt');
const { readCmapSubtables } = await load('cmap-table');
const { parseGlyf } = await load('glyf');
const { decodeGlyphOutline } = await load('glyf-contours');
const { parseHead, parseMaxp } = await load('font-tables');
const { outlineSignature } = await load('outline-signature');
const { symbolFontCharacter } = await import('byte-codec');

const file = process.argv[2];
const conversionSource = process.argv[3];
if (file === undefined || conversionSource === undefined) {
  console.error('usage: node scripts/generate-outline-glyph-characters.mjs <OpenSymbol .ttf file> <fontcvt.cxx>');
  process.exit(1);
}
const WINDOWS_PLATFORM = 3;
const WINDOWS_UNICODE_BMP = 1;
const isPrivateUse = (cp) => cp >= 0xe000 && cp <= 0xf8ff;

// LibreOffice's conversion table of each symbol font that byte-codec reads, from the code 0x20 up, each entry the StarSymbol code point the font's code is drawn with (0 where it has none).
const CONVERSION_TABLES = [
  ['aAdobeSymbolTab', 'symbol'],
  ['aWingDingsTab', 'wingdings'],
  ['aWingDings2Tab', 'wingdings2'],
  ['aWingDings3Tab', 'wingdings3'],
  ['aWebDingsTab', 'webdings'],
  ['aMTExtraTab', 'mtextra'],
];
const FIRST_CONVERTED_CODE = 0x20;
const source = readFileSync(conversionSource, 'utf8');
const sourcesOfPoint = new Map();
for (const [name, font] of CONVERSION_TABLES) {
  const body = new RegExp(`${name}\\[224\\]\\s*=\\s*\\{([\\s\\S]*?)\\n\\};`).exec(source)?.[1];
  const entries = (body ?? '').replace(/\/\/[^\n]*/g, '').match(/0[xX][0-9a-fA-F]+|\b\d+\b/g) ?? [];
  if (entries.length !== 224) {
    throw new Error(`${name} holds ${entries.length} entries, not 224`);
  }
  entries.forEach((entry, index) => {
    const point = Number(entry);
    const character = symbolFontCharacter(font, FIRST_CONVERTED_CODE + index);
    if (point !== 0 && character !== undefined) {
      sourcesOfPoint.set(point, [...(sourcesOfPoint.get(point) ?? []), { character, code: FIRST_CONVERTED_CODE + index }]);
    }
  });
}
// The one character every symbol font's code that LibreOffice draws with this point reads as, or undefined where none does or they disagree.
const characterOfPoint = (point) => {
  const characters = new Set((sourcesOfPoint.get(point) ?? []).map((entry) => entry.character));
  return characters.size === 1 ? [...characters][0] : undefined;
};

const font = parseSfnt(new Uint8Array(readFileSync(file)));
const head = parseHead(font);
const maxp = parseMaxp(font);
const glyf = parseGlyf(font, { numGlyphs: maxp.numGlyphs, indexToLocFormat: head.indexToLocFormat });
const cmap = readCmapSubtables(font).find((s) => s.platformId === WINDOWS_PLATFORM && s.encodingId === WINDOWS_UNICODE_BMP);

// Every code the face's Windows Unicode cmap sends to each glyph.
const codesOfGlyph = new Map();
cmap.forEachMapping((code, glyphId) => {
  codesOfGlyph.set(glyphId, [...(codesOfGlyph.get(glyphId) ?? []), code]);
});

// What a glyph draws: the lowest non-Private-Use-Area code point the cmap gives it, else the one character LibreOffice's tables read every Private Use Area point it holds as, else nothing known.
function characterOfGlyph(codes) {
  const standard = codes.filter((code) => !isPrivateUse(code)).sort((a, b) => a - b)[0];
  if (standard !== undefined) {
    return String.fromCodePoint(standard);
  }
  const read = new Set(codes.map(characterOfPoint).filter((character) => character !== undefined));
  return read.size === 1 ? [...read][0] : undefined;
}

const bySignature = new Map();
const ambiguous = new Set();
// For each signature, the characters each symbol font code reads as at the glyph's Private Use Area points: a PDF whose /ToUnicode keeps the original symbol font code says which of an ambiguous signature's characters its glyph is.
const charactersOfCode = new Map();
const groups = new Map();
let direct = 0;
let converted = 0;
for (const [glyphId, codes] of codesOfGlyph) {
  const outline = decodeGlyphOutline(glyf, glyphId);
  const character = characterOfGlyph(codes);
  if (outline === undefined || outline.contours.length === 0 || character === undefined) {
    continue;
  }
  const signature = outlineSignature(outline);
  for (const point of codes.filter(isPrivateUse)) {
    for (const source of sourcesOfPoint.get(point) ?? []) {
      const byCode = charactersOfCode.get(signature) ?? new Map();
      byCode.set(source.code, new Set([...(byCode.get(source.code) ?? []), source.character]));
      charactersOfCode.set(signature, byCode);
    }
  }
  groups.set(signature, [...(groups.get(signature) ?? []), character]);
  const known = bySignature.get(signature);
  if (known !== undefined && known !== character) {
    ambiguous.add(signature);
  } else if (known === undefined) {
    bySignature.set(signature, character);
    if (codes.some((code) => !isPrivateUse(code))) {
      direct++;
    } else {
      converted++;
    }
  }
}
// An ambiguous signature is keyed by the symbol font code that reaches exactly one of its characters (`<signature>:<code in hex>`), which `outlineCharacterOf` looks up before the bare signature.
const byCode = new Map();
for (const signature of ambiguous) {
  if (process.env.SHOW_AMBIGUOUS) {
    console.log(signature, groups.get(signature).join(' '));
  }
  bySignature.delete(signature);
  for (const [code, characters] of charactersOfCode.get(signature) ?? []) {
    if (characters.size === 1) {
      byCode.set(`${signature}:${code.toString(16)}`, [...characters][0]);
    }
  }
}
for (const [key, character] of byCode) {
  bySignature.set(key, character);
}

const lines = [...bySignature]
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .map(([signature, character]) => `  ["${signature}", "${[...character].map((c) => `\\u{${c.codePointAt(0).toString(16)}}`).join('')}"],`);
const out = `// The character each glyph of LibreOffice's OpenSymbol draws, by the glyph's outline signature (outline-signature.ts). Generated by scripts/generate-outline-glyph-characters.mjs from the face's own Unicode cmap and LibreOffice's symbol font conversion tables; do not edit by hand.
export const OPEN_SYMBOL_OUTLINE_CHARACTERS: ReadonlyMap<string, string> = new Map([
${lines.join('\n')}
]);
`;
writeFileSync(join(here, '..', 'src', 'glyph-data', 'open-symbol-outline-characters.ts'), out);
console.log(`${bySignature.size} entries (${direct} from the cmap, ${converted} through LibreOffice's tables, ${byCode.size} ambiguous signatures resolved by symbol font code, ${ambiguous.size} ambiguous signatures), from ${codesOfGlyph.size} glyphs`);
