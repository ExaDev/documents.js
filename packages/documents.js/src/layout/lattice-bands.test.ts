import { describe, expect, it } from "vitest";
import type { LayoutItem } from "pdf-codec";
import { detectGridLattice } from "./lattice";

const BLACK = { r: 0, g: 0, b: 0 };

function line(
  x1Pt: number,
  y1Pt: number,
  x2Pt: number,
  y2Pt: number,
): LayoutItem {
  return { kind: "line", x1Pt, y1Pt, x2Pt, y2Pt, color: BLACK, widthPt: 1 };
}

/** A two-row, two-column grid of 1pt stroked lines, rows at 30, 20 and 10, columns at 10, 20 and 30; the top rule first. */
function fullGrid(): LayoutItem[] {
  return [
    line(10, 30, 30, 30),
    line(10, 20, 30, 20),
    line(10, 10, 30, 10),
    line(10, 10, 10, 30),
    line(20, 10, 20, 30),
    line(30, 10, 30, 30),
  ];
}

describe("dedupeAxisLines: strokes drawn across a band (through detectGridLattice)", () => {
  it("reads two strokes whose bands overlap as one boundary, lying on the first of equal thickness", () => {
    // Two 1pt strokes 0.6pt apart overlap across 0.4pt.
    const overlapping = [...fullGrid(), line(10, 20.6, 30, 20.6)];
    expect(detectGridLattice(overlapping)?.rowBoundariesDescPt).toEqual([
      30, 20.6, 10,
    ]);
  });

  it("keeps two strokes apart when their bands leave a gap past the tolerance", () => {
    // 1.6pt apart, two 1pt strokes leave a 0.6pt gap, so the lattice gains a row.
    const far = [...fullGrid(), line(10, 21.6, 30, 21.6)];
    expect(detectGridLattice(far)?.rowBoundariesDescPt).toEqual([
      30, 21.6, 20, 10,
    ]);
  });

  it("reads a strip of shading drawn against a thick rule as part of that rule, not a row of its own", () => {
    // A 1.44pt rule over a 0.12pt strip of a header cell's shading drawn
    // directly under it, over the first column only, as a word processor's
    // PDF export draws a shaded cell. The strip's centre is 0.78pt from the
    // rule's, but the two bands touch, and the boundary lies on the rule.
    const strip: LayoutItem = {
      kind: "rect",
      xPt: 10,
      yPt: 29.16,
      widthPt: 10,
      heightPt: 0.12,
      fill: { r: 0.75, g: 0.75, b: 0.75 },
    };
    const rule: LayoutItem = {
      kind: "rect",
      xPt: 10,
      yPt: 29.28,
      widthPt: 20,
      heightPt: 1.44,
      fill: BLACK,
    };
    const grid = fullGrid().map((item, i) => (i === 0 ? rule : item));
    expect(detectGridLattice([...grid, strip])?.rowBoundariesDescPt).toEqual([
      30, 20, 10,
    ]);
  });
});
