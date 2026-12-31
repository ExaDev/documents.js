import type {
  ContentParagraph,
  ContentRun,
  SourceResidue,
} from "document-schema.js";
import type { XmlElement } from "../../model/node";
import { buildXml } from "../../xml/build";
import { attr, childrenWithTag, textContent } from "../util";

// Reads a SmartArt diagram's data model part (a dgm:dataModel root) into paragraphs of node text in diagram order. The data model is the semantic half of a SmartArt graphic (the dgm:relIds' r:dm target): a graph of points whose text lives in dgm:t text bodies, plus the parOf connections that make it a tree rooted at the type="doc" point. The layout/quickStyle/colour parts (r:lo/r:qs/r:cs) decide only how that graph is drawn — readDiagramText does not read them, but createDiagramResidueReader below quarantines them whole as the graphic frame's own residue rather than discarding them.

// A node's a:p paragraphs become ContentParagraphs with one plain-text run per a:r/a:fld (an a:br becomes a literal-newline run) — the same structure readParagraph produces for slide text, minus the placeholder inheritance cascade a diagram's private text body never participates in.
function diagramTextParagraphs(
  txBody: XmlElement | undefined,
): ContentParagraph[] {
  if (txBody === undefined) {
    return [];
  }
  return childrenWithTag(txBody, "a:p").map((p) => {
    const runs: ContentRun[] = [];
    for (const child of p.children) {
      if (child.type !== "element") {
        continue;
      }
      if (child.tag === "a:r" || child.tag === "a:fld") {
        const t = childrenWithTag(child, "a:t")[0];
        runs.push({ text: t === undefined ? "" : textContent(t) });
      } else if (child.tag === "a:br") {
        runs.push({ text: "\n" });
      }
    }
    return { kind: "paragraph", origin: "diagram", runs };
  });
}

// Diagram order is a depth-first walk from the doc point over parOf connections, siblings ordered by srcOrd (ST_Cxn's ordering key; a missing srcOrd sorts as the format's own zero). Points typed node (the ST_PtType default) or asst carry the diagram's text; doc is the container root, and parTrans/sibTrans/pres hold connector/presentation-only text that is deliberately not node content. A node with no text at all contributes nothing; a node with any text keeps all of its paragraphs, including intentionally blank ones between text lines.
export function readDiagramText(dataModelRoot: XmlElement): ContentParagraph[] {
  const ptLst = childrenWithTag(dataModelRoot, "dgm:ptLst")[0];
  const cxnLst = childrenWithTag(dataModelRoot, "dgm:cxnLst")[0];
  if (ptLst === undefined) {
    return [];
  }
  const pointsByModelId = new Map<
    string,
    { type: string; txBody: XmlElement | undefined }
  >();
  let docModelId: string | undefined;
  for (const pt of childrenWithTag(ptLst, "dgm:pt")) {
    const modelId = attr(pt, "modelId");
    if (modelId === undefined) {
      continue;
    }
    const type = attr(pt, "type") ?? "node";
    pointsByModelId.set(modelId, {
      type,
      txBody: childrenWithTag(pt, "dgm:t")[0],
    });
    if (type === "doc") {
      docModelId = modelId;
    }
  }
  if (docModelId === undefined) {
    return [];
  }
  const childrenBySrcId = new Map<
    string,
    { destId: string; srcOrd: number }[]
  >();
  if (cxnLst !== undefined) {
    for (const cxn of childrenWithTag(cxnLst, "dgm:cxn")) {
      // A cxn with no type attribute is a parOf edge (ST_CxnType's default); presOf/presParOf only re-state the tree for the layout half and would duplicate content.
      if ((attr(cxn, "type") ?? "parOf") !== "parOf") {
        continue;
      }
      const srcId = attr(cxn, "srcId");
      const destId = attr(cxn, "destId");
      if (srcId === undefined || destId === undefined) {
        continue;
      }
      const srcOrd = attr(cxn, "srcOrd");
      const siblings = childrenBySrcId.get(srcId);
      const edge = {
        destId,
        srcOrd: srcOrd === undefined ? 0 : Number(srcOrd),
      };
      if (siblings === undefined) {
        childrenBySrcId.set(srcId, [edge]);
      } else {
        siblings.push(edge);
      }
    }
  }
  const blocks: ContentParagraph[] = [];
  // A self-referential or otherwise malformed cxn graph must not loop the walk forever.
  const visited = new Set<string>();
  const visit = (modelId: string): void => {
    if (visited.has(modelId)) {
      return;
    }
    visited.add(modelId);
    const point = pointsByModelId.get(modelId);
    if (
      point !== undefined &&
      (point.type === "node" || point.type === "asst")
    ) {
      const paragraphs = diagramTextParagraphs(point.txBody);
      if (paragraphs.some((p) => p.runs.some((run) => run.text !== ""))) {
        for (const pushed of paragraphs) blocks.push(pushed);
      }
    }
    const children = childrenBySrcId.get(modelId);
    if (children === undefined) {
      return;
    }
    // Array.prototype.sort is stable, so equal srcOrd keeps the cxnLst's own document order.
    children.sort((a, b) => a.srcOrd - b.srcOrd);
    for (const child of children) {
      visit(child.destId);
    }
  };
  visit(docModelId);
  return blocks;
}

// The most characters of already-used part XML that one reader repeats across shapes. Each shape's residue is its own complete string, so frames that share some parts but not all of them repeat the shared XML once per distinct combination. A part's first use is never counted, so a package whose frames share no part is unaffected at any size.
const MAX_REPEATED_DIAGRAM_RESIDUE_CHARS = 16_777_216;

const ABSENT_ROOT: XmlElement = {
  type: "element",
  tag: "",
  attributes: [],
  children: [],
};

/**
 * Quarantines the three parts readDiagramText does not read (layout r:lo, quickStyle r:qs, colours r:cs) as opaque residue for a diagram's graphic-frame shape, mirroring readChartResidue's "whole part, own reader's contract" treatment for a chart (ExaDev/documents.js#719). The parts that resolved are concatenated whole, in relIds' own order.
 *
 * Returns undefined when no part resolved, and when keeping a new combination would take the reader's repeated part XML past 16 Mi characters: residue is omitted whole, never truncated.
 */
export type DiagramResidueReader = (
  layoutRoot: XmlElement | undefined,
  quickStyleRoot: XmlElement | undefined,
  colorsRoot: XmlElement | undefined,
) => SourceResidue | undefined;

/** Creates the reader for one package read. It serialises each part once, returns the same residue object for the same three parts, and starts its repeat budget afresh, so reading a package twice gives the same result. */
export function createDiagramResidueReader(): DiagramResidueReader {
  const partXml = new Map<XmlElement, string>();
  const usedParts = new Set<XmlElement>();
  const residues = new Map<
    XmlElement,
    Map<XmlElement, Map<XmlElement, SourceResidue | undefined>>
  >();
  let repeatedChars = 0;

  const serialise = (root: XmlElement): string => {
    let xml = partXml.get(root);
    if (xml === undefined) {
      xml = buildXml([root]);
      partXml.set(root, xml);
    }
    return xml;
  };

  const join = (roots: readonly XmlElement[]): SourceResidue | undefined => {
    if (roots.length === 0) {
      return undefined;
    }
    const parts = roots.map((root) => ({ root, xml: serialise(root) }));
    const repeated = parts.reduce(
      (sum, { root, xml }) => sum + (usedParts.has(root) ? xml.length : 0),
      0,
    );
    if (repeatedChars + repeated > MAX_REPEATED_DIAGRAM_RESIDUE_CHARS) {
      return undefined;
    }
    repeatedChars += repeated;
    for (const root of roots) usedParts.add(root);
    return { format: "pptx", xml: parts.map(({ xml }) => xml).join("") };
  };

  return (layoutRoot, quickStyleRoot, colorsRoot) => {
    const key1 = layoutRoot ?? ABSENT_ROOT;
    const key2 = quickStyleRoot ?? ABSENT_ROOT;
    const key3 = colorsRoot ?? ABSENT_ROOT;
    let level2 = residues.get(key1);
    if (level2 === undefined) {
      level2 = new Map();
      residues.set(key1, level2);
    }
    let level3 = level2.get(key2);
    if (level3 === undefined) {
      level3 = new Map();
      level2.set(key2, level3);
    }
    if (level3.has(key3)) {
      return level3.get(key3);
    }
    const residue = join(
      [layoutRoot, quickStyleRoot, colorsRoot].filter(
        (root): root is XmlElement => root !== undefined,
      ),
    );
    level3.set(key3, residue);
    return residue;
  };
}
