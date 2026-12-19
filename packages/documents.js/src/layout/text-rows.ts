import type { LayoutItem } from "pdf-codec";

export type TextItem = Extract<LayoutItem, { kind: "text" }>;

/** Vertical tolerance, in points, for treating two text items as sitting on the SAME row. Generous enough to absorb the sub-point baseline jitter a PDF writer introduces across one visual row (and the genuine few-tenths difference between a superscript unit and the figure beside it), tight enough that two consecutive 12pt lines -- which sit at least ~12pt apart -- can never collapse into one. */
const ROW_TOLERANCE_PT = 3;

/** Groups a page's text items into visual rows by `yPt`, each row's own items ordered left to right. Rows themselves are returned top-down, which for PDF user space (y increasing UPWARD from the bottom of the page) means descending y -- so a caller reading the result top to bottom reads the page in reading order, not upside down. */
export function groupIntoRows(items: readonly TextItem[]): TextItem[][] {
  // Each row keeps the y of the item that opened it, so a row is judged against its own first item's baseline without re-reading that item out of an array.
  const rows: { anchorYPt: number; items: TextItem[] }[] = [];
  for (const item of [...items].sort((a, b) => b.yPt - a.yPt)) {
    const open = rows[rows.length - 1];
    if (
      open !== undefined &&
      Math.abs(open.anchorYPt - item.yPt) <= ROW_TOLERANCE_PT
    ) {
      open.items.push(item);
      continue;
    }
    rows.push({ anchorYPt: item.yPt, items: [item] });
  }
  return rows.map((row) => [...row.items].sort((a, b) => a.xPt - b.xPt));
}
