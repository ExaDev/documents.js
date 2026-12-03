// PDF text-run grouping (ExaDev/documents.js#1317): the read-side counterpart to text-layout.ts's write-side line breaking. readPdf reports what a PDF's content stream actually states, one positioned run per text-showing operator (split only where the operator itself opens a word-wide gap between two of its glyphs or steps back past one), with no notion of lines or words at all, because a PDF has none: a line of prose can arrive as one run, as one run per word, or as one run per glyph, entirely at the producer's discretion. Turning those runs back into lines and words is therefore geometry, and every consumer that wants readable text has to do it. Before this module each of them wrote its own, and two defects recur in every hand-rolled version:
//
// A "same baseline" tolerance scaled from one of the two runs alone rather than from the smaller of them. A 30pt heading and the 9pt line beneath it sit roughly 30pt apart; a tolerance of half the heading's own size is 15pt, so whichever of the two supplies it decides the outcome, and when it is the larger one the heading absorbs the line below. The runs then sort by x into one sequence whose gaps are negative, the negative gap reads as "no space needed", and the two lines concatenate into run-together text: precisely the failure the grouping exists to prevent. Taking the tolerance from the SMALLER of the two runs is the fix, and it is the right rule on its own terms too, for the same reason document-outline.js's own page-level gap threshold already takes the smaller of the two bands it separates: the finer-grained side of a boundary is the one whose scale says whether the boundary is real.
//
// An absent advance width read as zero. LayoutText.widthPt is optional (readPdf always measures one, but an item assembled by a caller or by a layout pass need not carry one), so a missing width defaulted to zero puts the previous run's end at its own start, which makes its entire advance read as a gap and inserts spaces inside words: "Com plete ly". An unknown width means the gap to the next run is unknown, and an unknown gap is no evidence of a space, so no space is what it must produce.
//
// Both rules are exported on their own (runsShareBaseline, runGapPt) as well as through the whole-pipeline groupPdfTextRuns, because a consumer with its own pipeline around them (documents.js's reconstruction interleaves duplicate-paint collapsing with its clustering) needs the rules without the pipeline.

// The structural minimum this module needs from a positioned text run. LayoutText satisfies it, and so does any other shape carrying the same five facts, so a caller grouping its own runs does not have to build LayoutText values to do it.
export interface PdfTextRunGeometry {
  readonly text: string;
  readonly xPt: number; // page-space origin of the run's first glyph
  readonly yPt: number; // page-space baseline of that glyph
  readonly sizePt: number;
  readonly widthPt?: number; // advance along the baseline; absent means the producer did not state one, never zero
  readonly rotationDeg?: number; // how far the glyphs themselves are turned, anticlockwise from the page's x-axis; absent means zero
  readonly writingMode?: "vertical"; // the run advances perpendicular to the direction its glyphs face, down a column rather than across a line; absent means horizontal
}

// A text box whose origin is page space and whose extents are measured in the line's own baseline frame: widthPt along the baseline, heightPt perpendicular to it, from the baseline upward. For an unrotated line (rotationDeg 0, the overwhelmingly common case) that is an ordinary axis-aligned page-space box. For a rotated one, a consumer that wants a page-space polygon rotates the box's own corners about (xPt, yPt) by the line's rotationDeg.
export interface PdfTextBox {
  readonly xPt: number;
  readonly yPt: number;
  readonly widthPt: number;
  readonly heightPt: number;
}

// What the geometry between a word and the one before it says the reader should see: nothing at all (the same word continuing across a style change or a kerning adjustment), an ordinary word space, or a separation wide enough that the two sides belong to different columns of a table or a tab-aligned layout rather than to one sentence.
export type PdfWordSeparator = "none" | "space" | "column";

export interface PdfTextWord<TRun extends PdfTextRunGeometry> {
  readonly text: string;
  readonly separatorBefore: PdfWordSeparator; // always "none" for a line's first word
  readonly runs: readonly TRun[]; // the runs this word's text came from, in reading order; more than one when a word is split across runs by a style change
  // Present only when this word is exactly the whole text of runs that each stated an advance width. A word carved out of one run's own text (a producer that showed a whole line in a single operator) has no geometry of its own: the run states where it starts and how far it advances in total, not where each of its words sits inside that advance.
  readonly bounds?: PdfTextBox;
}

export interface PdfTextLine<TRun extends PdfTextRunGeometry> {
  // The line's words joined by what each separator means literally: "" for none, a space for space, a tab for column. A consumer wanting a different rendering of a column boundary walks `words` instead.
  readonly text: string;
  readonly words: readonly PdfTextWord<TRun>[];
  readonly baselineYPt: number; // the baseline of the run that opened the line, in the line's own frame (page-space y for an unrotated line)
  // The direction this line ADVANCES in, normalised into [0, 360), which is the frame its own baselineYPt and bounds are measured in. For a vertically set line that is a quarter turn clockwise of the way its glyphs face, so an ordinary upright column reports 270 while every run on it reports a rotationDeg of 0.
  readonly rotationDeg: number;
  readonly writingMode?: "vertical"; // the line is a column of upright glyphs running down the page rather than a line running across it; absent means horizontal
  readonly bounds?: PdfTextBox; // present only when every run on the line stated an advance width
}

export interface PdfTextGroupingOptions {
  readonly baselineToleranceEm?: number;
  readonly wordGapEm?: number;
  readonly columnGapEm?: number;
}

// Two runs share a baseline when their baselines sit within this fraction of an em of each other, measured against the SMALLER of the two runs. The interval this has to land in is bounded on both sides by real typography. Above: two consecutive lines are never closer than solid setting puts them, leading equal to the font size, one full em, so the fraction must stay below 1 or two lines of the same size can merge. Below: a superscript is raised by at most a third of its parent's size and is set at no less than half that size, so its baseline shift is at most (1/3)/(1/2) of its own em, and a fraction under two thirds starts cutting footnote markers off the line they annotate. Two thirds is the tightest value that admits every such superscript, and the tight end of the interval is the right end to sit at: splitting one line into two loses nothing a consumer cannot rejoin, while merging two lines produces run-together text that nothing downstream can undo.
// Denominator of the two-thirds baseline-tolerance fraction derived above: the tightest value that still admits a superscript raised by a third of its parent's size and set at half that size.
const BASELINE_TOLERANCE_DENOMINATOR = 3;
export const DEFAULT_BASELINE_TOLERANCE_EM = 2 / BASELINE_TOLERANCE_DENOMINATOR;

// A gap at least this wide, in em of the smaller of the two runs, is a word space. The standard fourteen PDF faces set their space glyph at 250/1000 em, and justified setting compresses word spacing to no less than half its nominal width, so the narrowest genuine inter-word gap is an eighth of an em. Anything below that is a kerning adjustment or positioning noise inside one word.
// Denominator of the eighth-of-an-em word-gap fraction derived above: justified setting compresses the standard 250/1000 em space glyph to no less than half its nominal width, giving an eighth of an em as the narrowest genuine inter-word gap.
const WORD_GAP_EM_DENOMINATOR = 8;
export const DEFAULT_WORD_GAP_EM = 1 / WORD_GAP_EM_DENOMINATOR;

// A gap wider than this many em of the smaller of the two runs is a column boundary rather than a word space. The widest single space character typography has is the em space, exactly one em, so a gap wider than that was produced by positioning rather than by a space, and the two sides are separated deliberately: a table's columns, or a tab-aligned label and its value. Keeping the threshold at the em space rather than some multiple of it is what stops a table's own columns being read as one running sentence, which is the whole reason a consumer asks where the columns are.
export const DEFAULT_COLUMN_GAP_EM = 1;

// Rotations are derived from a text rendering matrix through atan2, so two runs set at one angle can report it with a difference in the last bits of a double. Rounding to this many degrees removes that noise without ever merging two angles a producer meant to differ, being some seven orders of magnitude below the smallest angular difference any real layout expresses.
const ROTATION_NOISE_DEG = 1e-6;

const DEGREES_PER_TURN = 360;

interface Projected<TRun extends PdfTextRunGeometry> {
  readonly run: TRun;
  readonly alongPt: number; // position along the baseline direction
  readonly acrossPt: number; // position perpendicular to it, increasing away from the descender side
  readonly sizePt: number;
}

// A vertically set run advances a quarter turn clockwise of the way its glyphs face: upright glyphs, unrotated at 0 degrees, run down the page at 270.
const VERTICAL_ADVANCE_OFFSET_DEG = -90;

/**
 * An anticlockwise rotation as one canonical number: normalised into [0, 360) and rounded to remove the last-bit noise atan2 leaves, so two runs set at one angle report the identical value and a comparison against a quarter turn is exact.
 * @param rotationDeg - a rotation in degrees, anticlockwise from the page's x-axis; absent means zero
 * @returns the same angle in [0, 360)
 */
export function normalisedRotationDeg(rotationDeg: number | undefined): number {
  const rounded =
    Math.round((rotationDeg ?? 0) / ROTATION_NOISE_DEG) * ROTATION_NOISE_DEG;
  return ((rounded % DEGREES_PER_TURN) + DEGREES_PER_TURN) % DEGREES_PER_TURN;
}

// The direction a run actually advances in, which is what grouping it into lines and words is about, as opposed to the direction its glyphs face. The two differ by a quarter turn for a vertically set run and not at all for every other run.
function advanceAngleDeg(run: PdfTextRunGeometry): number {
  return normalisedRotationDeg(
    (run.rotationDeg ?? 0) +
      (run.writingMode === "vertical" ? VERTICAL_ADVANCE_OFFSET_DEG : 0),
  );
}

const RADIANS_PER_TURN = 2 * Math.PI;

// The unit vector a baseline at this angle runs along. Its perpendicular, pointing away from the descender side, is (-sin, cos).
function baselineAxis(rotationDeg: number): { cos: number; sin: number } {
  const radians = (rotationDeg * RADIANS_PER_TURN) / DEGREES_PER_TURN;
  return { cos: Math.cos(radians), sin: Math.sin(radians) };
}

// The run's origin resolved into the frame its own baseline defines: alongPt runs with the text, acrossPt across it. At zero rotation this is exactly (xPt, yPt), so the unrotated case pays nothing for the general one and needs no branch of its own.
function project<TRun extends PdfTextRunGeometry>(
  run: TRun,
  rotationDeg: number,
): Projected<TRun> {
  const { cos, sin } = baselineAxis(rotationDeg);
  return {
    run,
    alongPt: run.xPt * cos + run.yPt * sin,
    acrossPt: run.yPt * cos - run.xPt * sin,
    sizePt: run.sizePt,
  };
}

// The inverse of project: a point given in the line's own frame, back in page space.
function unproject(
  alongPt: number,
  acrossPt: number,
  rotationDeg: number,
): { xPt: number; yPt: number } {
  const { cos, sin } = baselineAxis(rotationDeg);
  return {
    xPt: alongPt * cos - acrossPt * sin,
    yPt: alongPt * sin + acrossPt * cos,
  };
}

/**
 * Whether two positioned runs sit on one visual line.
 *
 * The tolerance is a fraction of an em of the smaller of the two runs, never of one nominated run, so a large heading can never claim the small line beneath it. Runs set at different angles never share a line.
 * @param a - one run
 * @param b - the other run
 * @param options - only `baselineToleranceEm` is read; it defaults to {@link DEFAULT_BASELINE_TOLERANCE_EM}
 * @returns true when the two baselines are within tolerance of each other
 */
export function runsShareBaseline(
  a: PdfTextRunGeometry,
  b: PdfTextRunGeometry,
  options: PdfTextGroupingOptions = {},
): boolean {
  const rotationDeg = advanceAngleDeg(a);
  if (rotationDeg !== advanceAngleDeg(b) || a.writingMode !== b.writingMode) {
    return false;
  }
  const toleranceEm =
    options.baselineToleranceEm ?? DEFAULT_BASELINE_TOLERANCE_EM;
  const distancePt = Math.abs(
    project(a, rotationDeg).acrossPt - project(b, rotationDeg).acrossPt,
  );
  return distancePt <= toleranceEm * Math.min(a.sizePt, b.sizePt);
}

/**
 * Where a run starts along the direction it advances in: the coordinate that puts the runs of one line in reading order, at whatever angle the line is set. For an upright run it is the run's `xPt`; for a run turned a quarter turn anticlockwise, read upward, it is its `yPt`.
 * @param run - a positioned run
 * @returns the run's origin projected onto its own baseline, in points
 */
export function runAlongBaselinePt(run: PdfTextRunGeometry): number {
  return project(run, advanceAngleDeg(run)).alongPt;
}

/**
 * The horizontal gap along the baseline between the end of `previous` and the start of `next`, or undefined when the geometry does not state one.
 *
 * Undefined has exactly two causes, and a caller must treat both as "no evidence of a space" rather than substituting zero: `previous` stated no advance width, so where it ends is unknown; or the two runs are set at different angles, so they share no axis to measure along. A negative result is real and means the two runs overlap.
 * @param previous - the run to the left, in reading order
 * @param next - the run that follows it
 * @returns the gap in points, or undefined when it cannot be derived
 */
export function runGapPt(
  previous: PdfTextRunGeometry,
  next: PdfTextRunGeometry,
): number | undefined {
  const rotationDeg = advanceAngleDeg(previous);
  if (
    rotationDeg !== advanceAngleDeg(next) ||
    previous.writingMode !== next.writingMode
  ) {
    return undefined;
  }
  const previousWidthPt = previous.widthPt;
  if (previousWidthPt === undefined) {
    return undefined;
  }
  return (
    project(next, rotationDeg).alongPt -
    (project(previous, rotationDeg).alongPt + previousWidthPt)
  );
}

// Where a superscript or subscript sits relative to the run it decorates.
export type PdfScriptPosition = "superscript" | "subscript";

// The closest two steps of the conventional type scale come to each other: 9pt against 11pt. A script is always set smaller than this fraction of its base.
const TYPE_SCALE_SMALLER_STEP_PT = 9;
const TYPE_SCALE_LARGER_STEP_PT = 11;

// Whether a run of `candidatePt` is set too close to `basePt` to be a script of a run that size: at or above the closest type-scale ratio, 9/11 (about 0.818). A text script is set well under it: the OS/2 tables of Arial, Helvetica, Times New Roman, Georgia, Verdana, Courier New and Carlito declare a superscript and subscript size of 1331/2048 em, about 0.65, Caladea and STIX Two Text 0.6, and word processors use between 0.58 and 0.67. An equation sets its scripts larger: the OpenType MATH tables of the math fonts TeX Live ships declare a first-level ScriptPercentScaleDown of 70 to 80 (STIX Two Math and Latin Modern Math 70, Libertinus Math and TeX Gyre DejaVu Math 80), and LaTeX's default math sizes (fontdef.dtx's \DeclareMathSizes) give 0.67 to 0.75 at every text size from 7pt to 20.74pt. The bound admits all of those, a script declared at 0.8 whose producer rounded both sizes to a hundredth of a point included (7.33pt under 9.16pt is 0.8002). It does not admit the two LaTeX sizes that set a script closer still, 5pt under 6pt and 20.74pt under 24.88pt (both about 0.833): that is the ratio of 10pt to 12pt, and a run of footer or table text one step smaller than its neighbour and set off its baseline, where text overlaps, would read as that neighbour's script. The ratio is compared by cross-multiplying so that a run at exactly 9/11 of its base is rejected whatever the rounding of the quotient.
function exceedsScriptSize(candidatePt: number, basePt: number): boolean {
  return (
    candidatePt * TYPE_SCALE_LARGER_STEP_PT >=
    basePt * TYPE_SCALE_SMALLER_STEP_PT
  );
}

// The baseline shift that marks a run as a script rather than as smaller text sharing the line, in em of the base. Positioning noise in real producers' output is under a hundredth of a point, while the smallest script offset any of the faces above declares is Georgia's subscript at 0.076 em; a twentieth of an em separates the two.
const SCRIPT_MIN_SHIFT_EM = 0.05;

// The furthest a script's baseline moves from its base's, in em of the base. The faces above declare offsets of at most 0.48 em (Arial's superscript), so a smaller run moved further than half an em has left its base's line rather than decorating it, and that is what keeps a line of small type set just above or below a line of larger type from being read as its scripts.
const SCRIPT_MAX_SHIFT_EM = 0.5;

/**
 * Whether `candidate` is a superscript or subscript of `base`: a run set smaller than `base`, with its baseline moved off `base`'s by more than positioning noise and by less than half `base`'s em, and touching it along the baseline (no wider than a word space apart, on either side).
 *
 * Runs at different angles or in different writing modes are never scripts of one another, and neither is a pair whose gap cannot be derived because the earlier of the two states no advance width.
 * @param base - the run the candidate might decorate
 * @param candidate - the run that might be its superscript or subscript
 * @returns which side of `base`'s baseline `candidate` is set on, or undefined when it is not a script of `base`
 */
export function scriptPositionOf(
  base: PdfTextRunGeometry,
  candidate: PdfTextRunGeometry,
): PdfScriptPosition | undefined {
  if (exceedsScriptSize(candidate.sizePt, base.sizePt)) {
    return undefined;
  }
  const rotationDeg = advanceAngleDeg(base);
  if (
    rotationDeg !== advanceAngleDeg(candidate) ||
    base.writingMode !== candidate.writingMode
  ) {
    return undefined;
  }
  const baseProjected = project(base, rotationDeg);
  const candidateProjected = project(candidate, rotationDeg);
  const shiftPt = candidateProjected.acrossPt - baseProjected.acrossPt;
  const magnitude = Math.abs(shiftPt);
  if (
    magnitude < SCRIPT_MIN_SHIFT_EM * base.sizePt ||
    magnitude > SCRIPT_MAX_SHIFT_EM * base.sizePt
  ) {
    return undefined;
  }
  const follows = candidateProjected.alongPt >= baseProjected.alongPt;
  const gapPt = follows ? runGapPt(base, candidate) : runGapPt(candidate, base);
  // A script may tuck back under its base's overhang (an italic capital's subscript), but never by more than its own em, and never sits a word space or more away from it.
  if (
    gapPt === undefined ||
    gapPt <= -candidate.sizePt ||
    gapPt >= DEFAULT_WORD_GAP_EM * candidate.sizePt
  ) {
    return undefined;
  }
  return shiftPt > 0 ? "superscript" : "subscript";
}

// A line of runs as attachScriptRuns returns it: the caller's own line, and the runs it holds once every script has moved to its base's line.
export interface PdfLineWithScripts<TLine, TRun extends PdfTextRunGeometry> {
  readonly line: TLine;
  readonly runs: TRun[];
}

/**
 * Moves every run that is a superscript or subscript of a run on another line onto that run's line.
 *
 * A same-baseline tolerance that keeps two lines of type apart cannot also hold every script on its base's line: a script may be raised or lowered by up to half its base's em ({@link scriptPositionOf}), which is more than two thirds of the script's own em once it is set small, so baseline clustering can put a unit's raised exponent on a line of its own. This returns each such run to the line its base is on. Every move is decided against the lines as given, before any is made, so a run that moves is never taken for another run's base and the outcome does not depend on the order of the lines.
 * @param lines - lines already grouped by baseline, of whatever shape the caller keeps them in
 * @param runsOf - the runs on one of those lines, in any order
 * @returns one entry per line, in the order given: the line itself and its runs, less every run that moved off it and followed by every run that moved onto it; a line every run moved off has no runs left, and is kept so that the caller decides what an empty line means
 */
export function attachScriptRuns<TLine, TRun extends PdfTextRunGeometry>(
  lines: readonly TLine[],
  runsOf: (line: TLine) => readonly TRun[],
): PdfLineWithScripts<TLine, TRun>[] {
  const runsByLine = lines.map((line) => runsOf(line));
  // A script is set smaller than the closest type-scale ratio of its base's size (exceedsScriptSize), so a run at or above that fraction of the largest run anywhere can be no line's script, and only runs under it are tested.
  const maxSizePt = runsByLine
    .flatMap((runs) => runs.map((run) => run.sizePt))
    .reduce((greatest, value) => Math.max(greatest, value), 0);
  // Where each line sits, taken from its first run. A script's baseline is within half its base's em of the base's, and a run shares a line with that line's first only within an em of it (a same-baseline tolerance must stay under solid setting, one em, or two lines of one size merge), so only a line placed within one and a half times the largest size of a candidate can hold its base, and the rest are passed over without testing their runs.
  const reachPt = (1 + SCRIPT_MAX_SHIFT_EM) * maxSizePt;
  const placed = runsByLine.flatMap((runs, index) =>
    runs.slice(0, 1).map((first) => {
      const rotationDeg = advanceAngleDeg(first);
      return {
        index,
        runs,
        rotationDeg,
        acrossPt: project(first, rotationDeg).acrossPt,
      };
    }),
  );
  const moves: { readonly run: TRun; readonly to: number }[] = [];
  runsByLine.forEach((runs, lineIndex) => {
    for (const candidate of runs) {
      if (exceedsScriptSize(candidate.sizePt, maxSizePt)) {
        continue;
      }
      const rotationDeg = advanceAngleDeg(candidate);
      const acrossPt = project(candidate, rotationDeg).acrossPt;
      const target = placed.find(
        (other) =>
          other.index !== lineIndex &&
          other.rotationDeg === rotationDeg &&
          Math.abs(other.acrossPt - acrossPt) <= reachPt &&
          other.runs.some(
            (base) => scriptPositionOf(base, candidate) !== undefined,
          ),
      );
      if (target !== undefined) {
        moves.push({ run: candidate, to: target.index });
      }
    }
  });
  const moved = new Set<TRun>(moves.map((move) => move.run));
  return lines.map((line, index) => ({
    line,
    runs: [
      ...runsOf(line).filter((run) => !moved.has(run)),
      ...moves.filter((move) => move.to === index).map((move) => move.run),
    ],
  }));
}

interface WorkingLine<TRun extends PdfTextRunGeometry> {
  readonly anchor: Projected<TRun>; // the run that opened the line; its baseline is the line's, and its size is the one every later candidate's tolerance is taken against
  readonly entries: Projected<TRun>[];
}

// Greedy baseline clustering: each run joins the nearest open line it shares a baseline with, and opens a new one when there is none. The nearest such line is always the last one opened, with no distance bookkeeping needed to find it: entries arrive ordered down the page, so every open line's anchor sits at or above the run being placed, and the further down the page a line was opened the closer it is. A line's own anchor is what every candidate is measured against, so a line cannot walk down the page one near-miss at a time.
function clusterIntoLines<TRun extends PdfTextRunGeometry>(
  entries: readonly Projected<TRun>[],
  toleranceEm: number,
): WorkingLine<TRun>[] {
  const lines: WorkingLine<TRun>[] = [];
  for (const entry of entries) {
    let nearest: WorkingLine<TRun> | undefined;
    for (const line of lines) {
      if (
        runsShareBaseline(line.anchor.run, entry.run, {
          baselineToleranceEm: toleranceEm,
        })
      ) {
        nearest = line;
      }
    }
    if (nearest === undefined) {
      lines.push({ anchor: entry, entries: [entry] });
    } else {
      nearest.entries.push(entry);
    }
  }
  return lines;
}

interface RunTokens {
  readonly words: readonly string[];
  readonly leadingSpace: boolean;
  readonly trailingSpace: boolean;
  readonly whole: boolean; // the run's entire text is exactly one word, so that word can carry the run's own geometry
}

// A run's own text can hold any number of words: a producer is free to show a whole line in one operator, spaces included. Splitting on literal whitespace is the only way to recover those, and a space a run's text states is a space regardless of what the geometry between runs says.
function tokeniseRun(text: string): RunTokens {
  const words = text.match(/\S+/g) ?? [];
  const leadingSpace = /^\s/.test(text);
  const trailingSpace = /\s$/.test(text);
  return {
    words,
    leadingSpace,
    trailingSpace,
    whole: words.length === 1 && !leadingSpace && !trailingSpace,
  };
}

interface MutableWord<TRun extends PdfTextRunGeometry> {
  text: string;
  readonly separatorBefore: PdfWordSeparator;
  readonly runs: TRun[];
  // Geometry is carried only while every run that has contributed to this word gave its whole text to it and stated a width; the moment one does not, the word has no derivable extent and drops it for good.
  measurable: boolean;
  minAlongPt: number;
  maxAlongEndPt: number;
  maxSizePt: number;
}

const SEPARATOR_TEXT: Readonly<Record<PdfWordSeparator, string>> = {
  none: "",
  space: " ",
  column: "\t",
};

function separatorForGap(
  gapPt: number | undefined,
  smallerSizePt: number,
  wordGapEm: number,
  columnGapEm: number,
): PdfWordSeparator {
  if (gapPt === undefined) {
    return "none";
  }
  if (gapPt >= columnGapEm * smallerSizePt) {
    return "column";
  }
  if (gapPt >= wordGapEm * smallerSizePt) {
    return "space";
  }
  return "none";
}

function boundsOf(
  minAlongPt: number,
  maxAlongEndPt: number,
  acrossPt: number,
  maxSizePt: number,
  rotationDeg: number,
): PdfTextBox {
  const origin = unproject(minAlongPt, acrossPt, rotationDeg);
  return {
    xPt: origin.xPt,
    yPt: origin.yPt,
    widthPt: maxAlongEndPt - minAlongPt,
    heightPt: maxSizePt,
  };
}

function buildWords<TRun extends PdfTextRunGeometry>(
  line: WorkingLine<TRun>,
  rotationDeg: number,
  wordGapEm: number,
  columnGapEm: number,
): PdfTextWord<TRun>[] {
  const working: MutableWord<TRun>[] = [];
  // The run before this one, with whether it left a space pending: its own text's trailing whitespace, which a run that states no space of its own between them still has to honour. A whitespace-only run always ends in whitespace, so there is nothing to carry across one that a fresh reading of its own text does not already say.
  let previous: { entry: Projected<TRun>; trailingSpace: boolean } | undefined;

  for (const entry of line.entries) {
    const tokens = tokeniseRun(entry.run.text);
    const gapSeparator =
      previous === undefined
        ? "none"
        : separatorForGap(
            runGapPt(previous.entry.run, entry.run),
            Math.min(previous.entry.sizePt, entry.sizePt),
            wordGapEm,
            columnGapEm,
          );
    const pendingSpace = previous?.trailingSpace === true;
    // A line never opens with a separator: whatever a leading whitespace-only run or a left margin puts in front of the first word is not something a reader sees. Past that, a space either side of the boundary is still a space, since whitespace the runs' own text states cannot be overridden by geometry that happens to read as none, and a column boundary is the stronger claim of the two and survives either way.
    let separator: PdfWordSeparator = "none";
    if (working.length > 0) {
      separator =
        gapSeparator === "none" && (pendingSpace || tokens.leadingSpace)
          ? "space"
          : gapSeparator;
    }

    const widthPt = entry.run.widthPt;
    const alongEndPt = entry.alongPt + (widthPt ?? 0);
    tokens.words.forEach((word, index) => {
      const last = working[working.length - 1];
      if (index === 0 && separator === "none" && last !== undefined) {
        last.text += word;
        last.runs.push(entry.run);
        last.measurable =
          last.measurable && tokens.whole && widthPt !== undefined;
        last.minAlongPt = Math.min(last.minAlongPt, entry.alongPt);
        last.maxAlongEndPt = Math.max(last.maxAlongEndPt, alongEndPt);
        last.maxSizePt = Math.max(last.maxSizePt, entry.sizePt);
        return;
      }
      working.push({
        text: word,
        separatorBefore: index === 0 ? separator : "space",
        runs: [entry.run],
        measurable: tokens.whole && widthPt !== undefined,
        minAlongPt: entry.alongPt,
        maxAlongEndPt: alongEndPt,
        maxSizePt: entry.sizePt,
      });
    });

    previous = { entry, trailingSpace: tokens.trailingSpace };
  }

  return working.map((word) => ({
    text: word.text,
    separatorBefore: word.separatorBefore,
    runs: word.runs,
    ...(word.measurable
      ? {
          bounds: boundsOf(
            word.minAlongPt,
            word.maxAlongEndPt,
            line.anchor.acrossPt,
            word.maxSizePt,
            rotationDeg,
          ),
        }
      : {}),
  }));
}

function buildLine<TRun extends PdfTextRunGeometry>(
  line: WorkingLine<TRun>,
  rotationDeg: number,
  vertical: boolean,
  wordGapEm: number,
  columnGapEm: number,
): PdfTextLine<TRun> {
  const words = buildWords(line, rotationDeg, wordGapEm, columnGapEm);
  const text = words
    .map((word) => SEPARATOR_TEXT[word.separatorBefore] + word.text)
    .join("");
  let minAlongPt = Number.POSITIVE_INFINITY;
  let maxAlongEndPt = Number.NEGATIVE_INFINITY;
  let maxSizePt = 0;
  let measurable = true;
  for (const entry of line.entries) {
    const widthPt = entry.run.widthPt;
    if (widthPt === undefined) {
      measurable = false;
    }
    minAlongPt = Math.min(minAlongPt, entry.alongPt);
    maxAlongEndPt = Math.max(maxAlongEndPt, entry.alongPt + (widthPt ?? 0));
    maxSizePt = Math.max(maxSizePt, entry.sizePt);
  }
  return {
    text,
    words,
    baselineYPt: line.anchor.acrossPt,
    rotationDeg,
    ...(vertical ? { writingMode: "vertical" as const } : {}),
    ...(measurable
      ? {
          bounds: boundsOf(
            minAlongPt,
            maxAlongEndPt,
            line.anchor.acrossPt,
            maxSizePt,
            rotationDeg,
          ),
        }
      : {}),
  };
}

/**
 * Groups positioned PDF text runs into lines of words.
 *
 * Runs are grouped by baseline into lines, ordered down the page, and each line's runs are ordered along the baseline and split into words wherever the geometry between them, or the whitespace their own text carries, says a word ends. A gap wider than a full em of the smaller of the two runs is reported as a column boundary rather than a word space, so a table's columns stay distinct instead of reading as one sentence.
 *
 * Runs set at different angles are never grouped together: each angle is grouped in its own frame and reported as its own block of lines, unrotated text first and the remaining angles in ascending order. No attempt is made to interleave rotated text into the reading order of the unrotated text around it, because a page's geometry alone does not say where a rotated block belongs in that order.
 *
 * Grouping is by baseline alone, with no page segmentation: on a multi-column page whose columns are set at different vertical offsets, a line of one column can fall within tolerance of a line of the next and the two are reported as one line, because from geometry alone at this level that is what they are. The gutter between them still reads as a column boundary, so the separator says where to cut. A caller that needs the columns apart segments the page first, which is what document-outline.js's `segmentPdfRegions` is for, and groups each region's own runs.
 *
 * Known limitations, all of them inherent to what a PDF states rather than to this implementation. Text is reported in visual order, left to right along the baseline: a right-to-left script arrives from the content stream already laid out visually and carries no direction of its own, so a consumer needing logical order applies the Unicode Bidi Algorithm to the result. A vertically set run is grouped into columns rather than lines, from the writingMode its own reader reported, and its column is reported with a rotationDeg of 270 and its own writingMode; columns order right to left, the direction vertical setting is read in. What is NOT recognised is a predefined non-Identity CMap's own byte decoding, so a vertically set font using one (90ms-RKSJ-V and its siblings) still has its codes read as two-byte CIDs, which is this package's own long-standing composite-font limit rather than anything about writing mode. A word hyphenated across a line end is left split, with its hyphen intact, because rejoining it needs to know the two lines belong to one paragraph, which is a semantic judgement this package deliberately leaves to its consumers. Runs with empty text are dropped, and so are the empty words a whitespace-only run would otherwise produce, but no other normalisation of the decoded text is attempted: a ligature and a zero-width character each reach the output exactly as the font's ToUnicode mapping spelled them.
 * @param runs - positioned text runs, in any order
 * @param options - tolerance overrides; each defaults to the exported constant of the same name
 * @returns the grouped lines, in reading order
 */
export function groupPdfTextRuns<TRun extends PdfTextRunGeometry>(
  runs: readonly TRun[],
  options: PdfTextGroupingOptions = {},
): PdfTextLine<TRun>[] {
  const toleranceEm =
    options.baselineToleranceEm ?? DEFAULT_BASELINE_TOLERANCE_EM;
  const wordGapEm = options.wordGapEm ?? DEFAULT_WORD_GAP_EM;
  const columnGapEm = options.columnGapEm ?? DEFAULT_COLUMN_GAP_EM;

  // Runs are grouped by the axis they advance along AND by whether they are set vertically, not by the axis alone: a column of upright glyphs running down the page and a line of glyphs turned on their side to run down the same page advance along one axis but are not the same text, and nothing about the geometry lets one continue into the other.
  const buckets = new Map<
    string,
    { readonly rotationDeg: number; readonly vertical: boolean; runs: TRun[] }
  >();
  for (const run of runs) {
    if (run.text.length === 0) {
      continue;
    }
    const rotationDeg = advanceAngleDeg(run);
    const vertical = run.writingMode === "vertical";
    const key = `${String(rotationDeg)}|${String(vertical)}`;
    const bucket = buckets.get(key);
    if (bucket === undefined) {
      buckets.set(key, { rotationDeg, vertical, runs: [run] });
    } else {
      bucket.runs.push(run);
    }
  }

  const result: PdfTextLine<TRun>[] = [];
  const ordered = [...buckets.values()].sort(
    (a, b) =>
      a.rotationDeg - b.rotationDeg || Number(a.vertical) - Number(b.vertical),
  );
  for (const bucket of ordered) {
    const entries = bucket.runs
      .map((run) => project(run, bucket.rotationDeg))
      // Down the page first (acrossPt decreases downward in every frame, since the perpendicular axis points away from the descender side), then along the baseline, so clustering meets a line's runs before any run of the line below it. For a vertical column this orders the columns right to left, which is the reading order vertical setting is used for.
      .sort((a, b) => b.acrossPt - a.acrossPt || a.alongPt - b.alongPt);
    const attached = attachScriptRuns(
      clusterIntoLines(entries, toleranceEm),
      (line) => line.entries.map((entry) => entry.run),
    );
    for (const { line: clusteredLine, runs: runsOnLine } of attached) {
      const lineEntries = runsOnLine.map((run) =>
        project(run, bucket.rotationDeg),
      );
      // The line keeps the run that opened it as its anchor unless that run was itself a script that moved away, when the first run left takes its place.
      const anchor = runsOnLine.includes(clusteredLine.anchor.run)
        ? clusteredLine.anchor
        : lineEntries[0];
      if (anchor === undefined) {
        continue;
      }
      const line: WorkingLine<TRun> = { anchor, entries: lineEntries };
      line.entries.sort((a, b) => a.alongPt - b.alongPt);
      result.push(
        buildLine(
          line,
          bucket.rotationDeg,
          bucket.vertical,
          wordGapEm,
          columnGapEm,
        ),
      );
    }
  }
  return result;
}
