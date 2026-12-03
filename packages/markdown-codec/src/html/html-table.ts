// A raw HTML <table> block -> ContentTable: the read-side half of the HTML-table fallback (ExaDev/documents.js#1089), the exact structural inverse of src/emit/html-table.ts. GFM's own pipe-table syntax has no grammar for a cell's colSpan/rowSpan/background, or for a non-inlinable block (a nested table, say) inside a cell (github.github.com/gfm, "Tables (extension)" — a cell holds inline content only); this module recognises the one shape src/emit/html-table.ts writes for that case back into a real ContentTable, so the write-side fallback is a genuine round trip rather than a one-way improvement. A raw HTML `<table>` block is legal CommonMark (spec 0.31.2, "HTML blocks", start condition 6 names `table` directly — https://spec.commonmark.org/0.31.2/#html-blocks), and src/html/html.ts's own top comment states this package's html_block handling never parses such a block's content as markup; this module is the one place that changes, for exactly one recognised shape, in the same bounded-recogniser spirit html.ts already establishes for raw HTML generally — table/tr/td/th and their colspan/rowspan/style attributes specifically, never a general HTML-to-DOM parser. Content inside a raw HTML block is never reprocessed as markdown either (the same top comment), so a cell's own inline formatting is read back from real HTML tags (<strong>/<em>/<del>/<code>/<sup>/<sub>/<a href>) rather than markdown syntax.
//
// Whatever shape this parser refuses — multiple top-level tables in one block, stray text alongside a table, an unrecognised or unquoted attribute, an unterminated element — is left for src/lower/lower.ts's own existing opaque-preservation path to handle exactly as it always has; this module returns undefined rather than guessing, and never throws.

import type {
  Alignment,
  AnchorTableRow,
  Color,
  ContentBlock,
  ContentCellFill,
  ContentImageBlock,
  ContentRun,
  ContentTable,
  ContentTableCell,
  ContentTableRow,
} from "document-schema.js";
import { placeAnchorTableRows, rgbHexToColor } from "document-schema.js";
import { resolveMarkdownImage } from "../lower/image";
import { MONOSPACE_FONT_FAMILY } from "../shared/style-constants";

// --- Bounded balanced-tag scanning — the one primitive every level of this parser (table -> tr -> td/th -> nested table) shares. ---

interface HtmlElement {
  // The tag this element was opened with, lowercased. td and th share one extraction pass, and which of the two a cell was written as is the only thing that says the row is a header row, so the pass records it rather than discarding it.
  readonly tag: string;
  readonly attrs: string;
  readonly inner: string;
}

// Where the element that opened at `openEnd` (just past its own opening tag's '>') closes, by depth-counting further opens/closes of any tag named in `tagNames` (case-insensitive) — so a tag nested inside a DIFFERENT same-class element (a <table> nested inside a <td> that is itself inside a <tr>, or a <td> belonging to THAT nested table) is skipped over correctly by depth alone, without this parser ever needing to know which element a given tag "belongs to". One alternation matches an opening and a closing tag together, so their relative order falls out of the single scan itself: the two can never begin at the same offset (the character after '<' is either '/' or the tag's own first letter, never both), so searching for each separately would only ever be re-deriving an ordering the scan already has. Returns the matching close tag's own [start, end) span, or undefined for an unterminated element — a shape this bounded recogniser refuses to guess about rather than silently truncating.
function findBalancedClose(
  text: string,
  openEnd: number,
  tagNames: readonly string[],
): { readonly start: number; readonly end: number } | undefined {
  const names = tagNames.join("|");
  const tagPattern = new RegExp(
    `</(?:${names})\\s*>|<(?:${names})(?=[\\s/>])`,
    "gi",
  );
  let depth = 1;
  let pos = openEnd;
  // Every way out of this scan is an explicit return: the depth only ever reaches zero through the decrement below, which returns on the spot, so there is no state in which the scan falls out of the loop with an element still open.
  for (;;) {
    tagPattern.lastIndex = pos;
    const match = tagPattern.exec(text);
    if (match === null) {
      return undefined;
    }
    pos = match.index + match[0].length;
    if (!match[0].startsWith("</")) {
      depth += 1;
      continue;
    }
    depth -= 1;
    if (depth === 0) {
      return { start: match.index, end: pos };
    }
  }
}

// Every top-level (not nested inside another same-class element) <tagName ...>...</tagName> in `text`, tolerating only whitespace between and around them — any other stray content refuses the whole parse rather than guessing which parts to keep. `tagNames` lets td/th share one pass, and each element carries back the tag it was opened with, which is what lets parseTableRows recognise a header row (ExaDev/documents.js#1377) rather than assuming row position states it.
function extractTopLevelElements(
  text: string,
  tagNames: readonly string[],
): HtmlElement[] | undefined {
  const openPattern = new RegExp(`<(${tagNames.join("|")})\\b([^>]*)>`, "gi");
  const elements: HtmlElement[] = [];
  let pos = 0;
  for (;;) {
    openPattern.lastIndex = pos;
    const match = openPattern.exec(text);
    if (match === null) {
      break;
    }
    if (text.slice(pos, match.index).trim().length > 0) {
      return undefined;
    }
    // Both capture groups are unconditional parts of the pattern (the tag alternation, and `([^>]*)`, which can match empty but can never fail), so a successful match always carries both as strings.
    const tag = match[1]!.toLowerCase();
    const attrs = match[2]!;
    const openEnd = match.index + match[0].length;
    const close = findBalancedClose(text, openEnd, tagNames);
    if (close === undefined) {
      return undefined;
    }
    elements.push({ tag, attrs, inner: text.slice(openEnd, close.start) });
    pos = close.end;
  }
  if (text.slice(pos).trim().length > 0) {
    return undefined;
  }
  return elements;
}

// --- Attribute reading — double-quoted values only, matching exactly what src/emit/html-table.ts itself always writes; a single-quoted or unquoted attribute value is a real HTML shape this bounded recogniser simply does not attempt (the same deliberate boundary html.ts draws around a general parser). ---

function readAttr(attrs: string, name: string): string | undefined {
  const pattern = new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, "i");
  return pattern.exec(attrs)?.[1];
}

function readPositiveIntAttr(attrs: string, name: string): number | undefined {
  const raw = readAttr(attrs, name);
  if (raw === undefined) {
    return undefined;
  }
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

// A `style="...background-color: #rrggbb..."` declaration — the one CSS shape src/emit/html-table.ts's own writer ever produces for a cell's solid ContentCellFill, and the only one this reader recognises back; a pattern fill has no such CSS equivalent to begin with (see that module's own top comment) so there is nothing here for a pattern to round-trip through. The 3-digit shorthand (#rgb) is accepted too since it is completely unambiguous, even though the writer itself always emits the 6-digit form.
const BACKGROUND_COLOR_PATTERN =
  /background-color\s*:\s*#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/i;
// The #rgb shorthand's own digit count, before each digit is doubled up into the 6-digit form.
const SHORT_HEX_DIGIT_COUNT = 3;

function readBackgroundFill(attrs: string): ContentCellFill | undefined {
  const style = readAttr(attrs, "style");
  if (style === undefined) {
    return undefined;
  }
  const hex = BACKGROUND_COLOR_PATTERN.exec(style)?.[1];
  if (hex === undefined) {
    return undefined;
  }
  const normalised =
    hex.length === SHORT_HEX_DIGIT_COUNT
      ? hex
          .split("")
          .map((digit) => digit + digit)
          .join("")
      : hex;
  const color: Color = rgbHexToColor(normalised);
  return { kind: "solid", color };
}

// A `style="...text-align: <value>..."` declaration — src/emit/html-table.ts's own exact mirror of the alignment it reads from a cell's own paragraph, richer than a plain GFM table's single per-column marker (see that module's own top comment) so it is read back per cell here too, applied onto whichever block ends up as the cell's own sole/first content when that block is a paragraph.
const TEXT_ALIGN_PATTERN = /text-align\s*:\s*(left|right|center|justify)\b/i;

function readTextAlign(attrs: string): Alignment | undefined {
  const style = readAttr(attrs, "style");
  if (style === undefined) {
    return undefined;
  }
  switch (TEXT_ALIGN_PATTERN.exec(style)?.[1]?.toLowerCase()) {
    case "left":
      return "left";
    case "right":
      return "right";
    case "center":
      return "center";
    case "justify":
      return "justify";
    default:
      return undefined;
  }
}

// --- HTML entity decoding — the fixed handful src/emit/html-table.ts's own escapeHtmlText/escapeHtmlAttribute ever produce, decoded in an order that never double-unescapes an already-literal "&amp;lt;" back into "<". ---

function unescapeHtml(text: string): string {
  return text
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
}

// --- Inline content: the small, closed HTML tag vocabulary mirroring exactly what src/emit/inline.ts already spells in markdown syntax for a plain GFM table cell (bold/italic/strike/hyperlink/Courier-New-as-code-span, and <sup>/<sub> for a raised or lowered run — see that module's own top comment) — retargeted to real HTML tags here because raw HTML block content is never reprocessed as markdown (this module's own top comment). Recognised tags nest in any order and any combination; a run's own accumulated style merges every enclosing recognised tag's flag regardless of nesting order, so the write side is free to pick one fixed order (src/emit/html-table.ts does) without this reader depending on it. ---

type RunStyle = Pick<
  ContentRun,
  "bold" | "italic" | "strike" | "hyperlink" | "fontFamily" | "verticalAlign"
>;

const INLINE_TAG_PATTERN =
  /<(a|strong|b|em|i|del|s|strike|code|sup|sub)\b([^>]*)>/i;

function applyTagStyle(
  style: Readonly<RunStyle>,
  tagName: string,
  attrs: string,
): RunStyle {
  switch (tagName) {
    case "strong":
    case "b":
      return { ...style, bold: true };
    case "em":
    case "i":
      return { ...style, italic: true };
    case "del":
    case "s":
    case "strike":
      return { ...style, strike: true };
    case "code":
      return { ...style, fontFamily: MONOSPACE_FONT_FAMILY };
    case "sup":
      return { ...style, verticalAlign: "superscript" };
    case "sub":
      return { ...style, verticalAlign: "subscript" };
    case "a": {
      const href = readAttr(attrs, "href");
      return href === undefined
        ? style
        : { ...style, hyperlink: unescapeHtml(href) };
    }
    default:
      return style;
  }
}

interface RunSink {
  readonly runs: ContentRun[];
}

function pushPlainRun(
  sink: RunSink,
  text: string,
  style: Readonly<RunStyle>,
): void {
  if (text.length === 0) {
    return;
  }
  sink.runs.push({ text: unescapeHtml(text), ...style });
}

function parseInlineHtml(
  text: string,
  style: Readonly<RunStyle>,
): ContentRun[] {
  const runs: ContentRun[] = [];
  const sink: RunSink = { runs };
  let pos = 0;
  for (;;) {
    const rest = text.slice(pos);
    const match = INLINE_TAG_PATTERN.exec(rest);
    if (match === null) {
      pushPlainRun(sink, rest, style);
      return runs;
    }
    const tagName = match[1]!.toLowerCase();
    // Both capture groups are unconditional parts of INLINE_TAG_PATTERN, so a successful match always carries them as strings.
    const attrs = match[2]!;
    const openEnd = pos + match.index + match[0].length;
    const close = findBalancedClose(text, openEnd, [tagName]);
    if (close === undefined) {
      // An unterminated recognised tag is not a shape worth guessing about: everything from here to the end of this cell stays literal, this tag's own markup included, exactly as an unrecognised construct elsewhere in this package degrades to its own escaped/literal spelling rather than a best-effort repair. The text preceding the tag is pushed AFTER this check rather than before it precisely so that literal remainder is one run spanning the whole of `rest`, not a second run repeating text a first run already carried.
      pushPlainRun(sink, rest, style);
      return runs;
    }
    pushPlainRun(sink, rest.slice(0, match.index), style);
    for (const pushed of parseInlineHtml(
      text.slice(openEnd, close.start),
      applyTagStyle(style, tagName, attrs),
    ))
      runs.push(pushed);
    pos = close.end;
  }
}

// --- Block content: an <img> tag on its own recognises as an image block (reusing src/lower/image.ts's own data: URI decoder, the identical mechanism a markdown image destination already resolves through); anything else splits on the same literal <br> src/emit/html-table.ts's own writer joins multiple blocks with, one paragraph per segment; a cell whose ENTIRE content is one nested <table> recognises as that nested ContentTable directly, recursing through this module's own top-level table parser — the one shape a nested block in a cell is bounded to (see this module's own top comment and ExaDev/documents.js#1089's own issue text). ---

const IMG_TAG_PATTERN = /^<img\b([^>]*?)\/?>$/i;

function parseHtmlImage(piece: string): ContentImageBlock | undefined {
  const attrs = IMG_TAG_PATTERN.exec(piece)?.[1];
  if (attrs === undefined) {
    return undefined;
  }
  const src = readAttr(attrs, "src");
  if (src === undefined) {
    return undefined;
  }
  const alt = unescapeHtml(readAttr(attrs, "alt") ?? "");
  const resolved = resolveMarkdownImage(src, { alt }, undefined);
  if (resolved === undefined) {
    return undefined;
  }
  return {
    kind: "image",
    format: resolved.format,
    base64: resolved.base64,
    widthPt: resolved.widthPt,
    heightPt: resolved.heightPt,
    altText: alt,
  };
}

function parseCellBlocks(
  inner: string,
  contentWidthPt: number,
): ContentBlock[] {
  const nestedTable = parseWholeTable(inner, contentWidthPt);
  if (nestedTable !== undefined) {
    return [nestedTable];
  }
  const blocks: ContentBlock[] = [];
  // No whole-cell trim ahead of this split: parseWholeTable above already tolerates surrounding whitespace on its own, and each segment below is trimmed individually, so a cell holding nothing but whitespace yields one empty segment that the skip below drops. That reaches the same empty block list a pre-trimmed empty string would have.
  for (const segment of inner.split(/<br\s*\/?>/i)) {
    const piece = segment.trim();
    if (piece.length === 0) {
      continue;
    }
    const image = parseHtmlImage(piece);
    blocks.push(
      image ?? { kind: "paragraph", runs: parseInlineHtml(piece, {}) },
    );
  }
  return blocks;
}

// Applies a cell's own `text-align` (see readTextAlign above) onto its first block, when that block is a paragraph — the same "first block only" scope src/emit/html-table.ts's own textAlignStyleAttr reads from on the way out, so this is a genuine inverse rather than a wider or narrower one.
function applyTextAlign(
  blocks: readonly ContentBlock[],
  alignment: Alignment | undefined,
): ContentBlock[] {
  const first = blocks[0];
  if (alignment === undefined || first?.kind !== "paragraph") {
    return [...blocks];
  }
  return [{ ...first, alignment }, ...blocks.slice(1)];
}

function buildCell(
  cell: HtmlElement,
  contentWidthPt: number,
): ContentTableCell {
  const colSpan = readPositiveIntAttr(cell.attrs, "colspan");
  const rowSpan = readPositiveIntAttr(cell.attrs, "rowspan");
  const background = readBackgroundFill(cell.attrs);
  const textAlign = readTextAlign(cell.attrs);
  const parsedBlocks = parseCellBlocks(cell.inner, contentWidthPt);
  const blocks = applyTextAlign(
    parsedBlocks.length > 0
      ? parsedBlocks
      : [{ kind: "paragraph" as const, runs: [] }],
    textAlign,
  );
  return {
    blocks,
    ...(colSpan === undefined ? {} : { colSpan }),
    ...(rowSpan === undefined ? {} : { rowSpan }),
    ...(background === undefined ? {} : { background }),
  };
}

// HTML declares no table grid width of its own, so the width placeAnchorTableRows produces follows from the placed cells alone.
const NO_DECLARED_COLUMN_COUNT = 0;

// HTML states anchors only (a <td colspan rowspan> has no element for the positions it covers), so the grid rule wants the covered positions supplied here: placeAnchorTableRows places each anchor at the first column no earlier cell reaches, exactly as HTML's own table formation does, and fills every covered position with an empty cell.
function parseTableRows(
  inner: string,
  contentWidthPt: number,
): ContentTableRow[] | undefined {
  const rowElements = extractTopLevelElements(inner, ["tr"]);
  if (rowElements === undefined || rowElements.length === 0) {
    return undefined;
  }
  const anchorRows: AnchorTableRow[] = [];
  for (const row of rowElements) {
    const cellElements = extractTopLevelElements(row.inner, ["td", "th"]);
    if (cellElements === undefined || cellElements.length === 0) {
      return undefined;
    }
    // A row is a header row when every one of its cells is a th, which is what this module's own writer emits for a row carrying isHeader. A row mixing th and td is not one: <th scope="row"> is a real HTML shape stating a row LABEL rather than a header row, and reading it as a header row would turn an ordinary body row into one on every read.
    const isHeader = cellElements.every((cell) => cell.tag === "th");
    anchorRows.push({
      cells: cellElements.map((cell) => buildCell(cell, contentWidthPt)),
      ...(isHeader ? { isHeader: true } : {}),
    });
  }
  return placeAnchorTableRows(anchorRows, NO_DECLARED_COLUMN_COUNT);
}

// Column count and evenly-distributed column widths read from the dense grid width: every row of a dense table has one cell per grid column, so the first row's own length is the column count whichever rows carry spans, including a later row wider than the header or a header rowspan consuming a column below it. Absolute widths were never something either grammar carries, so this is the same even distribution src/lower/table.ts's own lowerTable uses for a plain GFM table. No column ever reads as a header column: neither GFM nor this reader's own HTML subset states table:table-header-columns' page-repetition concept at all (ExaDev/documents.js#1381), so every column here states a width alone.
function buildContentTable(
  rows: readonly ContentTableRow[],
  contentWidthPt: number,
): ContentTable {
  const columnCount = rows[0]!.cells.length;
  const columns = Array.from({ length: columnCount }, () => ({
    widthPt: contentWidthPt / columnCount,
  }));
  return { kind: "table", rows: [...rows], columns };
}

// Whether `text`, in its ENTIRETY (only surrounding whitespace tolerated), is exactly one <table>...</table> element — shared by parseHtmlTable's own top-level entry point and parseCellBlocks' "is this cell's whole content one nested table" check above, since both ask the identical question.
function parseWholeTable(
  text: string,
  contentWidthPt: number,
): ContentTable | undefined {
  const tableElements = extractTopLevelElements(text, ["table"]);
  if (tableElements?.length !== 1) {
    return undefined;
  }
  const rows = parseTableRows(tableElements[0]!.inner, contentWidthPt);
  return rows === undefined
    ? undefined
    : buildContentTable(rows, contentWidthPt);
}

// The public entry point: an html_block's own literal source text (src/ast/ast.ts's MarkdownHtmlBlockNode.literal) -> a ContentTable, or undefined when it is not — in full — one well-formed <table> this bounded recogniser understands, in which case src/lower/lower.ts's own lowerHtmlBlock falls through to its existing opaque-preservation path exactly as it always has. parseWholeTable's own whole-text question (exactly one top-level <table> element, only surrounding whitespace tolerated around it) is already the complete acceptance test, so nothing is gained by a separate "does this even begin with <table" prefix guard ahead of it: any literal such a guard would turn away is one parseWholeTable itself refuses anyway, since whatever precedes the element's own opening tag is by definition stray non-whitespace content. `contentWidthPt` is the same section-wide content width src/lower/table.ts's own lowerTable already threads through for a plain GFM table (this package invents no page geometry of its own beyond that one shared default — MarkdownDiagnosticCodes.INVENTED_PAGE_GEOMETRY).
export function parseHtmlTable(
  literal: string,
  contentWidthPt: number,
): ContentTable | undefined {
  return parseWholeTable(literal, contentWidthPt);
}
