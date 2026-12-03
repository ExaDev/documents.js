import type {
  ContentListMembership,
  ContentParagraph,
} from "document-schema.js";
import type { XmlElement } from "../../model/node";
import type { Package } from "../../model/package";
import {
  rootElement,
  findChildElement,
  childrenWithTag,
  attrValue,
} from "../../xml/query";
import { el } from "../../xml/fragment";
import { encodeXmlText } from "../../xml/entities";
import { formatOdfLength } from "./units";

// The text:list walker every reader that meets list-structured ODF text shares — the odt reader (office:text body content) and the odp reader (draw:text-box content inside slide text frames). A text:list means the same thing in both homes: a purely STRUCTURAL container whose own items are its own XML children, never a reference into a shared numbering part. This module therefore owns the whole ContentParagraph.list mapping for both readers: the numId identity convention (below), the ordered-vs-bullet kind prefix resolved from the referenced text:list-style, and the structural item/nesting walk itself.
//
// LIST numId DERIVATION: ODF has no docx-style shared numId at all — a docx w:numId identifies one entry in numbering.xml that many, textually unrelated w:p elements can reference by attribute; an ODF text:list is instead a purely STRUCTURAL container (its own list items are its own XML children), so "which list does this paragraph belong to" is answered by tree position, not by an attribute lookup. To give downstream consumers (document-schema.js's ContentListMembership, mirroring docx's numId/level pair) an equivalent stable identity, numId is minted as a monotonically increasing counter ("list1", "list2", ...), ONE PER TOP-LEVEL text:list ELEMENT ENCOUNTERED IN DOCUMENT ORDER — never per text:style-name. A text:list's own text:style-name was deliberately rejected as the numId source: it names a REUSABLE list-style DEFINITION (the marker/numbering format), and real documents routinely apply the identical list-style to two unrelated, non-adjacent text:list elements (e.g. two independent bullet lists both created from the same "List 1" paragraph style) — collapsing those into one numId would violate the one hard requirement this convention must satisfy ("different text:list elements get different [numIds]"). A monotonic per-encounter counter satisfies that requirement unconditionally, is stable/deterministic for a given document (same input -> same output, useful for tests), and needs no cross-referencing at all. Nesting is layered on top of this identity, not a separate list: a NESTED text:list (one found while walking a text:list-item's own children, per the OASIS content model for list nesting) keeps its ENCLOSING list's numId unchanged and only increments level — exactly mirroring how a docx numId spans every nesting depth of one multi-level list, with w:ilvl (level here) distinguishing depth. Nesting depth itself is never separately counted or inferred from indentation: it is read directly off the actual XML nesting depth of text:list inside text:list-item inside text:list ..., never from any style property.
//
// LIST KIND PREFIX: the minted numId is prefixed with "ordered:" or "bullet:" when the text:list's text:style-name resolves to a text:list-style whose level-1 child is text:list-level-style-number (ordered) or text:list-level-style-bullet/-image (bullet) — see resolveOdfListKind below. This encodes the ordered-vs-bullet kind into the opaque numId string (the same convention markdown-codec and documents.js's router-side docx normalization already use), so downstream consumers (the web app's buildListForest/renderer) can render <ol> vs <ul> without needing a separate field on ContentListMembership. An unresolved style-name leaves the numId unprefixed, and the consumer renders with a neutral marker.
//
// The counter state (OdfListIdState) is minted-per-document, threaded by reference through the caller's whole walk — one state for the entire odt body or the entire odp presentation (every slide, every frame), so two lists on different slides of one presentation get different numIds exactly as two lists in different sections of one odt body do.

// A monotonically increasing counter for minting fresh top-level list numIds, threaded by reference through a reader's whole document walk — see this module's own top-of-file note on why a per-encounter counter, not text:style-name, is the numId source.
// The counter itself, nested rather than sitting directly on OdfListIdState: it is genuinely incremented on every mint, so a flat OdfListIdState would be a readonly-param candidate the increment cannot satisfy. Nesting keeps the wrapper stable and the number mutable.
interface OdfListIdCounter {
  next: number;
}

export interface OdfListIdState {
  readonly counter: OdfListIdCounter;
}

// Resolves a text:list's text:style-name to its ordered-vs-bullet kind by finding the corresponding text:list-style definition and inspecting its level-1 child tag. Searches both content.xml and styles.xml, in both office:automatic-styles and office:styles — mirroring cascade.ts's own both-parts-both-containers pattern (style:name uniqueness is document-wide, so at most one text:list-style can match). Returns undefined when the style-name is absent or unresolvable, so the caller leaves the numId unprefixed and the downstream consumer falls back to a neutral marker.
export function resolveOdfListKind(
  pkg: Package,
  styleName: string | undefined,
): "ordered" | "bullet" | undefined {
  if (styleName === undefined) return undefined;
  for (const partPath of ["content.xml", "styles.xml"] as const) {
    const part = pkg.parts[partPath];
    if (part?.kind !== "xml") continue;
    const root = rootElement(part.nodes);
    if (root === undefined) continue;
    for (const containerTag of [
      "office:automatic-styles",
      "office:styles",
    ] as const) {
      const container = findChildElement(root.children, containerTag);
      if (container === undefined) continue;
      const listStyle = childrenWithTag(container, "text:list-style").find(
        (style) => attrValue(style, "style:name") === styleName,
      );
      if (listStyle === undefined) continue;
      // Real list-styles are homogeneous across levels; checking level 1 is sufficient.
      if (
        childrenWithTag(listStyle, "text:list-level-style-number").some(
          (level) => attrValue(level, "text:level") === "1",
        )
      )
        return "ordered";
      if (
        childrenWithTag(listStyle, "text:list-level-style-bullet").some(
          (level) => attrValue(level, "text:level") === "1",
        )
      )
        return "bullet";
      if (
        childrenWithTag(listStyle, "text:list-level-style-image").some(
          (level) => attrValue(level, "text:level") === "1",
        )
      )
        return "bullet";
      return undefined;
    }
  }
  return undefined;
}

// Mints one top-level text:list element's numId from the shared counter, encoding the ordered-vs-bullet kind as a prefix when the element's own text:style-name resolves (see LIST KIND PREFIX above) and advancing the counter exactly once per encounter — see LIST numId DERIVATION above for why the counter, never the style-name, is the identity.
export function mintOdfListNumId(
  pkg: Package,
  listElement: XmlElement,
  state: Readonly<OdfListIdState>,
): string {
  const kind = resolveOdfListKind(
    pkg,
    attrValue(listElement, "text:style-name"),
  );
  const numId =
    kind !== undefined
      ? `${kind}:list${state.counter.next}`
      : `list${state.counter.next}`;
  state.counter.next += 1;
  return numId;
}

// Reads one text:list element's own paragraph content into a flat, document-ordered ContentParagraph list: each text:list-item's own text:p/text:h children (read through the caller-supplied `readParagraph` callback, which owns every reader-specific concern — odt's text:h heading-identity override, odp's plain readOdfParagraph) carry the given `membership` attached by THIS walker, never by the callback, since ODF list membership is purely structural (which text:list/text:list-item the paragraph is nested inside), never an attribute on the paragraph element itself the way docx's w:numPr is. A nested text:list (found inside a text:list-item, per the OASIS nesting content model) recurses at level + 1 under the SAME numId — see this module's own top-of-file note on why nesting never mints a new numId. Items are not wrapped in any block of their own, matching ContentBlock's flat discriminated-union shape. A list item containing a table or further block content beyond a nested list is legal ODF but vanishingly rare and outside this walker's scope, matching the list-membership-only mandate both callers were built against.
export type OdfListParagraphReader = (element: XmlElement) => ContentParagraph;

// --- the write direction: a run of list-member paragraphs -> the text:list tree readOdfListParagraphs reads back ---
//
// ODF list membership is purely structural, so writing it is purely structural too: a paragraph's `list.level` decides how deep inside nested text:list/text:list-item containers its element sits, and nothing about the paragraph element itself records that it belongs to a list. The kind half of the numId (the ordered:/bullet: prefix the reader mints) is stated the only way ODF states it — a text:list-style whose own level-1 child is a text:list-level-style-number or a text:list-level-style-bullet, referenced by the outermost text:list's text:style-name.

// ODF defines ten list levels, and real producers declare a marker for every one of them so an item at any depth has something to render. Declaring only the levels a given list happens to use would leave a consumer no marker the moment anything nests deeper.
const ODF_LIST_LEVELS = 10;
// LibreOffice's own default list indent step, 0.635cm, stated in this package's own always-pt output unit.
const LIST_INDENT_STEP_PT = 18;
// U+2022 BULLET — the character every real producer's default unordered list uses.
const LIST_BULLET_CHARACTER = "•";

// Builds one text:list-style: ten levels of the given kind, each indented one step deeper than the last. This is the ONLY place the ordered-versus-bullet fact is expressible in ODF, which is why the reader resolves the kind from exactly here (see resolveOdfListKind above) rather than from anything on the list or its paragraphs.
export function buildOdfListStyle(
  styleName: string,
  kind: "ordered" | "bullet",
): XmlElement {
  const levels: XmlElement[] = [];
  for (let level = 1; level <= ODF_LIST_LEVELS; level += 1) {
    const properties = el("style:list-level-properties", {
      "text:space-before": formatOdfLength(level * LIST_INDENT_STEP_PT),
      "text:min-label-width": formatOdfLength(LIST_INDENT_STEP_PT),
    });
    levels.push(
      kind === "ordered"
        ? el(
            "text:list-level-style-number",
            {
              "text:level": String(level),
              "style:num-suffix": ".",
              "style:num-format": "1",
            },
            [properties],
          )
        : el(
            "text:list-level-style-bullet",
            {
              "text:level": String(level),
              "text:bullet-char": LIST_BULLET_CHARACTER,
            },
            [properties],
          ),
    );
  }
  return el(
    "text:list-style",
    { "style:name": encodeXmlText(styleName) },
    levels,
  );
}

// One already-written paragraph element plus the nesting depth its own membership named.
export interface OdfListEntry {
  readonly level: number;
  readonly element: XmlElement;
}

// Builds the text:list tree for one list: every entry becomes its own text:list-item at its own depth, with a deeper entry's item living inside a nested text:list inside the enclosing list's most recent item — the exact structure readOdfListParagraphs walks back out. An entry that jumps more than one level deeper than its predecessor (a level-2 item directly after a level-0 one, which a pivot document may legitimately carry) opens the intervening lists inside empty items, since ODF has no way to state a nesting depth without the containers that produce it; reading that back yields the same paragraphs at the same levels, because an empty item contributes none.
export function writeOdfList(
  entries: readonly OdfListEntry[],
  styleName: string | undefined,
): XmlElement {
  const root = el(
    "text:list",
    styleName === undefined
      ? {}
      : { "text:style-name": encodeXmlText(styleName) },
  );
  const openLists: XmlElement[] = [root];
  for (const entry of entries) {
    const level = Math.max(0, Math.trunc(entry.level));
    while (openLists.length - 1 > level) {
      openLists.pop();
    }
    while (openLists.length - 1 < level) {
      const enclosing = openLists[openLists.length - 1]!;
      const lastChild = enclosing.children[enclosing.children.length - 1];
      // No separate check that lastChild's own tag is "text:list-item": every element this function ever pushes onto an "enclosing" list's children is one, via the enclosing.children.push(host) call a few lines below, so an element found here already carries no other tag to distinguish from it.
      let host: XmlElement;
      if (lastChild?.type === "element") {
        host = lastChild;
      } else {
        host = el("text:list-item");
        enclosing.children.push(host);
      }
      const nested = el("text:list");
      host.children.push(nested);
      openLists.push(nested);
    }
    openLists[openLists.length - 1]!.children.push(
      el("text:list-item", {}, [entry.element]),
    );
  }
  return root;
}

// --- the write-side numId canonicalisation every list-carrying writer shares (odt's own office:text body, odp's own slide text frames) ---
//
// A writer's caller hands in an arbitrary ContentDocument, whose ContentListMembership.numId is an opaque, caller-chosen string with no ODF spelling of its own (see this module's own top-of-file note: ODF list identity is purely structural, never an attribute). What DOES need to be minted afresh is the KIND prefix's carry-through and a document-unique canonical label matching what re-reading the written document will produce (mintOdfListNumId's own per-encounter counter, above) — this is that minting, factored out so every writer that groups paragraphs into text:list runs states it once rather than reinventing it per format.

// The ordered/bullet half of a numId, as mintOdfListNumId above spells it. A numId carrying neither prefix names a list whose kind the source never stated, which is written as a text:list with no text:style-name at all — and read back, again, with no prefix.
export function listKindOf(
  numId: string | undefined,
): "ordered" | "bullet" | undefined {
  if (numId === undefined) {
    return undefined;
  }
  if (numId.startsWith("ordered:")) {
    return "ordered";
  }
  return numId.startsWith("bullet:") ? "bullet" : undefined;
}

// The run key standing in for a membership that carries no numId of its own — NUL, forbidden in well-formed XML 1.0 content (the same convention registry.ts's own FINGERPRINT_SEPARATOR uses), so no real numId can ever equal it.
export const NO_NUM_ID_KEY = " ";

export function canonicalNumId(
  incoming: string | undefined,
  ordinal: number,
): string {
  const kind = listKindOf(incoming);
  return kind === undefined ? `list${ordinal}` : `${kind}:list${ordinal}`;
}

// The list-identity counter one document's plan threads: a reader mints a numId per top-level text:list encountered in document order across the WHOLE relevant scope (an odt body, an odp presentation), so a writer's own plan has to number lists the same way — once per maximal run of consecutive list paragraphs sharing an incoming numId, never per distinct numId string (two separate runs carrying one numId are two ODF lists, and the reader will say so).
// The plan cursor itself, nested for the same reason OdfListIdCounter is: every field here is genuinely written as the walk opens and closes list runs.
interface ListPlanCursor {
  next: number;
  // The incoming numId of the run currently open, and the canonical numId minted for it. Both absent between runs.
  openNumId?: string;
  openCanonicalNumId?: string;
}

export interface ListPlanState {
  readonly cursor: ListPlanCursor;
}

// Advances one paragraph's list-plan state and returns the canonical numId to stamp on its membership, or undefined when `membership` itself is undefined (also closing whatever run was open). A membership carrying no incoming numId at all still opens a real run of its own (keyed on the sentinel above), mirroring how a source format that carries only a depth still names a genuine list once minted. Mint a fresh canonical numId only when the incoming key changes from the currently open run's — consecutive paragraphs sharing one incoming numId (or both bare) extend the same run.
export function planListMembership(
  membership: { numId?: string; level: number } | undefined,
  listState: Readonly<ListPlanState>,
): string | undefined {
  if (membership === undefined) {
    closeListPlan(listState);
    return undefined;
  }
  const incomingKey = membership.numId ?? NO_NUM_ID_KEY;
  if (listState.cursor.openNumId !== incomingKey) {
    listState.cursor.openNumId = incomingKey;
    listState.cursor.openCanonicalNumId = canonicalNumId(
      membership.numId,
      listState.cursor.next,
    );
    listState.cursor.next += 1;
  }
  return listState.cursor.openCanonicalNumId;
}

// Force-closes whatever list run is currently open, for a caller that needs a run boundary the membership check alone would not catch — a table, an image, a page break interrupting an odt section's own block flow, or a shape/container boundary no list can structurally span (an odp text-box's list is local to its own draw:frame, so a new shape must never silently continue the previous one's run even if their raw numIds happen to coincide).
export function closeListPlan(listState: Readonly<ListPlanState>): void {
  listState.cursor.openNumId = undefined;
  listState.cursor.openCanonicalNumId = undefined;
}

export function readOdfListParagraphs(
  listElement: XmlElement,
  membership: Readonly<ContentListMembership>,
  readParagraph: OdfListParagraphReader,
): ContentParagraph[] {
  const paragraphs: ContentParagraph[] = [];
  for (const item of listElement.children) {
    if (item.type !== "element" || item.tag !== "text:list-item") {
      continue;
    }
    for (const itemChild of item.children) {
      if (itemChild.type !== "element") {
        continue;
      }
      if (itemChild.tag === "text:p" || itemChild.tag === "text:h") {
        const paragraph = readParagraph(itemChild);
        paragraph.list = membership;
        paragraphs.push(paragraph);
      } else if (itemChild.tag === "text:list") {
        for (const pushed of readOdfListParagraphs(
          itemChild,
          { numId: membership.numId, level: membership.level + 1 },
          readParagraph,
        ))
          paragraphs.push(pushed);
      }
    }
  }
  return paragraphs;
}
