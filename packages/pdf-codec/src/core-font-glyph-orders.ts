import { inflateSync } from "fflate";
import { base64ToBytes } from "byte-codec";
import { MAC_STANDARD_GLYPH_ORDER } from "./font-tables";
import { CORE_FONT_GLYPH_ORDERS_DEFLATED_BASE64 } from "./glyph-data/core-font-glyph-orders";
import { glyphNameToUnicode } from "./glyph-names";

// The glyph order of the core faces producers most often embed (the Arial, Times New Roman and Courier New families, Century Schoolbook, and Cambria Math for equations), for a program that keeps a face's own glyph numbering but carries nothing that says what any glyph draws: no 'cmap', no glyph names. A composite font's CIDs then address glyphs whose characters only the face's published order states, and readers such as Acrobat carry the same knowledge for the same reason.
//
// Knowing the order by the face's name alone would be a guess the first time a subsetter renumbered the glyphs, a producer embedded another face under that name, or a release of the face moved one glyph. So each glyph is accepted only where the program's own advance width for it equals the face's (in the same units per em), which every one of those cases breaks: a renumbered or foreign program puts other widths at those glyph ids, and a glyph a release redrew to a different width stops matching. Compared across two releases of each of these faces, a few glyph ids per face changed advance width and every other glyph kept both its id and its width, so the check refuses those few and costs nothing else.
//
// The data is generated from installed copies of the faces by scripts/generate-core-font-glyph-orders.mjs, whose header describes the binary layout read below.

interface CoreFace {
  readonly unitsPerEm: number;
  // Per glyph id, the text the glyph draws, or undefined where the face states none.
  readonly texts: readonly (string | undefined)[];
  readonly advances: Uint16Array;
}

// Field sizes of the binary layout, in bytes.
const FACE_COUNT_SIZE = 2;
const NAME_LENGTH_SIZE = 1;
const FACE_HEADER_SIZE = 4; // unitsPerEm uint16, glyph count uint16
const CODE_POINT_COUNT_SIZE = 1;
const CODE_POINT_SIZE = 3; // uint24
const ADVANCE_SIZE = 2;
const BITS_PER_BYTE = 8;

let faces: ReadonlyMap<string, CoreFace> | undefined;

function readFaces(): ReadonlyMap<string, CoreFace> {
  if (faces !== undefined) {
    return faces;
  }
  const bytes = inflateSync(
    base64ToBytes(CORE_FONT_GLYPH_ORDERS_DEFLATED_BASE64),
  );
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const read = new Map<string, CoreFace>();
  let at = FACE_COUNT_SIZE;
  for (let face = 0; face < view.getUint16(0); face++) {
    const nameLength = view.getUint8(at);
    at += NAME_LENGTH_SIZE;
    const name = Array.from(bytes.subarray(at, at + nameLength), (byte) =>
      String.fromCharCode(byte),
    ).join("");
    at += nameLength;
    const unitsPerEm = view.getUint16(at);
    const glyphCount = view.getUint16(at + 2);
    at += FACE_HEADER_SIZE;
    const texts: (string | undefined)[] = [];
    const advances = new Uint16Array(glyphCount);
    for (let glyphId = 0; glyphId < glyphCount; glyphId++) {
      const codePointCount = view.getUint8(at);
      at += CODE_POINT_COUNT_SIZE;
      const codePoints: number[] = [];
      for (let i = 0; i < codePointCount; i++) {
        codePoints.push(
          (view.getUint8(at) << (2 * BITS_PER_BYTE)) | view.getUint16(at + 1),
        );
        at += CODE_POINT_SIZE;
      }
      texts.push(
        codePoints.length === 0
          ? undefined
          : codePoints.map((point) => String.fromCodePoint(point)).join(""),
      );
      advances[glyphId] = view.getUint16(at);
      at += ADVANCE_SIZE;
    }
    read.set(name, { unitsPerEm, texts, advances });
  }
  faces = read;
  return read;
}

/**
 * The glyph order of a core face, checked glyph by glyph against the program that claims to be it.
 * @param postScriptName - the face's PostScript name without any subset tag, as the program's own 'name' table states it or, for a program with none, as the font dictionary's /BaseFont does
 * @param unitsPerEm - the program's own design grid; a program on another grid is not the face, whatever its name
 * @returns a lookup from a glyph id and the program's own advance width for that glyph to the character the face draws there, answering undefined wherever the width disagrees with the face's or the face draws no character; or undefined when the name is not a core face or the grid is not the face's
 */
export function coreFaceGlyphOrder(
  postScriptName: string,
  unitsPerEm: number,
): ((glyphId: number, advanceWidth: number) => string | undefined) | undefined {
  const face = readFaces().get(postScriptName);
  if (face?.unitsPerEm !== unitsPerEm) {
    return undefined;
  }
  return (glyphId, advanceWidth) =>
    face.advances[glyphId] === advanceWidth ? face.texts[glyphId] : undefined;
}

/** The PostScript names of the core faces, by the family and style a font name spells with its punctuation, subset tag and Distiller size suffix taken off. */
const CORE_FACE_BY_SPELLING: ReadonlyMap<string, string> = new Map([
  ["arial", "ArialMT"],
  ["arialmt", "ArialMT"],
  ["arialbold", "Arial-BoldMT"],
  ["arialboldmt", "Arial-BoldMT"],
  ["arialitalic", "Arial-ItalicMT"],
  ["arialitalicmt", "Arial-ItalicMT"],
  ["arialbolditalic", "Arial-BoldItalicMT"],
  ["arialbolditalicmt", "Arial-BoldItalicMT"],
  ["timesnewroman", "TimesNewRomanPSMT"],
  ["timesnewromanpsmt", "TimesNewRomanPSMT"],
  ["timesnewromanbold", "TimesNewRomanPS-BoldMT"],
  ["timesnewromanpsboldmt", "TimesNewRomanPS-BoldMT"],
  ["timesnewromanitalic", "TimesNewRomanPS-ItalicMT"],
  ["timesnewromanpsitalicmt", "TimesNewRomanPS-ItalicMT"],
  ["timesnewromanbolditalic", "TimesNewRomanPS-BoldItalicMT"],
  ["timesnewromanpsbolditalicmt", "TimesNewRomanPS-BoldItalicMT"],
  ["couriernew", "CourierNewPSMT"],
  ["couriernewpsmt", "CourierNewPSMT"],
  ["couriernewbold", "CourierNewPS-BoldMT"],
  ["couriernewpsboldmt", "CourierNewPS-BoldMT"],
  ["couriernewitalic", "CourierNewPS-ItalicMT"],
  ["couriernewpsitalicmt", "CourierNewPS-ItalicMT"],
  ["couriernewbolditalic", "CourierNewPS-BoldItalicMT"],
  ["couriernewpsbolditalicmt", "CourierNewPS-BoldItalicMT"],
  ["centuryschoolbook", "CenturySchoolbook"],
  ["centuryschoolbookbold", "CenturySchoolbook-Bold"],
  ["centuryschoolbookitalic", "CenturySchoolbook-Italic"],
  ["centuryschoolbookbolditalic", "CenturySchoolbook-BoldItalic"],
  ["cambriamath", "CambriaMath"],
]);

const ZERO_CODE = 48; // "0"
const NINE_CODE = 57; // "9"
const FULL_STOP_CODE = 46; // "."

function isDigitAt(name: string, index: number): boolean {
  const code = name.charCodeAt(index);
  return code >= ZERO_CODE && code <= NINE_CODE;
}

// The index the run of digits ending just before `end` starts at, or `end` when no digit precedes it.
function digitRunStart(name: string, end: number): number {
  let start = end;
  while (start > 0 && isDigitAt(name, start - 1)) {
    start -= 1;
  }
  return start;
}

/**
 * `name` without a trailing size or version number a producer appends to a font name ("Arial.Bold0133", "Arial086.75"): digits, optionally a fraction. Found by one scan back from the end, so the work is the length of the number and not of the name: the end-anchored pattern this replaces (a digit run followed by an optional fraction, then the end) is retried from every offset of a long digit run that a letter follows, which takes time quadratic in its length.
 * @param name - A `/BaseFont` name.
 * @returns The name with its trailing number cut off, or the name itself when it does not end in one.
 */
export function withoutTrailingNumber(name: string): string {
  const fractionStart = digitRunStart(name, name.length);
  if (fractionStart === name.length) {
    return name;
  }
  const point = fractionStart - 1;
  if (point > 0 && name.charCodeAt(point) === FULL_STOP_CODE) {
    const wholeStart = digitRunStart(name, point);
    if (wholeStart < point) {
      return name.slice(0, wholeStart);
    }
  }
  return name.slice(0, fractionStart);
}

/**
 * The PostScript name of the core face a font name spells, or `undefined` when it spells none: `TimesNewRoman` and `Times.New.Roman.Bold092` are `TimesNewRomanPSMT` and `TimesNewRomanPS-BoldMT`. A variant tag of `-OV-` and six capital letters, which some producers put after the face's name and before any `,Style` suffix (`CenturySchoolbook-OV-DZCAPC`, `CenturySchoolbook-OV-OADAPC,Italic`), is looked past, as `symbolFontOf` looks past it on a Symbol font; one anywhere else, or of other than six capitals, leaves the name spelling no face. A spelling is only a candidate: the glyph order is accepted per glyph, against the font dictionary's own widths (`coreFaceTextOfNumberedGlyph`).
 * @param fontName - A `/BaseFont` name, with or without its subset tag.
 * @returns The face's PostScript name, or `undefined`.
 */
export function coreFaceNameOfFontName(fontName: string): string | undefined {
  // Declared here rather than at module scope so it is ordinary executable code a test of this function distinguishes (see `ignoreStatic` in ../../stryker.shared.ts).
  const variantTag = /-OV-[A-Z]{6}(?=,|$)/u;
  const spelled = withoutTrailingNumber(
    fontName.replace(/^[A-Z]{6}\+/u, "").replace(variantTag, ""),
  )
    .replace(/[^A-Za-z]/gu, "")
    .toLowerCase();
  return CORE_FACE_BY_SPELLING.get(spelled);
}

// Adobe Acrobat's optimiser converts a TrueType face to a CFF subset and names each glyph G followed by its glyph id in the face: G36 is the glyph the face numbers 36. Acrobat Distiller does the same with a lower-case g (g36). A name may carry a suffix after a full stop (G46._), which the Adobe Glyph List specification reads as a variant of the glyph the part before the first full stop names (https://github.com/adobe-type-tools/agl-specification, "drop all the characters from the glyph name starting with the first occurrence of a period"), so G46._ is glyph 46 as well.
const NUMBERED_GLYPH_NAME = /^[Gg](\d+)(?:\..*)?$/u;

// How far, in thousandths of an em, a font dictionary's width for a glyph may be from the face's advance for it and still agree: the dictionary's widths are the converted program's, which this producer rounds and hints, and measured against the face they differ by up to 22 (a 489 for a 500, a 507 for a 500); two core faces differ by far more on most letters (a capital G is 722 in Times New Roman and 778 in Arial).
const WIDTH_AGREEMENT_TOLERANCE = 25;
const THOUSANDTHS_PER_EM = 1000;
// A font is taken for a core face only when at least this share of its numbered glyphs agree in width, over at least `MIN_NUMBERED_GLYPHS` glyphs: a share, because a glyph or two (a ligature, a width the producer rounded the other way) may disagree, and a count, because one or two widths cannot tell one face from another.
const MIN_AGREEING_SHARE = 0.9;
const MIN_NUMBERED_GLYPHS = 5;

const FIRST_PRINTABLE_ASCII = 0x20;
const LAST_PRINTABLE_ASCII = 0x7e;

/**
 * The printable ASCII character the Macintosh standard glyph order (ISO/IEC 14496-22 clause 5.2.5) puts at a glyph id, or `undefined` for an id it gives anything else. Every recorded core face numbers these glyphs in that order, while beyond them the faces depart from it and releases differ (Century Schoolbook draws the euro where the order has the currency sign), so these ids are the ones where the character comes from the order the faces share rather than from a particular release.
 * @param glyphId - A glyph id in the face.
 * @returns The character, or `undefined`.
 */
export function macStandardAsciiAt(glyphId: number): string | undefined {
  const name = MAC_STANDARD_GLYPH_ORDER[glyphId];
  const text = name === undefined ? undefined : glyphNameToUnicode(name);
  const code = text?.length === 1 ? text.charCodeAt(0) : undefined;
  return code !== undefined &&
    code >= FIRST_PRINTABLE_ASCII &&
    code <= LAST_PRINTABLE_ASCII
    ? text
    : undefined;
}

interface NamedWidth {
  readonly name: string;
  readonly width: number;
}

/**
 * What a face draws at the glyphs a font's names number, accepted for the whole font only when the font dictionary's widths agree with the face's advances over at least `MIN_NUMBERED_GLYPHS` glyphs and `MIN_AGREEING_SHARE` of them.
 *
 * In a font so accepted, a glyph whose width disagrees is read through the face too when its id is one the Macintosh standard order gives a printable ASCII character and the face draws that character there (`macStandardAsciiAt`): the agreeing glyphs establish that the names number the face's glyphs, and at such an id the order, not the release, fixes the character, so the width can only be the producer's (a converted bold capital A 692 wide where the face's is 722). A disagreeing glyph at any other id is refused, since there a release can put another glyph.
 * @param face - The face the names are taken to number.
 * @param glyphs - Each glyph a `/Differences` array names, with its width in thousandths of an em.
 * @param glyphIdOf - The face's glyph id a name numbers, or `undefined` for a name that numbers none.
 * @returns The character each numbered name draws, or `undefined` when the widths do not take the font for the face.
 */
function textsThroughFace(
  face: Readonly<CoreFace>,
  glyphs: readonly NamedWidth[],
  glyphIdOf: (name: string) => number | undefined,
): ReadonlyMap<string, string> | undefined {
  const texts = new Map<string, string>();
  let numbered = 0;
  let agreeing = 0;
  for (const { name, width } of glyphs) {
    const id = glyphIdOf(name);
    const advance = id === undefined ? undefined : face.advances[id];
    if (id === undefined || advance === undefined) {
      continue;
    }
    numbered++;
    const text = face.texts[id];
    if (
      Math.abs((advance * THOUSANDTHS_PER_EM) / face.unitsPerEm - width) <=
      WIDTH_AGREEMENT_TOLERANCE
    ) {
      agreeing++;
      if (text !== undefined) {
        texts.set(name, text);
      }
    } else if (text !== undefined && text === macStandardAsciiAt(id)) {
      texts.set(name, text);
    }
  }
  return numbered >= MIN_NUMBERED_GLYPHS &&
    agreeing >= numbered * MIN_AGREEING_SHARE
    ? texts
    : undefined;
}

function numberIn(pattern: Readonly<RegExp>, name: string): number | undefined {
  const digits = pattern.exec(name)?.[1];
  return digits === undefined ? undefined : Number.parseInt(digits, 10);
}

/**
 * What a core face draws at the glyphs of a CFF subset that names each `G<id>` or `g<id>` (with or without a suffix after a full stop), read through the face its `/BaseFont` spells under the width rule of `textsThroughFace`, so a subset of any other face, or of another release of this one, is read as before.
 * @param fontName - The font's `/BaseFont`.
 * @param glyphs - Each glyph of the font a `/Differences` array names, with the width, in thousandths of an em, the dictionary gives its code.
 * @returns The character each numbered glyph name draws, or `undefined` when the font is not taken for a core face.
 */
export function coreFaceTextsOfNumberedGlyphs(
  fontName: string,
  glyphs: readonly NamedWidth[],
): ReadonlyMap<string, string> | undefined {
  const faceName = coreFaceNameOfFontName(fontName);
  const face = faceName === undefined ? undefined : readFaces().get(faceName);
  return face === undefined
    ? undefined
    : textsThroughFace(face, glyphs, (name) =>
        numberIn(NUMBERED_GLYPH_NAME, name),
      );
}

/**
 * What a core face draws at the glyph ids of a composite font that keeps the face's own numbering and states nothing about its glyphs: a CID-keyed CFF subset converted from the face, or the face named but not embedded. Read through the face its `/BaseFont` spells under the width rule of `textsThroughFace`, so a subset that renumbered its glyphs, or another face under the name, is refused.
 * @param fontName - The descendant font's `/BaseFont`.
 * @param widths - The width, in thousandths of an em, that `/W` gives each glyph id.
 * @returns The character at each glyph id, or `undefined` when the font is not taken for a core face.
 */
export function coreFaceTextsOfGlyphIds(
  fontName: string,
  widths: ReadonlyMap<number, number>,
): ((glyphId: number) => string | undefined) | undefined {
  const faceName = coreFaceNameOfFontName(fontName);
  const face = faceName === undefined ? undefined : readFaces().get(faceName);
  if (face === undefined) {
    return undefined;
  }
  const texts = textsThroughFace(
    face,
    Array.from(widths, ([glyphId, width]) => ({
      name: String(glyphId),
      width,
    })),
    Number,
  );
  return texts && ((glyphId) => texts.get(String(glyphId)));
}

// A Type 3 font made by rendering a TrueType core face to bitmaps can name each glyph c followed by the glyph's id in the face (c38 is the capital C of Arial), with no /BaseFont, no font program and no /ToUnicode to say so.
const TYPE3_NUMBERED_GLYPH_NAME = /^c(\d+)$/u;

const lowestGlyphIdOfText = new WeakMap<
  CoreFace,
  ReadonlyMap<string, number>
>();

// The face's glyph for a printable ASCII character code, the lowest id that draws it.
function glyphIdOfAsciiCode(face: CoreFace, code: number): number | undefined {
  if (code < FIRST_PRINTABLE_ASCII || code > LAST_PRINTABLE_ASCII) {
    return undefined;
  }
  let ids = lowestGlyphIdOfText.get(face);
  if (ids === undefined) {
    const built = new Map<string, number>();
    face.texts.forEach((text, id) => {
      if (text !== undefined && !built.has(text)) {
        built.set(text, id);
      }
    });
    ids = built;
    lowestGlyphIdOfText.set(face, ids);
  }
  return ids.get(String.fromCharCode(code));
}

// A face all of whose printable ASCII glyphs share one advance: its widths cannot tell one glyph from another, so they cannot show that names number its glyphs.
function isFixedPitch(face: CoreFace): boolean {
  const advances = new Set(
    [...MAC_STANDARD_GLYPH_ORDER.keys()]
      .filter((id) => macStandardAsciiAt(id) !== undefined)
      .map((id) => face.advances[id]),
  );
  return advances.size === 1;
}

/**
 * What the glyphs of a Type 3 font named `c<id>` draw, for a font with nothing but its widths to say which face it was made from. Every proportional core face is tried under the width rule of `textsThroughFace`; the font is read only when at least one face takes it, and refused when, for any face that takes it, reading the names as printable ASCII character codes instead of glyph ids would agree with that face's widths as well, since then the widths do not show which of the two the names are. A fixed-pitch face is never tried, because its widths agree with any numbering. Where more than one face takes the font (Arial and Arial Italic share their advances), a glyph is read only when every one of them draws the same character at its id.
 * @param glyphs - Each glyph of the font a `/Differences` array names, with its width in thousandths of an em of text space (the glyph-space width scaled by the font's `/FontMatrix`).
 * @returns The character each numbered glyph name draws, or `undefined` when no face, or more than one reading, fits the widths.
 */
export function coreFaceTextsOfType3Glyphs(
  glyphs: readonly NamedWidth[],
): ReadonlyMap<string, string> | undefined {
  const readings: ReadonlyMap<string, string>[] = [];
  for (const face of readFaces().values()) {
    if (isFixedPitch(face)) {
      continue;
    }
    const texts = textsThroughFace(face, glyphs, (name) =>
      numberIn(TYPE3_NUMBERED_GLYPH_NAME, name),
    );
    if (texts === undefined) {
      continue;
    }
    const asCodes = textsThroughFace(face, glyphs, (name) => {
      const code = numberIn(TYPE3_NUMBERED_GLYPH_NAME, name);
      return code === undefined ? undefined : glyphIdOfAsciiCode(face, code);
    });
    if (asCodes !== undefined) {
      return undefined;
    }
    readings.push(texts);
  }
  const [first, ...others] = readings;
  if (first === undefined) {
    return undefined;
  }
  return new Map(
    [...first].filter(([name, text]) =>
      others.every((other) => other.get(name) === text),
    ),
  );
}
