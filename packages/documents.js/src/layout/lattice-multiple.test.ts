import { describe, expect, it } from "vitest";
import type { LayoutItem } from "pdf-codec";
import {
  MAX_STROKES_PER_AXIS,
  detectGridLattice,
  detectGridLattices,
  extractLineCandidates,
} from "./lattice";

const BLACK = { r: 0, g: 0, b: 0 };

function line(
  x1Pt: number,
  y1Pt: number,
  x2Pt: number,
  y2Pt: number,
): LayoutItem {
  return { kind: "line", x1Pt, y1Pt, x2Pt, y2Pt, color: BLACK, widthPt: 1 };
}

function rect(
  xPt: number,
  yPt: number,
  widthPt: number,
  heightPt: number,
): LayoutItem {
  return { kind: "rect", xPt, yPt, widthPt, heightPt, fill: BLACK };
}

describe("detectGridLattices: several tables drawn on one page", () => {
  /** A drawn grid of `rows` by `columns` equal cells whose top-left corner is (xPt, yPt), as stroked lines. */
  function grid(
    xPt: number,
    yPt: number,
    widthPt: number,
    heightPt: number,
    rows: number,
    columns: number,
  ): LayoutItem[] {
    const items: LayoutItem[] = [];
    for (let row = 0; row <= rows; row += 1) {
      const y = yPt - (heightPt / rows) * row;
      items.push(line(xPt, y, xPt + widthPt, y));
    }
    for (let column = 0; column <= columns; column += 1) {
      const x = xPt + (widthPt / columns) * column;
      items.push(line(x, yPt, x, yPt - heightPt));
    }
    return items;
  }

  const upper = grid(20, 700, 300, 120, 3, 3);
  const lower = grid(20, 400, 300, 90, 3, 3);

  it("returns every closed grid, top to bottom, where detectGridLattice keeps the largest", () => {
    const lattices = detectGridLattices([...lower, ...upper]);

    expect(lattices.map((lattice) => lattice.rowBoundariesDescPt)).toEqual([
      [700, 660, 620, 580],
      [400, 370, 340, 310],
    ]);
    expect(
      detectGridLattice([...lower, ...upper])?.rowBoundariesDescPt,
    ).toEqual([700, 660, 620, 580]);
  });

  it("keeps each grid's strokes to itself", () => {
    const [first, second] = detectGridLattices([...upper, ...lower]);

    expect(first?.sourceItems.size).toBe(upper.length);
    expect(second?.sourceItems.size).toBe(lower.length);
  });

  it("returns nothing for a page with no closed grid", () => {
    expect(detectGridLattices([line(20, 700, 320, 700)])).toEqual([]);
  });
});

describe("detectGridLattices: a boundary drawn in pieces", () => {
  // Three rows by three columns whose last column is one cell spanning all three rows: the row rules stop at the last column, so its right border is drawn as one piece per row and the middle piece meets no rule at all.
  const items: LayoutItem[] = [
    line(0, 100, 300, 100),
    line(0, 70, 200, 70),
    line(0, 40, 200, 40),
    line(0, 10, 300, 10),
    line(0, 10, 0, 100),
    line(100, 10, 100, 100),
    line(200, 10, 200, 100),
    line(300, 70, 300, 100),
    line(300, 40, 300, 70),
    line(300, 10, 300, 40),
  ];

  it("reads the pieces as the one border they are, so the table closes", () => {
    const [lattice] = detectGridLattices(items);

    expect(lattice?.rowBoundariesDescPt).toEqual([100, 70, 40, 10]);
    expect(lattice?.columnBoundariesAscPt).toEqual([0, 100, 200, 300]);
  });

  it("does not join pieces that leave a gap between them", () => {
    const gapped = items.map((item) =>
      item.kind === "line" && item.x1Pt === 300 && item.y1Pt === 40
        ? line(300, 40, 300, 60)
        : item,
    );

    expect(detectGridLattices(gapped)).toHaveLength(0);
  });
});

describe("detectGridLattices: a table continuing onto the next page", () => {
  // Three rows by three columns drawn cell by cell, the side borders one piece per row. The table's next row starts at the foot of the page: its first cell's top is the grid's bottom rule, its left border runs on below the grid as one more piece, and a rule under that first cell alone closes it there.
  const table: LayoutItem[] = [100, 70, 40, 10].flatMap((y) => [
    line(0, y, 100, y),
    line(100, y, 200, y),
    line(200, y, 300, y),
  ]);
  for (const x of [0, 100, 200, 300]) {
    for (const [low, high] of [
      [70, 100],
      [40, 70],
      [10, 40],
    ] as const) {
      table.push(line(x, low, x, high));
    }
  }
  const stub = [line(0, -5, 0, 10), line(0, -5, 100, -5)];

  it("reads the grid the table closes, leaving out the stub under one cell", () => {
    const [lattice] = detectGridLattices([...table, ...stub]);

    expect(lattice?.rowBoundariesDescPt).toEqual([100, 70, 40, 10]);
    expect(lattice?.columnBoundariesAscPt).toEqual([0, 100, 200, 300]);
  });

  it("reads the stub's rule as no boundary of the table", () => {
    const [lattice] = detectGridLattices([...table, ...stub]);

    expect(lattice?.sourceItems.has(stub[1]!)).toBe(false);
  });

  it("reads the grid above an open last row whose rule is drawn under its last cell alone", () => {
    // Every border runs on down to the foot of the page and a rule closes only the last column there, as a table whose last column ends on this page and whose other cells continue on the next.
    const open = [
      line(0, -5, 0, 10),
      line(100, -5, 100, 10),
      line(200, -5, 200, 10),
      line(300, -5, 300, 10),
      line(200, -5, 300, -5),
    ];

    const [lattice] = detectGridLattices([...table, ...open]);

    expect(lattice?.rowBoundariesDescPt).toEqual([100, 70, 40, 10]);
    expect(lattice?.columnBoundariesAscPt).toEqual([0, 100, 200, 300]);
  });

  it("reads the grid below a first row the previous page opened, its rule drawn over one cell alone", () => {
    const opened = [
      line(0, 100, 0, 115),
      line(200, 100, 200, 115),
      line(0, 115, 100, 115),
    ];

    const [lattice] = detectGridLattices([...table, ...opened]);

    expect(lattice?.rowBoundariesDescPt).toEqual([100, 70, 40, 10]);
  });

  it("takes off no column boundary, so a side border that stops short leaves the grid unclosed", () => {
    const shortRight = table.filter(
      (item) =>
        !(item.kind === "line" && item.x1Pt === 300 && item.y1Pt === 10),
    );

    expect(detectGridLattices(shortRight)).toHaveLength(0);
  });
});

describe("a page drawing more strokes on one axis than clustering reads", () => {
  it("is read as having no lattice, rather than spending a pair test on every pair of its strokes", () => {
    const grid: LayoutItem[] = [
      line(20, 700, 320, 700),
      line(20, 600, 320, 600),
      line(20, 500, 320, 500),
      line(20, 700, 20, 500),
      line(170, 700, 170, 500),
      line(320, 700, 320, 500),
    ];
    const flood = Array.from({ length: MAX_STROKES_PER_AXIS + 1 }, (_, index) =>
      line(20 + index * 0.01, 300, 40 + index * 0.01, 300),
    );

    expect(detectGridLattices(grid)).toHaveLength(1);
    expect(detectGridLattices([...grid, ...flood])).toEqual([]);
  });
});

describe("detectGridLattices: borders drawn as filled rects meeting at corner squares", () => {
  /**
   * The items of a table whose every cell edge is a filled rect `thicknessPt` thick, stopping half a thickness short of each grid corner, and whose every corner is a filled square of that side, as a word processor's PDF export draws a table. Unless `mergedLastColumn` is false, the last column is one cell spanning every row but the header, so the row rules stop at it and the pieces of its right border between them meet no rule.
   * @param rowsDescPt - the row boundaries, top first
   * @param thicknessPt - the side of each corner square and the short side of each edge rect
   * @param mergedLastColumn - whether the last column is one cell below the header
   * @returns the edge rects and corner squares
   */
  function cellBorderedTable(
    rowsDescPt: readonly number[],
    thicknessPt: number,
    mergedLastColumn = true,
  ): LayoutItem[] {
    const columnsPt = [0, 100, 200, 300];
    const half = thicknessPt / 2;
    const items: LayoutItem[] = [];
    rowsDescPt.forEach((yPt, rowIndex) => {
      const insideMergedCell =
        mergedLastColumn && rowIndex > 1 && rowIndex < rowsDescPt.length - 1;
      columnsPt.slice(1).forEach((rightPt, index) => {
        const leftPt = columnsPt[index]!;
        if (insideMergedCell && index === columnsPt.length - 2) {
          return;
        }
        items.push(
          rect(
            leftPt + half,
            yPt - half,
            rightPt - leftPt - thicknessPt,
            thicknessPt,
          ),
        );
      });
    });
    for (const xPt of columnsPt) {
      for (const yPt of rowsDescPt) {
        items.push(rect(xPt - half, yPt - half, thicknessPt, thicknessPt));
      }
      rowsDescPt.slice(1).forEach((bottomPt, index) => {
        const topPt = rowsDescPt[index]!;
        items.push(
          rect(
            xPt - half,
            bottomPt + half,
            thicknessPt,
            topPt - bottomPt - thicknessPt,
          ),
        );
      });
    }
    return items;
  }

  // Header, three rows of the first two columns, and the merged last column.
  const REGION_COUNT = 3 + 3 * 2 + 1;

  it("reads a border whose corner squares are wider than the tolerance pieces of one boundary are joined by", () => {
    const rowsDescPt = [100, 80, 62, 44, 26];
    const [lattice] = detectGridLattices(cellBorderedTable(rowsDescPt, 0.96));

    expect(lattice?.rowBoundariesDescPt).toEqual(rowsDescPt);
    expect(lattice?.columnBoundariesAscPt).toEqual([0, 100, 200, 300]);
    expect(lattice?.regions).toHaveLength(REGION_COUNT);
    expect(lattice?.regions).toContainEqual({
      rowStart: 1,
      rowEnd: 4,
      colStart: 2,
      colEnd: 3,
    });
  });

  it("counts the corner squares towards a border's coverage, so rows set close together still divide", () => {
    const rowsDescPt = [100, 90, 82, 74, 66];
    const [lattice] = detectGridLattices(cellBorderedTable(rowsDescPt, 0.96));

    expect(lattice?.rowBoundariesDescPt).toEqual(rowsDescPt);
    expect(lattice?.regions).toHaveLength(REGION_COUNT);
  });

  it("joins edges to the rules they meet through a corner square thicker than the crossing tolerance", () => {
    const rowsDescPt = [100, 80, 62, 44, 26];
    const [lattice] = detectGridLattices(cellBorderedTable(rowsDescPt, 1.2));

    expect(lattice?.rowBoundariesDescPt).toEqual(rowsDescPt);
    expect(lattice?.regions).toHaveLength(REGION_COUNT);
  });

  it("does not bridge a gap wider than the square lying in it", () => {
    const pieces = [
      rect(0, 99.5, 40, 1),
      rect(40, 99.5, 1, 1),
      rect(45, 99.5, 55, 1),
    ];

    expect(
      extractLineCandidates(pieces).map(({ x1Pt, x2Pt }) => [x1Pt, x2Pt]),
    ).toEqual([
      [0, 41],
      [45, 100],
    ]);
  });

  it("does not extend an edge by a square off its centre line", () => {
    const pieces = [rect(0, 99.5, 40, 1), rect(40, 101, 1, 1)];

    expect(
      extractLineCandidates(pieces).map(({ x1Pt, x2Pt }) => [x1Pt, x2Pt]),
    ).toEqual([[0, 40]]);
  });

  it("keeps a grid its strokes close as drawn when joining them through corner squares ties it to a frame that does not close", () => {
    const rowsDescPt = [100, 80, 62, 44, 26];
    // A frame above the table, its sides running down only to the table's top, tied to the table's top-left corner by a stroke that stops further from the table's top rule than the crossing tolerance and reaches it only through a corner square.
    const frameThicknessPt = 1.2;
    const half = frameThicknessPt / 2;
    const frame = [
      rect(-50, 130 - half, 400, frameThicknessPt),
      rect(-50 - half, 100, frameThicknessPt, 30),
      rect(350 - half, 100, frameThicknessPt, 30),
      rect(-half, 100 + half, frameThicknessPt, 30 - frameThicknessPt),
      rect(-half, 100 - half, frameThicknessPt, frameThicknessPt),
      rect(-half, 130 - half, frameThicknessPt, frameThicknessPt),
    ];
    const lattices = detectGridLattices([
      ...cellBorderedTable(rowsDescPt, 0.96, false),
      ...frame,
    ]);

    expect(lattices).toHaveLength(1);
    expect(lattices[0]?.rowBoundariesDescPt).toEqual(rowsDescPt);
    expect(lattices[0]?.columnBoundariesAscPt).toEqual([0, 100, 200, 300]);
  });
});
