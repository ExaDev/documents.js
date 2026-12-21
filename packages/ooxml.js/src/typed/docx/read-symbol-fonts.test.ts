import { describe, expect, it } from "vitest";
import type { ContentBlock, ContentParagraph } from "document-schema.js";
import type { Package } from "../../model/package";
import type { XmlElement } from "../../model/node";
import { el, txt } from "../../xml/fragment";
import { readDocxContent } from "./read";
import { findRunPageBreakOffset, readRunText } from "./read-runs";

// Word stores a character of a symbol font as the font's 8-bit code plus 0xF000, in a `w:t` of a run set in that font or in a `w:sym` that names the font and the code (ECMA-376 17.3.3.30), so the text only reads as the character the font draws once the font's own table is applied.

const CHECK_MARK = "\u2713";
const BULLET = "\u2022";

function paragraphDocument(paragraph: XmlElement): ContentParagraph {
  const body = el("w:body", {}, [
    paragraph,
    el("w:sectPr", {}, [el("w:pgSz", { "w:w": "12240", "w:h": "15840" })]),
  ]);
  const pkg: Package = {
    parts: {
      "word/document.xml": {
        kind: "xml",
        nodes: [el("w:document", {}, [body])],
      },
      "word/_rels/document.xml.rels": {
        kind: "xml",
        nodes: [el("Relationships", {}, [])],
      },
    },
  };
  const block: ContentBlock | undefined =
    readDocxContent(pkg).sections[0]?.blocks[0];
  if (block?.kind !== "paragraph") {
    throw new Error("the fixture's first block is not a paragraph");
  }
  return block;
}

function paragraphText(paragraph: ContentParagraph): string {
  return paragraph.runs.map((run) => run.text).join("");
}

function fontRun(font: string, children: readonly XmlElement[]): XmlElement {
  return el("w:r", {}, [
    el("w:rPr", {}, [el("w:rFonts", { "w:ascii": font, "w:hAnsi": font })]),
    ...children,
  ]);
}

function symbol(font: string, char: string): XmlElement {
  return el("w:sym", { "w:font": font, "w:char": char });
}

describe("a w:sym character", () => {
  it("reads as the character its font draws for the code", () => {
    const paragraph = paragraphDocument(
      el("w:p", {}, [el("w:r", {}, [symbol("Wingdings", "F0FC")])]),
    );
    expect(paragraphText(paragraph)).toBe(CHECK_MARK);
  });

  it("reads through the Symbol font's own table", () => {
    const paragraph = paragraphDocument(
      el("w:p", {}, [el("w:r", {}, [symbol("Symbol", "F0B7")])]),
    );
    expect(paragraphText(paragraph)).toBe(BULLET);
  });

  it("keeps its place between the text either side of it", () => {
    const paragraph = paragraphDocument(
      el("w:p", {}, [
        el("w:r", {}, [
          el("w:t", {}, [txt("a")]),
          symbol("Wingdings", "F0FC"),
          el("w:t", {}, [txt("b")]),
        ]),
      ]),
    );
    expect(paragraphText(paragraph)).toBe(`a${CHECK_MARK}b`);
  });

  it("counts as the characters it reads as when a page break is placed after it", () => {
    const run = el("w:r", {}, [
      symbol("Wingdings", "F0FC"),
      el("w:br", { "w:type": "page" }),
    ]);
    expect(readRunText(run)).toBe(`${CHECK_MARK}\n`);
    expect(findRunPageBreakOffset(run)).toBe(CHECK_MARK.length);
  });

  it("of a font that is not a symbol font keeps the private-use code point", () => {
    const paragraph = paragraphDocument(
      el("w:p", {}, [el("w:r", {}, [symbol("Calibri", "F0FC")])]),
    );
    expect(paragraphText(paragraph)).toBe("\uF0FC");
  });
});

describe("text in a symbol font's run", () => {
  it("reads each private-use code as the character the font draws", () => {
    const paragraph = paragraphDocument(
      el("w:p", {}, [
        fontRun("Symbol", [el("w:t", {}, [txt("\uF0B7")])]),
        fontRun("Wingdings", [el("w:t", {}, [txt("\uF0FC")])]),
      ]),
    );
    expect(paragraphText(paragraph)).toBe(`${BULLET}${CHECK_MARK}`);
  });

  it("leaves a character that is not one of the font's own codes as it is", () => {
    const paragraph = paragraphDocument(
      el("w:p", {}, [fontRun("Symbol", [el("w:t", {}, [txt("x\uE000")])])]),
    );
    expect(paragraphText(paragraph)).toBe("x\uE000");
  });

  it("of an ordinary font keeps the private-use code point", () => {
    const paragraph = paragraphDocument(
      el("w:p", {}, [fontRun("Calibri", [el("w:t", {}, [txt("\uF0B7")])])]),
    );
    expect(paragraphText(paragraph)).toBe("\uF0B7");
  });
});
