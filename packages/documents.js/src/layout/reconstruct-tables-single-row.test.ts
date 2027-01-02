import type { LayoutItem, LayoutPage } from "pdf-codec";
import { describe, expect, it } from "vitest";
import { recoverTables } from "./reconstruct-tables";

// A table of one row, such as a table continuing onto a page of its own, draws only its top and bottom rules. Read as loose lines, its wrapped cells interleave across the columns.

const BLACK = { r: 0, g: 0, b: 0 };

function line(
  x1Pt: number,
  y1Pt: number,
  x2Pt: number,
  y2Pt: number,
): LayoutItem {
  return { kind: "line", x1Pt, y1Pt, x2Pt, y2Pt, color: BLACK, widthPt: 0.5 };
}

function text(value: string, xPt: number, yPt: number): LayoutItem {
  return {
    kind: "text",
    text: value,
    xPt,
    yPt,
    widthPt: 40,
    font: { family: "Helvetica", weight: "normal", style: "normal" },
    sizePt: 10,
    color: BLACK,
  };
}

/** A box from y 100 to 200 whose column boundaries stand at `xs`, holding `items`. */
function oneRowPage(
  xs: readonly number[],
  items: readonly LayoutItem[],
): LayoutPage {
  const left = xs[0]!;
  const right = xs.at(-1)!;
  return {
    widthPt: 600,
    heightPt: 300,
    items: [
      line(left, 200, right, 200),
      line(left, 100, right, 100),
      ...xs.map((x) => line(x, 100, x, 200)),
      ...items,
    ],
  };
}

function cellTexts(page: LayoutPage): string[][] {
  return recoverTables(page, 0, undefined).flatMap(({ table }) =>
    table.rows.map((row) =>
      row.cells.map((cell) =>
        cell.blocks
          .flatMap((block) =>
            block.kind === "paragraph" ? block.runs.map((run) => run.text) : [],
          )
          .join(" "),
      ),
    ),
  );
}

describe("recoverTables on a ruled table of a single row", () => {
  it("reads each wrapped cell whole", () => {
    const page = oneRowPage(
      [50, 150, 250, 350],
      [
        text("alpha one", 60, 180),
        text("bravo one", 160, 180),
        text("charlie", 260, 180),
        text("alpha two", 60, 168),
        text("bravo two", 160, 168),
      ],
    );
    const [row] = cellTexts(page);
    expect(row).toHaveLength(3);
    expect(row?.[0]).toMatch(/alpha one.*alpha two/);
    expect(row?.[1]).toMatch(/bravo one.*bravo two/);
    expect(row?.[2]).toBe("charlie");
  });

  it("leaves a box of two columns, such as a callout with a margin rule, as text", () => {
    const page = oneRowPage(
      [50, 150, 350],
      [
        text("Note", 60, 180),
        text("first line", 160, 180),
        text("second line", 160, 168),
      ],
    );
    expect(cellTexts(page)).toEqual([]);
  });

  it("leaves a strip of single-line boxes as text, which already reads in order", () => {
    const page = oneRowPage(
      [50, 150, 250, 350],
      [
        text("Drawing", 60, 150),
        text("Revision", 160, 150),
        text("Date", 260, 150),
      ],
    );
    expect(cellTexts(page)).toEqual([]);
  });

  it("leaves a frame whose columns are mostly empty, such as a chart's gridlines, as text", () => {
    const page = oneRowPage(
      [50, 150, 250, 350],
      [text("label", 60, 180), text("wrapped", 60, 168)],
    );
    expect(cellTexts(page)).toEqual([]);
  });
});
