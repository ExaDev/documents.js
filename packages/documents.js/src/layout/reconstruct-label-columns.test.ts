import { describe, expect, it } from "vitest";
import {
  CHART_ROWS,
  LEFT_CHART_AXIS_X,
  LEFT_CHART_TICK_STEP_PT,
  LEFT_COLUMN_X,
  LEFT_PARAGRAPHS,
  PROSE_PT,
  RIGHT_COLUMN_X,
  RIGHT_PARAGRAPHS,
  advancePt,
  chartLabels,
  paragraphTexts,
  rowBaseline,
  run,
  setColumn,
  sortedWords,
} from "./figure-label-fixtures";

// A narrow column whose lines each label the line of text beside them: a clause number beside its clause, a contents entry's page number beside the entry, a glossary term beside its definition. Each label is set on the baseline of the line it labels, as a table's row label is, so the label and its text are read together as one line, whichever of the text's paragraphs are long enough to read as running prose and whichever are a heading, a one-line entry or a short definition. A chart set inside a column of prose beside a column broken by headings is still read apart from that column, since its labels sit on a leading of their own.

function escaped(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
}

function firstWords(text: string, count: number): string {
  return text.split(" ").slice(0, count).join(" ");
}

function lastWord(text: string): string {
  return text.split(" ").at(-1)!;
}

// How wide the text column a gutter of labels sits beside is.
const TEXT_WIDTH_PT = 300;

describe("reconstructWordprocessing: clause numbers in a gutter beside their clauses", () => {
  const NUMBER_TEXT_X = 110;
  const clauses = [
    { number: "4.1", text: "General requirements" },
    {
      number: "4.1.1",
      text: "Every circuit leaving the switchboard is fitted with a means of isolation that can be secured in the open position, so that work on the circuit can go ahead without any risk of it being energised from the board while the work is in progress.",
    },
    {
      number: "4.1.2",
      text: "The means of isolation is marked with the circuit it serves.",
    },
    { number: "4.2", text: "Earthing arrangements" },
    {
      number: "4.2.1",
      text: "Each exposed conductive part is connected to the main earthing terminal by a protective conductor sized for the fault current it may carry, and the connection is made so that it cannot be loosened by vibration or by the thermal cycling of normal service.",
    },
    {
      number: "4.2.2",
      text: "Joints in protective conductors are made by a method that keeps them accessible for inspection and testing.",
    },
    { number: "4.3", text: "Inspection and testing" },
    {
      number: "4.3.1",
      text: "Before the installation is put into service, each circuit is inspected and tested, and the results are recorded on a schedule kept with the installation's other records for as long as the installation remains in service.",
    },
    { number: "4.3.2", text: "Periodic inspection follows the same schedule." },
  ];
  const body = setColumn(
    clauses.map((clause) => clause.text),
    NUMBER_TEXT_X,
    0,
    TEXT_WIDTH_PT,
  );
  const numbers = clauses.map((clause, index) =>
    run(
      clause.number,
      LEFT_COLUMN_X,
      rowBaseline(body.rows[index]!.first),
      PROSE_PT,
    ),
  );

  it("sets some clauses long enough to read as running prose and others as single lines", () => {
    const lineCounts = body.rows.map((rows) => rows.last - rows.first + 1);
    expect(lineCounts.filter((count) => count >= 3).length).toBeGreaterThan(0);
    expect(lineCounts.filter((count) => count === 1).length).toBeGreaterThan(
      lineCounts.filter((count) => count >= 3).length,
    );
  });

  it("reads each clause number on the line of the clause it numbers", () => {
    const texts = paragraphTexts([...numbers, ...body.runs]);
    for (const clause of clauses) {
      const pattern = new RegExp(
        String.raw`(?:^|\s)${escaped(clause.number)}\s+${escaped(firstWords(clause.text, 2))}`,
        "u",
      );
      expect(
        texts.some((text) => pattern.test(text)),
        `${clause.number} beside its clause in ${JSON.stringify(texts)}`,
      ).toBe(true);
    }
  });
});

describe("reconstructWordprocessing: a contents page's page numbers beside their entries", () => {
  const PAGE_NUMBER_RIGHT_X = 535;
  // Entries set on the page's leading, with half a line's space between one entry and the next, so the space between entries reads as a paragraph break and an entry that wraps over several lines reads as running prose.
  const ENTRY_SPACE_ROWS = 0.5;
  const entries = [
    { title: "Foreword", page: "4" },
    { title: "Introduction", page: "5" },
    { title: "1 Scope", page: "7" },
    {
      title:
        "2 Requirements for the design, installation and commissioning of equipment connected to the network at low voltage, including the protection it is fitted with, the earthing arrangements it relies on and the records kept of each",
      page: "8",
    },
    { title: "3 Terms and definitions", page: "11" },
    {
      title:
        "4 Arrangements for the inspection, testing and periodic maintenance of connected equipment, the intervals at which each is carried out, and the records kept of every inspection and test along with the results",
      page: "14",
    },
    { title: "5 Protection settings", page: "18" },
    {
      title:
        "6 Earthing of equipment supplied from the network, including the size of each protective conductor, the method of connection to the main earthing terminal and the checks made on it before it is put into service",
      page: "23",
    },
    { title: "7 Records", page: "27" },
    {
      title:
        "Annex A (informative) Worked examples of the protection settings and the earthing calculations for a typical installation, with each step of the calculation set out in turn and the figures it relies on stated",
      page: "31",
    },
    { title: "Bibliography", page: "40" },
  ];
  const entryColumns: ReturnType<typeof setColumn>[] = [];
  for (const entry of entries) {
    const firstRow =
      entryColumns.length === 0
        ? 0
        : entryColumns.at(-1)!.nextRow - 1 + ENTRY_SPACE_ROWS;
    entryColumns.push(
      setColumn([entry.title], LEFT_COLUMN_X, firstRow, TEXT_WIDTH_PT),
    );
  }
  const entryRuns = entryColumns.flatMap((column) => column.runs);
  // Each page number is right-aligned to the page's text edge, on the baseline of its entry's last line.
  const pageNumbers = entries.map((entry, index) =>
    run(
      entry.page,
      PAGE_NUMBER_RIGHT_X - advancePt(entry.page, PROSE_PT),
      rowBaseline(entryColumns[index]!.rows[0]!.last),
      PROSE_PT,
    ),
  );

  it("sets more of the page's lines inside wrapped entries than between entries, and most entries on one line", () => {
    const lineCounts = entryColumns.map(
      (column) => column.rows[0]!.last - column.rows[0]!.first + 1,
    );
    const linesInsideEntries = lineCounts.reduce(
      (sum, count) => sum + count - 1,
      0,
    );
    expect(linesInsideEntries).toBeGreaterThan(entries.length - 1);
    expect(lineCounts.filter((count) => count === 1).length).toBeGreaterThan(
      entries.length / 2,
    );
  });

  it("reads each page number at the end of the entry it belongs to", () => {
    const texts = paragraphTexts([...entryRuns, ...pageNumbers]);
    for (const entry of entries) {
      const pattern = new RegExp(
        String.raw`${escaped(lastWord(entry.title))}\s+${escaped(entry.page)}(?:\s|$)`,
        "u",
      );
      expect(
        texts.some((text) => pattern.test(text)),
        `page ${entry.page} beside "${entry.title}" in ${JSON.stringify(texts)}`,
      ).toBe(true);
    }
  });

  it("never reads the page numbers as a run of their own", () => {
    const texts = paragraphTexts([...entryRuns, ...pageNumbers]);
    expect(texts.some((text) => /^\d+(?:\s+\d+)+$/u.test(text))).toBe(false);
  });
});

describe("reconstructWordprocessing: a glossary's terms beside their definitions", () => {
  const DEFINITION_X = 160;
  const terms = [
    {
      term: "busbar",
      definition:
        "A conductor, or a set of conductors, to which several circuits are connected at one point of the network, so that power can be passed from any one of them to any other through the switchgear that connects each circuit to it.",
    },
    { term: "circuit", definition: "A set of conductors fed from one point." },
    {
      term: "feeder",
      definition: "A circuit that carries power from a substation outwards.",
    },
    {
      term: "isolator",
      definition:
        "A switch that opens a circuit only when no current flows in it, and is used to keep a circuit dead while it is being worked on.",
    },
    {
      term: "load",
      definition: "The power drawn from a circuit at a given moment.",
    },
    {
      term: "relay",
      definition:
        "A device that measures one or more quantities of a circuit, such as its current, its voltage or the impedance they imply, and operates when a quantity passes the setting it has been given, so that a breaker can be tripped before the fault does damage.",
    },
    { term: "tap", definition: "A connection part way along a winding." },
  ];
  const definitions = setColumn(
    terms.map((entry) => entry.definition),
    DEFINITION_X,
    0,
    TEXT_WIDTH_PT,
  );
  const termRuns = terms.map((entry, index) =>
    run(
      entry.term,
      LEFT_COLUMN_X,
      rowBaseline(definitions.rows[index]!.first),
      PROSE_PT,
    ),
  );

  it("reads each term on the first line of its definition", () => {
    const texts = paragraphTexts([...termRuns, ...definitions.runs]);
    for (const entry of terms) {
      const pattern = new RegExp(
        String.raw`(?:^|\s)${escaped(entry.term)}\s+${escaped(firstWords(entry.definition, 2))}`,
        "u",
      );
      expect(
        texts.some((text) => pattern.test(text)),
        `"${entry.term}" beside its definition in ${JSON.stringify(texts)}`,
      ).toBe(true);
    }
  });
});

describe("reconstructWordprocessing: a clause number beside a two-line clause below indented paragraphs", () => {
  // A clause's continuation paragraphs are set more than an em further in than the clause's own first paragraph, so the last clause's two lines are not set to the measure of the running prose above them and are too few to read as prose themselves; its number is the only text in the margin beside them.

  const CLAUSE_X = 110;
  const INDENTED_X = 130;
  const indented = setColumn(
    [
      "This section sets out the information each party gives the other before a connection is made, and the form in which it is given, so that each can plan its own part of the work with the other's information in hand from the start.",
      "Information given under this section is kept up to date by the party that gave it, and any change to it is passed on as soon as it is known, together with the date from which it applies and the reason it has changed.",
    ],
    INDENTED_X,
    0,
    TEXT_WIDTH_PT,
  );
  const clauseText =
    "Drawings submitted under this section show every route the cable takes and its depth.";
  const clause = setColumn(
    [clauseText],
    CLAUSE_X,
    indented.nextRow,
    TEXT_WIDTH_PT,
  );
  const number = run(
    "6.2",
    LEFT_COLUMN_X,
    rowBaseline(clause.rows[0]!.first),
    PROSE_PT,
  );

  it("sets the indented paragraphs as running prose and the clause over two lines", () => {
    expect(indented.rows.every((rows) => rows.last - rows.first + 1 >= 3)).toBe(
      true,
    );
    expect(clause.rows[0]!.last - clause.rows[0]!.first + 1).toBe(2);
  });

  it("reads the clause whole, after its number", () => {
    const texts = paragraphTexts([...indented.runs, number, ...clause.runs]);
    expect(
      texts.some((text) =>
        new RegExp(
          String.raw`(?:^|\s)6\.2\s+${escaped(clause.expected[0]!)}$`,
          "u",
        ).test(text),
      ),
      JSON.stringify(texts),
    ).toBe(true);
  });
});

describe("reconstructWordprocessing: glossary terms, the first set over several lines, with a space left alone in their column", () => {
  // The first terms wrap over two lines of their column and the rest fit on one, so the column of terms as a whole does not read as prose, though its first terms alone would; a producer has set a space of its own below the second term, between two of its definition's lines, with nothing else beside it.
  const TERM_WIDTH_PT = 130;
  const DEFINITION_X = 210;
  const terms = [
    {
      term: "Overhead line inspection interval",
      definition:
        "The longest time allowed between two inspections of the same span of overhead line, counted from the day the earlier inspection was finished.",
    },
    {
      term: "Temporary earthing equipment for cable work",
      definition:
        "Portable leads and clamps fitted to a cable that has been made dead, so that it stays at earth potential while it is worked on, sized for the fault current the cable could carry and checked for damage each time they are taken out of store.",
    },
    {
      term: "Feeder",
      definition:
        "A circuit that carries power from a substation outwards to the points of supply along its route.",
    },
    {
      term: "Load",
      definition:
        "The power drawn from a circuit at a given moment, measured at the point of supply.",
    },
    {
      term: "Relay",
      definition:
        "A device that operates when a quantity it measures passes the setting it has been given.",
    },
    {
      term: "Tap",
      definition:
        "A connection part way along a winding, used to change the ratio of a transformer.",
    },
  ];
  const definitions = setColumn(
    terms.map((entry) => entry.definition),
    DEFINITION_X,
    0,
    TEXT_WIDTH_PT,
  );
  const termColumns = terms.map((entry, index) =>
    setColumn(
      [entry.term],
      LEFT_COLUMN_X,
      definitions.rows[index]!.first,
      TERM_WIDTH_PT,
    ),
  );
  const termRuns = termColumns.flatMap((column) => column.runs);
  // Below the second term, beside its definition's later lines, where nothing else is set in the terms' column.
  const strayRow = termColumns[1]!.rows[0]!.last + 1.4;
  const straySpace = run(" ", LEFT_COLUMN_X, rowBaseline(strayRow), PROSE_PT);

  it("sets the first two terms over two lines and the rest on one, and the space beside the second definition's later lines", () => {
    const lineCounts = termColumns.map(
      (column) => column.rows[0]!.last - column.rows[0]!.first + 1,
    );
    expect(lineCounts.slice(0, 2)).toEqual([2, 2]);
    expect(lineCounts.slice(2).every((count) => count === 1)).toBe(true);
    expect(Number.isInteger(strayRow)).toBe(false);
    expect(strayRow).toBeLessThan(definitions.rows[1]!.last);
  });

  it("reads each term in the paragraph holding its definition", () => {
    const texts = paragraphTexts([
      ...termRuns,
      straySpace,
      ...definitions.runs,
    ]);
    for (const [index, entry] of terms.entries()) {
      const termStart = termColumns[index]!.expected[0]!.split(" ")[0]!;
      const definitionStart = firstWords(entry.definition, 3);
      const holder = texts.find((text) => text.includes(definitionStart));
      expect(
        holder,
        `the definition of "${entry.term}" in ${JSON.stringify(texts)}`,
      ).toBeDefined();
      expect(
        new RegExp(String.raw`(?:^|\s)${escaped(termStart)}\s`, "u").test(
          holder!,
        ),
        `"${entry.term}" with its definition in ${JSON.stringify(texts)}`,
      ).toBe(true);
    }
  });
});

describe("reconstructWordprocessing: a chart inside a column of prose beside headings", () => {
  // Left column: prose, then the chart, then more prose; right column: prose running the whole height beside it, each paragraph under a one-line heading set on the column's own leading, too short to read as prose.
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
  const right = setColumn(
    RIGHT_PARAGRAPHS.flatMap((paragraph, index) => [
      `Section ${String(index + 1)}`,
      paragraph,
    ]),
    RIGHT_COLUMN_X,
    0,
  );
  const leftProse = [...above.expected, ...below.expected];

  it("sets the chart within the right column's height", () => {
    expect(right.nextRow).toBeGreaterThan(above.nextRow + CHART_ROWS);
  });

  it("reads the left column's prose whole and the right column's headings and paragraphs in order, with no chart label among them", () => {
    const texts = paragraphTexts([
      ...above.runs,
      ...labels,
      ...below.runs,
      ...right.runs,
    ]);
    for (const paragraph of leftProse) {
      expect(texts).toContain(paragraph);
    }
    // The right column's headings and paragraphs may be read as one paragraph or several; either way they are read in order with nothing else among them.
    const rightText = right.expected.join(" ");
    expect(texts.join(" ")).toContain(rightText);
    const labelTexts = texts.filter(
      (text) => !leftProse.includes(text) && !rightText.includes(text),
    );
    expect(sortedWords(labelTexts)).toEqual(
      sortedWords(labels.map((label) => label.text)),
    );
  });
});
