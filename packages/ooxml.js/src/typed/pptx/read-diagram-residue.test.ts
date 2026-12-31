import { describe, expect, it, vi } from "vitest";
import type { XmlElement } from "../../model/node";
import type { Package } from "../../model/package";
import { buildXml } from "../../xml/build";
import { el, txt } from "../../xml/fragment";
import { readPptxContent } from "./read";

vi.mock("../../xml/build", { spy: true });

const REL_BASE =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

// The most repeated residue a single read keeps, restated here so that raising the production limit is a deliberate change to both.
const REPEAT_LIMIT = 16 * 1024 * 1024;
const PADDING = "x".repeat(1024 * 1024);

type Slot = "lo" | "qs" | "cs";

function rels(entries: readonly (readonly [string, string, string])[]) {
  return el(
    "Relationships",
    {},
    entries.map(([id, type, target]) =>
      el("Relationship", {
        Id: id,
        Type: `${REL_BASE}/${type}`,
        Target: target,
      }),
    ),
  );
}

function dataModel(text: string): XmlElement {
  return el("dgm:dataModel", {}, [
    el("dgm:ptLst", {}, [
      el("dgm:pt", { modelId: "0", type: "doc" }),
      el("dgm:pt", { modelId: "1" }, [
        el("dgm:t", {}, [
          el("a:p", {}, [el("a:r", {}, [el("a:t", {}, [txt(text)])])]),
        ]),
      ]),
    ]),
    el("dgm:cxnLst", {}, [
      el("dgm:cxn", { modelId: "c", srcId: "0", destId: "1", srcOrd: "0" }),
    ]),
  ]);
}

// A one-slide deck of SmartArt frames. Frame i resolves each of r:lo, r:qs and r:cs to the part partFor(slot, i) names, so frames can share any of the three.
function deck(
  frameCount: number,
  partFor: (slot: Slot, frame: number) => { name: string; size: number },
): Package {
  const parts: Package["parts"] = {};
  const slideRels: (readonly [string, string, string])[] = [];
  const frames: XmlElement[] = [];
  for (let i = 0; i < frameCount; i++) {
    const relIds: Record<string, string> = { "r:dm": `dm${i}` };
    parts[`ppt/diagrams/data${i}.xml`] = {
      kind: "xml",
      nodes: [dataModel(`frame ${i}`)],
    };
    slideRels.push([`dm${i}`, "diagramData", `../diagrams/data${i}.xml`]);
    for (const slot of ["lo", "qs", "cs"] as const) {
      const { name, size } = partFor(slot, i);
      parts[`ppt/diagrams/${name}.xml`] ??= {
        kind: "xml",
        nodes: [el(`dgm:${slot}`, { id: name, pad: PADDING.slice(0, size) })],
      };
      slideRels.push([
        `${slot}${i}`,
        "diagramLayout",
        `../diagrams/${name}.xml`,
      ]);
      relIds[`r:${slot}`] = `${slot}${i}`;
    }
    frames.push(
      el("p:graphicFrame", {}, [
        el("p:xfrm", {}, [
          el("a:off", { x: "0", y: "0" }),
          el("a:ext", { cx: "12700", cy: "12700" }),
        ]),
        el("a:graphic", {}, [
          el(
            "a:graphicData",
            { uri: "http://schemas.openxmlformats.org/drawingml/2006/diagram" },
            [el("dgm:relIds", relIds)],
          ),
        ]),
      ]),
    );
  }
  parts["ppt/presentation.xml"] = {
    kind: "xml",
    nodes: [
      el("p:presentation", {}, [
        el("p:sldIdLst", {}, [el("p:sldId", { id: "256", "r:id": "s1" })]),
      ]),
    ],
  };
  parts["ppt/_rels/presentation.xml.rels"] = {
    kind: "xml",
    nodes: [rels([["s1", "slide", "slides/slide1.xml"]])],
  };
  parts["ppt/slides/slide1.xml"] = {
    kind: "xml",
    nodes: [el("p:sld", {}, [el("p:cSld", {}, [el("p:spTree", {}, frames)])])],
  };
  parts["ppt/slides/_rels/slide1.xml.rels"] = {
    kind: "xml",
    nodes: [rels(slideRels)],
  };
  return { parts };
}

function shapesOf(pkg: Package) {
  return readPptxContent(pkg).slides[0]?.shapes ?? [];
}

describe("readPptxContent: residue of SmartArt parts shared between frames", () => {
  it.each(["lo", "qs", "cs"] as const)(
    "bounds the residue repeated by frames sharing only their %s part, keeping every frame's text",
    (shared) => {
      const frameCount = 40;
      const shapes = shapesOf(
        deck(frameCount, (slot, i) =>
          slot === shared
            ? { name: `${slot}-shared`, size: PADDING.length }
            : { name: `${slot}${i}`, size: 8 },
        ),
      );
      const total = shapes.reduce(
        (sum, shape) => sum + (shape.source?.xml.length ?? 0),
        0,
      );
      // Every distinct part once, plus at most the limit in repeats.
      expect(total).toBeLessThan(
        REPEAT_LIMIT + PADDING.length + frameCount * 1024,
      );
      expect(shapes).toHaveLength(frameCount);
      for (const [i, shape] of shapes.entries()) {
        expect(shape.blocks).toMatchObject([
          { runs: [{ text: `frame ${i}` }] },
        ]);
      }
    },
  );

  it("serialises a part shared between frames once, and keeps whole residue for each frame below the limit", () => {
    vi.mocked(buildXml).mockClear();
    const shapes = shapesOf(
      deck(3, (slot, i) => ({
        name: slot === "lo" ? "lo-shared" : `${slot}${i}`,
        size: 8,
      })),
    );
    // One shared layout, then a quickStyle and a colours part per frame.
    expect(buildXml).toHaveBeenCalledTimes(7);
    for (const [i, shape] of shapes.entries()) {
      expect(shape.source?.xml).toBe(
        `<dgm:lo id="lo-shared" pad="xxxxxxxx"></dgm:lo><dgm:qs id="qs${i}" pad="xxxxxxxx"></dgm:qs><dgm:cs id="cs${i}" pad="xxxxxxxx"></dgm:cs>`,
      );
    }
  });

  it("never drops residue for frames that share no part, however large the deck", () => {
    const shapes = shapesOf(
      deck(20, (slot, i) => ({ name: `${slot}${i}`, size: PADDING.length })),
    );
    expect(shapes.every((shape) => shape.source !== undefined)).toBe(true);
  });

  it("reads the same package to the same result twice", () => {
    const pkg = deck(40, (slot, i) =>
      slot === "lo"
        ? { name: "lo-shared", size: PADDING.length }
        : { name: `${slot}${i}`, size: 8 },
    );
    const present = () =>
      shapesOf(pkg).map((shape) => shape.source !== undefined);
    expect(present()).toEqual(present());
  });
});
