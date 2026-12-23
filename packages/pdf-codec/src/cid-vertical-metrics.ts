import type { PdfObject } from "./objects";
import { asNumber } from "./objects";

// One /W2 entry in the c [w1y vx vy ...] form describes a glyph with three numbers.
const W2_TRIPLET_LENGTH = 3;
// Offsets of w1y/vx/vy within one "cFirst cLast w1y vx vy" /W2 range entry, and the total entries the range form consumes (cFirst, cLast, w1y, vx, vy).
const W2_RANGE_W1Y_OFFSET = 2;
const W2_RANGE_VX_OFFSET = 3;
const W2_RANGE_VY_OFFSET = 4;
const W2_RANGE_ENTRY_COUNT = 5;

// Per-CID vertical metrics from /W2. positionX is optional because only /W2 ever states one: a glyph falling back to /DW2 takes half its own horizontal width instead, which /DW2 cannot express since it carries no per-glyph width.
interface CidVerticalEntry {
  readonly displacementY: number;
  readonly positionX: number | undefined;
  readonly positionY: number;
}

// /W2 (ISO 32000-1 Table 117) in both of its forms: `c [w1y vx vy ...]`, one triplet per consecutive CID from c, and `cFirst cLast w1y vx vy`, one triplet shared by every CID in the range. Mirrors font-read.ts's readCidWidths, which reads /W's own two analogous forms.
export function readCidVerticalMetrics(
  w2: readonly PdfObject[] | undefined,
): Map<number, CidVerticalEntry> {
  const map = new Map<number, CidVerticalEntry>();
  if (w2 === undefined) {
    return map;
  }
  let i = 0;
  while (i < w2.length) {
    const first = asNumber(w2[i]);
    if (first === undefined) {
      i++;
      continue;
    }
    const next = w2[i + 1];
    if (next?.kind === "array") {
      tripletsOf(next.items).forEach((triplet, index) => {
        const entry = verticalEntryFrom(
          asNumber(triplet[0]),
          asNumber(triplet[1]),
          asNumber(triplet[2]),
        );
        if (entry !== undefined) {
          map.set(first + index, entry);
        }
      });
      i += 2;
      continue;
    }
    const last = asNumber(next);
    const entry = verticalEntryFrom(
      asNumber(w2[i + W2_RANGE_W1Y_OFFSET]),
      asNumber(w2[i + W2_RANGE_VX_OFFSET]),
      asNumber(w2[i + W2_RANGE_VY_OFFSET]),
    );
    if (last !== undefined && entry !== undefined) {
      for (let cid = first; cid <= last; cid++) {
        map.set(cid, entry);
      }
    }
    i += W2_RANGE_ENTRY_COUNT;
  }
  return map;
}

// The array's items gathered into triplets, each triplet's index being the CID it describes relative to the entry's first. Grouping by filling rather than by indexing off a computed bound means nothing ever reads past the array's end. A trailing partial entry, which a producer really can leave behind, is left in place as a short group rather than filtered out: verticalEntryFrom already refuses any group whose three numbers are not all there, and a short group can only ever be the last one, so no later CID's index depends on dropping it.
function tripletsOf(items: readonly PdfObject[]): PdfObject[][] {
  const groups: PdfObject[][] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last !== undefined && last.length < W2_TRIPLET_LENGTH) {
      last.push(item);
    } else {
      groups.push([item]);
    }
  }
  return groups;
}

function verticalEntryFrom(
  displacementY: number | undefined,
  positionX: number | undefined,
  positionY: number | undefined,
): CidVerticalEntry | undefined {
  if (
    displacementY === undefined ||
    positionX === undefined ||
    positionY === undefined
  ) {
    return undefined;
  }
  return { displacementY, positionX, positionY };
}
