# ooxml.js

[![GitHub](https://img.shields.io/badge/GitHub-181717?logo=github&logoColor=white)](https://github.com/ExaDev/documents.js/tree/main/packages/ooxml.js) [![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=white)](https://www.npmjs.com/package/ooxml.js) [![npm version](https://img.shields.io/npm/v/ooxml.js)](https://www.npmjs.com/package/ooxml.js) [![CI](https://img.shields.io/github/actions/workflow/status/ExaDev/documents.js/ci.yml?branch=main)](https://github.com/ExaDev/documents.js/actions)

> Type-safe, lossless round-trip conversion between OOXML packages (`.docx`, `.pptx`, `.xlsx`) and a faithful JSON model, built on [Zod 4](https://zod.dev) codecs.

An OOXML file is a ZIP of parts (an OPC "package"): `[Content_Types].xml`, relationships, XML content, and binary parts. `ooxml.js` decodes the whole package to faithful JSON and encodes it back part-for-part.

```mermaid
graph TD
    schema("document-schema.js")
    ooxml("ooxml.js")
    odf("odf.js")
    pdfcodec("pdf-codec")
    mdcodec("markdown-codec")
    bytecodec("byte-codec")
    documents("documents.js")
    mcp("document-mcp")
    cli("document-cli")

    schema --> ooxml
    schema --> odf
    schema --> pdfcodec
    schema --> mdcodec
    schema --> documents
    ooxml --> documents
    odf --> documents
    pdfcodec --> documents
    mdcodec --> documents
    bytecodec --> pdfcodec
    bytecodec --> ooxml
    bytecodec --> documents
    documents --> mcp
    pdfcodec --> mcp
    documents --> cli
    odf --> cli
    pdfcodec --> cli

    click schema "https://github.com/ExaDev/documents.js/tree/main/packages/document-schema.js" "document-schema.js"
    click ooxml "https://github.com/ExaDev/documents.js/tree/main/packages/ooxml.js" "ooxml.js"
    click odf "https://github.com/ExaDev/documents.js/tree/main/packages/odf.js" "odf.js"
    click pdfcodec "https://github.com/ExaDev/documents.js/tree/main/packages/pdf-codec" "pdf-codec"
    click mdcodec "https://github.com/ExaDev/documents.js/tree/main/packages/markdown-codec" "markdown-codec"
    click bytecodec "https://github.com/ExaDev/documents.js/tree/main/packages/byte-codec" "byte-codec"
    click documents "https://github.com/ExaDev/documents.js" "documents.js"
    click mcp "https://github.com/ExaDev/documents.js/tree/main/packages/document-mcp" "document-mcp"
    click cli "https://github.com/ExaDev/documents.js/tree/main/packages/document-cli" "document-cli"

    style ooxml fill:#f9a825,stroke:#333,stroke-width:3px
```

## Why

Semantic typed models are lossy and one-directional: they cannot round-trip. True round-trip needs every part, relationship, and binary byte-for-byte at the content level. `ooxml.js` provides that lossless foundation, with typed per-format readers and writers on top — each available both as `document-schema.js`'s tree-form `DocumentTree` and as the flat, content-level shape that tree decomposes.

## Getting started

Requires Node.js `>=20` and pnpm (the version pinned as `packageManager` in `package.json`).

```sh
pnpm install
```

Install as a dependency in another project:

```sh
pnpm add ooxml.js
# or
npm install ooxml.js
```

## Compatibility

Worker-isomorphic: runtime `src/` uses no Node-only APIs (no `node:*` imports, no bare Node builtins, no `Buffer` global), so the published package runs in Cloudflare Workers, Deno Deploy, browser bundlers, or any ES2024+ host — not just Node. This is enforced statically by an `eslint` guard (`no-restricted-imports`/`no-restricted-globals` in `eslint.config.ts`) that rejects any Node-only import in `src/`, and dynamically by the `workerd` test suite (`pnpm test:workers`) that exercises the xlsx decode path, and the `DocumentTree` assembly and write path on top of it, inside a Cloudflare Workers isolate on every CI run. The `engines.node >= 20` pin is the development and CI floor, not a runtime constraint on consumers.

## Usage

```ts
import { decodePackage, encodePackage } from "ooxml.js";

// .docx / .pptx / .xlsx bytes -> faithful JSON Package
const pkg = decodePackage(new Uint8Array(await file.arrayBuffer()));

// ...inspect or modify pkg.parts...

// Package -> bytes (content-identical to the original)
const bytes = encodePackage(pkg);
```

The core is a Zod 4 codec, so both directions are schema-validated:

```ts
import { z } from "zod";
import { packageCodec } from "ooxml.js";

const pkg = z.decode(packageCodec, bytes);
const out = z.encode(packageCodec, pkg);
```

### Typed readers and writers

Above the lossless core sit typed readers that resolve a format's own cascades — the docx style cascade, pptx's placeholder → layout → master → theme inheritance, xlsx's style-index → number-format classification — so order, styling, and geometry come through, not just flattened text. Each format has two entry points onto the same read: one producing `document-schema.js`'s tree-form `DocumentTree`, one producing the flat, content-level shape that tree decomposes.

| Format | `DocumentTree` (primary)        | Flat, content-level                               |
| ------ | ------------------------------- | ------------------------------------------------- |
| docx   | `readDocx` / `buildDocxPackage` | `readDocxContent` / `buildDocxPackageFromContent` |
| pptx   | `readPptx` (read-only)          | `readPptxContent` (read-only)                     |
| xlsx   | `readXlsx` / `buildXlsxPackage` | `readXlsxContent` / `buildXlsxPackageFromContent` |

`readXlsxWorkbook` sits outside the table: a separate lossy, cell-values-only reading view (sheet names, references, resolved values, formulas, merged ranges, defined names) with no write side.

#### The `DocumentTree` API

`readDocx`/`readPptx`/`readXlsx` decompose what they read into the tree `document-schema.js` defines — one group per top-level container, headings and lists nested inside the section they belong to, block-scoped constructs promoted to the region they span, repeated formatting factored into a package-level styles table. `buildDocxPackage`/`buildXlsxPackage` take one back the other way:

```ts
import {
  buildDocxPackage,
  decodePackage,
  encodePackage,
  readDocx,
} from "ooxml.js";

const document = readDocx(decodePackage(bytes)); // DocumentTree, kind: 'wordprocessing'
// document.children is one section group per section, the section's page geometry on the group's own
// node. Inside it, a heading paragraph opens a group holding the blocks beneath it, a list paragraph
// opens its own, and a table stays a leaf — decomposition groups a container's block flow, it never
// descends into a table's cells.
const out = encodePackage(buildDocxPackage(document)); // a complete docx, built from scratch
```

Readers mint the styles table (`assembleTree`, i.e. `decompose` plus the frequency pass) because a reader is where a package first comes into existence. Writers materialise every ref back into direct properties (`flattenTree`) before handing the content to the format writer, so a minted package, a hand-built one with no table at all, and a re-minted one all write out identically. Both transforms — and `decompose`/`factorStyles` for a caller composing its own boundary — are re-exported from this package, so consuming what these readers return takes no second dependency.

Minting has a real consequence for a caller walking the tree by hand, and it is the single biggest behavioural difference between these primary names and the `Content` ones below: a run or paragraph that shares its formatting with others in the same subtree no longer carries that formatting itself. Three bold, red paragraphs in one section come back as three plain `{"text": "..."}` runs plus one `style: "s1"` ref on the enclosing group, with `styles: {"s1": {"run": {"bold": true, "color": {...}}}}` on the package root — not as three runs each carrying `bold`/`color` directly. Reading a run's real effective formatting off a tree therefore means resolving its ancestor groups' `style` refs first: `resolveStyleChain` collects the chain from the root down to a node, `overlayStyleEntries` merges it outermost-first (the nearest entry wins), and `applyParagraphStyleProperties`/`applyRunStyleProperties` gap-fill a resolved entry onto whatever direct properties the node already carries. All four are re-exported from this package's barrel alongside `StylesTable`/`StyleEntry`/`StyleParagraphProperties`/`StyleRunProperties`, so resolving a run's formatting back out of a tree takes no second dependency either. A `Content`-suffixed reader never needs any of this: it returns a fully materialised `ContentDocument` with no refs and no table to consult.

#### The flat, content-level API

The `Content`-suffixed functions are what the tree-form ones wrap, exported in their own right for a caller driving a pipeline stage by stage (`documents.js`'s conversion engine does exactly this) or needing what the tree has no spelling for. Routing through the tree costs no fidelity of its own: `buildDocxPackage(readDocx(pkg))` builds the identical `Package` `buildDocxPackageFromContent(readDocxContent(pkg))` does, and flattening a tree reproduces exactly the content its content-level reader returns — both pinned in `src/typed/document-tree.test.ts`.

```ts
import {
  buildXlsxPackageFromContent,
  decodePackage,
  readXlsxContent,
} from "ooxml.js";

const content = readXlsxContent(decodePackage(bytes)); // ContentDocument, kind: 'spreadsheet'
const pkg = buildXlsxPackageFromContent(content); // a fresh Package built from scratch, not a write-back into `pkg`
```

`readDocxContent` is the only reader in this package that returns a docx's comments, footnotes, endnotes, header/footer parts, section break kinds, and `word/numbering.xml` definitions: those sit on `DocxDocument` outside its `sections` (a section's `breakType` excepted — that rides `ContentSection` itself), which is exactly the part of it `ContentDocument` — and therefore the tree — has no place for. `buildDocxPackageFromContent` DOES write them back when its `DocxContent` input carries them (its own `comments`/`footnotes`/`endnotes`/`headerFooterParts`/`sectionHeaderFooters`/`numbering` fields, each optional and each satisfied directly by a `DocxDocument`'s own field of the same name) — a `readDocxContent` → `buildDocxPackageFromContent` round trip therefore carries the whole `DocxDocument`, not only `sections`. It is `buildDocxPackage`, the tree-form pair, that still drops them: `DocumentTree` has no place for them either, so `readDocx` discards them on the way in and `buildDocxPackage` never sees them on the way out. `endnotes`, `headerFooterParts`, and `sectionHeaderFooters` are required fields on the published `DocxDocument` shape — a reader always populates them (an empty array when the docx spells none), and code constructing a `DocxDocument` by hand rather than reading one must spell them too; `DocxContent`'s own equivalents are optional, since a caller driving `buildDocxPackageFromContent` directly need not populate parts it does not care about.

#### Fidelity constructs

Both docx readers read the block-scoped fidelity constructs — structured document tags, fields, bookmarks, and tracked changes. In the flat form they are `document-schema.js` construct-boundary markers bracketing the blocks each one spans, one matched `constructStart`/`constructEnd` pair per construct, nesting as brackets do; in the tree they are promoted to a group over exactly that region, carrying the same descriptor. Both docx writers write them back.

A bookmark whose extent is a sub-sequence of one paragraph's runs — the bookmark over three words inside a sentence — is read onto that paragraph's own `constructs` field (`document-schema.js`'s run-level construct extents: a descriptor plus a half-open run range, so the paragraph is never split to host a wrapper), and the docx writer puts its `w:bookmarkStart`/`w:bookmarkEnd` halves back between the runs the range names. Two such bookmarks whose extents cross both survive — run ranges are data, not brackets. The same field carries the other run-level rows: a complex field or `w:fldSimple` inside a sentence (a `field` extent over its result runs, which the writer re-emits as its `w:fldChar` characters), an internal `w:hyperlink/@w:anchor` link (a `link` extent with an internal target, re-wrapped in one `w:hyperlink` on write), a `w:commentRangeStart`/`End` pair or standalone reference (an `anchor` extent named by the comment's own `w:id`, which joins back to the body in `DocxDocument.comments`), a footnote/endnote reference mark (a point `anchor` joining to `DocxDocument.footnotes`/`endnotes`), and a legacy `w:ffData` form field (a `contentControl` — checkbox, dropDown, or plainText — with the whole `w:ffData` element quarantined verbatim in the descriptor's residue). Comment extents, note references, and `w:ffData` controls are read-only rows: the writer emits no comments/footnotes/endnotes parts to point at and rebuilds no form-field payload, so their content writes plain and only the descriptor is lost. An inline SDT, a partial tracked change, and a bookmark whose halves sit in two different paragraphs still have no encoding here: the text comes through, the construct does not. See the gotchas below.

A construct with format-specific specifics the harmonised vocabulary does not name carries them in the descriptor's quarantined `source` residue (`document-schema.js`'s residue channel): an SDT whose `w:docPartObj` gallery is not the Table of Contents degrades to a `richText` control with the whole `w:docPartObj` element carried verbatim, and the docx writer re-emits that element from the residue in place of the default `w:richText` type element — the restorable tier in action, the gallery name no longer lost to the round trip.

### Migrating from 3.x

The `DocumentTree` readers and writers took the primary names, and the functions that held them were renamed rather than removed. Every one of them still behaves exactly as it did:

| Was                | Is now                        |
| ------------------ | ----------------------------- |
| `readDocx`         | `readDocxContent`             |
| `readPptx`         | `readPptxContent`             |
| `readXlsx`         | `readXlsxWorkbook`            |
| `buildDocxPackage` | `buildDocxPackageFromContent` |
| `buildXlsxPackage` | `buildXlsxPackageFromContent` |

`readXlsxContent` is unchanged, and is the one name that already followed this convention.

Three of the renames are silent under a plain call — `readDocx`, `readPptx`, and `readXlsx` still take a `Package`, they just return a `DocumentTree` now — so a TypeScript caller sees the break where it uses the result (`doc.sections` becomes `document.children`), and a JavaScript caller sees it at runtime. Either add the `Content` suffix to keep the previous behaviour, or move to the tree.

### Deep imports

Every module under `src/` is importable directly, by the same path it has relative to `src/`, without going through the barrel:

```ts
import { unzipPackage, zipPackage } from "ooxml.js/zip";
import { readXlsxContent } from "ooxml.js/typed/xlsx/content";
import { readDocx, buildDocxPackage } from "ooxml.js/typed/document-tree";
```

## The ooxml.js format

**The ooxml.js format** is a compact, still-plain-JSON alternative to the verbose `Package` (which repeats `type`/`tag`/`attributes`/`children` keys per node, with tag/namespace strings recurring thousands of times) — tuple-encoded nodes plus one interned string table, composing on `packageCodec`:

```text
OOXML bytes --[packageCodec]--> Package --[compactCodec]--> CompactPackage (the ooxml.js format)
```

```ts
import { decodePackage, toCompact, fromCompact } from "ooxml.js";

const pkg = decodePackage(bytes);
const compact = toCompact(pkg); // { s: string[], p: Record<path, CompactPart> }
const roundTripped = fromCompact(compact); // deep-equals pkg
```

A `word/document.xml` part holding a single run of text:

```xml
<w:p><w:r><w:t>Hi</w:t></w:r></w:p>
```

decodes to this `Package` (one entry in `parts`, each element an `XmlNode`):

```json
{
  "parts": {
    "word/document.xml": {
      "kind": "xml",
      "nodes": [
        {
          "type": "element",
          "tag": "w:p",
          "attributes": [],
          "children": [
            {
              "type": "element",
              "tag": "w:r",
              "attributes": [],
              "children": [
                {
                  "type": "element",
                  "tag": "w:t",
                  "attributes": [],
                  "children": [{ "type": "text", "value": "Hi" }]
                }
              ]
            }
          ]
        }
      ]
    }
  }
}
```

`toCompact` interns every tag and text value once (first-occurrence order) and replaces each node with a tuple (type code `0`=element/`1`=text, then string-table indices):

```json
{
  "s": ["w:p", "w:r", "w:t", "Hi"],
  "p": {
    "word/document.xml": [[0, 0, [], [[0, 1, [], [[0, 2, [], [[1, 3]]]]]]]]
  }
}
```

Reading the outer tuple: `[0, 0, [], [...]]` is an element whose tag is `s[0]` (`"w:p"`), wrapping a child recursing down to the text leaf `[1, 3]` (`s[3]` = `"Hi"`). It is a JSON shape, not a compression layer: every string stays human-readable, so it stays diffable and debuggable. `fromCompact(toCompact(pkg))` round-trips exactly; `toCompact` is deterministic.

All three format pairs have a direct codec — `packageCodec` (bytes ⇄ `Package`), `compactCodec` (`Package` ⇄ `CompactPackage`), and `compactPackageCodec` (bytes ⇄ `CompactPackage` directly):

```ts
import { decodeCompactPackage, encodeCompactPackage } from "ooxml.js";

const compact = decodeCompactPackage(bytes); // OOXML bytes -> CompactPackage directly
const out = encodeCompactPackage(compact); // CompactPackage -> OOXML bytes directly
```

## Build, test, and lint

```sh
pnpm build          # turbo run _build (tsdown -> dist/: one ESM + CJS + .d.ts set per source module, via tsdown.config.ts)
pnpm lint           # turbo run _lint (eslint . --fix --cache --max-warnings 0)
pnpm typecheck      # turbo run _typecheck _typecheck:node (tsc against tsconfig.json + tsconfig.node.json, the dual-tsconfig setup)
pnpm test           # turbo run _test (vitest run --project unit)
pnpm test:watch     # vitest --project unit
pnpm test:workers   # turbo run _test:workers (vitest run --config vitest.workers.config.ts)
pnpm test:smoke     # turbo run _test:smoke (builds dist/, then runs test/smoke.test.mjs to verify the built ESM and CJS artifacts both load and behave identically)
```

`pnpm prepublishOnly` runs `lint`, `typecheck`, `tsdown`, `publint`, and `attw --pack`. `test/smoke.test.mjs` loads the built ESM/CJS barrels and checks they behave identically — a check `tsc`/`publint`/`attw` cannot do.

`tsdown.config.ts`'s `entry` is a `src/**/*.ts` glob (excluding tests/`.d.ts`), so `dist/` mirrors `src/` one ESM/CJS/.d.ts/.d.cts set per module; `package.json`'s `exports` adds a `"./*"` wildcard for deep imports.

To run a single test file: `pnpm vitest run src/typed/docx.test.ts`.

## Architecture

The package layers a lossless core outward to lossy convenience views:

- **`src/model/`** — schemas: `node.ts` (`XmlNode`: `text`/`cdata`/`comment`/`declaration`/`pi`/`element`, an ordered forest matching XML mixed content) and `package.ts` (`Package`: path → `Part`; `xml` parts hold parsed nodes, `binary` parts hold base64 bytes — keeping `Package` plain JSON).
- **`src/xml/`** — `parse.ts`/`build.ts` convert XML strings ⇄ `XmlNode[]` via `fast-xml-parser` (`preserveOrder`, entity re-encoding disabled, so order, mixed content, and entity encoding survive).
- **`src/zip.ts`** — thin `fflate` wrapper (`zipSync`/`unzipSync`).
- **`src/package-io/`** — `read.ts`/`write.ts` unzip, classify each entry as XML or binary (`looksLikeXml` byte sniff), and parse/serialize.
- **`src/codec.ts`** — public round-trip surface: `packageCodec`/`xmlCodec` (`z.codec()` pairs) plus `decodePackage`/`encodePackage` wrappers.
- **`src/compact.ts`** — the ooxml.js format: `compactCodec`/`compactPackageCodec` plus `toCompact`/`fromCompact`/`decodeCompactPackage`/`encodeCompactPackage` wrappers.
- **`src/typed/`** — lossy projections. `readDocxContent` resolves the full style cascade (`docDefaults` → `basedOn` → paragraph-mark → character styles → direct formatting) into ordered `sections` plus comments/footnotes/header-footer parts/numbering; `readPptxContent` resolves placeholder → layout → master → theme inheritance into `slides` (presentation order via `p:sldIdLst`); `readXlsxWorkbook` covers cell values/formulas, merged ranges, defined names. `typed/shared/` holds shared OOXML primitives (`drawingml.ts` geometry/theme/colour, `color.ts` `ColorTransform` cascade, `units.ts`, `metadata.ts`, `source-path.ts`). Types come from `document-schema.js`. Only the docx and xlsx `ContentDocument`-shaped pairs encode back to a `Package`; everything else is one-way, and faithful round-tripping goes through `decodePackage`/`encodePackage`.
- **`src/typed/document-tree.ts`** — the `DocumentTree`-native surface, and nothing else: `readDocx`/`readPptx`/`readXlsx` are their content-level reader composed with `document-schema.js`'s `assembleTree`, `buildDocxPackage`/`buildXlsxPackage` are `flattenTree` composed with their content-level writer. One module rather than one per format, because the adapters are format-uniform and the reasoning behind them (why a reader mints styles rather than calling bare `decompose`, why a writer's kind guard lives at this boundary, what a docx's non-content parts do instead of riding the tree) is one argument stated once.
- **`src/typed/docx/`** — `read.ts` and `write.ts` are a read/write pair over `ContentSection[]`. `constructs.ts` owns the fidelity construct vocabulary both halves share: the descriptor shapes (`contentControl` from `w:sdt`, `field` from `w:fldChar`/`w:fldSimple`, `anchor` from `w:bookmarkStart`/`End`, `provenance` from `w:ins`/`w:del`/`w:moveFrom`/`w:moveTo`) and the rule deciding which occurrences are block-scoped enough to bracket. `shading.ts` owns a table cell's own `w:shd` <-> `ContentCellFill` mapping, shared the identical way. `buildDocxPackageFromContent` builds a complete docx `Package` from scratch; it writes `styles.xml`, `numbering.xml`, comments, footnotes, endnotes, and headers/footers when its input carries them, so the `DocxDocument` fields outside `sections` DO survive the flat pair now (see the "docx pair" gotcha below for the one caveat — a styleId resolves to a real, named style with no formatting of its own, since none survives the read-time cascade to write back).
- **`src/typed/xlsx/`** — a `ContentDocument`-shaped read/write pair alongside the lossy `readXlsxWorkbook` (both exported; different callers). `readXlsxContent` reads column widths, row heights, hidden rows/columns, merged ranges, every cell value kind, the per-cell font, the workbook's defined names, print settings, and cell comments (`comments.ts`: legacy `xl/comments{N}.xml` notes plus `[MS-XLSX]` threaded comments, both resolved through the worksheet part's own relationships, never by part name); `buildXlsxPackageFromContent` builds a complete xlsx `Package` from scratch (never editing the decoded package). `number-format.ts`/`styles.ts`/`serial.ts` run both ways: reading classifies style index → format code → kind (`percentage`/`currency`/`date`/`time`/`dateTime`); writing emits interned `numFmt` codes, fed back through the classifier in tests. The classifier is not a formatter (`displayText` is the typed-value spelling). Scope limits: `currency` with no ISO code writes as plain `number`; non-canonical temporal values degrade to text; cell comments round-trip through `[MS-XLSX]` threaded comments (`comments-write.ts`), the strictly richer of the two mechanisms `comments.ts` reads — text, author, timestamp, and flat replies all survive, always through the thread's own inline `displayName` rather than a `persons.xml`/`personId` cross-reference — but a legacy `xl/comments{N}.xml` note never gets written back out, only ever a thread; column widths re-approximate through xlsx's own character-width unit on the first write, then stay fixed: `ptToColumnWidthChars` (`units.ts`) always rounds up to the precision it writes at, so a value that has already been through one write reproduces itself exactly on every further read/write cycle rather than continuing to narrow. `data-validation.ts`/`conditional-format.ts` are the same real-vocabulary read/write pair for `ContentSheet.dataValidations`/`conditionalFormats` (see the gotchas section below for the shape), sharing `sqref.ts`'s A1 range-list parsing/formatting and `rule-residue.ts`'s attribute-level residue helper; `styles.ts` additionally resolves a `cellIs`-family rule's own `dxfId` against `xl/styles.xml`'s `<dxfs>` table (`readDxfElements`), the differential-format counterpart to its existing `<cellXfs>` decoration resolution.

## Conventions

- **Zod-first schema/type/guard.** Every model type is inferred from its Zod schema (`z.infer<typeof XSchema>`), not hand-written.
- **`XmlNode` uses a recursive structural guard, not `z.lazy`.** `z.lazy` collapses to `unknown` for element-children in the pinned Zod version, so `XmlElementSchema` validates `children` via `z.custom<XmlNode>(isXmlNode)`. Any change to `XmlNode`'s shape must update `isXmlNode` in step. `CompactXmlNode` and `document-schema.js`'s `ContentBlock` reuse this pattern.
- **Lossless core vs. lossy views is a hard boundary.** `decodePackage`/`encodePackage` stay byte/part faithful. A `src/typed/*` reader is a lossy projection; faithful round-tripping goes through the generic `Package`. `readXlsxContent`/`buildXlsxPackageFromContent` and `readDocxContent`/`buildDocxPackageFromContent` are the deliberate exceptions — read/write pairs around the shared content model, where each writer builds a fresh package rather than touching the decoded one. The `DocumentTree`-native pairs above them are those same pairs with a structural transform on each end, so they inherit exactly the same boundary.
- **XML entities stay raw in the lossless layer.** `parseXml` runs with `processEntities: false`; typed readers decode the five predefined entities and decimal and hexadecimal character references (`decodeEntities` in `typed/util.ts`) only in their own lossy projection, in one pass, so `&amp;#101;` reads as the literal `&#101;`.
- **No type assertions.** `eslint.config.ts` bans `as` and angle-bracket casts (`assertionStyle: "never"`, `noInlineConfig: true` — no `eslint-disable` escape hatch). Narrow with a guard or parse with Zod.

## Gotchas and quirks

- **A `Content` suffix means the flat form, not a lesser one.** `readDocx` and `readDocxContent` are the same read; the suffix says which shape comes back (`DocumentTree` versus the flat `DocxDocument`/`ContentDocument`), never which is more faithful. The pair that genuinely differs in what it reads is `readXlsxWorkbook`, whose name says so by naming its own return type rather than taking a suffix.
- **A construct marker brackets whole blocks, never a sub-sequence of runs.** A construct covering a sub-sequence of one paragraph's runs lands on that paragraph's `constructs` field as a run range (see the fidelity-constructs section above) — bookmarks, fields, internal links, comment extents, note references, and `w:ffData` form fields alike. An inline SDT or a few inserted words inside an otherwise untouched paragraph are still read exactly as before — the text survives, the construct does not — as is a bookmark whose two halves sit in different paragraphs. So does a block extent that crosses another, or that straddles a section break or table-cell boundary: neither is expressible as balanced brackets (nor as a tree group, which is what the marker pair promotes to), and both are dropped — a drop `document-schema.js`'s extent-scope note ratifies — rather than emitted at a position that would decode to a different nesting.
- **A table cell's own background (`ContentTableCell`/`ContentSheetCell.background`) is a discriminated `'solid'`/`'pattern'` fill, not a bare colour (ExaDev/documents.js#951).** `typed/docx/shading.ts` maps `w:shd`'s own `ST_Shd` vocabulary (`clear`/`solid` to a `'solid'` fill of `w:fill`/`w:color` respectively, every named percentage/stripe/cross token to a real `'pattern'` fill) and `typed/xlsx/styles.ts` does the identical job for `<patternFill>`'s `ST_PatternType` vocabulary — each throwing when asked to write a pattern name that belongs only to the other format's own half of the shared `ContentCellPatternType` vocabulary, rather than writing the wrong pattern or silently dropping it. pptx's own table reader (read-only) resolves `<a:solidFill>` into a `'solid'` fill and `<a:pattFill>` into a `'pattern'` fill (ExaDev/documents.js#1024) — but only for the dozen `ST_PresetPatternVal` presets (`pct5` through `pct90`) that fall inside `ContentCellPatternType`'s own closed, two-vocabulary enumeration; DrawingML's other forty-odd presets (directional hatches, checks, grids, bricks, diamonds, pictorial fills like `sphere`/`wave`/`weave`) have no member that schema can express and read as no background at all, the same "unrecognised token, no fill" fallback an unresolvable `<a:solidFill>` already gets.
- **The flat docx pair (`readDocxContent`/`buildDocxPackageFromContent`) round-trips the whole `DocxDocument`, including comments, footnotes, endnotes, header/footer parts, and `word/numbering.xml` — the tree pair (`readDocx`/`buildDocxPackage`) still round-trips `sections` alone, since `DocumentTree` has no place for the rest.** Cell border styling/shading, section break kinds (`w:sectPr/w:type` onto `ContentSection.breakType`, both directions), and `w:themeColor` (with `themeShade`/`themeTint` refinement, resolved as a WordprocessingML-specific HSL-lightness transform — ExaDev/documents.js#962 — distinct from DrawingML's own thousandths-of-a-percent `a:shade`/`a:tint`) are read; images read into `ContentImageBlock` (a floating `wp:anchor`'s own `wp:positionH`/`wp:positionV` recorded as `floatPosition`); `w:vertAlign` (`superscript`/`subscript`) and `w:rtl` read onto `ContentRun.verticalAlign`/`ContentRun.direction` and `w:bidi` onto `ContentParagraph.direction`, all through the same style cascade bold rides, and written back with an explicitly left-to-right value spelled as the off form (`w:val="0"`) rather than omitted; `PAGE`/`NUMPAGES` fields resolve to Word's cached text. Headers and footers are read structurally — every `word/header*.xml` / `word/footer*.xml` part as block flow (`headerFooterParts`, referenced or not) plus per-section default/first/even references (`sectionHeaderFooters`). An inline `w:object`/`o:OLEObject` whose payload part is itself a ZIP archive — a modern producer's embedded xlsx/docx/pptx, detected by magic bytes through `archive-codec` — or a classic OLE compound-file `.bin` whose root storage carries the embedded file as an OLE-packaged `Package` stream, read through `archive-codec`'s bounded CFB reader, is decoded into a nested content document and emitted as a `ContentEmbeddedObjectBlock` beside its containing paragraph's own block, sized from `w:dxaOrig`/`w:dyaOrig`; every lifted image records where it sat through `anchorRunIndex`/`anchorOffset` (the run whose text it followed, and the character position within that run after which it sat), and the writer re-inlines a lifted image as its containing paragraph's last run, so an image that already sat at the paragraph's end keeps its anchor through a round trip while one lifted from earlier in the text migrates to the end; the object's VML preview picture (`v:imagedata`) and a `w:object` inside a footnote (notes ride as text, with no block flow to lift an object into — a header/footer's own objects DO recover, those parts being walked as block flow) are not read, a compound file holding native legacy streams (BIFF and friends — no `Package` stream, or a packaged file that is not a ZIP) stays opaque, and a payload that does not decode as one of the three OOXML flavours (a plain archive, corrupt zip or compound-file data, a bodyless docx) degrades to no embedded block rather than failing the host read. The writer emits such a block back out as the inverse `w:object`/`o:OLEObject`: the nested document is re-serialised through its own format's builder into a fresh `word/embeddings/oleObject<N>.<docx|xlsx|pptx>` ZIP part carrying its relationship and content-type override, and `w:dxaOrig`/`w:dyaOrig` are derived from the block's frame (twips). An embedded presentation document serialises through an injected port — `BuildDocxContentOptions.serialiseEmbeddedPresentation`, a presentation `ContentDocument` → pptx-bytes function this package accepts because it has no PresentationML writer of its own, and the ecosystem's one pptx writer lives one layer up in documents.js (which exports `embeddedPresentationSerialiser`, wired from its own pptx builder, for exactly this call); with no serialiser injected, a `ContentDocument` carrying one is refused with a thrown error rather than a silent drop, and no VML preview picture is regenerated (the reader never read one into the model, and real previews are WMF/EMF this ecosystem has no writer for; Word shows a blank until activated). The writer emits real `styles.xml`, `numbering.xml`, `comments.xml`, `footnotes.xml`/`endnotes.xml`, and header/footer parts (each with its own relationships, so an image inside a header resolves through that part's own `_rels` file, not the document's) whenever `DocxContent` carries them, so a paragraph's `styleId` now resolves to a real, valid `w:style` rather than a dangling `w:pStyle` reference — but that style carries no formatting of its own: `ContentParagraph.styleId` is documented as "round-trip-only... meaningful only to a consumer that already knows that producer's naming convention" (`document-schema.js`), because the style cascade is fully materialised into direct formatting at read time and nothing keeps the original basedOn chain or properties around to write back. Visual fidelity is unaffected either way, since every property a real style would have contributed is already spelled as direct formatting on the paragraphs/runs that used it.
- **pptx is read-only.** Connector shapes (`p:cxnSp`) are skipped; shape rotation composes through groups; a dynamic field (`a:fld`, e.g. slidenum/datetime) reads as an ordinary run plus a `field` run construct carrying `@type` as the instruction and the cached `a:t` as the result; an internal slide-jump link (`a:hlinkClick` resolving to a slide relationship, no `TargetMode`) records a `link` run construct with an internal target naming the destination slide's package part path (e.g. `ppt/slides/slide2.xml` — PresentationML addresses slides by part relationship, never by name; the flat run's `hyperlink` field stays reserved for external URIs, and an action-only `ppaction://hlinkshowjump` names no target part and records nothing); a chart graphic frame reads its chart part's cached series/category model into a table block carrying `origin: 'chart'` (header row = series names, one row per category index), quarantining the whole chart part — type, axes, legend, colours, everything the cached model itself doesn't carry — as the table's own `source` residue (ExaDev/documents.js#719's deliberate "chart is not a document kind" decision, not a schema gap: a genuinely richer chart-type-aware model is out of scope, and this residue is the round-trippable middle ground); a SmartArt graphic frame reads its diagram data model's node text as paragraphs in diagram order (depth-first over `parOf` connections, siblings by `srcOrd`) on a shape carrying `origin: 'diagram'`, quarantining whichever of the layout/quickStyle/colour parts (`r:lo`/`r:qs`/`r:cs`) actually resolve as the graphic frame shape's own `source` residue, since those decide only how the graph is drawn and carry no text of their own (each shape holds the whole text, so one read keeps at most 16 Mi characters of part XML repeated between shapes that share only some of the three, and leaves `source` absent on a shape beyond that); an OLE graphic frame reads the fallback picture its `mc:Fallback` carries (or, with none reachable, a paragraph naming the `p:oleObj`'s `progId`), and when the payload part is itself a ZIP archive — a modern producer's embedded xlsx/docx/pptx, detected by magic bytes through `archive-codec` — or a classic OLE compound-file `.bin` whose root storage carries the embedded file as an OLE-packaged `Package` stream, read through `archive-codec`'s bounded CFB reader, also decodes it into a nested content document and emits it as an `embeddedObject` block beside the picture, sized to the frame's own geometry; a compound file holding native legacy streams (no `Package` stream, or a packaged file that is not a ZIP) stays opaque external-application data, and a payload that does not decode as one of the three OOXML flavours degrades to no embedded block rather than failing the slide read.
- **xlsx has no native percentage/currency/date/time cell type.** Both directions are closed via the number-format engine: reading classifies style → format code → kind; writing emits interned `numFmt` codes, fed back through the classifier in tests. `displayText` is the typed-value spelling, not the producer's rendered string. A chart graphic frame reads as an embedded `chart` object (`embeddedObjects`, one row per series over the shared category axis, values verbatim `c:v` text, frame resolved through the sheet's own column widths and row heights) carrying `origin: 'chart'`, quarantining the whole chart part — type, axes, legend, colours — as the object's own `source` residue exactly as the pptx chart row does (same `readChartResidue` helper, same ExaDev/documents.js#719 decision), and a drawing picture (`xdr:pic`) as a `ContentSheetImage` (`images`, media bytes sniffed through the drawing part's relationships, frame resolved the same way) — both rows readable under any of the drawing's three anchor spellings (`twoCellAnchor` marker pairs, `oneCellAnchor` sized by its own `xdr:ext`, and `absoluteAnchor`, whose page-absolute `xdr:pos` is re-based into the cell anchor vocabulary through that same grid geometry). Both directions are closed (ExaDev/documents.js#973): `buildXlsxPackageFromContent` (`typed/xlsx/drawings-write.ts`) writes every image and chart embedded object a sheet carries back out as a real `xdr:oneCellAnchor` in a genuine `xl/drawings/drawingN.xml`, with a real `xl/media/imageN.<ext>` for a picture and a real `xl/charts/chartN.xml` (`c:ser`/`c:cat`/`c:val` cache pairs) for a chart, so `readXlsxContent(buildXlsxPackageFromContent(x))` recovers the same series/category data and the same image bytes it started with. A workbook's defined names ride the `ContentDocument`'s own `names` field both ways — every `workbook.xml` `<definedName>` including the `_xlnm` built-ins, `refersTo` verbatim, `localSheetId` mapped onto `scopeSheetIndex` (`typed/xlsx/defined-names.ts`/`typed/xlsx/definitions-write.ts`) — written back out in the array's own order, with the structured print-settings derivation filling in only the two reserved `_xlnm` print names the array does not itself carry, and gated by the same sheet-qualified-internal-A1-reference security check a defined name has always had (a `refersTo` carrying formula or external-reference content is refused by name rather than written into live formula context). Table/List objects still ride the tree-only `definitions` table (`readXlsx` reads it; `buildXlsxPackageFromContent`'s `definitions` option, threaded through automatically by `buildXlsxPackage`, writes a real `xl/tables/tableN.xml` plus worksheet `<tableParts>` entry), since a table object has no flat spelling. Each cell's own font survives a round trip too (`ContentSheetCell.font`): read as the `<cellXfs>` xf's `<fonts>` entry diffed per property against the workbook's own entry-0 default — the identical default-diffing policy `xls-codec` applies to BIFF8's font table — and written back through an interned font table whose fixed Calibri-11 entry 0 mirrors that default, one further `<font>` per distinct cell font, `applyFont` on a fonted xf. `dataValidation` (`typed/xlsx/data-validation.ts`) and `conditionalFormatting` (`typed/xlsx/conditional-format.ts`) rules are real vocabulary both ways (`ContentSheet.dataValidations`/`conditionalFormats`, ExaDev/documents.js#758), verified against two real LibreOffice-produced fixtures: every `ContentSheetDataValidationTypeSchema` member (the full ECMA-376 vocabulary bar `none`) and every closed-form `ContentSheetConditionalFormatSchema` union member (`cellIs`, the text-predicate and operand-free families, `top10`, `aboveAverage`, `timePeriod`, and the inline-colour `colorScale`/`dataBar`/`iconSet` trio) promote structurally, resolving a `cellIs`-family rule's own `dxfId` against `xl/styles.xml`'s `<dxfs>` table into a `textColor`/`background` style (whatever of a referenced `<dxf>` a real producer's differential format carries beyond those two — alignment, border, a font/fill's own other properties — rides the style's own `source` residue verbatim, reconstructed on write around the two structured colours). A rule's own `sqref` is parsed as the list of one or more ranges it really is (a real fixture carries a space-separated multi-range sqref, e.g. `"A1 C1"`), and a small set of producer attributes neither schema names (a data validation's `showDropDown`/`imeMode`, a cfRule's `pivot`/`id`) rides each rule's own `source` as attribute-level residue, restored on write underneath whatever the structured fields recompute. The one deliberate hold-out is `expression` (an arbitrary boolean formula with no closed-form structure to promote without a general formula engine) and any type/rule this reader does not recognise (`none` foremost) — both continue through the narrowed anchor-cell residue mechanism unchanged, quarantining the rule verbatim on its first range's top-left cell exactly as every promoted rule's own family used to.
- **`test:smoke` depends on a fresh build.** It runs `tsdown && vitest run --project smoke`, always rebuilding `dist/` first. A bare `vitest` runs both projects; `smoke` fails loudly (`Cannot find module '../dist/index.js'`) if `dist/` is unbuilt.
- **Binary-vs-XML part classification is a byte sniff, not an extension check.** `looksLikeXml` looks for a leading `<` after skipping a UTF-8 BOM and whitespace; any future binary format starting with `<` would misclassify.
- **`Array.isArray` narrows `unknown` to `any[]`, not `unknown[]`.** Indexing the result reintroduces `any` and trips `no-unsafe-assignment`. `compact.ts` and `xml/parse.ts` each define a local `isUnknownArray` guard (`value is unknown[]`) — use it wherever the narrowed element is read.
- **TypeScript is pinned to the latest 6.x, not 7.** TS 7 breaks `typescript-eslint` (peer range `<6.1.0`) and `cosmiconfig`'s TS loader (via `typescript.findConfigFile`, which TS 7 no longer exports). Wait for ecosystem support.
- **`release-notes-generator`'s `preset` is `angular`, not `conventionalcommits` (unlike `commit-analyzer`).** `conventional-changelog-conventionalcommits@10.x` exports its body under `template`, but the bundled `conventional-changelog-writer` reads only `options.mainTemplate`, so the body falls back to a generic default — producing an empty changelog. Don't switch without checking upstream.

## Fidelity

Conversion is **part-content-faithful**: every XML part re-serialises to equivalent XML, every binary part to identical bytes, no parts dropped or added. The re-zipped file opens correctly in Word, Excel, and PowerPoint. It is **not** byte-for-byte identical at the ZIP-container level — re-zipping changes archive entry layout (order, compression, metadata), not achievable deterministically across tools.

## Release and publishing

Release, CI, and commit-message conventions are all workspace-wide, not package-local — see the [monorepo root README](../../README.md#releases) for the mechanism (topological per-package `semantic-release` via `@exadev/semantic-release-workspace`, OIDC trusted npm publishing, automatic sibling dependency-range rewriting) and its [post-release republishing and attestation](../../README.md#releases) note on the restored GitHub Packages mirrors, npm aliases, and SBOM/provenance signing.

## Contributing

Conventional Commits, enforced workspace-wide by commitlint through a root `commit-msg` hook. Work inside `packages/ooxml.js/`; see [CONTRIBUTING.md](../../CONTRIBUTING.md) for the shared git hooks and history conventions.

## References

- [archive-codec](../archive-codec/README.md) — ZIP detection and container primitives; this package's embedded-object recovery checks an OLE payload part's bytes through `isZipArchive` before decoding the nested package.
- [document-schema.js](../document-schema.js/README.md) — canonical `ContentBlock`/`ContentSection`/geometry/colour schemas and `ContentDocument`/`LayoutMetadata` types shared with `odf.js` and `documents.js`, plus the `DocumentTree` tree and the `decompose`/`flattenTree`/`assembleTree`/`factorStyles` transform this package's primary readers and writers are built on.
- [odf.js](../odf.js/README.md) — sibling OpenDocument Format package, also on `document-schema.js`.
- [documents.js](https://github.com/ExaDev/documents.js) — adds PDF conversion and a read-and-write docx/pptx editor on top of this package.

## Removed: base64 from `ooxml.js/util/base64`

`bytesToBase64` and `base64ToBytes` were this package's own copy of helpers every codec in the family carried separately. They live in [`byte-codec`](../byte-codec/README.md) now, as one implementation ([ExaDev/documents.js#1282](https://github.com/ExaDev/documents.js/issues/1282)), so the module behind the `ooxml.js/util/base64` deep import is gone.

Import from `byte-codec` directly:

```ts
import { base64ToBytes, bytesToBase64 } from "byte-codec";
```

Both names are also still on this package's own barrel, exactly as before, so `import { bytesToBase64 } from "ooxml.js"` is unaffected.

## License

MIT
