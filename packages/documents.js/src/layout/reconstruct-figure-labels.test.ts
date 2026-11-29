import { describe, expect, it } from "vitest";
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

// A chart's text labels set in the left column of a two-column page, beside a column of running prose (ExaDev/documents.js#1849). The chart's vertical axis ticks, series labels and horizontal axis ticks sit on baselines the prose beside it also uses, and its vertical axis title is turned a quarter turn, as charts set it. Written to a real PDF and read back, so every run carries the advance and rotation pdf-codec reports for it.

const PROSE_PT = 10;
const PROSE_LEADING_PT = 12;
const LABEL_PT = 8;
const PROSE_X = 310;
const PROSE_WIDTH = 230;
const PROSE_TOP = 700;

// Helvetica's AFM widths are stated in thousandths of an em.
const AFM_UNITS_PER_EM = 1000;

function advancePt(value: string, sizePt: number): number {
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

function run(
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

const PARAGRAPHS = [
  "Digital and numerical distance relays tend to have more consistent operating times. They are usually slightly slower than some of the older relay designs when operating under the best conditions, but their maximum operating times are also less under adverse waveform conditions or for boundary fault conditions.",
  "The relay's characteristic is set from the impedance of the protected line, so a fault near the end of its reach takes longer to clear than one close to the relaying point, and the time grows sharply as the fault approaches the reach point.",
  "A relay applied to a short line sees a small impedance for every fault on it, so its reach setting is small too, and errors in the measured voltage and current make up a larger share of what it measures.",
];

// The baseline of the prose column's `row`th line position, counted from its first.
function rowBaseline(row: number): number {
  return PROSE_TOP - row * PROSE_LEADING_PT;
}

// How far below the prose's line positions the chart's upright labels sit. A chart is drawn to its own scale, not the text's leading, so its labels fall a few points off the prose's baselines: close enough (within half the labels' em) for clusterIntoLines to give each label and the prose line beside it one line, which is the interleave, and far enough (more than a tenth of an em) that the labels are not a table's row labels set on the prose's own baselines.
const CHART_OFFSET_PT = 3;

// The baseline a chart label set against the prose's `row`th line position takes.
function labelBaseline(row: number): number {
  return rowBaseline(row) - CHART_OFFSET_PT;
}

// Sets each paragraph ragged-right into the prose column, one run per line, with a blank line between paragraphs; returns the runs, how many line positions they fill, and each paragraph's text as the reader should rebuild it.
function proseColumn(): {
  runs: LayoutText[];
  rows: number;
  expected: string[];
} {
  const runs: LayoutText[] = [];
  const expected: string[] = [];
  let yPt = PROSE_TOP;
  for (const paragraph of PARAGRAPHS) {
    const lines: string[] = [];
    for (const word of paragraph.split(" ")) {
      const current = lines.at(-1);
      if (
        current !== undefined &&
        advancePt(`${current} ${word}`, PROSE_PT) <= PROSE_WIDTH
      ) {
        lines[lines.length - 1] = `${current} ${word}`;
      } else {
        lines.push(word);
      }
    }
    for (const line of lines) {
      runs.push(run(line, PROSE_X, yPt, PROSE_PT));
      yPt -= PROSE_LEADING_PT;
    }
    expected.push(lines.join(" "));
    yPt -= PROSE_LEADING_PT;
  }
  return {
    runs,
    rows: Math.round((PROSE_TOP - yPt) / PROSE_LEADING_PT),
    expected,
  };
}

const Y_TICKS = ["50", "40", "30", "20", "10", "0"];
const X_TICKS = ["0", "20", "40", "60", "80", "100"];
const Y_AXIS_X = 90;
const X_TICK_STEP_PT = 36;
const X_AXIS_TITLE = "Fault position (% of reach)";
const Y_AXIS_TITLE = "Operation time (ms)";

// The line position of the chart's lowest label, its horizontal axis title.
const CHART_LAST_ROW = 9;

// The chart's labels, each vertical-axis tick right-aligned against the axis on the line position of each of the prose's consecutive lines, the series labels on two more, the horizontal-axis ticks and title below them, and the vertical-axis title turned a quarter turn anticlockwise beside the ticks.
function chartLabels(): LayoutText[] {
  const tickBaseline = (index: number): number => labelBaseline(1 + index);
  const labels = Y_TICKS.map((tick, index) =>
    run(
      tick,
      Y_AXIS_X - 3 - advancePt(tick, LABEL_PT),
      tickBaseline(index),
      LABEL_PT,
    ),
  );
  labels.push(run("Max", 200, tickBaseline(2), LABEL_PT));
  labels.push(run("Min", 200, labelBaseline(5), LABEL_PT));
  const xTickBaseline = labelBaseline(CHART_LAST_ROW - 2);
  X_TICKS.forEach((tick, index) => {
    labels.push(
      run(
        tick,
        Y_AXIS_X + index * X_TICK_STEP_PT - advancePt(tick, LABEL_PT) / 2,
        xTickBaseline,
        LABEL_PT,
      ),
    );
  });
  labels.push(run(X_AXIS_TITLE, 120, labelBaseline(CHART_LAST_ROW), LABEL_PT));
  labels.push(run(Y_AXIS_TITLE, 60, tickBaseline(4), LABEL_PT, 90));
  return labels;
}

function paragraphTexts(layout: LayoutDocument): string[] {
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

function page(items: LayoutText[]): LayoutDocument {
  return {
    formatVersion: LAYOUT_FORMAT_VERSION,
    metadata: {},
    images: {},
    pages: [{ widthPt: 595, heightPt: 842, items }],
  };
}

describe("reconstructWordprocessing: a chart's labels beside a prose column", () => {
  const prose = proseColumn();
  const labels = chartLabels();

  it("sets the chart within the prose column's height", () => {
    expect(prose.rows).toBeGreaterThan(CHART_LAST_ROW);
  });

  it("reads the prose beside a chart with a turned axis title as whole paragraphs", () => {
    const texts = paragraphTexts(page([...labels, ...prose.runs]));
    for (const expected of prose.expected) {
      expect(texts).toContain(expected);
    }
  });

  it("keeps every chart label, turned title included, out of the prose and in the output", () => {
    const texts = paragraphTexts(page([...labels, ...prose.runs]));
    const labelTexts = texts.filter((text) => !prose.expected.includes(text));
    expect(
      labelTexts
        .join(" ")
        .split(/\s+/u)
        .filter((word) => word.length > 0)
        .sort(),
    ).toEqual(labels.flatMap((label) => label.text.split(" ")).sort());
  });
});
