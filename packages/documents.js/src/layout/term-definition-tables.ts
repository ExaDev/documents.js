/**
 * Recovers a glossary a page sets as a left column of bold terms and a right column of their definitions, with no rules and no figures, as a two-column `ContentTable` (novus-power/hive#5838). The whitespace-aligned detector (`detectColumnAlignedTables`) rejects such a page by design, since a table with no column of figures is indistinguishable there from prose that happens to align, so the chain wrote it as running text, splitting a term that wraps onto the definition's second line.
 *
 * The evidence is different and stronger than alignment: every entry's term is set in bold at one left edge, every definition begins at one right edge well to its right, and the entries are set apart by a vertical gap larger than the gap between the lines inside one. A page needs every one of those together, over enough entries, before it is called a glossary; prose with a bold heading, a list of bold terms with nothing beside them, or evenly spaced lines does not clear it.
 */
import type { ContentTable } from "document-schema.js";
import { groupIntoRows, type TextItem } from "./text-rows";

/** Fewest entries before a page is called a glossary rather than a coincidence: the same bar as the whitespace-aligned detector's own rows. */
const MIN_ENTRIES = 4;

/** How far, in points, an item's left edge may sit from a column's edge and still belong to it, wide enough for the space item some runs begin with. */
const EDGE_TOLERANCE_PT = 6;

/** Nearest, in points, the definition column's edge may sit to the term column's: a term is a few words, so a definition set closer than this is running text or a second line of the term. */
const MIN_COLUMN_OFFSET_PT = 100;

/** How much larger than the page's usual line gap a gap must be to start a new entry: entries are set apart by paragraph spacing, which is well past leading. */
const ENTRY_GAP_RATIO = 1.3;

/** Share of entries whose term is wholly in bold and that state both a term and a definition. */
const MIN_WELL_FORMED_SHARE = 0.9;

/** How many times longer the definitions are than the terms, on average: a glossary defines short names at length, and two columns of alike length are a different layout. */
const MIN_DEFINITION_LENGTH_RATIO = 1.5;

/** One recovered table, the shape `detectColumnAlignedTables` returns for each table of a page. */
export interface TermDefinitionTable {
  readonly table: ContentTable;
}

/** One line of a page: its items without the white-space-only ones, left to right, and the line's own baseline. */
interface Line {
  readonly items: readonly TextItem[];
  readonly yPt: number;
}

/** One entry of a glossary: the lines it spans, from the one holding its term's first line. */
interface Entry {
  readonly lines: readonly Line[];
}

/** The most common value of `values` once those within `EDGE_TOLERANCE_PT` of each other count as one, with how many fell in it; `undefined` for no values. */
function modalValue(
  values: readonly number[],
): { value: number; count: number } | undefined {
  const sorted = [...values].sort((a, b) => a - b);
  const clusters: number[][] = [];
  for (const value of sorted) {
    const open = clusters[clusters.length - 1];
    if (open !== undefined && value - (open[0] ?? value) <= EDGE_TOLERANCE_PT) {
      open.push(value);
    } else {
      clusters.push([value]);
    }
  }
  const largest = clusters.reduce<number[] | undefined>(
    (best, cluster) =>
      best === undefined || cluster.length > best.length ? cluster : best,
    undefined,
  );
  const first = largest?.[0];
  return largest === undefined || first === undefined
    ? undefined
    : { value: first, count: largest.length };
}

/** The gap between neighbouring lines that occurs most often on the page, rounded to a point: the leading of the body text. */
function linePitchOf(lines: readonly Line[]): number | undefined {
  const counts = new Map<number, number>();
  lines.forEach((line, index) => {
    const above = lines[index - 1];
    if (above === undefined) return;
    const gap = Math.round(above.yPt - line.yPt);
    if (gap > 0) counts.set(gap, (counts.get(gap) ?? 0) + 1);
  });
  let best: { gap: number; count: number } | undefined;
  for (const [gap, count] of counts) {
    if (best === undefined || count > best.count) best = { gap, count };
  }
  return best?.gap;
}

/** The share of the font size a gap between two items must exceed to be a word space. Adobe's Helvetica metrics give a space an advance of 278 in 1000 em, and kerning or justification moves a word by a few hundredths of an em, so half a space separates the two. */
const WORD_GAP_EM = 0.14;

/** Whether a space belongs between `before` and `after`, two items of one line in reading order: a PDF writer that positions each word draws no space glyph between them, so the gap is the only sign, and an item that already starts or ends with white space, or one with no measured width, leaves nothing to infer. */
function needsSpace(before: TextItem, after: TextItem): boolean {
  if (before.widthPt === undefined) return false;
  if (/\s$/.test(before.text) || /^\s/.test(after.text)) return false;
  return (
    after.xPt - (before.xPt + before.widthPt) > WORD_GAP_EM * before.sizePt
  );
}

/** The text of `items`, in order, with a space where two items stand apart with none between them, their own spacing kept and runs of white space made one space. */
function textOf(items: readonly TextItem[]): string {
  let text = "";
  let previous: TextItem | undefined;
  for (const item of items) {
    if (previous !== undefined && needsSpace(previous, item)) text += " ";
    text += item.text;
    previous = item;
  }
  return text.replace(/\s+/g, " ").trim();
}

/**
 * The glossary a page's text items set, as a table with one row per entry, or none when the page is not one.
 *
 * A term's wrapped lines and a definition's lines are joined in reading order into one cell each, and a line whose gap above is no larger than the page's own leading belongs to the entry above, so a term that wraps onto the definition's second line is not a row of its own. A page's heading and footer, set apart from the entries by a larger gap and starting at no term edge, end the glossary rather than join it.
 */
export function termDefinitionTablesOf(
  items: readonly TextItem[],
): TermDefinitionTable[] {
  const lines: Line[] = groupIntoRows(items)
    .map((row) => row.filter((item) => item.text.trim() !== ""))
    .filter((row) => row.length > 0)
    .map((row) => ({
      items: row,
      yPt: row.reduce((top, item) => Math.max(top, item.yPt), -Infinity),
    }));
  const pitch = linePitchOf(lines);
  const termEdge = modalValue(
    lines.flatMap((line) => {
      const first = line.items[0];
      return first?.font.weight === "bold" ? [first.xPt] : [];
    }),
  );
  if (pitch === undefined || termEdge === undefined) return [];
  if (termEdge.count < MIN_ENTRIES) return [];
  const definitionEdge = modalValue(
    lines.flatMap((line) => {
      const beside = line.items.find(
        (item) => item.xPt >= termEdge.value + MIN_COLUMN_OFFSET_PT,
      );
      return beside === undefined ? [] : [beside.xPt];
    }),
  );
  if (definitionEdge === undefined || definitionEdge.count < MIN_ENTRIES) {
    return [];
  }

  const startsTerm = (line: Line): boolean => {
    const first = line.items[0];
    return (
      first?.font.weight === "bold" &&
      Math.abs(first.xPt - termEdge.value) <= EDGE_TOLERANCE_PT
    );
  };
  const entries: { lines: Line[] }[] = [];
  let ended = false;
  lines.forEach((line, index) => {
    if (ended) return;
    const above = lines[index - 1];
    const apart =
      above === undefined || above.yPt - line.yPt > pitch * ENTRY_GAP_RATIO;
    const open = entries[entries.length - 1];
    if (startsTerm(line) && (apart || open === undefined)) {
      entries.push({ lines: [line] });
    } else if (open === undefined) {
      // Above the first entry: a heading, which is not part of the glossary.
    } else if (apart) {
      ended = true;
    } else {
      open.lines.push(line);
    }
  });
  if (entries.length < MIN_ENTRIES) return [];

  const rows = entries.map((entry: Entry) => {
    const left: TextItem[] = [];
    const termLines: string[] = [];
    const definitionLines: string[] = [];
    for (const line of entry.lines) {
      const beside = line.items.filter(
        (item) => item.xPt >= definitionEdge.value - EDGE_TOLERANCE_PT,
      );
      const term = line.items.filter((item) => !beside.includes(item));
      for (const item of term) left.push(item);
      termLines.push(textOf(term));
      definitionLines.push(textOf(beside));
    }
    return {
      term: termLines.filter((text) => text !== "").join(" "),
      definition: definitionLines.filter((text) => text !== "").join(" "),
      boldTerm:
        left.length > 0 && left.every((item) => item.font.weight === "bold"),
    };
  });
  // A heading or a footer set in bold at the term edge opens an entry with nothing beside it: it is not part of the glossary, so it comes off either end.
  while (rows[0]?.definition === "") rows.shift();
  while (rows[rows.length - 1]?.definition === "") rows.pop();
  if (rows.length < MIN_ENTRIES) return [];
  const wellFormed = rows.filter(
    (row) => row.boldTerm && row.term !== "" && row.definition !== "",
  );
  if (wellFormed.length < rows.length * MIN_WELL_FORMED_SHARE) return [];
  const totalLength = (texts: readonly string[]): number =>
    texts.reduce((sum, text) => sum + text.length, 0);
  if (
    totalLength(rows.map((row) => row.definition)) <
    totalLength(rows.map((row) => row.term)) * MIN_DEFINITION_LENGTH_RATIO
  ) {
    return [];
  }
  return [
    {
      table: {
        kind: "table",
        columns: [
          { widthPt: Math.max(0, definitionEdge.value - termEdge.value) },
          { widthPt: 0 },
        ],
        rows: rows.map((row) => ({
          cells: [row.term, row.definition].map((content) => ({
            blocks: [{ kind: "paragraph" as const, runs: [{ text: content }] }],
          })),
        })),
      },
    },
  ];
}
