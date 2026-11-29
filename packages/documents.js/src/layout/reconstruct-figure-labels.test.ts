import { describe, expect, it } from "vitest";
import {
  CHART_ROWS,
  LEFT_COLUMN_X,
  LEFT_PARAGRAPHS,
  RIGHT_COLUMN_X,
  RIGHT_PARAGRAPHS,
  chartLabels,
  paragraphTexts,
  rowBaseline,
  run,
  setColumn,
  sortedCharacters,
  sortedWords,
  PROSE_PT,
} from "./figure-label-fixtures";

// A chart's text labels set in the left column of a two-column page, beside a column of running prose (ExaDev/documents.js#1849). The chart's vertical axis ticks, series labels and horizontal axis ticks sit on baselines the prose beside them also uses, and its vertical axis title is turned a quarter turn, as charts set it.

// The vertical axis of a chart set in the left column, and the spacing of its horizontal-axis ticks, which keep its widest label short of the right column.
const LEFT_CHART_AXIS_X = 90;
const LEFT_CHART_TICK_STEP_PT = 36;

// Reads the page and splits its paragraphs into the prose the columns hold, in reading order, and everything else (the charts' labels), with the index each label paragraph sits at among all the page's paragraphs.
function readPage(
  items: Parameters<typeof paragraphTexts>[0],
  prose: readonly string[],
): {
  prose: string[];
  labels: string[];
  labelIndexes: number[];
  all: string[];
} {
  const all = paragraphTexts(items);
  const labelIndexes = all.flatMap((text, index) =>
    prose.includes(text) ? [] : [index],
  );
  return {
    prose: all.filter((text) => prose.includes(text)),
    labels: labelIndexes.map((index) => all[index]!),
    labelIndexes,
    all,
  };
}

describe("reconstructWordprocessing: a chart's labels beside a prose column", () => {
  const right = setColumn(RIGHT_PARAGRAPHS.slice(0, 3), RIGHT_COLUMN_X, 0);
  const labels = chartLabels({
    axisXPt: LEFT_CHART_AXIS_X,
    firstRow: 0,
    tickStepPt: LEFT_CHART_TICK_STEP_PT,
  });

  it("sets the chart within the prose column's height", () => {
    expect(right.nextRow).toBeGreaterThan(CHART_ROWS);
  });

  it("reads the prose beside a chart with a turned axis title as whole paragraphs", () => {
    const page = readPage([...labels, ...right.runs], right.expected);
    expect(page.prose).toEqual(right.expected);
  });

  it("keeps every chart label, turned title included, out of the prose and in the output", () => {
    const page = readPage([...labels, ...right.runs], right.expected);
    expect(sortedWords(page.labels)).toEqual(
      sortedWords(labels.map((label) => label.text)),
    );
  });
});

describe("reconstructWordprocessing: a chart inside a column of prose", () => {
  // Left column: prose, then the chart, then more prose; right column: prose running the whole height beside it.
  const above = setColumn(LEFT_PARAGRAPHS.slice(0, 2), LEFT_COLUMN_X, 0);
  const labels = chartLabels({
    axisXPt: LEFT_CHART_AXIS_X,
    firstRow: above.nextRow,
    tickStepPt: LEFT_CHART_TICK_STEP_PT,
  });
  const below = setColumn(
    LEFT_PARAGRAPHS.slice(2),
    LEFT_COLUMN_X,
    above.nextRow + CHART_ROWS + 1,
  );
  const right = setColumn(RIGHT_PARAGRAPHS, RIGHT_COLUMN_X, 0);
  const prose = [...above.expected, ...below.expected, ...right.expected];

  it("sets the right column past the left column's last line", () => {
    expect(right.nextRow).toBeGreaterThan(below.nextRow);
  });

  it("reads both columns' paragraphs whole, the left column's first", () => {
    const page = readPage(
      [...above.runs, ...labels, ...below.runs, ...right.runs],
      prose,
    );
    expect(page.prose).toEqual(prose);
  });

  it("reads the chart's labels where the chart sits in its column, between the prose above it and below it", () => {
    const page = readPage(
      [...above.runs, ...labels, ...below.runs, ...right.runs],
      prose,
    );
    expect(sortedWords(page.labels)).toEqual(
      sortedWords(labels.map((label) => label.text)),
    );
    const lastAbove = page.all.indexOf(above.expected.at(-1)!);
    const firstBelow = page.all.indexOf(below.expected[0]!);
    for (const index of page.labelIndexes) {
      expect(index).toBeGreaterThan(lastAbove);
      expect(index).toBeLessThan(firstBelow);
    }
  });

  it("reads two charts stacked in the column between the prose above and below them", () => {
    // The left column starts two lines lower than the right, so the charts' top and bottom fall inside the right column's paragraphs rather than at their breaks.
    const firstRow = 2;
    const stackedAbove = setColumn(
      LEFT_PARAGRAPHS.slice(0, 2),
      LEFT_COLUMN_X,
      firstRow,
    );
    const charts = [0, 1].flatMap((index) =>
      chartLabels({
        axisXPt: LEFT_CHART_AXIS_X,
        firstRow: stackedAbove.nextRow + index * (CHART_ROWS + 1),
        tickStepPt: LEFT_CHART_TICK_STEP_PT,
      }),
    );
    // Prose outnumbers the two charts' label lines in the column, so the column taken whole is not a sidebar.
    const lower = setColumn(
      LEFT_PARAGRAPHS.slice(2),
      LEFT_COLUMN_X,
      stackedAbove.nextRow + 2 * (CHART_ROWS + 1),
    );
    const stackedProse = [
      ...stackedAbove.expected,
      ...lower.expected,
      ...right.expected,
    ];
    expect(right.nextRow).toBeGreaterThan(lower.nextRow);
    const page = readPage(
      [...stackedAbove.runs, ...charts, ...lower.runs, ...right.runs],
      stackedProse,
    );
    expect(page.prose).toEqual(stackedProse);
    expect(sortedWords(page.labels)).toEqual(
      sortedWords(charts.map((label) => label.text)),
    );
  });
});

describe("reconstructWordprocessing: a margin tab beside a page with a chart in a column", () => {
  // A chapter's name set down the outer margin as a thumb tab, one letter a run, each turned a quarter turn, beside the right column; the left column holds prose with a chart inside it.
  const TAB_X = 560;
  const TAB_LETTER_STEP_PT = 9;
  const above = setColumn(LEFT_PARAGRAPHS.slice(0, 2), LEFT_COLUMN_X, 0);
  const labels = chartLabels({
    axisXPt: LEFT_CHART_AXIS_X,
    firstRow: above.nextRow,
    tickStepPt: LEFT_CHART_TICK_STEP_PT,
  });
  const below = setColumn(
    LEFT_PARAGRAPHS.slice(2),
    LEFT_COLUMN_X,
    above.nextRow + CHART_ROWS + 1,
  );
  const right = setColumn(RIGHT_PARAGRAPHS, RIGHT_COLUMN_X, 0);
  const tab = Array.from("Distance Protection".replaceAll(" ", "")).map(
    (letter, index) =>
      run(
        letter,
        TAB_X,
        rowBaseline(above.nextRow) - index * TAB_LETTER_STEP_PT,
        PROSE_PT,
        90,
      ),
  );
  const prose = [...above.expected, ...below.expected, ...right.expected];

  it("reads both columns' paragraphs whole and keeps the tab's letters out of them", () => {
    const page = readPage(
      [...above.runs, ...labels, ...below.runs, ...right.runs, ...tab],
      prose,
    );
    expect(page.prose).toEqual(prose);
    // The tab's letters may be read run together or apart, so its text is compared character by character.
    expect(sortedCharacters(page.labels)).toEqual(
      sortedCharacters([...labels, ...tab].map((item) => item.text)),
    );
  });
});

describe("reconstructWordprocessing: a chart spanning both columns", () => {
  // Both columns of prose above the chart, the chart across the page's full width, and both columns again below it.
  const leftAbove = setColumn(LEFT_PARAGRAPHS.slice(0, 1), LEFT_COLUMN_X, 0);
  const rightAbove = setColumn(RIGHT_PARAGRAPHS.slice(0, 1), RIGHT_COLUMN_X, 0);
  const chartRow = Math.max(leftAbove.nextRow, rightAbove.nextRow);
  // Ticks 80pt apart carry the chart from the left column's axis to past the right column's start.
  const labels = chartLabels({
    axisXPt: LEFT_CHART_AXIS_X,
    firstRow: chartRow,
    tickStepPt: 80,
  });
  const leftBelow = setColumn(
    LEFT_PARAGRAPHS.slice(1, 2),
    LEFT_COLUMN_X,
    chartRow + CHART_ROWS + 1,
  );
  const rightBelow = setColumn(
    RIGHT_PARAGRAPHS.slice(1, 2),
    RIGHT_COLUMN_X,
    chartRow + CHART_ROWS + 1,
  );
  const prose = [
    ...leftAbove.expected,
    ...rightAbove.expected,
    ...leftBelow.expected,
    ...rightBelow.expected,
  ];

  it("reads the columns above the chart, then its labels, then the columns below it", () => {
    const page = readPage(
      [
        ...leftAbove.runs,
        ...rightAbove.runs,
        ...labels,
        ...leftBelow.runs,
        ...rightBelow.runs,
      ],
      prose,
    );
    expect(page.prose).toEqual(prose);
    const lastAbove = page.all.indexOf(rightAbove.expected.at(-1)!);
    const firstBelow = page.all.indexOf(leftBelow.expected[0]!);
    for (const index of page.labelIndexes) {
      expect(index).toBeGreaterThan(lastAbove);
      expect(index).toBeLessThan(firstBelow);
    }
    expect(sortedWords(page.labels)).toEqual(
      sortedWords(labels.map((label) => label.text)),
    );
  });
});

describe("reconstructWordprocessing: a table of row labels inside a column of prose", () => {
  const NAMES = [
    "Ada Lovelace",
    "Charles Babbage",
    "Grace Hopper",
    "Alan Turing",
    "Edsger Dijkstra",
    "Barbara Liskov",
  ];

  it("still reads labels set on the prose's own baselines across their rows", () => {
    // Prose in the left column above a column of names, each name on the baseline of a line of the prose beside it: a table of row labels, not a figure, so each row stays one line.
    const above = setColumn(LEFT_PARAGRAPHS.slice(0, 1), LEFT_COLUMN_X, 0);
    const right = setColumn(RIGHT_PARAGRAPHS.slice(0, 3), RIGHT_COLUMN_X, 0);
    const proseBaselines = right.runs
      .map((line) => line.yPt)
      .filter((yPt) => yPt < rowBaseline(above.nextRow - 1));
    expect(proseBaselines.length).toBeGreaterThanOrEqual(NAMES.length);
    const names = NAMES.map((name, index) =>
      run(name, LEFT_COLUMN_X, proseBaselines[index]!, PROSE_PT),
    );
    const texts = paragraphTexts([...above.runs, ...names, ...right.runs]);
    for (const name of NAMES) {
      expect(texts.some((text) => text.includes(`${name}\t`))).toBe(true);
    }
  });
});
