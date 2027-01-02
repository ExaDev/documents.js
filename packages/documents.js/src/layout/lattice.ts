import type { LayoutItem, LayoutRect } from "pdf-codec";

// The short-axis thickness under which a filled LayoutRect reads as a drawn line rather than a genuinely filled 2D block — see extractLineCandidates' own module comment for the real-world producer pattern this exists for. 3pt comfortably covers the observed 0.12-2.30pt range of real gridline-rect thicknesses while still excluding an ordinary filled cell/shading block, which is wide AND tall, not thin on exactly one axis.
export const RECT_LINE_THICKNESS_TOLERANCE_PT = 3;

// Gridline-lattice detection over a page's recovered geometry: the one place this package decides that a set of drawn strokes genuinely IS a printed grid rather than a scatter of unrelated rules. Lives in its own module because THREE reconstruction directions now share it — reconstructSpreadsheet (where the lattice's own line positions become cell boundaries directly), and reconstructWordprocessing/reconstructPresentation (where drawn rules are the only signal permitted to synthesize a ContentTable: an unambiguously detected lattice, or the horizontal rules of a table ruled only between its rows, whose columns ruled-rows.ts takes from the gutters its rows share; text alignment alone deliberately is not).
//
// Every threshold here is a deliberately conservative one: a false negative leaves content as ordinary paragraphs/cells, which is merely a missed improvement, while a false positive invents a structure the source never had. The bar is therefore "unambiguously a grid", not "plausibly a grid".
//
// A real printed table's rows do not all have to share one uniform column layout (ExaDev/documents.js#810): a title-block or "field: value" style table routinely has some cells spanning several of the table's own columns or rows, so an individual boundary segment genuinely only needs to run as far as the cells either side of it actually require — not the whole table's own width or height. Detection therefore works in three passes: first, every candidate line on the page is partitioned into the connected components its own crossings define (clusterSegments), so a page-wide header/footer rule or a caption underline that never actually reaches the table's own column lines cannot contaminate it (ExaDev/documents.js#1077); second, within each cluster, does its outer perimeter close into one genuine rectangle at all (hasClosedOuterRectangle); third, for every pair of atomic cells inside that rectangle, is there an actual drawn stroke separating them (findCellRegions) — two atomic cells with no stroke between them are one merged cell (a colSpan/rowSpan region), not two. The perimeter/cell-region checks replace an earlier, simpler rule that compared every candidate boundary's own span against the single longest one found anywhere on the axis, which rejected a genuine table the moment any one row or column's own cells were narrower than the table's widest row.

export interface LineSegment {
  readonly item: LayoutItem;
  readonly x1Pt: number;
  readonly y1Pt: number;
  readonly x2Pt: number;
  readonly y2Pt: number;
  /** How thick the stroke is drawn across its length: a line's or a stroked path's width, a thin rect's short side. */
  readonly thicknessPt: number;
}

// A stroke reaches this function as either of two genuinely different LayoutItem shapes, and both must be accepted for detection to behave identically across producers. pdf-codec's own interpret.ts recovers an open, single-straight-segment, stroke-only subpath as a real LayoutLine (its shape-pattern detection, see that package's own README), so a gridline written by src/layout/sheets.ts's renderGridlines comes back from a genuine PDF round trip as a LayoutLine — but a stroke that misses that pattern for any reason (several segments in one subpath, a subpath that is also filled) still arrives as a generic LayoutPath, and a LayoutDocument built by hand or by a producer other than readPdf may carry either. Accepting both is what makes a hand-built fixture and a real round-tripped document detect the same way.
//
// A third real shape joins these two: several production PDF generators draw a table's gridlines as a thin FILLED rectangle rather than a genuinely stroked line/path at all — confirmed directly against real-world documents, where every observed gridline rect measured 0.12-2.30pt thick on its short axis. RECT_LINE_THICKNESS_TOLERANCE_PT (below) draws the line between "this rect IS a drawn line, just filled instead of stroked" and "this rect is a genuinely filled 2D block" (a shaded cell background, a coloured panel) — a rect thin on exactly one axis is the former, read as one line segment along its long axis; a rect that is thin on neither axis (a filled block) contributes no segment.
//
// A rect as thin as a line on both axes and as wide as it is tall is a corner joint: a word processor exporting a table whose borders are drawn per cell stops each edge rect half a thickness short of the grid corner and fills the corner with a square of the rule's own thickness. On its own a joint is no segment, but it is part of the rule: each segment is extended over a joint that abuts one of its ends on its own centre line (`throughCornerJoints`), so the pieces of one border meet end to end and an edge reaches the rule crossing it, whatever the rule's thickness. Without that, a rule thicker than POSITION_DEDUPE_TOLERANCE_PT leaves a gap at every corner, and the pieces of a border beside a cell spanning several rows, which no rule crosses, are read as unrelated strokes, so the table's outer rectangle never closes.
export function extractLineCandidates(
  items: readonly LayoutItem[],
): LineSegment[] {
  const { segments, joints } = strokesAndJoints(items);
  return throughJoints(segments, joints);
}

/** The page's strokes as line segments, each as drawn, and its corner joints apart from them (`isCornerJoint`). */
function strokesAndJoints(items: readonly LayoutItem[]): {
  segments: LineSegment[];
  joints: LayoutRect[];
} {
  const segments: LineSegment[] = [];
  const joints: LayoutRect[] = [];
  for (const item of items) {
    if (item.kind === "line") {
      segments.push({
        item,
        x1Pt: item.x1Pt,
        y1Pt: item.y1Pt,
        x2Pt: item.x2Pt,
        y2Pt: item.y2Pt,
        thicknessPt: item.widthPt,
      });
      continue;
    }
    if (
      item.kind === "path" &&
      item.stroke !== undefined &&
      item.subpaths.length === 1
    ) {
      const subpath = item.subpaths[0]!;
      if (
        subpath.segments.length === 1 &&
        subpath.segments[0]!.kind === "line"
      ) {
        const segment = subpath.segments[0]!;
        segments.push({
          item,
          x1Pt: subpath.startXPt,
          y1Pt: subpath.startYPt,
          x2Pt: segment.xPt,
          y2Pt: segment.yPt,
          thicknessPt: item.stroke.widthPt,
        });
      }
      continue;
    }
    if (item.kind === "rect") {
      const isThinEnoughToBeALine =
        Math.min(item.widthPt, item.heightPt) <=
        RECT_LINE_THICKNESS_TOLERANCE_PT;
      if (isCornerJoint(item)) {
        joints.push(item);
      } else if (isThinEnoughToBeALine && item.widthPt > item.heightPt) {
        const midYPt = item.yPt + item.heightPt / 2;
        segments.push({
          item,
          x1Pt: item.xPt,
          y1Pt: midYPt,
          x2Pt: item.xPt + item.widthPt,
          y2Pt: midYPt,
          thicknessPt: item.heightPt,
        });
      } else if (isThinEnoughToBeALine && item.heightPt > item.widthPt) {
        const midXPt = item.xPt + item.widthPt / 2;
        segments.push({
          item,
          x1Pt: midXPt,
          y1Pt: item.yPt,
          x2Pt: midXPt,
          y2Pt: item.yPt + item.heightPt,
          thicknessPt: item.widthPt,
        });
      }
    }
  }
  return { segments, joints };
}

/** `segments`, each extended over the joints abutting its ends (`throughCornerJoints`). */
function throughJoints(
  segments: readonly LineSegment[],
  joints: readonly LayoutRect[],
): LineSegment[] {
  if (joints.length === 0) {
    return [...segments];
  }
  const jointsByCell = jointsByUnitCell(joints);
  return segments.map((segment) => throughCornerJoints(segment, jointsByCell));
}

/** Whether `rect` is a corner joint: as thin as a line on both axes, and as wide as it is tall to within the rounding a boundary's position is read to. */
function isCornerJoint(rect: LayoutRect): boolean {
  return (
    Math.max(rect.widthPt, rect.heightPt) <= RECT_LINE_THICKNESS_TOLERANCE_PT &&
    Math.abs(rect.widthPt - rect.heightPt) <= POSITION_DEDUPE_TOLERANCE_PT
  );
}

/** The key of the one-point cell of the page `(xPt, yPt)` rounds into. */
function unitCellKey(xPt: number, yPt: number): string {
  return `${Math.round(xPt)}:${Math.round(yPt)}`;
}

/** `joints` by the one-point cell each one's centre rounds into, so a segment's end looks up the few joints near it rather than every joint on the page. */
function jointsByUnitCell(
  joints: readonly LayoutRect[],
): ReadonlyMap<string, readonly LayoutRect[]> {
  const byCell = new Map<string, LayoutRect[]>();
  for (const joint of joints) {
    const key = unitCellKey(
      joint.xPt + joint.widthPt / 2,
      joint.yPt + joint.heightPt / 2,
    );
    const cell = byCell.get(key);
    if (cell === undefined) {
      byCell.set(key, [joint]);
    } else {
      cell.push(joint);
    }
  }
  return byCell;
}

/**
 * `segment` extended over each corner joint abutting one of its ends on its own centre line.
 *
 * A joint abuts an end when its extent along the segment's axis starts within POSITION_DEDUPE_TOLERANCE_PT of the end and runs past it, and its centre lies within that tolerance of the segment's centre line. A joint is never more than RECT_LINE_THICKNESS_TOLERANCE_PT on a side, so its centre lies within that distance of an end it abuts, and only the cells that close to the end are read. An end is extended over one joint: a joint ends a stroke, so nothing past it is reached through it, and a gap wider than the joint lying in it stays a gap.
 * @param segment - a candidate line segment
 * @param jointsByCell - the page's joints, keyed as `jointsByUnitCell` keys them
 * @returns the segment extended at each end a joint abuts, running low to high along its axis; a segment no joint abuts, or on neither axis, unchanged
 */
function throughCornerJoints(
  segment: LineSegment,
  jointsByCell: ReadonlyMap<string, readonly LayoutRect[]>,
): LineSegment {
  const horizontal =
    Math.abs(segment.y2Pt - segment.y1Pt) <= AXIS_ALIGNMENT_TOLERANCE_PT;
  const vertical =
    Math.abs(segment.x2Pt - segment.x1Pt) <= AXIS_ALIGNMENT_TOLERANCE_PT;
  if (horizontal === vertical) {
    return segment;
  }
  // Along: the coordinate the segment runs along; across: its fixed centre line.
  const acrossPt = horizontal
    ? (segment.y1Pt + segment.y2Pt) / 2
    : (segment.x1Pt + segment.x2Pt) / 2;
  let lowPt = horizontal
    ? Math.min(segment.x1Pt, segment.x2Pt)
    : Math.min(segment.y1Pt, segment.y2Pt);
  let highPt = horizontal
    ? Math.max(segment.x1Pt, segment.x2Pt)
    : Math.max(segment.y1Pt, segment.y2Pt);
  const jointsNear = (alongPt: number): LayoutRect[] => {
    const near: LayoutRect[] = [];
    for (
      let along = Math.floor(alongPt - RECT_LINE_THICKNESS_TOLERANCE_PT);
      along <= Math.ceil(alongPt + RECT_LINE_THICKNESS_TOLERANCE_PT);
      along++
    ) {
      for (
        let across = Math.floor(acrossPt - POSITION_DEDUPE_TOLERANCE_PT);
        across <= Math.ceil(acrossPt + POSITION_DEDUPE_TOLERANCE_PT);
        across++
      ) {
        const key = horizontal
          ? unitCellKey(along, across)
          : unitCellKey(across, along);
        const cell = jointsByCell.get(key);
        if (cell !== undefined) {
          for (const joint of cell) {
            near.push(joint);
          }
        }
      }
    }
    return near;
  };
  const extentOf = (joint: LayoutRect): { startPt: number; endPt: number } =>
    horizontal
      ? { startPt: joint.xPt, endPt: joint.xPt + joint.widthPt }
      : { startPt: joint.yPt, endPt: joint.yPt + joint.heightPt };
  const onCentreLine = (joint: LayoutRect): boolean =>
    Math.abs(
      (horizontal
        ? joint.yPt + joint.heightPt / 2
        : joint.xPt + joint.widthPt / 2) - acrossPt,
    ) <= POSITION_DEDUPE_TOLERANCE_PT;
  const originalLowPt = lowPt;
  const originalHighPt = highPt;
  for (const joint of jointsNear(originalHighPt)) {
    const { startPt, endPt } = extentOf(joint);
    if (
      onCentreLine(joint) &&
      startPt <= originalHighPt + POSITION_DEDUPE_TOLERANCE_PT &&
      endPt > originalHighPt
    ) {
      highPt = Math.max(highPt, endPt);
    }
  }
  for (const joint of jointsNear(originalLowPt)) {
    const { startPt, endPt } = extentOf(joint);
    if (
      onCentreLine(joint) &&
      endPt >= originalLowPt - POSITION_DEDUPE_TOLERANCE_PT &&
      startPt < originalLowPt
    ) {
      lowPt = Math.min(lowPt, startPt);
    }
  }
  if (lowPt === originalLowPt && highPt === originalHighPt) {
    return segment;
  }
  return horizontal
    ? {
        item: segment.item,
        x1Pt: lowPt,
        y1Pt: acrossPt,
        x2Pt: highPt,
        y2Pt: acrossPt,
        thicknessPt: segment.thicknessPt,
      }
    : {
        item: segment.item,
        x1Pt: acrossPt,
        y1Pt: lowPt,
        x2Pt: acrossPt,
        y2Pt: highPt,
        thicknessPt: segment.thicknessPt,
      };
}

// Tolerance for treating a segment as exactly horizontal/vertical — generous enough to absorb the sub-point rounding a real PDF content-stream number format (4 decimal places, pdf-codec's serialize.ts) introduces on a round trip, tight enough that a genuinely diagonal line (a chart axis, a decorative rule) is never misread as a gridline.
const AXIS_ALIGNMENT_TOLERANCE_PT = 0.5;

// A stray tick mark or cell-border fragment is not evidence of a page-spanning gridline lattice — only a segment at least this long is considered a lattice candidate at all.
const MIN_GRIDLINE_LENGTH_PT = 4;

interface AxisSegment {
  readonly axis: "horizontal" | "vertical";
  readonly position: number; // y for a horizontal candidate, x for a vertical one
  readonly startPt: number; // the segment's own extent along its own axis, low end
  readonly endPt: number; // ... and high end
  readonly thicknessPt: number; // how thick the stroke is drawn across its axis
  readonly item: LayoutItem;
}

function classifyAxisLine(seg: LineSegment): AxisSegment | undefined {
  const dx = Math.abs(seg.x2Pt - seg.x1Pt);
  const dy = Math.abs(seg.y2Pt - seg.y1Pt);
  if (dy <= AXIS_ALIGNMENT_TOLERANCE_PT && dx >= MIN_GRIDLINE_LENGTH_PT) {
    return {
      axis: "horizontal",
      position: (seg.y1Pt + seg.y2Pt) / 2,
      startPt: Math.min(seg.x1Pt, seg.x2Pt),
      endPt: Math.max(seg.x1Pt, seg.x2Pt),
      thicknessPt: seg.thicknessPt,
      item: seg.item,
    };
  }
  if (dx <= AXIS_ALIGNMENT_TOLERANCE_PT && dy >= MIN_GRIDLINE_LENGTH_PT) {
    return {
      axis: "vertical",
      position: (seg.x1Pt + seg.x2Pt) / 2,
      startPt: Math.min(seg.y1Pt, seg.y2Pt),
      endPt: Math.max(seg.y1Pt, seg.y2Pt),
      thicknessPt: seg.thicknessPt,
      item: seg.item,
    };
  }
  return undefined;
}

// Positions within this of each other are the same drawn boundary, not two distinct ones — generous enough to absorb the same sub-point PDF rounding AXIS_ALIGNMENT_TOLERANCE_PT above already accounts for. Reused as the "these two collinear segments touch" threshold in mergedRanges below, for the same reason: two cell borders meeting at a shared corner are one continuous boundary, and only rounding stands between their endpoints coinciding exactly.
const POSITION_DEDUPE_TOLERANCE_PT = 0.5;

interface Range {
  readonly startPt: number;
  readonly endPt: number;
}

interface AxisLine {
  readonly position: number;
  // Every maximal contiguous run formed by the segments drawn at this position, merging any two that overlap or touch (see mergedRanges) — NOT collapsed to a single "best" span, because a boundary genuinely covering only PART of the table's own width/height (a row whose own cells are narrower than a wider neighbour, ExaDev/documents.js#810) is exactly the case this module now has to represent rather than discard.
  readonly ranges: readonly Range[];
  readonly items: readonly LayoutItem[];
}

// Every maximal contiguous run formed by a set of collinear segments, merging any two that overlap or touch. This is what makes a table whose borders are drawn PER CELL (src/layout/shared.ts's own border emission draws one segment per cell edge, not one line across the whole row) measure the same span a single full-width gridline would — without it, a three-column table's horizontal boundary would measure only one cell's width. Merging is pure geometry, not inference: two touching collinear strokes genuinely are one drawn boundary. A deliberately non-contiguous set (a dashed rule drawn as separate dashes with real gaps, or two genuinely separate row boundaries that happen to share a dedupe bucket) keeps its own gaps rather than being silently bridged into one run.
function mergedRanges(segments: readonly AxisSegment[]): Range[] {
  const sorted = [...segments].sort((a, b) => a.startPt - b.startPt);
  const ranges: { startPt: number; endPt: number }[] = [
    { startPt: sorted[0]!.startPt, endPt: sorted[0]!.endPt },
  ];
  for (const segment of sorted.slice(1)) {
    const last = ranges[ranges.length - 1]!;
    if (segment.startPt <= last.endPt + POSITION_DEDUPE_TOLERANCE_PT) {
      last.endPt = Math.max(last.endPt, segment.endPt);
    } else {
      ranges.push({ startPt: segment.startPt, endPt: segment.endPt });
    }
  }
  return ranges;
}

// Groups the strokes drawn along one boundary into one boundary each (measuring every boundary's own drawn coverage across all the segments at it, see mergedRanges) and sorts them: descending for rows (PDF y grows upward, so the FIRST row boundary is the largest y, i.e. the top of the grid), ascending for columns (left to right). Two strokes are one boundary when the bands they are drawn across lie within POSITION_DEDUPE_TOLERANCE_PT of each other, the tolerance collinear pieces of one boundary are joined by along it (mergedRanges): a stroke drawn thick, or a strip of a cell's shading drawn against a rule, is then part of that rule rather than a boundary of its own a fraction of a point away, which would cut a row too thin to hold a line of text. A boundary lies on its thickest stroke.
function dedupeAxisLines(
  segments: readonly AxisSegment[],
  descending: boolean,
): AxisLine[] {
  const sorted = [...segments].sort((a, b) =>
    descending ? b.position - a.position : a.position - b.position,
  );
  const groups: { band: Range; members: AxisSegment[] }[] = [];
  for (const candidate of sorted) {
    const band = {
      startPt: candidate.position - candidate.thicknessPt / 2,
      endPt: candidate.position + candidate.thicknessPt / 2,
    };
    const last = groups[groups.length - 1];
    if (
      last !== undefined &&
      band.startPt <= last.band.endPt + POSITION_DEDUPE_TOLERANCE_PT &&
      last.band.startPt <= band.endPt + POSITION_DEDUPE_TOLERANCE_PT
    ) {
      last.members.push(candidate);
      last.band = {
        startPt: Math.min(last.band.startPt, band.startPt),
        endPt: Math.max(last.band.endPt, band.endPt),
      };
    } else {
      groups.push({ band, members: [candidate] });
    }
  }
  return groups.map(({ members }) => ({
    position: members.reduce((thickest, member) =>
      member.thicknessPt > thickest.thicknessPt ? member : thickest,
    ).position,
    ranges: mergedRanges(members),
    items: members.map((segment) => segment.item),
  }));
}

// At least 2 bounded rows/columns (3 boundary lines) before this counts as a lattice at all — fewer is a page border or a couple of decorative rules, not a printed grid.
export const MIN_GRIDLINE_COUNT_PER_AXIS = 3;

// How much of a target stretch (the outer perimeter's own opposite extent, or one atomic cell's own edge) a single drawn run must cover before it counts as genuinely closing/dividing there. Applied at two different scales by the two checks below — the outer rectangle's own four sides, and every interior cell-to-cell edge — but it is the same question at heart: is there a real, (near-)unbroken stroke across this stretch, or only a fragment of one. 0.9 is generous enough to tolerate the sub-point rounding a real round trip introduces while still rejecting a scatter of unrelated short strokes.
export const EDGE_COVERAGE_RATIO = 0.9;

// The total drawn overlap with [aPt, bPt], as a fraction of that target's length — the SUM of every range's own intersection with the target, not just the longest single run (ExaDev/documents.js#1077: a real border interrupted by one genuine gap — e.g. a single row whose own side rule a producer never drew — is still overwhelmingly a drawn boundary, and scoring it by its longest unbroken piece alone halves its coverage for one missing segment out of many). Ranges arrive from mergedRanges, which has already fused every pair that touches or overlaps, so whatever gaps remain between them are real and this sum can never double-count.
function unionCoverageRatio(
  ranges: readonly Range[],
  aPt: number,
  bPt: number,
): number {
  const lo = Math.min(aPt, bPt);
  const hi = Math.max(aPt, bPt);
  if (hi <= lo) {
    return 1;
  }
  let coveredPt = 0;
  for (const range of ranges) {
    const overlapLo = Math.max(range.startPt, lo);
    const overlapHi = Math.min(range.endPt, hi);
    if (overlapHi > overlapLo) {
      coveredPt += overlapHi - overlapLo;
    }
  }
  return coveredPt / (hi - lo);
}

// The lattice's own outer perimeter must be a genuinely closed rectangle: the topmost and bottommost row boundaries must each nearly fully span the columns' own outer extent, and the leftmost and rightmost column boundaries must each nearly fully span the rows' own outer extent. This is the "these are unrelated strokes that happen to coexist on the page" guard the old whole-axis span-consistency rule used to provide — but scoped to the four edges that actually decide whether a table's own outer box exists, so an interior row or column genuinely narrower than its neighbours (ExaDev/documents.js#810) is no longer judged by the same yardstick.
function hasClosedOuterRectangle(
  rowLines: readonly AxisLine[],
  columnLines: readonly AxisLine[],
): boolean {
  const leftXPt = columnLines[0]!.position;
  const rightXPt = columnLines[columnLines.length - 1]!.position;
  const topYPt = rowLines[0]!.position;
  const bottomYPt = rowLines[rowLines.length - 1]!.position;
  return (
    unionCoverageRatio(rowLines[0]!.ranges, leftXPt, rightXPt) >=
      EDGE_COVERAGE_RATIO &&
    unionCoverageRatio(
      rowLines[rowLines.length - 1]!.ranges,
      leftXPt,
      rightXPt,
    ) >= EDGE_COVERAGE_RATIO &&
    unionCoverageRatio(columnLines[0]!.ranges, bottomYPt, topYPt) >=
      EDGE_COVERAGE_RATIO &&
    unionCoverageRatio(
      columnLines[columnLines.length - 1]!.ranges,
      bottomYPt,
      topYPt,
    ) >= EDGE_COVERAGE_RATIO
  );
}

interface ClosedGrid {
  readonly rowLines: readonly AxisLine[];
  readonly columnLines: readonly AxisLine[];
}

/**
 * The closed grid a cluster of boundaries draws: the cluster itself when its outer rectangle closes, else the grid without its top or its bottom row boundary, or both, when that one closes, or undefined.
 *
 * A table breaking across pages leaves a row open at the page's edge: its last row at the foot of a page is closed by a rule drawn under some of its columns or none, the side borders running down to it, and its first row at the head of the next is opened the same way. Joined to the borders as one boundary (`segmentsTouchCollinearly`), that open row would otherwise leave the whole table unclosed and read as prose, every row of it. So an outer row boundary that does not span the grid is taken off, once at the top and once at the bottom, and the grid tested again; nothing else is, so a grid with a gap in a side border, or a drawing whose strokes close no rectangle, stays unclosed.
 * @param rowLines - the cluster's row boundaries, top first
 * @param columnLines - the cluster's column boundaries, left first
 * @param minRowLines - the fewest row boundaries the grid may keep
 * @returns the boundaries of the closed grid, or undefined
 */
function closedGrid(
  rowLines: readonly AxisLine[],
  columnLines: readonly AxisLine[],
  minRowLines: number,
): ClosedGrid | undefined {
  if (columnLines.length < MIN_GRIDLINE_COUNT_PER_AXIS) {
    return undefined;
  }
  const leftXPt = columnLines[0]!.position;
  const rightXPt = columnLines[columnLines.length - 1]!.position;
  const spans = (line: AxisLine): boolean =>
    unionCoverageRatio(line.ranges, leftXPt, rightXPt) >= EDGE_COVERAGE_RATIO;
  const openTop = rowLines[0] !== undefined && !spans(rowLines[0]);
  const openBottom =
    rowLines[rowLines.length - 1] !== undefined &&
    !spans(rowLines[rowLines.length - 1]!);
  const candidates = [
    rowLines,
    ...(openTop ? [rowLines.slice(1)] : []),
    ...(openBottom ? [rowLines.slice(0, -1)] : []),
    ...(openTop && openBottom ? [rowLines.slice(1, -1)] : []),
  ];
  for (const rows of candidates) {
    if (
      rows.length >= minRowLines &&
      hasClosedOuterRectangle(rows, columnLines)
    ) {
      return { rowLines: rows, columnLines };
    }
  }
  return undefined;
}

// A rectangular region of the atomic grid (the finest grid the detected boundaries admit) that drawn strokes never actually divided — one real ContentTableCell, spanning more than one atomic row/column exactly when colSpan/rowSpan would (see reconstruct.ts's own recoverTable, which anchors one real cell at [rowStart, colStart] and a rowSpan continuation placeholder at the same column position in every row up to rowEnd, matching how ooxml.js's own docx/pptx table writers already expect a ContentTable to be shaped).
export interface TableRegion {
  readonly rowStart: number;
  readonly rowEnd: number; // exclusive
  readonly colStart: number;
  readonly colEnd: number; // exclusive
}

function unionFind(size: number): number[] {
  return Array.from({ length: size }, (_, i) => i);
}

function findRoot(parents: number[], index: number): number {
  let root = index;
  while (parents[root] !== root) {
    root = parents[root]!;
  }
  let current = index;
  while (parents[current] !== root) {
    const next = parents[current]!;
    parents[current] = root;
    current = next;
  }
  return root;
}

function union(parents: number[], a: number, b: number): void {
  const rootA = findRoot(parents, a);
  const rootB = findRoot(parents, b);
  if (rootA !== rootB) {
    parents[rootA] = rootB;
  }
}

// Two atomic cells with no drawn stroke between them are the same real cell (a merged colSpan/rowSpan region), so this unions every adjacent pair the geometry doesn't actually separate, then reads off the resulting regions. A region that doesn't reduce to a clean rectangle — an L-shaped or otherwise non-rectangular union, which no table cell can express — means the detected boundaries don't actually describe a consistent grid, so the whole lattice is rejected rather than guessed at (this module's own "unambiguously a grid" bar); so is a lattice whose every interior boundary turned out undrawn, collapsing the whole rectangle into one cell with no real internal structure at all.
export function findCellRegions(
  rowLines: readonly AxisLine[],
  columnLines: readonly AxisLine[],
): TableRegion[] | undefined {
  const rowCount = rowLines.length - 1;
  const colCount = columnLines.length - 1;
  const indexOf = (row: number, col: number): number => row * colCount + col;
  const parents = unionFind(rowCount * colCount);

  for (let i = 0; i < rowCount; i++) {
    const rowTopPt = rowLines[i]!.position;
    const rowBottomPt = rowLines[i + 1]!.position;
    for (let j = 0; j < colCount - 1; j++) {
      const divider = columnLines[j + 1]!;
      if (
        unionCoverageRatio(divider.ranges, rowBottomPt, rowTopPt) <
        EDGE_COVERAGE_RATIO
      ) {
        union(parents, indexOf(i, j), indexOf(i, j + 1));
      }
    }
  }
  for (let j = 0; j < colCount; j++) {
    const colLeftPt = columnLines[j]!.position;
    const colRightPt = columnLines[j + 1]!.position;
    for (let i = 0; i < rowCount - 1; i++) {
      const divider = rowLines[i + 1]!;
      if (
        unionCoverageRatio(divider.ranges, colLeftPt, colRightPt) <
        EDGE_COVERAGE_RATIO
      ) {
        union(parents, indexOf(i, j), indexOf(i + 1, j));
      }
    }
  }

  const cellsByRoot = new Map<number, { row: number; col: number }[]>();
  for (let i = 0; i < rowCount; i++) {
    for (let j = 0; j < colCount; j++) {
      const root = findRoot(parents, indexOf(i, j));
      const cells = cellsByRoot.get(root);
      if (cells === undefined) {
        cellsByRoot.set(root, [{ row: i, col: j }]);
      } else {
        cells.push({ row: i, col: j });
      }
    }
  }
  if (cellsByRoot.size <= 1) {
    return undefined;
  }
  const regions: TableRegion[] = [];
  for (const cells of cellsByRoot.values()) {
    // A manual reduce, not Math.min/max(...cells.map(...)): spreading a large array into a function call throws "Maximum call stack size exceeded" once it exceeds the JS engine's argument-count limit (V8's is roughly 65536), and a merged region can grow arbitrarily large when a page's line detection turns up a dense or malformed grid.
    let rowStart = cells[0]!.row;
    let rowEnd = cells[0]!.row;
    let colStart = cells[0]!.col;
    let colEnd = cells[0]!.col;
    for (const cell of cells) {
      rowStart = Math.min(rowStart, cell.row);
      rowEnd = Math.max(rowEnd, cell.row);
      colStart = Math.min(colStart, cell.col);
      colEnd = Math.max(colEnd, cell.col);
    }
    rowEnd += 1;
    colEnd += 1;
    if (cells.length !== (rowEnd - rowStart) * (colEnd - colStart)) {
      return undefined;
    }
    regions.push({ rowStart, rowEnd, colStart, colEnd });
  }
  regions.sort((a, b) => a.rowStart - b.rowStart || a.colStart - b.colStart);
  return regions;
}

// A horizontal and a vertical candidate belong to the same printed grid only if they actually meet — the vertical's own fixed x sits within the horizontal's drawn x-extent, and the horizontal's own fixed y sits within the vertical's drawn y-extent, both within the same rounding tolerance dedupeAxisLines/mergedRanges already use for "this is the same drawn boundary". That is exactly a real grid corner: two segments that cross or touch. Two segments on the SAME axis are joined only when they are pieces of one boundary (`segmentsTouchCollinearly`), never for being near each other; a table's own rows tie together only via a shared column line crossing both, which is also exactly why a rule that no column line ever reaches — a page-wide header/footer rule, a caption underline sitting above a table's own top edge — ends up with no crossing at all (ExaDev/documents.js#1077).
function segmentsCross(h: AxisSegment, v: AxisSegment): boolean {
  return (
    v.position >= h.startPt - POSITION_DEDUPE_TOLERANCE_PT &&
    v.position <= h.endPt + POSITION_DEDUPE_TOLERANCE_PT &&
    h.position >= v.startPt - POSITION_DEDUPE_TOLERANCE_PT &&
    h.position <= v.endPt + POSITION_DEDUPE_TOLERANCE_PT
  );
}

// Whether two candidates on one axis are pieces of one drawn boundary: at the same position, and overlapping or touching along it, by the tolerance `mergedRanges` fuses collinear strokes by.
function segmentsTouchCollinearly(a: AxisSegment, b: AxisSegment): boolean {
  return (
    Math.abs(a.position - b.position) <= POSITION_DEDUPE_TOLERANCE_PT &&
    a.startPt <= b.endPt + POSITION_DEDUPE_TOLERANCE_PT &&
    b.startPt <= a.endPt + POSITION_DEDUPE_TOLERANCE_PT
  );
}

// The most strokes of one axis a page may draw for clustering to read it: at most this squared crossing tests, and half that many collinear-pair tests per axis, which a page costs in milliseconds. A ruled table of this many rows or columns on one page is far beyond what a page prints legibly; a page past it is built to cost the reader time, not to be read as a table.
export const MAX_STROKES_PER_AXIS = 5_000;

// Partitions every classified line candidate on the page into the connected components its own crossings define (via the same union-find findCellRegions above already uses for atomic-cell merging), so detectGridLattice can test closure per cluster's own extent rather than the whole page's at once. A page routinely carries more than one genuinely unrelated set of ruled lines — a real table plus a page-wide header/footer rule, a real table plus a caption underline immediately above it that never actually reaches any of the table's own column lines — and merging every candidate on the page into one shared rowLines/columnLines set (the pre-#1077 behaviour) let page furniture define, or a caption line corrupt, the one real table's own outer rectangle. Clustering first is what keeps them apart.
function clusterSegments(
  horizontal: readonly AxisSegment[],
  vertical: readonly AxisSegment[],
): AxisSegment[][] {
  // Clustering tests every crossing and every pair on one axis, so its work grows with the square of the strokes a page draws, and a page built to draw tens of thousands of them would hold the thread. A page past the bound on either axis is read as having no lattice, as one with no ruled lines is.
  if (
    horizontal.length > MAX_STROKES_PER_AXIS ||
    vertical.length > MAX_STROKES_PER_AXIS
  ) {
    return [];
  }
  const all: AxisSegment[] = [...horizontal, ...vertical];
  const parents = unionFind(all.length);
  for (let i = 0; i < horizontal.length; i++) {
    for (let j = 0; j < vertical.length; j++) {
      if (segmentsCross(horizontal[i]!, vertical[j]!)) {
        union(parents, i, horizontal.length + j);
      }
    }
  }
  // Pieces of one drawn boundary belong together: a border drawn cell by cell leaves a piece that no crossing rule reaches where its neighbours' rules stop short (the side of a cell that spans several rows), and left alone that piece would form a cluster of its own and open the table's outer edge.
  for (const [offset, group] of [
    [0, horizontal],
    [horizontal.length, vertical],
  ] as const) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        if (segmentsTouchCollinearly(group[i]!, group[j]!)) {
          union(parents, offset + i, offset + j);
        }
      }
    }
  }
  const clusters = new Map<number, AxisSegment[]>();
  for (let i = 0; i < all.length; i++) {
    const root = findRoot(parents, i);
    const cluster = clusters.get(root);
    if (cluster === undefined) {
      clusters.set(root, [all[i]!]);
    } else {
      cluster.push(all[i]!);
    }
  }
  return [...clusters.values()];
}

export interface GridLattice {
  readonly rowBoundariesDescPt: readonly number[]; // top-to-bottom, PDF y descending
  readonly columnBoundariesAscPt: readonly number[]; // left-to-right, PDF x ascending
  // The atomic grid's own cells, merged wherever no drawn stroke separates two neighbours — a partition of every [row, column] pair the boundaries above admit, in row-major order. A caller building a ContentTable reads its own rows and colSpan/rowSpan directly off these.
  readonly regions: readonly TableRegion[];
  // Every LayoutItem that contributed a segment to a detected boundary. A caller recovering both a table and free-standing vector primitives from the same page needs this to avoid emitting the lattice's own strokes twice — once as the table's structure and again as loose line vectors alongside it.
  readonly sourceItems: ReadonlySet<LayoutItem>;
}

// One horizontal rule as a table ruled only between its rows draws it: a boundary position, the span from its leftmost to its rightmost drawn point, and the items drawing it. A producer that breaks a rule at each column gutter, or draws it per cell, still draws one rule.
export interface HorizontalRule {
  readonly position: number;
  readonly leftPt: number;
  readonly rightPt: number;
  readonly items: readonly LayoutItem[];
}

/**
 * Every horizontal rule on the page that its drawn segments cover across its own span, top to bottom.
 * @param items - the page's items; lines, paths and thin rectangles are read as segments, as for a lattice
 * @returns one rule per boundary position, merging collinear segments the way a lattice boundary does, and only those whose segments cover at least EDGE_COVERAGE_RATIO of the span from their leftmost to their rightmost point, so a rule broken at a table's column gutters counts while a row of separate short rules (underlines under a few words) does not
 */
export function horizontalRules(
  items: readonly LayoutItem[],
): HorizontalRule[] {
  const horizontal = extractLineCandidates(items)
    .map(classifyAxisLine)
    .filter(
      (segment): segment is AxisSegment => segment?.axis === "horizontal",
    );
  if (horizontal.length === 0) {
    return [];
  }
  return dedupeAxisLines(horizontal, true).flatMap((line) => {
    const leftPt = line.ranges
      .map((range) => range.startPt)
      .reduce((least, value) => Math.min(least, value), Infinity);
    const rightPt = line.ranges
      .map((range) => range.endPt)
      .reduce((greatest, value) => Math.max(greatest, value), -Infinity);
    return unionCoverageRatio(line.ranges, leftPt, rightPt) >=
      EDGE_COVERAGE_RATIO
      ? [{ position: line.position, leftPt, rightPt, items: line.items }]
      : [];
  });
}

// A page can carry several geometrically valid lattices at once (see clusterSegments above): a document that sets one table after another on a page draws each as its own grid. Every one that closes into a rectangle is returned, top to bottom; two clusters whose rectangles cross are not both tables, so the larger keeps its place and the other is dropped.
export function detectGridLattices(
  items: readonly LayoutItem[],
): GridLattice[] {
  return disjointLargestFirst(
    latticeCandidates(items, MIN_GRIDLINE_COUNT_PER_AXIS),
  )
    .map(({ lattice }) => lattice)
    .sort((a, b) => b.rowBoundariesDescPt[0]! - a.rowBoundariesDescPt[0]!);
}

interface LatticeCandidate {
  readonly lattice: GridLattice;
  readonly areaPt2: number;
}

// A single row has no interior row rule, so its cells are the only evidence of a table: three of them at least, since a box with one divider is a callout or a margin rule as often as it is a table.
const MIN_SINGLE_ROW_COLUMN_LINES = 4;

/**
 * The grids of one row and three columns or more that the page's strokes close, which `detectGridLattices` does not count as grids: a table continuing onto a page of its own is drawn this way. Strokes alone cannot tell one from a strip of boxes or a chart's frame, so a caller must check what the cells hold before reading one as a table.
 * @param items - the page's items
 * @returns the single-row grids, none crossing another
 */
export function detectSingleRowLattices(
  items: readonly LayoutItem[],
): GridLattice[] {
  return disjointLargestFirst(latticeCandidates(items, 2))
    .map(({ lattice }) => lattice)
    .filter(
      (lattice) =>
        lattice.rowBoundariesDescPt.length === 2 &&
        lattice.columnBoundariesAscPt.length >= MIN_SINGLE_ROW_COLUMN_LINES,
    );
}

/** Every grid the page's strokes close, read as drawn and then joined through their corner joints, with the area each outlines. */
function latticeCandidates(
  items: readonly LayoutItem[],
  minRowLines: number,
): LatticeCandidate[] {
  const { segments, joints } = strokesAndJoints(items);
  // Joining strokes through the corner joints also joins a table to whatever other rules its corners touch, such as a frame around it that does not itself close; that cluster then closes no grid, and the table that closed on its own strokes would be lost. So the strokes are read both as drawn and joined, and a grid either reading closes is a candidate; `disjointLargestFirst` keeps one of two that coincide.
  return joints.length === 0
    ? gridCandidates(segments, minRowLines)
    : [
        ...gridCandidates(segments, minRowLines),
        ...gridCandidates(throughJoints(segments, joints), minRowLines),
      ];
}

/** Every cluster of `strokes` that closes into a grid, in the order the clusters were met, with the area each outlines. */
function gridCandidates(
  strokes: readonly LineSegment[],
  minRowLines: number,
): LatticeCandidate[] {
  const horizontal: AxisSegment[] = [];
  const vertical: AxisSegment[] = [];
  for (const seg of strokes) {
    const classified = classifyAxisLine(seg);
    if (classified === undefined) {
      continue;
    }
    (classified.axis === "horizontal" ? horizontal : vertical).push(classified);
  }
  const candidates: LatticeCandidate[] = [];
  for (const cluster of clusterSegments(horizontal, vertical)) {
    const clusterHorizontal = cluster.filter((s) => s.axis === "horizontal");
    const clusterVertical = cluster.filter((s) => s.axis === "vertical");
    const grid = closedGrid(
      dedupeAxisLines(clusterHorizontal, true),
      dedupeAxisLines(clusterVertical, false),
      minRowLines,
    );
    if (grid === undefined) {
      continue;
    }
    const { rowLines, columnLines } = grid;
    const regions = findCellRegions(rowLines, columnLines);
    if (regions === undefined) {
      continue;
    }
    const widthPt =
      columnLines[columnLines.length - 1]!.position - columnLines[0]!.position;
    const heightPt =
      rowLines[0]!.position - rowLines[rowLines.length - 1]!.position;
    const sourceItems = new Set<LayoutItem>();
    for (const line of [...rowLines, ...columnLines]) {
      for (const item of line.items) {
        sourceItems.add(item);
      }
    }
    candidates.push({
      areaPt2: widthPt * heightPt,
      lattice: {
        rowBoundariesDescPt: rowLines.map((l) => l.position),
        columnBoundariesAscPt: columnLines.map((l) => l.position),
        regions,
        sourceItems,
      },
    });
  }
  return candidates;
}

/** The candidates that cross no larger one, largest first (a tie keeping the one met first). */
function disjointLargestFirst(
  candidates: readonly LatticeCandidate[],
): LatticeCandidate[] {
  const kept: LatticeCandidate[] = [];
  for (const candidate of [...candidates].sort(
    (a, b) => b.areaPt2 - a.areaPt2,
  )) {
    if (
      !kept.some((other) => latticesCross(other.lattice, candidate.lattice))
    ) {
      kept.push(candidate);
    }
  }
  return kept;
}

/** Whether the rectangles two lattices outline overlap. */
export function latticesCross(a: GridLattice, b: GridLattice): boolean {
  return (
    a.columnBoundariesAscPt[0]! < b.columnBoundariesAscPt.at(-1)! &&
    b.columnBoundariesAscPt[0]! < a.columnBoundariesAscPt.at(-1)! &&
    a.rowBoundariesDescPt.at(-1)! < b.rowBoundariesDescPt[0]! &&
    b.rowBoundariesDescPt.at(-1)! < a.rowBoundariesDescPt[0]!
  );
}

// Every caller that reads one grid for a whole page (a worksheet, a slide) wants exactly one, so this keeps whichever valid cluster spans the largest area (width x height of its own outer rectangle) and discards the rest.
export function detectGridLattice(
  items: readonly LayoutItem[],
): GridLattice | undefined {
  return disjointLargestFirst(
    latticeCandidates(items, MIN_GRIDLINE_COUNT_PER_AXIS),
  )[0]?.lattice;
}

// Only the OUTER edge of the whole lattice gets any tolerance — generous enough to keep an item sitting just past the grid's own outermost boundary (sub-point PDF-round-trip rounding) inside it. An INTERIOR boundary gets none at all: giving one would open an ambiguous zone straddling two adjacent bands (a real, caught bug — a column narrow enough that cell-padding-scale tolerance on both sides of its own shared boundary let a neighbouring column's own text match the WRONG band first). A cell's own text sits comfortably away from its own band's far edge under ordinary conditions (near the bottom of its own row, near the left of its own column, per sheets.ts's own vertical-bottom alignment and per-cell inset), so a bare half-open partition at every interior boundary is both correct and unambiguous.
const OUTER_EDGE_TOLERANCE_PT = 3;

export function findRowIndex(
  rowBoundariesDescPt: readonly number[],
  yPt: number,
): number | undefined {
  const lastIndex = rowBoundariesDescPt.length - 1;
  if (
    yPt > rowBoundariesDescPt[0]! + OUTER_EDGE_TOLERANCE_PT ||
    yPt < rowBoundariesDescPt[lastIndex]! - OUTER_EDGE_TOLERANCE_PT
  ) {
    return undefined;
  }
  for (let i = 0; i < lastIndex; i++) {
    if (yPt > rowBoundariesDescPt[i + 1]!) {
      return i;
    }
  }
  return lastIndex - 1;
}

export function findColumnIndex(
  columnBoundariesAscPt: readonly number[],
  xPt: number,
): number | undefined {
  const lastIndex = columnBoundariesAscPt.length - 1;
  if (
    xPt < columnBoundariesAscPt[0]! - OUTER_EDGE_TOLERANCE_PT ||
    xPt > columnBoundariesAscPt[lastIndex]! + OUTER_EDGE_TOLERANCE_PT
  ) {
    return undefined;
  }
  for (let j = 0; j < lastIndex; j++) {
    if (xPt < columnBoundariesAscPt[j + 1]!) {
      return j;
    }
  }
  return lastIndex - 1;
}
