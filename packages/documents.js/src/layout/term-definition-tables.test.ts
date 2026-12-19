/**
 * A glossary set as a left column of bold terms and a right column of their definitions, with no rules and no figures column, which the whitespace-aligned detector rejects by design (`MIN_NUMERIC_COLUMNS`) and the chain therefore writes as running text (novus-power/hive#5838). Geometry as measured on a real glossary page: terms at one left edge, definitions 133 pt to the right, lines 14 pt apart inside an entry and 23 pt between entries, a term wrapping onto the line beside the definition's second line, and every font change its own item.
 */
import { describe, expect, it } from "vitest";
import type { LayoutDocument } from "pdf-codec";
import { cellsOf } from "./column-aligned-tables-fixtures";
import { detectColumnAlignedTables } from "./column-aligned-tables";

const TERM_X = 76;
const DEFINITION_X = 209;
const LINE_PITCH_PT = 14;
const ENTRY_GAP_PT = 23;

interface Run {
  readonly text: string;
  readonly bold?: boolean;
}

interface Entry {
  readonly term: readonly string[];
  readonly definition: readonly (readonly Run[])[];
}

/** A one-page document holding `entries` as a glossary: each entry's lines 14 pt apart, the next entry 23 pt below the last line, the term's lines at the term edge and the definition's runs, each its own item, from the definition edge. */
function glossary(
  entries: readonly Entry[],
  withHeading = true,
): LayoutDocument {
  const items: {
    text: string;
    xPt: number;
    yPt: number;
    bold: boolean;
  }[] = [];
  let yPt = 760;
  if (withHeading) {
    items.push({ text: "Glossary of terms", xPt: 71, yPt: 801, bold: true });
  }
  for (const entry of entries) {
    const lines = Math.max(entry.term.length, entry.definition.length);
    for (let line = 0; line < lines; line += 1) {
      const lineY = yPt - line * LINE_PITCH_PT;
      const term = entry.term[line];
      if (term !== undefined) {
        items.push({ text: term, xPt: TERM_X, yPt: lineY, bold: true });
      }
      let x = DEFINITION_X;
      for (const run of entry.definition[line] ?? []) {
        items.push({
          text: run.text,
          xPt: x,
          yPt: lineY,
          bold: run.bold === true,
        });
        x += run.text.length * 5;
      }
    }
    yPt -= (lines - 1) * LINE_PITCH_PT + ENTRY_GAP_PT;
  }
  return {
    formatVersion: 1,
    metadata: {},
    pages: [
      {
        widthPt: 595,
        heightPt: 842,
        items: items.map(({ text, xPt, yPt: y, bold }) => ({
          kind: "text" as const,
          text,
          xPt,
          yPt: y,
          font: {
            family: "Helvetica",
            weight: bold ? ("bold" as const) : ("normal" as const),
            style: "normal" as const,
          },
          sizePt: 10,
          color: { r: 0, g: 0, b: 0 },
        })),
      },
    ],
    images: {},
  };
}

const ENTRIES: readonly Entry[] = [
  {
    term: ["Existing Offshore", "Generators"],
    definition: [
      [
        { text: "A " },
        { text: "Generator", bold: true },
        { text: " with a Power Station located" },
      ],
      [{ text: "in offshore waters that was commissioned" }],
      [{ text: "before the effective date of this Code." }],
    ],
  },
  {
    term: ["Generator"],
    definition: [
      [{ text: "A person who generates electricity under licence." }],
      [{ text: "It includes a person who is exempt from licensing." }],
    ],
  },
  {
    term: ["Power Station"],
    definition: [
      [{ text: "An installation comprising one or more Generating Units" }],
      [{ text: "that is connected to a Distribution System." }],
    ],
  },
  {
    term: ["Connection Point"],
    definition: [
      [{ text: "The point at which a User's equipment is connected." }],
    ],
  },
  {
    term: ["Grid Code"],
    definition: [
      [{ text: "The code prepared by the Transmission Company." }],
      [{ text: "It governs operation of the National Electricity System." }],
    ],
  },
];

describe("a glossary of bold terms and their definitions", () => {
  it("is recovered as a two-column table with one row per entry", () => {
    const tables = detectColumnAlignedTables(glossary(ENTRIES), new Set());
    const [recovered] = tables.get(0) ?? [];
    expect(cellsOf(recovered)).toStrictEqual([
      [
        "Existing Offshore Generators",
        "A Generator with a Power Station located in offshore waters that was commissioned before the effective date of this Code.",
      ],
      [
        "Generator",
        "A person who generates electricity under licence. It includes a person who is exempt from licensing.",
      ],
      [
        "Power Station",
        "An installation comprising one or more Generating Units that is connected to a Distribution System.",
      ],
      [
        "Connection Point",
        "The point at which a User's equipment is connected.",
      ],
      [
        "Grid Code",
        "The code prepared by the Transmission Company. It governs operation of the National Electricity System.",
      ],
    ]);
  });

  it("keeps a term that wraps onto the definition's second line in its own row", () => {
    const [recovered] =
      detectColumnAlignedTables(glossary(ENTRIES), new Set()).get(0) ?? [];
    expect(cellsOf(recovered)[0]?.[0]).toBe("Existing Offshore Generators");
    expect(cellsOf(recovered)).toHaveLength(ENTRIES.length);
  });

  it("is not a table when fewer than four entries set it", () => {
    expect(
      detectColumnAlignedTables(glossary(ENTRIES.slice(0, 3)), new Set()).size,
    ).toBe(0);
  });

  it("is not a table when its left column is not bold", () => {
    const plain = glossary(ENTRIES);
    const firstPage = plain.pages[0];
    if (firstPage === undefined) throw new Error("the fixture has one page");
    const notBold: LayoutDocument = {
      ...plain,
      pages: [
        {
          ...firstPage,
          items: firstPage.items.map((item) =>
            item.kind === "text"
              ? { ...item, font: { ...item.font, weight: "normal" as const } }
              : item,
          ),
        },
      ],
    };
    expect(detectColumnAlignedTables(notBold, new Set()).size).toBe(0);
  });

  it("is not a table when the gaps between lines are all alike, so nothing sets entries apart", () => {
    const evenly: readonly Entry[] = ENTRIES.map((entry) => ({
      term: entry.term,
      definition: entry.definition,
    }));
    const doc = glossary(evenly);
    const page = doc.pages[0];
    if (page === undefined) throw new Error("the fixture has one page");
    // Re-set every item on a single 14 pt grid.
    const ys = [
      ...new Set(
        page.items.flatMap((item) => (item.kind === "text" ? [item.yPt] : [])),
      ),
    ].sort((a, b) => b - a);
    const grid = new Map(
      ys.map((y, index) => [y, 760 - index * LINE_PITCH_PT]),
    );
    const flat: LayoutDocument = {
      ...doc,
      pages: [
        {
          ...page,
          items: page.items.map((item) =>
            item.kind === "text"
              ? { ...item, yPt: grid.get(item.yPt) ?? item.yPt }
              : item,
          ),
        },
      ],
    };
    expect(detectColumnAlignedTables(flat, new Set()).size).toBe(0);
  });
});
