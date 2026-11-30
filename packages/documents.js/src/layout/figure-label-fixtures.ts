// Synthetic two-column pages holding charts, for the reading-order tests of a chart's labels beside running prose (ExaDev/documents.js#1849). Every page is written to a real PDF and read back, so each run carries the advance and rotation pdf-codec reports for it. Positions are stated on a baseline grid: row 0 is the first line position of the page's columns and each row is one line of the prose's leading below the last.
import type { ContentParagraph } from "document-schema.js";
import {
  LAYOUT_FORMAT_VERSION,
  readPdf,
  writePdf,
  type LayoutDocument,
  type LayoutText,
} from "pdf-codec";
import { afmWidthOfCode } from "pdf-codec/afm-widths";
import { reconstructWordprocessing } from "./reconstruct";

export const PROSE_PT = 10;
const PROSE_LEADING_PT = 12;
const LABEL_PT = 8;
const PAGE_TOP_PT = 780;
export const LEFT_COLUMN_X = 60;
export const RIGHT_COLUMN_X = 310;
const COLUMN_WIDTH_PT = 230;

// Helvetica's AFM widths are stated in thousandths of an em.
const AFM_UNITS_PER_EM = 1000;

export function advancePt(value: string, sizePt: number): number {
  let units = 0;
  for (const char of value) {
    const width = afmWidthOfCode("Helvetica", char.charCodeAt(0));
    if (width === undefined) {
      throw new Error(`Helvetica has no width for ${char}`);
    }
    units += width;
  }
  return (units / AFM_UNITS_PER_EM) * sizePt;
}

export function run(
  text: string,
  xPt: number,
  yPt: number,
  sizePt: number,
  rotationDeg?: number,
): LayoutText {
  return {
    kind: "text",
    text,
    xPt,
    yPt,
    sizePt,
    font: { family: "Helvetica", weight: "normal", style: "normal" },
    color: { r: 0, g: 0, b: 0 },
    ...(rotationDeg === undefined ? {} : { rotationDeg }),
  };
}

/** The baseline of line position `row`. */
export function rowBaseline(row: number): number {
  return PAGE_TOP_PT - row * PROSE_LEADING_PT;
}

// How far below the grid's line positions a chart's upright labels sit. A chart is drawn to its own scale, not the text's leading, so its labels fall a few points off the prose's baselines: close enough (within half the labels' em) for clusterIntoLines to give each label and the prose line beside it one line, which is the interleave, and far enough (more than a tenth of an em) that the labels are not a table's row labels set on the prose's own baselines.
const CHART_OFFSET_PT = 3;

function labelBaseline(row: number): number {
  return rowBaseline(row) - CHART_OFFSET_PT;
}

export interface SetColumn {
  readonly runs: LayoutText[];
  /** Each paragraph's text as the reader should rebuild it: its lines joined by a space. */
  readonly expected: string[];
  /** Each paragraph's first and last line positions. */
  readonly rows: readonly { readonly first: number; readonly last: number }[];
  /** The first line position after the column's last paragraph and the blank line that follows it. */
  readonly nextRow: number;
}

/** Sets each paragraph ragged-right into a column at `xPt` and `widthPt` wide, starting at line position `firstRow`, one run per line, with a blank line after each paragraph. */
export function setColumn(
  paragraphs: readonly string[],
  xPt: number,
  firstRow: number,
  widthPt: number = COLUMN_WIDTH_PT,
): SetColumn {
  const runs: LayoutText[] = [];
  const expected: string[] = [];
  const rows: { first: number; last: number }[] = [];
  let row = firstRow;
  for (const paragraph of paragraphs) {
    const lines: string[] = [];
    for (const word of paragraph.split(" ")) {
      const current = lines.at(-1);
      if (
        current !== undefined &&
        advancePt(`${current} ${word}`, PROSE_PT) <= widthPt
      ) {
        lines[lines.length - 1] = `${current} ${word}`;
      } else {
        lines.push(word);
      }
    }
    rows.push({ first: row, last: row + lines.length - 1 });
    for (const line of lines) {
      runs.push(run(line, xPt, rowBaseline(row), PROSE_PT));
      row++;
    }
    expected.push(lines.join(" "));
    row++;
  }
  return { runs, expected, rows, nextRow: row };
}

/** The vertical axis of a chart set in the left column, and the spacing of its horizontal-axis ticks, which keep its widest label short of the right column. */
export const LEFT_CHART_AXIS_X = 90;
export const LEFT_CHART_TICK_STEP_PT = 36;

/** How many line positions a chart's labels take, from its first vertical-axis tick's row less one to its horizontal-axis title's row. */
export const CHART_ROWS = 10;

const Y_TICKS = ["50", "40", "30", "20", "10", "0"];
const X_TICKS = ["0", "20", "40", "60", "80", "100"];
const X_AXIS_TITLE = "Fault position (% of reach)";
const Y_AXIS_TITLE = "Operation time (ms)";

// The chart's layout, relative to its vertical axis and its first line position: the gap between a tick and the axis, how far the series labels sit back from the plot's far end, the line positions of the series labels and of the horizontal-axis ticks counted from the chart's first, and the offset of the horizontal-axis title and of the turned vertical-axis title from the axis.
const TICK_GAP_PT = 3;
const SERIES_LABEL_INSET_PT = 50;
const MAX_LABEL_TICK = 2;
const MIN_LABEL_ROW = 5;
const X_TICK_ROWS_ABOVE_LAST = 2;
const AXIS_TITLE_OFFSET_PT = 30;
const Y_AXIS_TITLE_TICK = 4;
const QUARTER_TURN_DEG = 90;

export interface ChartPlacement {
  /** Where the plot's vertical axis is drawn. */
  readonly axisXPt: number;
  /** The line position the chart's area starts at; its labels take CHART_ROWS positions from it. */
  readonly firstRow: number;
  /** How far apart the horizontal-axis ticks are, which sets how wide the chart is. */
  readonly tickStepPt: number;
}

/** A line chart's labels: each vertical-axis tick right-aligned against the axis on a consecutive line position, series labels on two more, the horizontal-axis ticks and title below them, and the vertical-axis title turned a quarter turn anticlockwise beside the ticks. */
export function chartLabels({
  axisXPt,
  firstRow,
  tickStepPt,
}: ChartPlacement): LayoutText[] {
  const tickBaseline = (index: number): number =>
    labelBaseline(firstRow + 1 + index);
  const labels = Y_TICKS.map((tick, index) =>
    run(
      tick,
      axisXPt - TICK_GAP_PT - advancePt(tick, LABEL_PT),
      tickBaseline(index),
      LABEL_PT,
    ),
  );
  // The series labels sit at the plot's far end, beside the last tick.
  const seriesXPt =
    axisXPt + tickStepPt * (X_TICKS.length - 1) - SERIES_LABEL_INSET_PT;
  labels.push(run("Max", seriesXPt, tickBaseline(MAX_LABEL_TICK), LABEL_PT));
  labels.push(
    run("Min", seriesXPt, labelBaseline(firstRow + MIN_LABEL_ROW), LABEL_PT),
  );
  const xTickBaseline = labelBaseline(
    firstRow + CHART_ROWS - 1 - X_TICK_ROWS_ABOVE_LAST,
  );
  X_TICKS.forEach((tick, index) => {
    labels.push(
      run(
        tick,
        axisXPt + index * tickStepPt - advancePt(tick, LABEL_PT) / 2,
        xTickBaseline,
        LABEL_PT,
      ),
    );
  });
  labels.push(
    run(
      X_AXIS_TITLE,
      axisXPt + AXIS_TITLE_OFFSET_PT,
      labelBaseline(firstRow + CHART_ROWS - 1),
      LABEL_PT,
    ),
  );
  labels.push(
    run(
      Y_AXIS_TITLE,
      axisXPt - AXIS_TITLE_OFFSET_PT,
      tickBaseline(Y_AXIS_TITLE_TICK),
      LABEL_PT,
      QUARTER_TURN_DEG,
    ),
  );
  return labels;
}

/** Every word the runs hold, sorted, for comparing what a set of paragraphs holds without caring how the reader grouped it. */
export function sortedWords(texts: readonly string[]): string[] {
  return texts
    .join(" ")
    .split(/\s+/u)
    .filter((word) => word.length > 0)
    .sort();
}

/** Every character but whitespace the texts hold, sorted. */
export function sortedCharacters(texts: readonly string[]): string[] {
  return Array.from(texts.join("").replaceAll(/\s/gu, "")).sort();
}

/** The page's paragraphs' texts, after writing the page to a PDF and reading it back. */
export function paragraphTexts(items: LayoutText[]): string[] {
  const layout: LayoutDocument = {
    formatVersion: LAYOUT_FORMAT_VERSION,
    metadata: {},
    images: {},
    pages: [{ widthPt: 595, heightPt: 842, items }],
  };
  // readPdf takes bytes on an ArrayBuffer of their own, which a copy always has.
  const doc = reconstructWordprocessing(
    readPdf(new Uint8Array(writePdf(layout))),
  );
  if (doc.kind !== "wordprocessing") {
    throw new Error("expected a wordprocessing document");
  }
  return doc.sections.flatMap((section) =>
    section.blocks
      .filter((block): block is ContentParagraph => block.kind === "paragraph")
      .map((paragraph) => paragraph.runs.map((r) => r.text).join("")),
  );
}

export const LEFT_PARAGRAPHS = [
  "Electromechanical relays of the older designs vary much more in their operating times, which depend on the fault position, the source impedance and the point on the wave at which the fault occurs, so a wide band of times is seen for one setting of the relay.",
  "The figure shows the band of operating times a modern relay gives over its reach, from a fault close to the relaying point out to the reach setting itself, for the best and the worst source conditions seen on a typical system.",
  "Beyond the reach point the relay does not operate in its first zone at all, and the fault is cleared by the second zone after its own time delay, which is set to grade with the protection of the next line along.",
  "The times shown include the operating time of the output contacts, but not the opening time of the circuit breaker, which has to be added to find the total time the fault stays on the system.",
];

export const RIGHT_PARAGRAPHS = [
  "Digital and numerical distance relays tend to have more consistent operating times. They are usually slightly slower than some of the older relay designs when operating under the best conditions, but their maximum operating times are also less under adverse waveform conditions or for boundary fault conditions.",
  "The relay's characteristic is set from the impedance of the protected line, so a fault near the end of its reach takes longer to clear than one close to the relaying point, and the time grows sharply as the fault approaches the reach point.",
  "A relay applied to a short line sees a small impedance for every fault on it, so its reach setting is small too, and errors in the measured voltage and current make up a larger share of what it measures.",
  "Source impedance behind the relaying point lowers the voltage the relay measures for a fault near its reach point, and below some voltage the relay can no longer measure the impedance accurately enough to decide.",
  "Each zone is therefore checked against the weakest source the system is expected to run with, and its reach is reduced where that check shows the relay would overreach or fail to operate for a fault it should clear.",
  "The same check is repeated for every arrangement of the circuit the protection can see, including the parallel line switched out and earthed at both ends, which changes the mutual coupling between the two circuits.",
  "A relay that has passed every one of these checks is then set, and its settings are recorded alongside the system data they were calculated from so that a later change to the system shows which settings it affects.",
  "When the system does change, the recorded data shows which settings were calculated from the part that changed, and only those are worked out again and checked before the new settings are applied to the relay.",
];
