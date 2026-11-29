// Reading order for a page's positioned text: which runs of text are read as one flow, and in what order those flows come. clusterIntoLines groups every item sharing a baseline into one line across the full page width, which is right for a single column and for a table row, and wrong for running prose set in columns: two columns whose baselines line up become one line per baseline, "left-column text, right-column text", so the page reads interleaved line by line instead of one column and then the next. This module finds the column gutters the page's own geometry states and splits the text at them before any line or paragraph clustering runs, so each column is clustered as its own flow.
//
// The split is a recursive XY cut restricted to what reading order needs. A gutter is a vertical strip that no item on any of a run of consecutive lines touches, with text on both sides of it inside that run; the run of lines it holds for is a column band. Lines above and below a band (a full-width heading, a boxed passage spanning both columns, a single-column section) cross the strip, so they end the band and form bands of their own, read in page order before and after it. Each side of a band, and each band above and below it, is split again the same way, which is what reads a three-column page correctly. A page with no gutter is one flow holding exactly the items it was given, so its lines and paragraphs are byte for byte what clustering the whole page always produced.
//
// Tables are the hard case: a table's columns also leave empty vertical strips with shared baselines, but a table's rows are read across. What separates them is the geometry of running prose, tested on each side of a candidate gutter (isRunningProse below): a prose column is set to a measure many characters wide and its lines wrap, so a line stops short of the column's right edge only when the next line's first word would not have fitted. A table column holds short cells whose line ends are ragged by far more than one word, or (a column of codes or figures, every cell the same width) is a handful of characters wide. A candidate gutter splits only when the text on both sides of it passes; a table, whose columns fail, keeps the full-width lines it always had.
//
// A sidebar beside prose (a list of names, a margin note) is the other side of that test: its text is not prose either, but it is not a table's column. A table's cells are set row by row on shared baselines, while a sidebar is set as a flow of its own, on a leading of its own, so most of its lines sit on no baseline of the prose beside it (isSidebarBeside below). A candidate gutter with running prose on one side and such a sidebar on the other splits, so the prose's sentences are read whole rather than broken by the sidebar's lines.
import type { LayoutText } from "pdf-codec";
import { afmWidthOfCode } from "pdf-codec/afm-widths";
import { resolveStandardFont } from "pdf-codec/fonts";
import { normalisedRotationDeg } from "pdf-codec/text-group";
import {
  clusterIntoLines,
  textItemVerticalExtent,
  type TextLine,
} from "./reconstruct-lines";

/** One flow of text in reading order: the lines clustered from it, and its position among the page's flows. */
export interface ReadingRegion {
  /** The flow's own lines, top to bottom, exactly as clusterIntoLines returns them for the flow's items. */
  readonly lines: readonly TextLine[];
  /** The flow's place in reading order: compared element by element, a smaller path is read first. */
  readonly path: readonly number[];
}

/** A page's text split into reading-order flows. */
export interface ReadingOrder {
  /** Every flow on the page, in reading order. A page with no column gutter has exactly one, holding every item. */
  readonly regions: readonly ReadingRegion[];
  /**
   * The reading-order path of a point on the page, for placing something that is not text (an image, a recovered table, a drawing) among the flows: the band its y falls in and, inside a column band, the column its x falls in.
   * @param xPt - PDF-space x of the thing being placed; `Number.NEGATIVE_INFINITY` for something with no single column, which places it in the leftmost one.
   * @param yPt - PDF-space y the caller orders that thing by among the flows' own baselines.
   */
  locate: (xPt: number, yPt: number) => readonly number[];
}

type ReadingBand =
  | {
      readonly kind: "flow";
      readonly lines: readonly TextLine[];
      readonly topPt: number;
      readonly bottomPt: number;
    }
  | {
      readonly kind: "columns";
      readonly gutterXPt: number;
      readonly left: readonly ReadingBand[];
      readonly right: readonly ReadingBand[];
      readonly topPt: number;
      readonly bottomPt: number;
    };

// The fewest lines each side of a gutter must hold. The wrap test in isRunningProse judges every line but a column's last, so with two lines it has one line to judge, and one wrapped line is exactly how a table cell holding a sentence looks; three lines is the fewest for which a majority of judged lines is more than a single line.
const MIN_COLUMN_LINES = 3;

// The narrowest measure, in characters, read as a prose column. Bringhurst gives 40 to 50 characters as the usual line length for multi-column work (The Elements of Typographic Style, section 2.1.2); half of its lower end still admits the narrow columns of newsletters and leaflets, while a table column of codes, figures or dates, whose every cell can fill the column exactly, is a handful of characters wide and stays well below it. Measured in the column's own average character advance, so it holds at any font size.
const MIN_PROSE_MEASURE_CHARS = 20;

// How far apart, in em of the smaller of two items, two baselines may sit and still be one table row. A row's cells are set on one baseline, so their baselines differ by no more than the rounding of the position each cell's text is placed at, far below a tenth of an em; lines set on two independent leadings differ by anything up to half a line, and a tenth of an em is still a small part of that, so only a coincidence puts a sidebar's line this close to a prose line, and a majority of them cannot be.
// Denominator of the tenth-of-an-em row tolerance derived above.
const ROW_BASELINE_TOLERANCE_DENOMINATOR = 10;
const ROW_BASELINE_TOLERANCE_EM = 1 / ROW_BASELINE_TOLERANCE_DENOMINATOR;

// AFM widths are stated in thousandths of an em.
const AFM_UNITS_PER_EM = 1000;

/**
 * Splits a page's text items into reading-order flows at the column gutters the page's geometry states.
 * @param items - The page's text items in content-stream order, after any table recovery has removed the text it claimed.
 * @returns The flows in reading order, and a locator placing anything else among them. A page with no gutter yields one flow whose lines are `clusterIntoLines(items)`.
 */
export function readingOrder(items: readonly LayoutText[]): ReadingOrder {
  const bands = segment(items);
  const regions: ReadingRegion[] = [];
  collectRegions(bands, [], regions);
  return {
    regions,
    locate: (xPt, yPt) => locate(bands, xPt, yPt),
  };
}

/**
 * Orders two placed blocks for reading: by reading-order path first, then top to bottom by y.
 * @returns Negative when `a` is read first, positive when `b` is, zero when neither precedes the other.
 */
export function compareReadingPosition(
  a: { readonly path: readonly number[]; readonly yPt: number },
  b: { readonly path: readonly number[]; readonly yPt: number },
): number {
  const length = Math.min(a.path.length, b.path.length);
  for (let i = 0; i < length; i++) {
    const difference = a.path[i]! - b.path[i]!;
    if (difference !== 0) {
      return difference;
    }
  }
  return a.path.length - b.path.length || b.yPt - a.yPt;
}

function segment(items: readonly LayoutText[]): ReadingBand[] {
  const lines = clusterIntoLines(items);
  const split = findColumnSplit(lines);
  if (split === undefined) {
    return [flowBand(lines)];
  }
  const before = lines.slice(0, split.startLine);
  const band = lines.slice(split.startLine, split.endLine);
  const after = lines.slice(split.endLine);
  return [
    ...(before.length > 0 ? segment(itemsOf(before)) : []),
    {
      kind: "columns",
      gutterXPt: (split.loPt + split.hiPt) / 2,
      left: segment(split.left),
      right: segment(split.right),
      topPt: band[0]!.baselineY,
      bottomPt: band.at(-1)!.baselineY,
    },
    ...(after.length > 0 ? segment(itemsOf(after)) : []),
  ];
}

function flowBand(lines: readonly TextLine[]): ReadingBand {
  return {
    kind: "flow",
    lines,
    topPt: lines[0]?.baselineY ?? Number.POSITIVE_INFINITY,
    bottomPt: lines.at(-1)?.baselineY ?? Number.NEGATIVE_INFINITY,
  };
}

function itemsOf(lines: readonly TextLine[]): LayoutText[] {
  return lines.flatMap((line) => line.items);
}

function collectRegions(
  bands: readonly ReadingBand[],
  prefix: readonly number[],
  into: ReadingRegion[],
): void {
  bands.forEach((band, index) => {
    if (band.kind === "flow") {
      into.push({ lines: band.lines, path: [...prefix, index] });
    } else {
      collectRegions(band.left, [...prefix, index, 0], into);
      collectRegions(band.right, [...prefix, index, 1], into);
    }
  });
}

// The band a y falls in is the one whose extent it lies within, a y between two bands going to whichever's nearer edge it is closer to, so a block sitting in the space between a band and the next is read with the band it is nearest.
function locate(
  bands: readonly ReadingBand[],
  xPt: number,
  yPt: number,
): readonly number[] {
  let index = bands.length - 1;
  for (let i = 0; i + 1 < bands.length; i++) {
    if (yPt >= (bands[i]!.bottomPt + bands[i + 1]!.topPt) / 2) {
      index = i;
      break;
    }
  }
  const band = bands[index]!;
  if (band.kind === "flow") {
    return [index];
  }
  const side = xPt < band.gutterXPt ? 0 : 1;
  return [
    index,
    side,
    ...locate(side === 0 ? band.left : band.right, xPt, yPt),
  ];
}

interface FreeSpan {
  readonly loPt: number;
  readonly hiPt: number;
}

interface GutterRun extends FreeSpan {
  readonly startLine: number;
  readonly endLine: number; // exclusive
}

interface ColumnSplit extends GutterRun {
  readonly left: readonly LayoutText[];
  readonly right: readonly LayoutText[];
}

// Tries every gutter run, the one holding for the most lines first, then the widest, and takes the first whose two sides both read as running prose. Strips nest: the strip between two columns over their full height is narrower than the one over a few lines whose left-column ends fall short, and splitting at the shorter one first would cut the columns into bands at its ends, reading the left column's first paragraphs, then the right column's, then the rest of each.
function findColumnSplit(lines: readonly TextLine[]): ColumnSplit | undefined {
  const items = itemsOf(lines);
  if (lines.length < MIN_COLUMN_LINES || !items.every(isMeasurable)) {
    return undefined;
  }
  const narrowestSpacePt = Math.min(...items.map(spaceAdvancePt));
  const runs = gutterRuns(lines, narrowestSpacePt).sort(
    (a, b) =>
      b.endLine - b.startLine - (a.endLine - a.startLine) ||
      b.hiPt - b.loPt - (a.hiPt - a.loPt) ||
      a.startLine - b.startLine,
  );
  for (const run of runs) {
    const runItems = itemsOf(lines.slice(run.startLine, run.endLine));
    // A gutter separates text set in words; it must be wider than the natural word space of every line it holds for, or it is a gap between two words.
    if (run.hiPt - run.loPt <= Math.max(...runItems.map(spaceAdvancePt))) {
      continue;
    }
    const left = runItems.filter((item) => rightEdge(item) <= run.loPt);
    const right = runItems.filter((item) => leftEdge(item) >= run.hiPt);
    const gutterWidthPt = run.hiPt - run.loPt;
    const leftIsProse = isRunningProse(left, gutterWidthPt);
    const rightIsProse = isRunningProse(right, gutterWidthPt);
    if (
      (leftIsProse && rightIsProse) ||
      (rightIsProse && isSidebarBeside(left, right)) ||
      (leftIsProse && isSidebarBeside(right, left))
    ) {
      return { ...run, left, right };
    }
  }
  return undefined;
}

// Whether `side`, text beside a column of running prose that is not itself prose, is a sidebar set on its own leading (a list of names, a margin note) rather than the first column of a table. A table's cells are set row by row, so each line of a column of labels sits on the baseline of the row it labels; a sidebar is set as a flow of its own, on its own line spacing, so its lines fall wherever that spacing puts them against the prose's lines, beside one line, between two, off every one. A majority of `side`'s lines sitting on no baseline of the prose is that second shape. The ambiguity this leaves is a table whose label cells are centred against multi-line descriptions with no rule drawn round them: the geometry of such a table is the geometry of a sidebar, and it reads column by column.
function isSidebarBeside(
  side: readonly LayoutText[],
  prose: readonly LayoutText[],
): boolean {
  const sideLines = clusterIntoLines(side);
  if (sideLines.length < MIN_COLUMN_LINES) {
    return false;
  }
  const proseLines = clusterIntoLines(prose);
  const offRow = sideLines.filter((line) => {
    const anchor = line.items[0]!;
    return !proseLines.some((proseLine) =>
      setOnOneBaseline(anchor, proseLine.items[0]!),
    );
  });
  return offRow.length * 2 > sideLines.length;
}

// Whether two items are set on one baseline, as the cells of a table row are: their baselines agree to within ROW_BASELINE_TOLERANCE_EM of the smaller item's size.
function setOnOneBaseline(a: LayoutText, b: LayoutText): boolean {
  return (
    Math.abs(a.yPt - b.yPt) <=
    ROW_BASELINE_TOLERANCE_EM * Math.min(a.sizePt, b.sizePt)
  );
}

// A gutter is drawn from item extents, so every item needs a reported advance. An item without one, or a vertically set one (whose glyphs pdf-codec places by the top of their column, with no stated width across it), has no horizontal extent to test, and rather than guess one the page keeps the full-width lines it always had. A run turned at any angle has one: the box its advance and its font's ascent and descent make, turned with it (horizontalExtent below).
function isMeasurable(item: LayoutText): boolean {
  return item.widthPt !== undefined && item.writingMode === undefined;
}

// A half turn is pi radians and 180 degrees.
const DEGREES_PER_HALF_TURN = 180;
const RADIANS_PER_DEGREE = Math.PI / DEGREES_PER_HALF_TURN;

// The horizontal span a run's ink box covers on the page. An upright run's box runs from its origin to the end of its advance. A turned run's box is the rectangle from its baseline's start to its advance's end, from its descent below the baseline to its ascent above it, turned about the origin by rotationDeg, so the span is the least and greatest x of its four corners: a chart's vertical axis title, turned a quarter turn, covers a strip about one em wide, not its length (ExaDev/documents.js#1849). Taking the turned run's advance as a horizontal width instead would put it across the gutter beside it, and refusing every turned run, as reading order once did, kept a whole page's lines full width for one label.
function horizontalExtent(item: LayoutText): FreeSpan {
  const widthPt = item.widthPt ?? 0;
  const rotationDeg = normalisedRotationDeg(item.rotationDeg);
  if (rotationDeg === 0) {
    return { loPt: item.xPt, hiPt: item.xPt + widthPt };
  }
  const { ascentPt, descentPt } = textItemVerticalExtent(item);
  const cos = Math.cos(rotationDeg * RADIANS_PER_DEGREE);
  const sin = Math.sin(rotationDeg * RADIANS_PER_DEGREE);
  // Each corner's x is the origin's plus its distance along the baseline times cos, less its distance across the baseline (positive above it) times sin.
  const xs = [0, widthPt].flatMap((alongPt) =>
    [-descentPt, ascentPt].map(
      (acrossPt) => item.xPt + alongPt * cos - acrossPt * sin,
    ),
  );
  return { loPt: Math.min(...xs), hiPt: Math.max(...xs) };
}

function leftEdge(item: LayoutText): number {
  return horizontalExtent(item).loPt;
}

function rightEdge(item: LayoutText): number {
  return horizontalExtent(item).hiPt;
}

export function spaceAdvancePt(item: LayoutText): number {
  return glyphAdvancePt(item, " ");
}

/** The advance of the character `char` set in `item`'s font and size, from the standard font's AFM widths. Throws when the font has no width for that character. */
export function glyphAdvancePt(item: LayoutText, char: string): number {
  const { standardName } = resolveStandardFont(
    item.font.family,
    item.font.weight === "bold",
    item.font.style === "italic",
  );
  const code = char.charCodeAt(0);
  const advance = afmWidthOfCode(standardName, code);
  if (advance === undefined) {
    throw new Error(
      `${standardName} has no AFM width for code ${String(code)}`,
    );
  }
  return (advance / AFM_UNITS_PER_EM) * item.sizePt;
}

// The horizontal spans one line leaves empty: before its first item, between items that do not touch, and after its last. The outer two are unbounded, so a line holding text on only one side of a gutter (a column that ends higher than its neighbour, or a short last line) still leaves the gutter free.
function freeSpans(line: TextLine): FreeSpan[] {
  const extents = line.items
    .map(horizontalExtent)
    .sort((a, b) => a.loPt - b.loPt);
  const spans: FreeSpan[] = [];
  let reachedPt = Number.NEGATIVE_INFINITY;
  for (const extent of extents) {
    if (extent.loPt > reachedPt) {
      spans.push({ loPt: reachedPt, hiPt: extent.loPt });
    }
    reachedPt = Math.max(reachedPt, extent.hiPt);
  }
  spans.push({ loPt: reachedPt, hiPt: Number.POSITIVE_INFINITY });
  return spans;
}

// Every maximal empty strip over a run of consecutive lines: a sweep down the lines keeping each strip still open as the intersection of the free spans of every line since it opened, wider than `minWidthPt`. A strip closes, and is recorded with the lines it held for, when the next line narrows or crosses it. Only strips bounded on both sides are gutters, since an unbounded one is the page margin; a bounded strip has text on both sides by construction, as each of its edges is some line's item edge.
function gutterRuns(
  lines: readonly TextLine[],
  minWidthPt: number,
): GutterRun[] {
  const runs: GutterRun[] = [];
  let open = new Map<string, FreeSpan & { readonly startLine: number }>();
  const record = (
    span: FreeSpan & { readonly startLine: number },
    endLine: number,
  ): void => {
    if (
      Number.isFinite(span.loPt) &&
      Number.isFinite(span.hiPt) &&
      endLine - span.startLine >= MIN_COLUMN_LINES
    ) {
      runs.push({ ...span, endLine });
    }
  };
  lines.forEach((line, lineIndex) => {
    const next = new Map<string, FreeSpan & { readonly startLine: number }>();
    const keep = (loPt: number, hiPt: number, startLine: number): void => {
      if (hiPt - loPt <= minWidthPt) {
        return;
      }
      const key = `${String(loPt)}|${String(hiPt)}`;
      const existing = next.get(key);
      if (existing === undefined || startLine < existing.startLine) {
        next.set(key, { loPt, hiPt, startLine });
      }
    };
    const spans = freeSpans(line);
    for (const strip of open.values()) {
      for (const span of spans) {
        keep(
          Math.max(strip.loPt, span.loPt),
          Math.min(strip.hiPt, span.hiPt),
          strip.startLine,
        );
      }
    }
    for (const span of spans) {
      keep(span.loPt, span.hiPt, lineIndex);
    }
    for (const [key, strip] of open) {
      if (next.get(key)?.startLine !== strip.startLine) {
        record(strip, lineIndex);
      }
    }
    open = next;
  });
  for (const strip of open.values()) {
    record(strip, lines.length);
  }
  return runs;
}

// Whether the text on one side of a candidate gutter reads as a column of running prose rather than a column of table cells: enough lines to judge, a measure at least MIN_PROSE_MEASURE_CHARS of its own characters wide, and lines that wrap. A wrapped line ends short of the column's right edge by less than the next line's first word plus a space, since that word would otherwise have been set on it; a paragraph's last line is the one ordinary exception, so a majority of the judged lines (every line but the column's last, which has no next line) must wrap. A table cell's line ends where its content does, ragged by far more than a word. The column's own word gaps must also be narrower than the gutter: two justified columns stretch their word spaces, but never to the width of the strip between the columns, while a strip a few lines long that a coincidence of stretched word gaps leaves empty (a river) is as narrow as those gaps themselves.
export function isRunningProse(
  items: readonly LayoutText[],
  gutterWidthPt: number,
): boolean {
  const lines = clusterIntoLines(items);
  if (lines.length < MIN_COLUMN_LINES) {
    return false;
  }
  const characters = items.reduce((sum, item) => sum + item.text.length, 0);
  const advancePt = items.reduce((sum, item) => sum + (item.widthPt ?? 0), 0);
  if (characters === 0 || advancePt === 0) {
    return false;
  }
  const leftPt = Math.min(...items.map(leftEdge));
  const rightPt = Math.max(...items.map(rightEdge));
  if ((rightPt - leftPt) / (advancePt / characters) < MIN_PROSE_MEASURE_CHARS) {
    return false;
  }
  for (const line of lines) {
    for (const span of freeSpans(line)) {
      if (
        Number.isFinite(span.loPt) &&
        Number.isFinite(span.hiPt) &&
        span.hiPt - span.loPt >= gutterWidthPt
      ) {
        return false;
      }
    }
  }
  let wrapped = 0;
  for (let i = 0; i + 1 < lines.length; i++) {
    const lineRightPt = Math.max(...lines[i]!.items.map(rightEdge));
    const nextFirst = lines[i + 1]!.items[0]!;
    if (
      rightPt - lineRightPt <
      firstWordWidthPt(nextFirst) + spaceAdvancePt(nextFirst)
    ) {
      wrapped++;
    }
  }
  return wrapped * 2 > lines.length - 1;
}

// The width of an item's first word, taken as its share of the item's advance by character count: an item can be a single word or a whole line, and a reader reports one advance for the item, not per glyph.
function firstWordWidthPt(item: LayoutText): number {
  const text = item.text.trimStart();
  const firstWord = text.split(/\s/u)[0] ?? text;
  return text.length === 0
    ? 0
    : ((item.widthPt ?? 0) * firstWord.length) / item.text.length;
}
