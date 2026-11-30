import { describe, expect, it } from "vitest";
import {
  LEFT_COLUMN_X,
  PROSE_PT,
  paragraphTexts,
  rowBaseline,
  run,
  setColumn,
} from "./figure-label-fixtures";

// A drawing's labels set over a page with a vertical strip left clear between two groups of them, one group holding a short note whose three lines wrap. Most of either group's lines are labels, set wherever the drawing puts them, so neither group is a column of prose with a figure in it: the page keeps the reading it has with no column split, row by row, and two labels set on one baseline either side of the strip are read together.

describe("reconstructWordprocessing: a drawing's labels beside a short note", () => {
  const RIGHT_X = 330;
  const note = setColumn(
    [
      "Isolate both feeders and prove the busbar dead before any work on the panel begins.",
    ],
    LEFT_COLUMN_X,
    0,
    150,
  );
  const leftLabels = [
    run("TX1", 70, rowBaseline(4.5), PROSE_PT),
    run("CB 2A", 120, rowBaseline(6.25), PROSE_PT),
    run("ISO 4", 90, rowBaseline(8.75), PROSE_PT),
    run("PUMP 1", 80, rowBaseline(11), PROSE_PT),
    run("FUSE 7", 140, rowBaseline(13.5), PROSE_PT),
  ];
  const rightLabels = [
    run("FDR 3", RIGHT_X, rowBaseline(0.5), PROSE_PT),
    run("BUS A", RIGHT_X + 40, rowBaseline(3.25), PROSE_PT),
    run("CT 11", RIGHT_X + 10, rowBaseline(5.5), PROSE_PT),
    run("VT 12", RIGHT_X + 60, rowBaseline(7.75), PROSE_PT),
    run("VALVE 2", RIGHT_X, rowBaseline(11), PROSE_PT),
    run("MTR 9", RIGHT_X + 30, rowBaseline(12.25), PROSE_PT),
  ];

  it("sets the note over three lines and most of the page's lines as labels", () => {
    expect(note.rows[0]!.last - note.rows[0]!.first + 1).toBe(3);
    expect(leftLabels.length + rightLabels.length).toBeGreaterThan(
      (note.rows[0]!.last - note.rows[0]!.first + 1) * 2,
    );
  });

  it("reads the two labels set on one baseline either side of the strip together", () => {
    const texts = paragraphTexts([...note.runs, ...leftLabels, ...rightLabels]);
    expect(
      texts.some((text) => /PUMP 1\s+VALVE 2/u.test(text)),
      JSON.stringify(texts),
    ).toBe(true);
  });
});
