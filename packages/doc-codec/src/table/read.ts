import {
  denseTableRows,
  type ContentBlock,
  type ContentBorder,
  type ContentCellBorders,
  type ContentCellFill,
  type ContentTable,
  type ContentTableCell,
  type ContentTableRow,
  type PositionedTableCell,
  type PositionedTableRow,
} from "document-schema.js";
import { assertDefined, DocFormatError } from "../errors";
import type { ParagraphEntry } from "../text/paragraphs";
import {
  HORZ_MERGE_CONTINUATION,
  VERT_MERGE_CONTINUATION,
  applyTableSprms,
  type TableRowDefinition,
} from "./tap";
import {
  cellBordersFrom,
  type CellBorderSide,
  type TableBordersSet,
} from "./decoration";
import { CELL_MARK, PARAGRAPH_MARK } from "../text/special";

// Groups the flat paragraph-entry sequence read.ts produces into the final ContentBlock list, folding every contiguous run of table-depth paragraphs into a real ContentTable with row/cell/merge structure — [MS-DOC] 2.4.3's own Overview of Tables model: a table is a run of paragraphs each marked sprmPFInTable (or, one level deeper, sprmPItap), cells delimited by cell-mark (0x07) characters at depth 1 or paragraph marks (0x000D) carrying sprmPFInnerTableCell deeper, and each row closed by a row-ending mark of its own (sprmPFTtp at depth 1, sprmPFInnerTtp deeper) that carries the row's TAP — its column layout and every physical cell's own horizontal/vertical merge state, resolved by tap.ts. A non-table entry passes through untouched. walkBlocksAtDepth/tryAssembleTable are mutually recursive, so a table cell's own content is walked at one depth deeper than its containing table — a table nested inside a table cell (table depth greater than 1, [MS-DOC] 2.4.3's own "a table cell consists of one or more paragraphs ... and, optionally, one or more tables whose table depth is one greater than that of the containing cell") resolves to a real nested ContentTable rather than being refused, to whatever depth the file actually states. A run whose TAP this reader cannot resolve degrades to its own paragraphs rather than failing the whole document — see tryAssembleTable's own note.
//
// Column layout is derived per row, never assumed shared: [MS-DOC] 2.6.3 permits each row of a table to declare its own independent rgdxaCenter, and a real, independent [MS-DOC] implementation (LibreOffice 26.2.5.2) was confirmed to rely on exactly this for a horizontal merge — a merged row's own TDefTableOperand simply has fewer, wider physical cells, with no TCGRF.horzMerge or sprmTMerge signal at all (ExaDev/documents.js#895; see table/write.ts's own top-of-file note for the full ground-truth finding). buildRows below reconstructs the table's shared grid as the union of every row's own column boundaries — taken within one point rather than by exact integer equality, since rows stating the identical grid independently may legally disagree by a twip or two (see isSameColumnBoundary's own note) — then expresses each physical cell's own colSpan as however many of that shared grid's segments its own boundaries cover — folding in this writer's own legacy TCGRF.horzMerge-flagged continuation cells (a spec-conformant encoding this reader still honours, in case a genuine third-party producer uses it) exactly as before. A column boundary that no row in the table ever states on its own — every row happens to merge across it identically — cannot be recovered from the physical bytes at all; this is a real limitation of [MS-DOC]'s own physical model, not an approximation this reader is choosing to make. table/write.ts's own writer no longer produces this gap for an ordinary merge (ExaDev/documents.js#992: it falls back to a horizontal-merge continuation cell precisely when every row would otherwise merge across a boundary identically) — but its own lost-boundary fallback now genuinely reopens it: when a row's assigned split would overflow either the row-ending mark's own byte budget or the format's 63-cell ceiling, flattenTable (table/write.ts) trims the excess boundaries rather than throwing (ExaDev/documents.js#1013), and a boundary it trims away is exactly as unrecoverable on the next read as one no row ever stated at all. That trim is now the most likely source of this shape; a table hand-built for a test, or produced by a genuine third-party [MS-DOC] implementation that happens to encode a merge the identical way on every row, are the two remaining, rarer sources (see the README's own note on this).
//
// tryAssembleTable runs applyRowLevelBorderCascade over the whole set of rows it has just collected, once the table's own shared column grid is known: a table decorated purely through sprmTTableBorders/sprmTTableBorders80 (a row/table-wide border set, [MS-DOC] 2.6.3) rather than per-cell TC80/sprmTSetBrc would otherwise read with no cell borders at all, since tap.ts deliberately only captures that cascade unresolved (see its own top-of-file note on why) — this is the only place in the pipeline that knows a cell's position in the WHOLE table, which first/last row and first/last physical cell for that cascade's own six fields all depend on. The grid is needed, and not just the row's own physical layout, because a vertically-merged anchor's own bottom edge is the table's real bottom edge whenever its vertMerge continuation chain — matched by grid position across rows, the identical matching buildRows' own rowSpan computation performs — reaches a continuation cell physically sitting in the table's last row, regardless of which (non-final) row the anchor itself is written in. See applyRowLevelBorderCascade's own note for the precedence rule and the one genuine ambiguity it cannot resolve.

const TWIPS_PER_POINT = 20;

// Every message below names an invariant this module already maintains elsewhere in the same function, never one a caller's own input could violate — exported for this package's own tests only, so a change to the actual wording stays directly testable even though nothing in the public read path can trigger any of them (the same discipline prop/fkp-write.ts's own internal-defect messages follow).
export function cellMergeEntryMissingMessage(cellIndex: number): string {
  return `internal defect: table row cell ${cellIndex} has no TAP merge entry despite the length check above`;
}
export function rowDefinitionMissingMessage(rowIndex: number): string {
  return `internal defect: table row ${rowIndex} has no TAP definition despite the earlier length check`;
}
export function gridBoundaryNotFoundMessage(boundary: number): string {
  return `internal defect: a table row's column boundary ${String(boundary)} matches no boundary on the table's own reconstructed grid, which was built from that boundary among others`;
}
/** A row's own columnBoundariesTwips always has exactly one more entry than its own physical cells (tap.ts's readTdefTableOperand builds it that way), so neither caller below — indexing it by a cell's own physical position, always within that range — can ever find it too short; the message itself still names a real malformed-input shape (an indirect TAP this reader does not reconstruct that way), should this invariant ever change. */
export const COLUMN_BOUNDARY_ARRAY_TOO_SHORT_MESSAGE =
  "a table row's own column-boundary array has fewer entries than its physical cell count requires";

// Whether two column boundaries, stated independently by two of a table's own rows, name the same boundary of its shared grid rather than two distinct columns, within toleranceTwips — effectiveColumnBoundaryTolerance's own result, never the bare TWIPS_PER_POINT constant, since a table that itself states a narrower real column needs a narrower fuzz (see that function's own note).
//
// A real, independent [MS-DOC] implementation applies an analogous fuzz to an analogous computation: LibreOffice's own table model is per-row too (SwTableLine -> SwTableBox, each box carrying its own width), so its own ODF export — the point at which it projects that per-row model onto one shared grid, sw/source/filter/xml/xmltble.cxx's SwXMLTableColumn_Impl — faces the same reconstruct-one-shared-grid-from-N-per-row-arrays problem this function exists for, and sw/source/filter/inc/wrtswtbl.hxx answers it with `#define COLFUZZY 20` twips: SwWriteTableCol::operator== compares two column positions as equal when they differ by at most that. Round-tripping a single patched int16 through LibreOffice 26.2.5.2 (.doc import, then its own ODF export) confirms the threshold empirically and exactly: a second row's boundary drifting 1 to 20 twips from the first's reads back as one shared 3-column grid, 21 and beyond as 4 columns with a real table:covered-table-cell. See ExaDev/documents.js#898.
function isSameColumnBoundary(
  left: number,
  right: number,
  toleranceTwips: number,
): boolean {
  return Math.abs(left - right) <= toleranceTwips;
}

// The tolerance isSameColumnBoundary actually uses for one table, never wider than TWIPS_PER_POINT and never wide enough to fold two boundaries the SAME row states as genuinely distinct into one: this reader's own writer has no equivalent of LibreOffice's MINLAY minimum-cell-width widening, so nothing stops a real producer's own table from stating a column narrower than a point, and treating that column's own two boundaries as "the same" would silently delete it — a real narrow column, not phantom drift, since a single row's own rgdxaCenter entries are never ambiguous about how many columns that row states. Clamping to one twip below the narrowest strictly-positive gap any row states between two of its own adjacent boundaries makes that impossible: two boundaries closer together than the tightest real column this table declares are never merged, whichever rows they came from. A zero-width gap is a legal adjacent-duplicate boundary (a genuine zero-width cell, see logicalCellsForRow's own note) rather than a column at all, and is excluded so one zero-width cell in a table does not collapse every other boundary to exact matching. No separate zero-gap case is needed for an empty positiveGaps: `Math.min()` of no arguments is `Infinity` per its own spec, so `Math.min(TWIPS_PER_POINT, Infinity - 1)` already collapses to TWIPS_PER_POINT on its own.
function effectiveColumnBoundaryTolerance(
  definitions: readonly TableRowDefinition[],
): number {
  // Every row's own boundaries are non-decreasing but never empty (tap.ts's readTdefTableOperand always pushes at least one), so reduce with no initial value never throws here: it calls its own callback once per adjacent pair, needing no separate index bound or possibly-undefined element the way a manual indexed loop would.
  const positiveGaps: number[] = [];
  for (const definition of definitions) {
    definition.columnBoundariesTwips.reduce((left, right) => {
      const gap = right - left;
      if (gap > 0) positiveGaps.push(gap);
      return right;
    });
  }
  return Math.min(
    TWIPS_PER_POINT,
    positiveGaps.reduce((least, value) => Math.min(least, value), Infinity) - 1,
  );
}

interface RawCell {
  readonly horzMerge: number;
  readonly vertMerge: number;
  readonly borders: ContentCellBorders | undefined;
  /** Sides this cell's own sprmTSetBrc/sprmTSetBrc80 has explicitly cleared to a NilBrc/NilBrc80, threaded from tap.ts's TableCellProperties.clearedSides — see applyRowLevelBorderCascade's own note for why cascadeRowBorders must never re-fill one of these. */
  readonly clearedSides: ReadonlySet<CellBorderSide> | undefined;
  readonly background: ContentCellFill | undefined;
  readonly blocks: ContentBlock[];
}

export function assembleBlocks(
  entries: readonly ParagraphEntry[],
  documentStreamEnds = false,
): ContentBlock[] {
  return walkBlocksAtDepth(entries, 0, documentStreamEnds);
}

// A paragraph's own table depth: sprmPItap's explicit value when the paragraph's own grpprl carries it (a real producer states it for a nested table, and may state it even at depth 1), falling back to "1 when sprmPFInTable is set, else 0" for a paragraph that carries no sprmPItap of its own — [MS-DOC] 2.4.3's own compatibility relationship between the two sprms at depth 1, where sprmPItap is not required.
function effectiveTableDepth(properties: ParagraphEntry["properties"]): number {
  if (properties.tableDepth !== undefined) return properties.tableDepth;
  return properties.inTable === true ? 1 : 0;
}

// Whether `entry` is an ordinary cell-ending mark AT `tableDepth` — the boundary that closes one physical cell's own accumulated content, per [MS-DOC] 2.4.3's own Overview of Tables: at depth 1, any cell-mark (0x0007) terminator; deeper, a paragraph mark (0x000D) with sprmPFInnerTableCell applied instead, since "If the table depth is greater than 1, the cell mark MUST be a paragraph mark ... with sprmPFInnerTableCell applied". The row's own terminating mark (isRowBoundary below) needs no exclusion of its own at depth 1 despite being, technically, one more cell-mark character in the stream: tryAssembleTable's own loop checks isRowBoundary first and `continue`s before ever calling this function, so a depth-1 entry reaching here never has tableRowEnd set — restating that as its own `&& tableRowEnd !== true` clause here would only ever repeat a fact this function's one caller already guarantees.
function isCellBoundary(entry: ParagraphEntry, tableDepth: number): boolean {
  if (tableDepth === 1) {
    return entry.terminator === CELL_MARK;
  }
  return (
    entry.terminator === PARAGRAPH_MARK &&
    entry.properties.innerTableCellMark === true
  );
}

// Whether `entry` is the row-terminating (TTP) mark at `tableDepth` — sprmPFTtp's own cell-mark at depth 1, sprmPFInnerTtp's own paragraph-mark deeper, per this module's own top-of-file note.
function isRowBoundary(entry: ParagraphEntry, tableDepth: number): boolean {
  return tableDepth === 1
    ? entry.properties.tableRowEnd === true
    : entry.properties.innerTtpMark === true;
}

// Walks a flat span of paragraph entries at nesting `depth` (0 for the section's or a non-table cell's own top-level content) into a real ContentBlock[]: an ordinary paragraph passes straight through, and a contiguous run of entries at depth+1 folds into a nested ContentTable via tryAssembleTable — recursively, since that table's own cells are themselves walked at depth+1, letting a table nest to whatever depth the file actually states rather than only one level. This one function is what both read.ts's top-level call (depth 0, the whole entries array) and every table cell's own content (depth tableDepth, the slice of entries between that cell's boundaries) share, so a table nested inside a table cell inside a table cell needs no separate code path from an ordinary top-level table.
//
// Shared by walkBlocksAtDepth and walkCellBlocks below: walks a flat span of entries at `depth`, folding each contiguous deeper-depth run into a table via tryAssembleTable (or flattening it back to paragraphs when that run's own TAP cannot be resolved), and defers to `resolveStreamContinues` for the one thing the two callers disagree on — whether a run reaching all the way to `entries`' own end is a genuinely truncated document or simply the end of an enclosing structure that itself continues.
function walkEntriesAtDepth(
  entries: readonly ParagraphEntry[],
  depth: number,
  resolveStreamContinues: (nextIndex: number) => boolean,
): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  // Runs until entries[index] is undefined — entries has no holes, so that is exactly when index reaches entries.length, with no separate bound of its own to state.
  let index = 0;
  for (;;) {
    const entry = entries[index];
    if (entry === undefined) break;
    if (effectiveTableDepth(entry.properties) <= depth) {
      for (const value of entry.blocks) blocks.push(value);
      index += 1;
      continue;
    }
    const tableDepth = depth + 1;
    const { runEntries, nextIndex } = collectTableRun(
      entries,
      index,
      tableDepth,
    );
    const table = tryAssembleTable(
      runEntries,
      tableDepth,
      resolveStreamContinues(nextIndex),
    );
    for (const value of table !== undefined
      ? [table]
      : runEntries.flatMap((run) => run.blocks))
      blocks.push(value);
    index = nextIndex;
  }
  return blocks;
}

// `documentStreamEnds` is true only for the walk over the final section's own entries, where the end of the array is the end of the document's whole text stream: a table run dangling at such an array's end genuinely has nothing after it and is refused as truncated, rather than degrading (walkEntriesAtDepth's own `resolveStreamContinues` callback). Every other walk — a header/footer story's, an earlier section's — passes false, since those always end at a boundary mark of some enclosing structure that itself continues.
function walkBlocksAtDepth(
  entries: readonly ParagraphEntry[],
  depth: number,
  documentStreamEnds: boolean,
): ContentBlock[] {
  return walkEntriesAtDepth(
    entries,
    depth,
    (nextIndex) => !documentStreamEnds || nextIndex < entries.length,
  );
}

// A table cell's own content, walked recursively (tryAssembleTable's own isCellBoundary branch below): always followed by more stream, because `entries` here is a cell's own accumulated paragraphs plus the boundary paragraph that closed the cell in the first place, and that boundary paragraph's own depth is always `<= depth` — never deep enough for collectTableRun to ever fold it into a run. A run collected from `entries` can therefore never reach `entries.length` (the trailing boundary paragraph is always still there, unconsumed, one entry past it), so an unresolvable nested table here always degrades rather than being treated as a truncated document — unconditionally, not merely as it happens for whichever run this call is asked about.
function walkCellBlocks(
  entries: readonly ParagraphEntry[],
  depth: number,
): ContentBlock[] {
  return walkEntriesAtDepth(entries, depth, () => true);
}

// Collects one contiguous run of paragraphs at table depth `tableDepth` or deeper — up to but not including the first entry that has returned to a shallower depth (left this table entirely). Boundary detection lives here, once, so a row this reader ends up unable to resolve still degrades to flat paragraphs across the SAME span a successfully parsed table would have occupied, rather than needing its own separate boundary logic.
function collectTableRun(
  entries: readonly ParagraphEntry[],
  start: number,
  tableDepth: number,
): { runEntries: ParagraphEntry[]; nextIndex: number } {
  const runEntries: ParagraphEntry[] = [];
  // Runs until entries[index] is undefined (entries.length reached, no separate bound needed to say so) or a shallower entry ends the run.
  let index = start;
  for (;;) {
    const entry = entries[index];
    if (
      entry === undefined ||
      effectiveTableDepth(entry.properties) < tableDepth
    ) {
      break;
    }
    runEntries.push(entry);
    index += 1;
  }
  return { runEntries, nextIndex: index };
}

// Attempts to fold one contiguous run of paragraphs at `tableDepth` into a real ContentTable, per [MS-DOC] 2.4.3's own Overview of Tables: cell boundaries at each cell mark (isCellBoundary), a row closed by its own row-ending mark (isRowBoundary) whose TAP (tap.ts's applyTableSprms) supplies the row's column layout and every physical cell's merge state. A cell's own raw entries are walked recursively at depth tableDepth (walkBlocksAtDepth), which is what lets a cell hold either ordinary paragraphs or a table nested one level deeper — exactly [MS-DOC]'s own "table cell consists of one or more paragraphs at the same nonzero table depth and, optionally, one or more tables whose table depth is one greater than that of the containing cell". Returns undefined — never throws — when a row's own TAP cannot be resolved this way, rather than refusing the whole document: a real producer's own row mark can state its TAP indirectly (sprmPTableProps pointing at a PrcData of incremental sprmT* operations, [MS-DOC] 2.4.3's own worked example) rather than through the direct sprmTDefTable this reader follows, or a row's cell marks can simply not agree with what its TAP declares — both genuinely legal constructs this reader does not implement, exactly the "reads with fewer properties than it states" degrade the README's scope table already documents for an indirect Papx elsewhere in this package, not corruption. The run's own paragraphs read as paragraphs instead, the same as any other property this reader does not convert. A row ending mid-cell with no terminating mark at all, by contrast, is genuine corruption (the stream itself is truncated, not merely using an unsupported mechanism) and still throws — as does a run of table-flagged paragraphs dangling at the very end of the stream (the `streamContinues` parameter's own note, inside).
function tryAssembleTable(
  runEntries: readonly ParagraphEntry[],
  tableDepth: number,
  streamContinues: boolean,
): ContentTable | undefined {
  const rawRows: RawCell[][] = [];
  const rowDefinitions: TableRowDefinition[] = [];
  const rowHeights: (number | undefined)[] = [];
  const rowHeaderFlags: boolean[] = [];

  let cellEntries: ParagraphEntry[] = [];
  let rowCells: { blocks: ContentBlock[] }[] = [];

  for (const entry of runEntries) {
    cellEntries.push(entry);

    if (isRowBoundary(entry, tableDepth)) {
      const rowProperties = applyTableSprms(entry.grpprl, {});
      const definition = rowProperties.definition;
      if (definition === undefined) return undefined;
      if (rowCells.length !== definition.cells.length) return undefined;
      rawRows.push(
        rowCells.map((cell, cellIndex): RawCell => {
          const merge = definition.cells[cellIndex];
          if (merge === undefined) {
            throw new DocFormatError(cellMergeEntryMissingMessage(cellIndex));
          }
          return {
            horzMerge: merge.horzMerge,
            vertMerge: merge.vertMerge,
            borders: merge.borders,
            clearedSides: merge.clearedSides,
            background: merge.background,
            blocks: cell.blocks,
          };
        }),
      );
      rowDefinitions.push(definition);
      rowHeights.push(rowProperties.heightPt);
      rowHeaderFlags.push(rowProperties.isHeader === true);
      rowCells = [];
      cellEntries = [];
      continue;
    }

    if (isCellBoundary(entry, tableDepth)) {
      // An ordinary cell mark — not the row's own — closes the cell that was accumulating: everything from the last cell (or row) boundary up to and including this paragraph, walked recursively so a nested table inside this very cell resolves rather than flattening to paragraphs.
      rowCells.push({
        blocks: walkCellBlocks(cellEntries, tableDepth),
      });
      cellEntries = [];
    }
  }

  if (cellEntries.length > 0 || rowCells.length > 0) {
    // A run that never closed a single row is not a table at all, however many of its paragraphs carry sprmPFInTable: [MS-DOC] 2.4.3's own Overview of Tables ABNF states every row as CellN followed by a TTP mark (RowN = 1*63 CellN TTPN), so a run with zero TTP marks states zero rows, and the paragraphs read as paragraphs instead — the identical degrade an unresolvable TAP already performs two ways above. This is not hypothetical fast-save debris: a genuine Word 2000-authored document (title page paragraphs each carrying sprmPFInTable and sprmPItap with no cell mark or row mark anywhere in its text stream, confirmed against LibreOffice 26.8.0.3, which reads the identical bytes with no table at all) reaches exactly this shape. Scoped to a run the wider stream continues past (a shallower paragraph follows, ending the run): a run dangling at the very end of the text itself is still the truncated stream the throw below exists for, since [MS-DOC] 2.4.2 requires the stream's last character to close a paragraph and no well-formed ending produces an in-table run with nothing after it.
    if (rawRows.length === 0 && streamContinues) {
      return undefined;
    }
    throw new DocFormatError(
      "a table's paragraphs end without a row-ending mark to close the row's last cell",
    );
  }

  const toleranceTwips = effectiveColumnBoundaryTolerance(rowDefinitions);
  const columnBoundariesTwips = canonicalColumnBoundariesTwips(
    rowDefinitions,
    toleranceTwips,
  );
  const cascadedRows = applyRowLevelBorderCascade(
    rawRows,
    rowDefinitions,
    columnBoundariesTwips,
    toleranceTwips,
  );
  return {
    kind: "table",
    rows: buildRows(
      cascadedRows,
      rowDefinitions,
      columnBoundariesTwips,
      rowHeights,
      rowHeaderFlags,
      toleranceTwips,
    ),
    columns: columnWidthsFromBoundaries(columnBoundariesTwips).map(
      (widthPt) => ({ widthPt }),
    ),
  };
}

// [MS-DOC] 2.6.3's own sprmTTableBorders: "specifies the borders for this row unless modified by other Sprms applied to the cells" — its Word 97-era sibling sprmTTableBorders80 carries no such clause in its own text, but this reader applies the identical precedence to both, since a real producer's own per-cell TC80/sprmTSetBrc(80) override must win over either spelling equally. That clause is an explicit, order-independent fallback beneath TC80's own per-cell Brc80 (sprmTDefTable) and sprmTSetBrc/sprmTSetBrc80's exact-colour and palette-indexed overrides, all already folded into each RawCell's own borders by tap.ts's ordinary last-Prl-wins pass by the time this runs (see tap.ts's own top-of-file note on why the cascade itself is captured, unresolved, there rather than applied there). Applied here, once every row of the table is known, because which of a row's own six TableBordersOperand fields reaches a given cell depends on the cell's position in the WHOLE table: brcTop only for the table's own first row; brcBottom for a cell reaching the table's real bottom edge through one of the paths this cascade actually checks — the table's own last physical row directly, or any non-continuation cell (a plain cell, or a vertically-merged anchor) whose own merge chain's last row is not covered by any row below it at all (columnCoveredByALaterRow) — a plain cell is simply the special case where that chain has length one, its own last row being the cell's own row — justified by [MS-DOC] 2.4.3's own Overview of Tables, whose own prose text introducing Figure 2 (not the figure's own caption, which is simply "A table with vertically merged cells") states that the diagram "uses inside borders to demonstrate that the vertically merged cells act as one cell", which is precisely why the group's real bottom edge, not each physical row's own, is where brcBottom belongs (ExaDev/documents.js#945's own follow-up fix; see cascadeRowBorders' own note below for the full mechanism); brcLeft/brcRight only for a row's own first/last physical cell; and brcHorizontalInside/brcVerticalInside for every interior edge — exactly the ECMA-376 tblBorders/tcBorders precedence [MS-DOC]'s own Overview of Tables (2.4.3) defers to ("To determine which borders are displayed, see the following sections from [ECMA-376] Part 1: Section 17.4.66 tcBorders (Table Cell Borders), Section 17.4.39 tblBorders (Table Border Exceptions), Section 17.4.38 tblBorders (Table Borders)").
//
// A genuine format-level ambiguity remains for TC80 alone: its own Brc80 fields are mandatory for every physical cell, so a cell whose own TC80 states "no border" on a side (the all-bits-set Brc80MayBeNil sentinel, or a real producer's own BrcType 0x00) is byte-for-byte indistinguishable from a cell whose TC80 was never touched at all — there is no way to tell "this cell's TC80 explicitly punches a hole in the row's cascade" from "this cell defers to it" from TC80's bytes alone. Neither sprmTSetBrc's nor sprmTSetBrc80's own explicit clear is part of that ambiguity: naming a side with a NilBrc/NilBrc80 is an unambiguous, out-of-band statement, tap.ts's applyBrcToCell records it on RawCell.clearedSides rather than folding it indistinguishably into RawCell.borders, and cascadeRowBorders below never re-fills a side that set names. What this cascade actually fills, then, is every side that is BOTH absent from a cell's own resolved borders (RawCell.borders) and not in its clearedSides — the correct, common-case behaviour ExaDev/documents.js#945 exists to fix (a table decorated purely through the row-level cascade now reads with the borders it actually shows).
//
// TC80's own byte-level ambiguity is not, however, the only remaining case this cascade can get wrong — it is the only one that is a genuine ambiguity in the FORMAT itself, the same kind of narrow, inherent physical-model limit the README's own Tables section already documents for a table-wide merge or a shared leading indent. [MS-DOC] 2.6.3 also defines sprmTCellBrcType (0xD662, a TCellBrcTypeOperand — one BrcType byte per side for each of a row's leading cells) and the sprmTBrcTopCv/sprmTBrcLeftCv/sprmTBrcBottomCv/sprmTBrcRightCv family (0xD61A-0xD61D, each a BrcCvOperand — one exact COLORREF per cell for that one side, an all-bits-set entry stating "there is no corresponding border" for that cell), neither of which this reader reads at all. Both are capable of making the identical unambiguous "this side has a border"/"this side has none" statement sprmTSetBrc/80's own NilBrc(80) already makes — TCellBrcTypeOperand names a side's BrcType 0x00 directly, and a BrcCvOperand's own all-bits-set COLORREF sentinel is the identical "no corresponding border" statement, just per side rather than per cell range — so a producer stating a cell's border (or its explicit absence) through either of these sprms, rather than through TC80/sprmTSetBrc/sprmTSetBrc80, has that statement silently overwritten by this cascade exactly as if the cell had never mentioned the side at all. This is a genuine reader gap, not a format ambiguity: unlike TC80's own case, the bytes here are not ambiguous, this reader simply does not look at them.
//
// Resolved on the table's own shared grid (canonicalBoundariesTwips/toleranceTwips — computed by tryAssembleTable before this runs, precisely so this cascade can tell a vertically-merged anchor's real bottom row apart from its own physical row; see this module's own top-of-file note) rather than on each row's raw physical cells alone. Grid position and vertMerge state are both read straight off RawCell before any border is resolved, so computing this "pre-cascade" logical view first is safe: it depends on nothing cascadeRowBorders below is about to fill in.
function applyRowLevelBorderCascade(
  rows: readonly (readonly RawCell[])[],
  definitions: readonly TableRowDefinition[],
  canonicalBoundariesTwips: readonly number[],
  toleranceTwips: number,
): RawCell[][] {
  const lastRowIndex = rows.length - 1;
  const lastRowBorders = definitions[lastRowIndex]?.rowBorders;
  const logicalRows = rows.map((row, rowIndex): LogicalCell[] => {
    const definition = definitions[rowIndex];
    if (definition === undefined) {
      throw new DocFormatError(rowDefinitionMissingMessage(rowIndex));
    }
    return logicalCellsForRow(
      row,
      definition.columnBoundariesTwips,
      canonicalBoundariesTwips,
      toleranceTwips,
    );
  });
  return rows.map((cells, rowIndex) => {
    const rowBorders = definitions[rowIndex]?.rowBorders;
    if (rowBorders === undefined) return [...cells];
    const rowBoundariesTwips = definitions[rowIndex]?.columnBoundariesTwips;
    return cascadeRowBorders(
      cells,
      rowBorders,
      lastRowBorders,
      rowIndex === 0,
      rowIndex,
      rowBoundariesTwips,
      canonicalBoundariesTwips,
      toleranceTwips,
      logicalRows,
    );
  });
}

// One row's own physical cells against its own rowBorders: brcLeft/brcRight land on the row's own first/last physical cell (which, since a physical cell's own boundaries always span from the table's left edge to its right edge regardless of any merge within the row, always IS the row's own outer edge); brcTop lands on every cell when this is the table's first row; and brcHorizontalInside/brcVerticalInside land everywhere else. brcBottom is the one field NOT drawn from this row's own rowBorders: [MS-DOC] 2.9.302's own field text is explicit that brcBottom "specifies the bottom border of the row, if it is the last row in the table" — a row's own brcBottom describes the table's true bottom edge only when that row genuinely IS the table's last physical row, so this always reads it off lastRowBorders (the table's real last row's own TableBordersOperand), never off rowBorders (this row's own), even when this row happens to be the one being cascaded (the two are then the identical value). A cell gets that value whenever it reaches the table's real bottom edge through one of the paths cellReachesTableBottom checks — the table's own last physical row directly, or any non-continuation cell (a plain cell, or a vertically-merged anchor) whose own merge chain's last row is not covered by any later row at all in a ragged table, a plain cell simply being the length-one special case of that chain — resolved on the vertical axis by walking that chain (or, for the ragged case, checking every later row's own coverage) rather than by checking the row's own index alone, justified by [MS-DOC] 2.4.3's own Overview of Tables, whose own prose text introducing Figure 2 (not the figure's own caption, which is simply "A table with vertically merged cells") states that the diagram "uses inside borders to demonstrate that the vertically merged cells act as one cell": the group's real bottom edge, not each physical row's own, is where brcBottom belongs. Walking the chain is what lets a vertically-merged anchor reach the table's real bottom edge even when the anchor's own physical row is not the table's last one — the bug ExaDev/documents.js#945's own follow-up fixes, since a merge anchor sitting in a non-final row previously always got that row's insideHorizontal border on its bottom side (and, even once that much was fixed, still its own row's brcBottom rather than the table's real last row's, which [MS-DOC] 2.9.302's own text never licenses for a non-final row), and the continuation cell that actually sits in the table's last row has its own decoration dropped by buildRows regardless (a vertical-merge continuation is `{blocks: []}` by the shared schema's own convention), so the table's real bottom border was never carried by anything in the output at all. "Last physical cell" is resolved the same way on the horizontal axis, through any trailing sprmTMerge/TCGRF.horzMerge continuation cells (isRightmostPhysicalCell), so a legacy-encoded horizontal merge's own anchor still reaches the row's real right edge; this package's own writer states a horizontal merge as a genuinely narrower, wider physical cell instead, for which physicalIndex === cells.length - 1 already holds directly. A side in the cell's own clearedSides is left out of `sides` entirely regardless of what the cascade would otherwise supply — an explicit sprmTSetBrc/sprmTSetBrc80 clear always wins, exactly as tap.ts's own applyBrcToCell states it should (ExaDev/documents.js#945).
function cascadeRowBorders(
  cells: readonly RawCell[],
  rowBorders: TableBordersSet,
  lastRowBorders: TableBordersSet | undefined,
  isFirstRow: boolean,
  rowIndex: number,
  rowBoundariesTwips: readonly number[] | undefined,
  canonicalBoundariesTwips: readonly number[],
  toleranceTwips: number,
  logicalRows: readonly (readonly LogicalCell[])[],
): RawCell[] {
  return cells.map((cell, cellIndex): RawCell => {
    const isFirstCell = cellIndex === 0;
    const isLastCell = isRightmostPhysicalCell(cells, cellIndex);
    const isLastRow = cellReachesTableBottom(
      cellIndex,
      rowIndex,
      rowBoundariesTwips,
      canonicalBoundariesTwips,
      toleranceTwips,
      logicalRows,
    );
    const sides: Record<CellBorderSide, ContentBorder | undefined> = {
      top:
        cell.clearedSides?.has("top") === true
          ? undefined
          : (cell.borders?.top ??
            (isFirstRow ? rowBorders.top : rowBorders.insideHorizontal)),
      left:
        cell.clearedSides?.has("left") === true
          ? undefined
          : (cell.borders?.left ??
            (isFirstCell ? rowBorders.left : rowBorders.insideVertical)),
      bottom:
        cell.clearedSides?.has("bottom") === true
          ? undefined
          : (cell.borders?.bottom ??
            (isLastRow ? lastRowBorders?.bottom : rowBorders.insideHorizontal)),
      right:
        cell.clearedSides?.has("right") === true
          ? undefined
          : (cell.borders?.right ??
            (isLastCell ? rowBorders.right : rowBorders.insideVertical)),
    };
    return {
      ...cell,
      borders: cellBordersFrom(sides),
      clearedSides: undefined,
    };
  });
}

// Whether one row's own physical cell's visual bottom edge is the table's real bottom edge: true for ANY cell — a plain cell, a vertically-merged anchor, or a continuation alike — whenever its own merge chain's last row (vertMergeChainLastRow, walked on the table's shared grid, the identical matching buildRows' own rowSpan computation performs; a plain cell's own chain has length one, its own last row being the cell's own row) is not covered by any row below it at all (columnCoveredByALaterRow) — a later row can simply be narrower and never state a cell reaching this far, in which case nothing physically sits beneath the chain's own last row, and its own bottom edge genuinely IS what a reader sees as the table's bottom in that column even though neither this row nor the chain's own last row is the table's last physical row (ExaDev/documents.js#945's own follow-up fix). This never needs its own separate "is this the table's last row" or "is this cell a vertMerge continuation" fast path: a cell physically in the table's own last row always has a chain whose own last row IS lastRowIndex (its chain never walks past a row that does not exist), so the general chain-walk below already answers true for it with no shortcut needed; and a continuation cell's own answer is never actually observed downstream regardless of what this computes (logicalCellsForRow folds a horzMerge continuation into its anchor's span without consulting this cell's own borders at all, and buildRows drops a vertMerge continuation's own borders unconditionally — see cascadeRowBorders' own note), so grid-index resolution for one is never asked to be more than merely non-throwing, which the general path already is. The ragged-table check itself only ever tests a cell's own START grid index (startGridIndex, from its left boundary alone) against columnCoveredByALaterRow, never every grid index the cell's own colSpan covers, so a cell spanning multiple grid columns where only its later columns are actually exposed in a ragged table still reports the ordinary interior border rather than the table's real bottom one — a deliberate scope limit rather than an oversight: ContentBorder holds exactly one value per side, so a cell whose own span straddles both a covered column and an exposed one has no way to report two different bottom borders for that one side, and testing the cell's own leftmost column is the one choice that at least agrees with what a plain, single-column cell always resolves to.
function cellReachesTableBottom(
  cellIndex: number,
  rowIndex: number,
  rowBoundariesTwips: readonly number[] | undefined,
  canonicalBoundariesTwips: readonly number[],
  toleranceTwips: number,
  logicalRows: readonly (readonly LogicalCell[])[],
): boolean {
  const left = rowBoundariesTwips?.[cellIndex];
  if (left === undefined) {
    throw new DocFormatError(COLUMN_BOUNDARY_ARRAY_TOO_SHORT_MESSAGE);
  }
  const startGridIndex = gridIndexFor(
    canonicalBoundariesTwips,
    left,
    toleranceTwips,
  );
  const chainLastRow = vertMergeChainLastRow(
    logicalRows,
    rowIndex,
    startGridIndex,
  );
  // No separate "did the chain reach the table's own last row" shortcut: when it did, logicalRows has no row past chainLastRow at all, so columnCoveredByALaterRow already answers false (nothing to check) and this already returns true through the general path below.
  return !columnCoveredByALaterRow(logicalRows, chainLastRow, startGridIndex);
}

// Whether some row strictly below rowIndex states a physical cell whose own grid span covers gridIndex at all — a plain per-column coverage check, independent of any merge state, so a ragged table's later, narrower row (one that simply never states a cell reaching this far right) leaves an earlier row's own cell with nothing beneath it. Reached only once cellReachesTableBottom's own vertMerge-chain check has already failed: a cell whose column IS covered by some row below has an ordinary interior edge there (insideHorizontal), not the table's real bottom, however that coverage is shaped — a plain cell, a horizontal-merge anchor spanning across it, or a vertical-merge anchor/continuation, all count equally as "something is beneath this cell."
function columnCoveredByALaterRow(
  logicalRows: readonly (readonly LogicalCell[])[],
  rowIndex: number,
  gridIndex: number,
): boolean {
  return logicalRows
    .slice(rowIndex + 1)
    .some((row) =>
      row.some(
        (candidate) =>
          gridIndex >= candidate.startGridIndex &&
          gridIndex < candidate.startGridIndex + candidate.colSpan,
      ),
    );
}

function isRightmostPhysicalCell(
  cells: readonly RawCell[],
  index: number,
): boolean {
  for (let cursor = index + 1; cursor < cells.length; cursor += 1) {
    if (cells[cursor]?.horzMerge !== HORZ_MERGE_CONTINUATION) return false;
  }
  return true;
}

// The table's own shared column grid, reconstructed as the union of every row's own rgdxaCenter boundary values rather than assumed from any single row — see this module's own top-of-file note on why a merged row's own boundaries are a genuine subset of the table's full grid, not the whole thing. The union is taken within isSameColumnBoundary's own tolerance rather than by exact integer equality: [MS-DOC] states each row's boundaries independently, so two rows meaning the identical grid can differ by a twip or two without either being wrong, and an exact union would turn that drift into a phantom hairline column plus a spurious colSpan on every row (ExaDev/documents.js#898). Sorting before clustering makes the result depend only on the boundary values themselves, never on which row happened to be read first — unlike LibreOffice's own insertion-ordered fuzzy set — and taking each cluster's smallest member as its representative keeps the canonical array non-decreasing and anchored on the leftmost row's own left edge.
function canonicalColumnBoundariesTwips(
  definitions: readonly TableRowDefinition[],
  toleranceTwips: number,
): number[] {
  const sorted = definitions
    .flatMap((definition) => definition.columnBoundariesTwips)
    .sort((left, right) => left - right);
  const canonical: number[] = [];
  for (const boundary of sorted) {
    const representative = canonical[canonical.length - 1];
    if (
      representative === undefined ||
      !isSameColumnBoundary(representative, boundary, toleranceTwips)
    ) {
      canonical.push(boundary);
    }
  }
  return canonical;
}

/** `Array.prototype.findIndex`'s own "no match" sentinel (-1), turned into `undefined` so `assertDefined` can treat it as the internal-defect case `gridBoundaryNotFoundMessage` names. gridIndexFor's own real caller can never actually pass -1 here (see its note), so this is exported for this package's own tests only, to stay independently testable against a contrived -1 even though nothing in the public read path can ever produce one. */
export function indexOrUndefined(index: number): number | undefined {
  return index === -1 ? undefined : index;
}

// The index of the canonical grid boundary one row's own raw boundary belongs to. A raw boundary need not appear in the canonical array at all once boundaries are clustered, so this snaps rather than looks up. The first match is always its own cluster's: canonicalColumnBoundariesTwips opens a new canonical entry only beyond the tolerance, so consecutive canonical entries are further apart than it, and every canonical entry below the one this boundary was absorbed into is therefore further than the tolerance from it. Finding no match at all cannot happen for a boundary that went into building the grid — which is every boundary this is ever asked about — so it is an internal invariant, not a malformed-input case.
function gridIndexFor(
  canonicalBoundariesTwips: readonly number[],
  boundary: number,
  toleranceTwips: number,
): number {
  const index = canonicalBoundariesTwips.findIndex((candidate) =>
    isSameColumnBoundary(candidate, boundary, toleranceTwips),
  );
  const found = indexOrUndefined(index);
  assertDefined(found, gridBoundaryNotFoundMessage(boundary));
  return found;
}

function columnWidthsFromBoundaries(boundaries: readonly number[]): number[] {
  // Every boundary array here has at least one entry (canonicalColumnBoundariesTwips never returns empty for a table with at least one row), so reduce with no initial value never throws: it calls its own callback once per adjacent pair, needing no separate index bound or possibly-undefined element the way a manual indexed loop would.
  const widths: number[] = [];
  boundaries.reduce((left, right) => {
    widths.push((right - left) / TWIPS_PER_POINT);
    return right;
  });
  return widths;
}

/** One row's own physical cell, already resolved to its position and span on the table's shared canonical grid (canonicalColumnBoundariesTwips) rather than a raw physical-array index — the position two rows can actually be compared by, since they may have genuinely different physical cell counts (see this module's own top-of-file note). */
interface LogicalCell {
  readonly startGridIndex: number;
  readonly colSpan: number;
  /** Whether the physical cell's own boundaries snap to a single canonical grid entry, so it covers no segment of the shared grid; `colSpan` still reads 1 for such a cell (see logicalCellsForRow), which is what later-row coverage checks rely on, but it owns no grid column of its own in the dense rows buildRows produces. */
  readonly zeroWidth: boolean;
  readonly vertMerge: number;
  readonly borders: ContentCellBorders | undefined;
  readonly background: ContentCellFill | undefined;
  readonly blocks: ContentBlock[];
}

// Folds one row's own raw physical cells into LogicalCell entries positioned on the table's shared canonical grid: a run of this writer's own legacy TCGRF.horzMerge continuation cells is folded into its preceding anchor exactly as buildRows always did (each contributing exactly one grid segment, since that encoding never widens a physical cell's own boundaries), and — the case #895 exists for — a single physical cell whose own boundaries already span more than one canonical grid segment (a real producer's genuinely narrower, wider physical cell, no flag involved) resolves to a colSpan greater than 1 directly from those boundaries. Both mechanisms produce the identical LogicalCell shape, so buildRows handles every row uniformly regardless of which one produced it. An orphaned continuation cell with no anchor before it (malformed input) is skipped rather than treated as its own anchor, mirroring this function's own pre-existing behaviour.
function logicalCellsForRow(
  cells: readonly RawCell[],
  rowBoundariesTwips: readonly number[],
  canonicalBoundariesTwips: readonly number[],
  toleranceTwips: number,
): LogicalCell[] {
  const logical: LogicalCell[] = [];
  // Runs until cells[physicalIndex] is undefined — cells has no holes, so that is exactly when physicalIndex reaches cells.length, with no separate bound of its own to state.
  let physicalIndex = 0;
  for (;;) {
    const cell = cells[physicalIndex];
    if (cell === undefined) break;
    if (cell.horzMerge === HORZ_MERGE_CONTINUATION) {
      physicalIndex += 1;
      continue;
    }
    let consumed = 1;
    while (
      cells[physicalIndex + consumed]?.horzMerge === HORZ_MERGE_CONTINUATION
    ) {
      consumed += 1;
    }
    const left = rowBoundariesTwips[physicalIndex];
    const right = rowBoundariesTwips[physicalIndex + consumed];
    if (left === undefined || right === undefined) {
      throw new DocFormatError(COLUMN_BOUNDARY_ARRAY_TOO_SHORT_MESSAGE);
    }
    const startGridIndex = gridIndexFor(
      canonicalBoundariesTwips,
      left,
      toleranceTwips,
    );
    const endGridIndex = gridIndexFor(
      canonicalBoundariesTwips,
      right,
      toleranceTwips,
    );
    logical.push({
      startGridIndex,
      zeroWidth: endGridIndex <= startGridIndex,
      // A physical cell whose own boundaries snap to one canonical entry covers no segment of the shared grid at all. That is a legal cell, not corruption: [MS-DOC] 2.9.321 requires rgdxaCenter only to be "in non-decreasing order", so two adjacent entries may be equal (a genuine zero-width cell) or — now that the union snaps — within the tolerance of each other. ContentTableCell has no way to say "zero columns wide", so such a cell is carried with its content as an ordinary un-spanned cell, and the cell following it keeps its own start index rather than being displaced by a span this one never occupied.
      colSpan:
        endGridIndex > startGridIndex ? endGridIndex - startGridIndex : 1,
      vertMerge: cell.vertMerge,
      // A horizontal-merge group's decoration is the anchor's own: [MS-DOC] renders a continuation cell's contents and formatting not at all ("its contents and formatting are not applied", sprmTMerge), so the anchor's Brc80s and Shd are what the merged region actually shows.
      borders: cell.borders,
      background: cell.background,
      blocks: cell.blocks,
    });
    physicalIndex += consumed;
  }
  return logical;
}

// The last row index a vertical-merge chain, anchored at (rowIndex, startGridIndex) on the table's own shared grid, actually reaches: walking forward through subsequent rows' own LogicalCell at the identical grid position for as long as each one keeps stating VERT_MERGE_CONTINUATION there, and returning rowIndex itself for an anchor with no continuation following it (a chain of length one). Grid position, never a raw physical-array index, is what two rows are matched by, because two rows may genuinely have different physical cell counts (a horizontal merge in one row and not the other) and still need their vertical merges to line up correctly. Shared by buildRows' own rowSpan computation and cascadeRowBorders' own bottom-edge determination (via cellReachesTableBottom) above — both need to know which physical row a vertically-merged anchor's own bottom edge actually falls in, one to count how many rows it spans, the other to decide whether that edge is the table's real bottom border or an interior one.
function vertMergeChainLastRow(
  logicalRows: readonly (readonly LogicalCell[])[],
  rowIndex: number,
  startGridIndex: number,
): number {
  let lastRow = rowIndex;
  for (const row of logicalRows.slice(rowIndex + 1)) {
    const below = row.find(
      (candidate) => candidate.startGridIndex === startGridIndex,
    );
    if (below?.vertMerge !== VERT_MERGE_CONTINUATION) break;
    lastRow += 1;
  }
  return lastRow;
}

// A physical cell that owns no grid column (LogicalCell.zeroWidth) cannot be given an entry of its own in a dense row, where every entry is one grid column, so its content moves into the cell beside it rather than being dropped: appended to the nearest preceding cell that owns a column, or, when it leads the row, prepended to the first following one. A row in which no cell owns a column has nowhere to move the content to and is returned as it stands.
function absorbZeroWidthCells(row: readonly LogicalCell[]): LogicalCell[] {
  const kept: LogicalCell[] = [];
  let carried: ContentBlock[] = [];
  for (const cell of row) {
    if (!cell.zeroWidth) {
      kept.push({ ...cell, blocks: [...carried, ...cell.blocks] });
      carried = [];
      continue;
    }
    const previous = kept.pop();
    if (previous === undefined) {
      carried = [...carried, ...cell.blocks];
    } else {
      kept.push({ ...previous, blocks: [...previous.blocks, ...cell.blocks] });
    }
  }
  return kept.length > 0 ? kept : [...row];
}

// The one entry a logical cell states, positioned at its own start column: a vertical continuation is a covered entry holding no blocks and no span of its own (the anchor above carries both), and every other cell is the anchor of its region, whose rowSpan is however far its vertical-merge chain reaches. rowSpan is matched by each cell's own startGridIndex on the canonical grid, never a raw physical-array position, because two rows may genuinely have different physical cell counts (a horizontal merge in one row and not the other) and still need their vertical merges to line up correctly. A continuation's own decoration is deliberately dropped rather than carried: the merged region renders the anchor's, and the writer states none for a continuation either.
function anchorEntryFor(
  cell: LogicalCell,
  rowIndex: number,
  logicalRows: readonly (readonly LogicalCell[])[],
): ContentTableCell {
  if (cell.vertMerge === VERT_MERGE_CONTINUATION) {
    return { blocks: [] };
  }
  const lastRowInChain = vertMergeChainLastRow(
    logicalRows,
    rowIndex,
    cell.startGridIndex,
  );
  const rowSpan = lastRowInChain - rowIndex + 1;
  return {
    blocks: cell.blocks,
    colSpan: cell.colSpan > 1 ? cell.colSpan : undefined,
    rowSpan: rowSpan > 1 ? rowSpan : undefined,
    background: cell.background,
    borders: cell.borders,
  };
}

// Folds each row's LogicalCell list into the shared schema's dense-row convention (ContentTableCell's grid rule): one entry per grid column, an anchor carrying colSpan/rowSpan at its top-left position and a block-less entry at every other position its region covers, horizontally and vertically alike. A horizontal merge is one wider physical cell in [MS-DOC], and a ragged row can be narrower than the table's shared grid: every position no physical cell states is a block-less entry that denseTableRows fills in, so every row has exactly one entry per column of the table's own columns array.
function buildRows(
  rawRows: readonly RawCell[][],
  rowDefinitions: readonly TableRowDefinition[],
  canonicalBoundariesTwips: readonly number[],
  rowHeights: readonly (number | undefined)[],
  rowHeaderFlags: readonly boolean[],
  toleranceTwips: number,
): ContentTableRow[] {
  const logicalRows = rawRows.map((row, rowIndex): LogicalCell[] => {
    const definition = rowDefinitions[rowIndex];
    if (definition === undefined) {
      throw new DocFormatError(rowDefinitionMissingMessage(rowIndex));
    }
    return logicalCellsForRow(
      row,
      definition.columnBoundariesTwips,
      canonicalBoundariesTwips,
      toleranceTwips,
    );
  });

  const positionedRows = logicalRows.map(
    (row, rowIndex): PositionedTableRow => {
      const cells = absorbZeroWidthCells(row).map(
        (cell): PositionedTableCell => ({
          columnIndex: cell.startGridIndex,
          cell: anchorEntryFor(cell, rowIndex, logicalRows),
        }),
      );
      const heightPt = rowHeights[rowIndex];
      // Absent rather than false for an ordinary row, so a table whose rows state no sprmTTableHeader reads back as the object a producer that has never heard of it would build.
      const isHeader = rowHeaderFlags[rowIndex] === true ? true : undefined;
      return {
        cells,
        ...(heightPt === undefined ? {} : { heightPt }),
        ...(isHeader === undefined ? {} : { isHeader }),
      };
    },
  );
  return denseTableRows(positionedRows, canonicalBoundariesTwips.length - 1);
}
