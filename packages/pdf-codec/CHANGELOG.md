## [5.10.17](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.16...pdf-codec%405.10.17) (2026-12-28)

### Bug Fixes

* **pdf-codec:** read CID-keyed core-face subsets through the face's glyph order ([c395b5b](https://github.com/ExaDev/documents.js/commit/c395b5b147f0500c7688d370345061bc3c05a229)), references [ExaDev/documents.js#1861](https://github.com/ExaDev/documents.js/issues/1861)

## [5.10.16](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.15...pdf-codec%405.10.16) (2026-12-24)

### Bug Fixes

* **pdf-codec:** report the stencils of a page holding nothing else ([42eb6d2](https://github.com/ExaDev/documents.js/commit/42eb6d21577798c4d79051caf65e9f0d14001976)), closes [#1903](https://github.com/ExaDev/documents.js/issues/1903)

## [5.10.15](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.14...pdf-codec%405.10.15) (2026-12-24)

### Bug Fixes

* **pdf-codec:** keep turned and mirrored images that show on their page ([56ec3e3](https://github.com/ExaDev/documents.js/commit/56ec3e3fedca59c8b90eb1795dde9574aea5f882))

## [5.10.14](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.13...pdf-codec%405.10.14) (2026-12-23)

### Bug Fixes

* **pdf-codec:** read BSsymb10 amendment markers by their outlines ([6a1f087](https://github.com/ExaDev/documents.js/commit/6a1f087062d6a855f48bd4f20a99b4ed842d662a))

## [5.10.13](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.12...pdf-codec%405.10.13) (2026-12-21)

### Bug Fixes

* **pdf-codec:** read an OpenSymbol glyph that several characters share by its symbol font code ([ffaf45f](https://github.com/ExaDev/documents.js/commit/ffaf45f4254a02b163cf904d47e2efc1ac0950eb))

## [5.10.12](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.11...pdf-codec%405.10.12) (2026-12-21)

### Bug Fixes

* **pdf-codec:** read an OpenSymbol subset's glyphs by their outlines ([b4d415e](https://github.com/ExaDev/documents.js/commit/b4d415e40d81bb3953b57e9ce08c21d64a73812f))

## [5.10.11](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.10...pdf-codec%405.10.11) (2026-12-21)

### Bug Fixes

* **byte-codec:** read MathType MT Extra's characters in a PDF's text ([cee9d47](https://github.com/ExaDev/documents.js/commit/cee9d47bf8e5a319c02b90c8fa6800630e02b27e))


### Dependencies

- Updated byte-codec to 2.1.4

## [5.10.10](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.9...pdf-codec%405.10.10) (2026-12-21)

### Code Refactoring

* **byte-codec:** hold the symbol-font character tables for every format to read ([6a43004](https://github.com/ExaDev/documents.js/commit/6a4300491345bcf43b6f6d3ad8005dd8e03822c2))


### Dependencies

- Updated byte-codec to 2.1.3

## [5.10.9](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.8...pdf-codec%405.10.9) (2026-12-08)

### Bug Fixes

* **pdf-codec:** read three more Advent textbook subsets as the characters they draw ([5035258](https://github.com/ExaDev/documents.js/commit/5035258dfcf015268ef3f52ff333229ea51cd32d)), references [#1753](https://github.com/ExaDev/documents.js/issues/1753)

## [5.10.8](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.7...pdf-codec%405.10.8) (2026-12-03)

### Bug Fixes

* **pdf-codec:** push and decode a list without spreading it into the call ([4138f6b](https://github.com/ExaDev/documents.js/commit/4138f6b57a229d7bcded435c581db720a582abab))


### Dependencies

- Updated byte-codec to 2.1.2
- Updated document-schema.js to 7.16.6

## [5.10.7](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.6...pdf-codec%405.10.7) (2026-12-03)

### Bug Fixes

* **pdf-codec:** fold Math.min and Math.max over a list instead of spreading it ([017beb6](https://github.com/ExaDev/documents.js/commit/017beb6a2b44066f53b40613a4104e88df3445d3))

## [5.10.6](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.5...pdf-codec%405.10.6) (2026-12-01)

### Bug Fixes

* **pdf-codec:** read a Cambria Math delimiter its ToUnicode maps to U+FFFD ([2cf38b9](https://github.com/ExaDev/documents.js/commit/2cf38b90a1f111c0607b0327c829ee792611dddb)), closes [#1858](https://github.com/ExaDev/documents.js/issues/1858)

## [5.10.5](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.4...pdf-codec%405.10.5) (2026-12-01)

### Bug Fixes

* **pdf-codec:** carry Cambria Math's glyph order ([8dcda61](https://github.com/ExaDev/documents.js/commit/8dcda618d7634ee81c8a05cdd2f4e26dd63fc504))
* **pdf-codec:** read a glyph its ToUnicode gives another glyph's character as the face draws it ([271eea0](https://github.com/ExaDev/documents.js/commit/271eea0728a91e65c69214ca5578356fa067f3f3)), closes [#1863](https://github.com/ExaDev/documents.js/issues/1863)

### Code Refactoring

* **pdf-codec:** move the CID-to-glyph lookup into its own module ([ba11afa](https://github.com/ExaDev/documents.js/commit/ba11afa6186552eb411f3670c18e5b6b01674f85))

## [5.10.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.3...pdf-codec%405.10.4) (2026-12-01)

### Bug Fixes

* **pdf-codec:** read a core face whose name carries an -OV- variant tag ([2054262](https://github.com/ExaDev/documents.js/commit/205426275853f65c9a1a2837412ea43ffbcbd38b))

## [5.10.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.2...pdf-codec%405.10.3) (2026-11-30)

### Bug Fixes

* **pdf-codec:** read a supplementary destination a CMap writes twice as one character ([227a218](https://github.com/ExaDev/documents.js/commit/227a21877a6037403782309baef78720479ea1c8))

### Tests

* **pdf-codec:** pin the exact shape a doubled supplementary destination must have ([d4772dd](https://github.com/ExaDev/documents.js/commit/d4772dddda3ae19903144791a1cc8d1a484a8e53))

## [5.10.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.1...pdf-codec%405.10.2) (2026-11-27)

### Bug Fixes

* **pdf-codec:** size a grown decoder buffer from the bytes held ([85f5c8d](https://github.com/ExaDev/documents.js/commit/85f5c8d711afae0ee5b458727deb20608bba6c97)), references [#1791](https://github.com/ExaDev/documents.js/issues/1791)

## [5.10.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.10.0...pdf-codec%405.10.1) (2026-11-26)

### Bug Fixes

* **pdf-codec:** leave the module-level glyph tables out of mutation scope ([307729a](https://github.com/ExaDev/documents.js/commit/307729a029437ff90e9964413424dc2cd2ce3a92)), references [#1791](https://github.com/ExaDev/documents.js/issues/1791)

## [5.10.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.9.8...pdf-codec%405.10.0) (2026-11-25)

### Features

* **pdf-codec:** bound a document's stream decoding with maxDecodedBytes ([d66ce2d](https://github.com/ExaDev/documents.js/commit/d66ce2d62d30e6b8558882d47e2b1ddca4be149b))
* **pdf-codec:** take maxDecodedBytes in openPdfImages and keep the inflate size hint under a budget ([605e8f5](https://github.com/ExaDev/documents.js/commit/605e8f5c7ce9b4e17e3d934410fc0598fac73802))

### Tests

* **pdf-codec:** build the Type 3 glyph test resolver through unbudgetedResolver ([5f7f245](https://github.com/ExaDev/documents.js/commit/5f7f245eafe4636ae75aa30c9232d78d0a5d0b3f))
* **pdf-codec:** pin that listPdfImages charges its content decodes against maxDecodedBytes ([fb46228](https://github.com/ExaDev/documents.js/commit/fb46228ed4b08176b6cdbfe9af119e0f59c0f5a5))
* **pdf-codec:** refuse a decode past maxDecodedBytes inside workerd ([4cab36e](https://github.com/ExaDev/documents.js/commit/4cab36ec1644592e3958768c488586beae74e4bf))

### Build System

* **deps:** bump zod to 4.6.6 ([f8fbd7f](https://github.com/ExaDev/documents.js/commit/f8fbd7f6bb00375e7cc9cb1b67de464d530a2db1))


### Dependencies

- Updated document-schema.js to 7.16.5

## [5.9.8](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.9.7...pdf-codec%405.9.8) (2026-11-25)

### Documentation

* **pdf-codec:** attach glyph sheets to the pull request instead of committing them ([40918c9](https://github.com/ExaDev/documents.js/commit/40918c92f1a6323374df70d13483f4c18862bd4d))

## [5.9.7](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.9.6...pdf-codec%405.9.7) (2026-11-25)

### Reverts

* **deps:** restore the dependency set before the 55-update bump that broke main ([2f450ce](https://github.com/ExaDev/documents.js/commit/2f450ce714cd9d27c46638f3e5361001641d3a9b))

### Build System

* **deps:** bump the minor-and-patch group across 1 directory with 55 updates ([13242be](https://github.com/ExaDev/documents.js/commit/13242bebca2e6da058b55fa29ade1b801df6a186))


### Dependencies

- Updated byte-codec to 2.1.1
- Updated document-schema.js to 7.16.4

## [5.9.6](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.9.5...pdf-codec%405.9.6) (2026-11-24)

### Bug Fixes

* **pdf-codec:** read Type 3 bitmap fonts whose glyphs are named by a core face's glyph ids ([711d41e](https://github.com/ExaDev/documents.js/commit/711d41e16f0557a91e8f7f92f1452943260f38b8))

## [5.9.5](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.9.4...pdf-codec%405.9.5) (2026-11-24)

### Bug Fixes

* **pdf-codec:** read refused ASCII glyphs and suffixed names of a matched core-face subset ([6c6dde9](https://github.com/ExaDev/documents.js/commit/6c6dde9f5ee515a41d851c74ecaf683d55079880))

## [5.9.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.9.3...pdf-codec%405.9.4) (2026-11-24)

### Bug Fixes

* **pdf-codec:** read the symbol subsets converted from TrueType in a second ground-fault paper ([461b26f](https://github.com/ExaDev/documents.js/commit/461b26f40d131995a0ef9d6f0f88cfca3f109097))

### Code Refactoring

* **pdf-codec:** keep the verified glyph table data apart from its lookup, by producer ([4158251](https://github.com/ExaDev/documents.js/commit/41582515f30cbedaf5f1794bada2d1c86f75a8b5))

## [5.9.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.9.2...pdf-codec%405.9.3) (2026-11-24)

### Bug Fixes

* **pdf-codec:** read a Symbol subset that names its glyphs by TrueType glyph id ([e2854d2](https://github.com/ExaDev/documents.js/commit/e2854d2e292cdd74e25d51543159151168e7c8b4)), references [ExaDev/documents.js#1753](https://github.com/ExaDev/documents.js/issues/1753)

## [5.9.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.9.1...pdf-codec%405.9.2) (2026-11-24)

### Bug Fixes

* **pdf-codec:** read the MathTime extension and roman programs' glyphs as what they draw ([77c6279](https://github.com/ExaDev/documents.js/commit/77c62797dfaaf352ac4bfbeea9925b613015d50e)), references [#1753](https://github.com/ExaDev/documents.js/issues/1753)

## [5.9.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.9.0...pdf-codec%405.9.1) (2026-11-23)

### Miscellaneous Chores

* remove references to a private repository and a client from comments and tests ([6dfae36](https://github.com/ExaDev/documents.js/commit/6dfae36beb626e51250f50b58e69d81d77994794))

## [5.9.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.8.6...pdf-codec%405.9.0) (2026-11-17)

### Features

* **pdf-codec:** export pdf-codec/read-images and a locator schema ([9aefa2b](https://github.com/ExaDev/documents.js/commit/9aefa2b29ae02975b466f3fc3d00afe68f282674))
* **pdf-codec:** list a PDF's images without decoding them, and decode one at a time ([960df72](https://github.com/ExaDev/documents.js/commit/960df72b6a18750a0b9b27550c9881e2a481157c))

### Bug Fixes

* **pdf-codec:** never act on an inflate size hint past 32 MiB ([0a780fc](https://github.com/ExaDev/documents.js/commit/0a780fca447ba746b8aac43e680c0220b39d4af4))
* **pdf-codec:** report an image's diagnostics as readPdf did before the size hint ([648790f](https://github.com/ExaDev/documents.js/commit/648790f83cbe71877f6741b5a4c4f8ac71c64d6e))
* **pdf-codec:** size an inflate buffer only for an image that decodes ([70f820f](https://github.com/ExaDev/documents.js/commit/70f820fabaf885700e6772a0196fb17b6110f8bb))

### Performance Improvements

* **pdf-codec:** inflate an image's stream into a buffer of its expected size ([9c250cd](https://github.com/ExaDev/documents.js/commit/9c250cd5bc59c3fe0e1d7150a66be5aa63618ea9))
* **pdf-codec:** interpret a page once for all of its inline images ([a13e1b3](https://github.com/ExaDev/documents.js/commit/a13e1b31b962a806fad0cefc7ecd264bc20a1859))

### Documentation

* **pdf-codec:** give per-image reading's memory with and without GC ([ebdc859](https://github.com/ExaDev/documents.js/commit/ebdc85911453a58f2749bfd7717e0ad2b51c90f4))
* **pdf-codec:** widen per-image and readPdf memory ranges to this round's runs ([23b943f](https://github.com/ExaDev/documents.js/commit/23b943f0bb0715b6471f9b5d6b60a933df08c54b))


### Dependencies

- Updated byte-codec to 2.1.0

## [5.8.6](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.8.5...pdf-codec%405.8.6) (2026-11-14)

### Bug Fixes

* **pdf-codec:** read a Century Schoolbook subset Distiller numbers g<id> ([c1efae3](https://github.com/ExaDev/documents.js/commit/c1efae3df23ef9ea8fa4da57f1ba483460f5619b))
* **pdf-codec:** read a verified subset whose font dictionary names no encoding ([fe1e828](https://github.com/ExaDev/documents.js/commit/fe1e8288853b1299455010f1df321b740db3e1f6))

## [5.8.5](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.8.4...pdf-codec%405.8.5) (2026-11-08)

### Documentation

* name the pnpm version by its source, not its number ([0be21b9](https://github.com/ExaDev/documents.js/commit/0be21b9f6b6a54c7781a8cd6928ce3667d7a5f56))


### Dependencies

- Updated byte-codec to 2.0.3
- Updated document-schema.js to 7.16.3

## [5.8.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.8.3...pdf-codec%405.8.4) (2026-11-07)

### Bug Fixes

* **pdf-codec:** read a pseudo subset tag only when the font name follows it directly ([e8ec551](https://github.com/ExaDev/documents.js/commit/e8ec5514283b01a63446b20b94e178119dc76871))
* **pdf-codec:** read Symbol's bracket and brace pieces as Unicode on every glyph-name route ([f63e78d](https://github.com/ExaDev/documents.js/commit/f63e78dac068730a9f722b9b4b4a5c914976a256))
* **pdf-codec:** read the space Wingdings 2, Wingdings 3 and Webdings draw at 0x20 ([eb27f49](https://github.com/ExaDev/documents.js/commit/eb27f4921c293044232cba600e7fb5cccd7d9b6c))
* **pdf-codec:** read Wingdings 2, Wingdings 3 and Webdings private-use code points as their glyphs ([21108af](https://github.com/ExaDev/documents.js/commit/21108afa8b952e4fd3e6bc42919ff38eb30ca80f))
* **pdf-codec:** recognise Symbol and Wingdings under the other names producers give them ([adb8677](https://github.com/ExaDev/documents.js/commit/adb8677dd46b4715c63c932e267b4ef54abb8b68))

### Performance Improvements

* **pdf-codec:** read a shared font program's name once per stream ([8562e59](https://github.com/ExaDev/documents.js/commit/8562e59fe15a1557ab3f4da1617b806d647aeeda))

## [5.8.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.8.2...pdf-codec%405.8.3) (2026-11-05)

### Bug Fixes

* **pdf-codec:** decode and hash a shared font program once ([aed687c](https://github.com/ExaDev/documents.js/commit/aed687ccd9d5acbc78fb7fed09f9b4e63b5268f3))
* **pdf-codec:** keep a font program's digest, not its decoded bytes ([01fa853](https://github.com/ExaDev/documents.js/commit/01fa853aae64e21dcb67ea7bf64250cac3c02efa))
* **pdf-codec:** read a glyph of a checked font subset as what its outline draws ([7175e47](https://github.com/ExaDev/documents.js/commit/7175e471138280b9eaf73605579c579bb4731407))

## [5.8.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.8.1...pdf-codec%405.8.2) (2026-11-05)

### Bug Fixes

* **pdf-codec:** read a core face named the Windows way, and the glyphs Acrobat numbers G<id> ([fdba71c](https://github.com/ExaDev/documents.js/commit/fdba71c5a503fbfe4eab4dfcf6e883741564a01e))
* **pdf-codec:** strip a trailing font number in one pass back from the end ([1afae11](https://github.com/ExaDev/documents.js/commit/1afae119903f2a38696bdf530780217fabe5ad4e))

## [5.8.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.8.0...pdf-codec%405.8.1) (2026-11-04)

### Bug Fixes

* **pdf-codec:** read a Symbol or Wingdings private-use code point as the font's own glyph ([ee80632](https://github.com/ExaDev/documents.js/commit/ee806327115a583d62ae981e968a39168f5e4726))

## [5.8.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.7.4...pdf-codec%405.8.0) (2026-11-03)

### Features

* **pdf-codec:** export a run's canonical angle and its position along its baseline ([d991d21](https://github.com/ExaDev/documents.js/commit/d991d210ae9cc9d3081dc654e2c9a3e6359e64b8)), references [ExaDev/documents.js#1715](https://github.com/ExaDev/documents.js/issues/1715)

## [5.7.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.7.3...pdf-codec%405.7.4) (2026-10-31)

### Bug Fixes

* **pdf-codec:** reach a composite font's glyphs through its /CIDToGIDMap stream ([359b6af](https://github.com/ExaDev/documents.js/commit/359b6af5c92dd959c31e76e02c481fa2ca8cf140))
* **pdf-codec:** read a /Differences code only through the name it gives ([86d4411](https://github.com/ExaDev/documents.js/commit/86d441197637e3ef0944e66c303b2d6a624ee80d))
* **pdf-codec:** read a nameless core-face subset through the face's glyph order ([8a83c3c](https://github.com/ExaDev/documents.js/commit/8a83c3c555716579d597c623298595476311977b)), closes [#1742](https://github.com/ExaDev/documents.js/issues/1742)
* **pdf-codec:** resolve glyph names by the Adobe Glyph List specification ([5b9def4](https://github.com/ExaDev/documents.js/commit/5b9def4f555e83c9d9b8e0bc98224ed600600459))

### Tests

* **pdf-codec:** share the name, hhea and hmtx table builders between suites ([0947766](https://github.com/ExaDev/documents.js/commit/0947766cc97f89a4724b4da96b526fb3c21230f0))

## [5.7.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.7.2...pdf-codec%405.7.3) (2026-10-31)

### Bug Fixes

* **pdf-codec:** read a script set at up to 9/11 of its base's size ([eae411d](https://github.com/ExaDev/documents.js/commit/eae411dce1ec5e385adb1af829e776eaaff13e49)), references [#1738](https://github.com/ExaDev/documents.js/issues/1738)

## [5.7.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.7.1...pdf-codec%405.7.2) (2026-10-30)

### Bug Fixes

* **pdf-codec:** end a text run where its next glyph steps back past the last ([2d22411](https://github.com/ExaDev/documents.js/commit/2d22411277a2dd20fc305d187763adf4b80d72c7)), closes [#1728](https://github.com/ExaDev/documents.js/issues/1728)
* **pdf-codec:** resolve a font's indirect /Widths, /DescendantFonts and /W arrays ([81116ea](https://github.com/ExaDev/documents.js/commit/81116ea726c58c3aa3c9772f65877387ff8c44c7)), closes [#1733](https://github.com/ExaDev/documents.js/issues/1733)

### Tests

* **pdf-codec:** move the text-run splitting tests out of interpret.test.ts ([6cdc525](https://github.com/ExaDev/documents.js/commit/6cdc5252b352f1259a2dc3b692443730d2c2c872))

## [5.7.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.7.0...pdf-codec%405.7.1) (2026-10-30)

### Bug Fixes

* **pdf-codec:** end a text run at a word-wide gap opened by character spacing ([56a0c32](https://github.com/ExaDev/documents.js/commit/56a0c329ff15b9c086e57b3f4b4c7324ecc5a176)), closes [#1716](https://github.com/ExaDev/documents.js/issues/1716)

## [5.7.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.6.1...pdf-codec%405.7.0) (2026-10-30)

### Features

* **pdf-codec:** tell a superscript or subscript from its size and baseline shift ([b199e1d](https://github.com/ExaDev/documents.js/commit/b199e1de3d3f3d6193df0c00203b9d03287e42a1)), references [#1726](https://github.com/ExaDev/documents.js/issues/1726)

## [5.6.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.6.0...pdf-codec%405.6.1) (2026-10-30)

### Bug Fixes

* **pdf-codec:** start a text run where its first glyph is painted ([119c225](https://github.com/ExaDev/documents.js/commit/119c22507c50ff14b19bf2379615b8206e4cbb64)), closes [#1724](https://github.com/ExaDev/documents.js/issues/1724)

## [5.6.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.5.1...pdf-codec%405.6.0) (2026-10-30)

### Features

* **pdf-codec:** leave images out of a read with surfaces.images ([2b099c3](https://github.com/ExaDev/documents.js/commit/2b099c30a009dd4a2170340a2e9f18fec1c930c3)), closes [#1721](https://github.com/ExaDev/documents.js/issues/1721)

### Bug Fixes

* **pdf-codec:** decode an image's samples into its raster, not a number array ([56f0299](https://github.com/ExaDev/documents.js/commit/56f02996eb0f4eb2d9492c81d6bce45d2754b4f7)), references [#1721](https://github.com/ExaDev/documents.js/issues/1721)
* **pdf-codec:** decode LZW, ASCII85, ASCIIHex and RunLength into bytes ([6594cb6](https://github.com/ExaDev/documents.js/commit/6594cb60abf682e7b8e5ceb458e64457430f4552)), references [#1721](https://github.com/ExaDev/documents.js/issues/1721)

## [5.5.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.5.0...pdf-codec%405.5.1) (2026-10-29)


### Dependencies

- Updated document-schema.js to 7.16.2

## [5.5.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.4.0...pdf-codec%405.5.0) (2026-10-17)

### Features

* **pdf-codec:** leave document-level surfaces out of a read ([3fd3fc2](https://github.com/ExaDev/documents.js/commit/3fd3fc2268276962b167e3a5a6c27a5afa51906d)), references [#1692](https://github.com/ExaDev/documents.js/issues/1692)

### Documentation

* **pdf-codec:** say a shared direct destination array mints twice ([bd337aa](https://github.com/ExaDev/documents.js/commit/bd337aa020c64215a0b8d34d6c77f3faa40f4d20)), references [#1692](https://github.com/ExaDev/documents.js/issues/1692)
* **pdf-codec:** state that a skipped outline renumbers minted destinations ([99312ca](https://github.com/ExaDev/documents.js/commit/99312ca0bfba9abeb50a16b36e29cf1baf00683b)), references [#1692](https://github.com/ExaDev/documents.js/issues/1692)

### Tests

* **pdf-codec:** compare a skipped-outline read by link target from one document ([2127750](https://github.com/ExaDev/documents.js/commit/212775045987cf98c2183cc2e9beb2b3e353b5bd)), references [#1692](https://github.com/ExaDev/documents.js/issues/1692)
* **pdf-codec:** describe the outline comparison's destination list exactly ([7acae63](https://github.com/ExaDev/documents.js/commit/7acae63d4a0527318bc2a868b5a80ec7800cb720)), references [#1692](https://github.com/ExaDev/documents.js/issues/1692)

## [5.4.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.32...pdf-codec%405.4.0) (2026-10-17)

### Features

* **pdf-codec:** read a selection of pages with ReadPdfOptions.pages ([d7500ae](https://github.com/ExaDev/documents.js/commit/d7500aeaedad6884724bf4554cfb3a7cf20a0ebf)), references [#1688](https://github.com/ExaDev/documents.js/issues/1688)

### Documentation

* **pdf-codec:** spell serialized consistently in the format version comment ([1bfacae](https://github.com/ExaDev/documents.js/commit/1bfacae4e3726092820ed5ca2152ab69bc617604))
* **pdf-codec:** state what a page-selected read still reads whole ([a253d36](https://github.com/ExaDev/documents.js/commit/a253d36ba21d7ff26b4f8347187404f191a108a3)), references [#1688](https://github.com/ExaDev/documents.js/issues/1688)

## [5.3.32](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.31...pdf-codec%405.3.32) (2026-10-01)

### Code Refactoring

* **pdf-codec:** walk the JBIG2 refinement reference copy over its destination ([3f19fee](https://github.com/ExaDev/documents.js/commit/3f19fee53652c9e3b0e6946ddb5bd41ef1dec8d8))

### Tests

* **pdf-codec:** cover JBIG2 segment framing, page information and region flags ([8b75e24](https://github.com/ExaDev/documents.js/commit/8b75e242157d73ce07da020930874bd962c85aa7))
* **pdf-codec:** split JBIG2 segment tests into their own suite ([8070823](https://github.com/ExaDev/documents.js/commit/8070823201c1dd4f7d2c3849da31e6d3b87e6065))

## [5.3.31](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.30...pdf-codec%405.3.31) (2026-10-01)

### Bug Fixes

* **pdf-codec:** take /MissingWidth for a code a widthless standard font cannot map ([90c75b5](https://github.com/ExaDev/documents.js/commit/90c75b5696ec01bdaabb71af71ec58a3941df867))


### Dependencies

- Updated document-schema.js to 7.16.1

## [5.3.30](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.29...pdf-codec%405.3.30) (2026-09-29)

### Bug Fixes

* **pdf-codec:** end a text run at a TJ adjustment wide enough to be a word space ([3e7f540](https://github.com/ExaDev/documents.js/commit/3e7f540bbb2dd878f58e6bc1e477bc051053bbb6))

## [5.3.29](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.28...pdf-codec%405.3.29) (2026-09-28)

### Tests

* **pdf-codec:** pin the optional-content channels absent outside their spans ([630ce76](https://github.com/ExaDev/documents.js/commit/630ce767c8297d65d70fe49b26f00b0c5e64ecb2))

## [5.3.28](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.27...pdf-codec%405.3.28) (2026-09-28)

### Tests

* **pdf-codec:** recover a BDC span's ActualText and Alt end to end ([fc31b72](https://github.com/ExaDev/documents.js/commit/fc31b72818369c4ab198079c12a398a0a20abc75))

## [5.3.27](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.26...pdf-codec%405.3.27) (2026-09-28)

### Miscellaneous Chores

* **pdf-codec:** raise breakThreshold to 85 ([45e98ab](https://github.com/ExaDev/documents.js/commit/45e98ab8d00fc636b6999b44bf8e0d8e4ab4a5a5))

## [5.3.26](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.25...pdf-codec%405.3.26) (2026-09-28)

### Tests

* **pdf-codec:** drive the ellipse detector's refusals at their own shapes ([8b46acf](https://github.com/ExaDev/documents.js/commit/8b46acf93123ae28cd8b784e678102d8c5fdcbfd))

## [5.3.25](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.24...pdf-codec%405.3.25) (2026-09-28)

### Tests

* **pdf-codec:** verify rc4-40 against Algorithm 2, 3 and 5 un-iterated ([24ee387](https://github.com/ExaDev/documents.js/commit/24ee387586d9659c93a128d41defabffb426258c))

## [5.3.24](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.23...pdf-codec%405.3.24) (2026-09-28)

### Tests

* **pdf-codec:** pin the EI boundary scan's glued-pair discrimination ([3d3d2ae](https://github.com/ExaDev/documents.js/commit/3d3d2aec466eb71540f2cf4bbccba39234726d33))

## [5.3.23](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.22...pdf-codec%405.3.23) (2026-09-28)

### Tests

* **pdf-codec:** pin the value keywords and the stray-delimiter spellings ([f120346](https://github.com/ExaDev/documents.js/commit/f120346635e4ed24802923ad302badf45b312e71))

## [5.3.22](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.21...pdf-codec%405.3.22) (2026-09-28)

### Tests

* **pdf-codec:** pin the hmtx reader's shared-advance boundary ([c4dc1f7](https://github.com/ExaDev/documents.js/commit/c4dc1f74187178b07b3eda385794676fb8584ea4))

## [5.3.21](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.20...pdf-codec%405.3.21) (2026-09-28)

### Tests

* **pdf-codec:** fold the page information segment's striping I negative ([770c74c](https://github.com/ExaDev/documents.js/commit/770c74c345ac915bb6bdf4d667fcbd0e89b4830c))

## [5.3.20](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.19...pdf-codec%405.3.20) (2026-09-28)

### Tests

* **pdf-codec:** drive the header search at its window's own edges ([39f9706](https://github.com/ExaDev/documents.js/commit/39f9706fcede7d2b85a82703fa372fbfe90989d7))

## [5.3.19](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.18...pdf-codec%405.3.19) (2026-09-28)

### Tests

* **pdf-codec:** pin the substitution-record reader's bounds and stride ([959472d](https://github.com/ExaDev/documents.js/commit/959472d0eb231b6f2130d580c441cd3f50c8c86c))

## [5.3.18](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.17...pdf-codec%405.3.18) (2026-09-28)

### Tests

* **pdf-codec:** pin glyphSkipper's class-flag decision tree ([10ffe10](https://github.com/ExaDev/documents.js/commit/10ffe10b6e48b28333c03830acef35bb082ab444))

## [5.3.17](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.16...pdf-codec%405.3.17) (2026-09-28)

### Tests

* **pdf-codec:** cover the A85 abbreviation, the full LZWDecode spelling, and the fax Rows fallback ([ac630ea](https://github.com/ExaDev/documents.js/commit/ac630ea0243b28084fda2999386880330d3945e7))

## [5.3.16](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.15...pdf-codec%405.3.16) (2026-09-28)

### Tests

* **pdf-codec:** kern through a hand-built PairPos format 2 class matrix ([c88133e](https://github.com/ExaDev/documents.js/commit/c88133e9f7a8b6f9a6b4de9b48e1ac8e3bf62524))

## [5.3.15](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.14...pdf-codec%405.3.15) (2026-09-28)

### Tests

* **pdf-codec:** read every colour space spelling the abbreviations carry ([25a221c](https://github.com/ExaDev/documents.js/commit/25a221cd7d2bc1caab988257e17f07289af82217))

## [5.3.14](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.13...pdf-codec%405.3.14) (2026-09-28)

### Tests

* **pdf-codec:** patch the code-block style byte into each refused feature ([c3a357d](https://github.com/ExaDev/documents.js/commit/c3a357d1ace3eca9f7223f96b7d41fc850e4ad04))

## [5.3.13](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.12...pdf-codec%405.3.13) (2026-09-28)

### Tests

* **pdf-codec:** pin the RTCORNER table and symbol-code width; raise breakThreshold to 84 ([51b10aa](https://github.com/ExaDev/documents.js/commit/51b10aa5909cfcbc07d5723ef9f602222acd3ffb))

## [5.3.12](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.11...pdf-codec%405.3.12) (2026-09-28)

### Tests

* **pdf-codec:** pin the shape-detection helpers on their own boundaries ([d398efb](https://github.com/ExaDev/documents.js/commit/d398efb018826147a4dee5974cc1f6c5acd5d324))

## [5.3.11](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.10...pdf-codec%405.3.11) (2026-09-28)

### Tests

* **pdf-codec:** pin optional recovered fields present and absent exactly ([3155aa5](https://github.com/ExaDev/documents.js/commit/3155aa58abb6de733577cda26d28b8f71150685d))

## [5.3.10](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.9...pdf-codec%405.3.10) (2026-09-28)

### Tests

* **pdf-codec:** drive the contextual closures at their surviving edges ([4a42a0b](https://github.com/ExaDev/documents.js/commit/4a42a0b9fb1fb7d09903f8ef47e59ed69b84d7a5))

## [5.3.9](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.8...pdf-codec%405.3.9) (2026-09-28)

### Tests

* **pdf-codec:** drive the visibility filter through item geometry ([c20bfff](https://github.com/ExaDev/documents.js/commit/c20bfffcca6e79c0f8152d13facb2abf6823eea2))

## [5.3.8](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.7...pdf-codec%405.3.8) (2026-09-27)

### Tests

* **pdf-codec:** shape into the substitution closures' own guards ([089e1df](https://github.com/ExaDev/documents.js/commit/089e1dfa6351fe20f1c3321595993b47f5de5f03))

## [5.3.7](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.6...pdf-codec%405.3.7) (2026-09-27)

### Bug Fixes

* **pdf-codec:** parenthesise the long-form count's shifted literal ([499ad57](https://github.com/ExaDev/documents.js/commit/499ad57502e506fa12a1a041feea884336e99d5d))

### Tests

* **pdf-codec:** drive the segment header's referred-to machinery ([dd40617](https://github.com/ExaDev/documents.js/commit/dd406173a35f4b14e62d04b03eec2e32e53dd47f))

## [5.3.6](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.5...pdf-codec%405.3.6) (2026-09-27)

### Tests

* **pdf-codec:** drive the PairPos interior bounds guards with targeted malformations ([2cca954](https://github.com/ExaDev/documents.js/commit/2cca954a191396914360cdae755b960c5ab01b7a))

## [5.3.5](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.4...pdf-codec%405.3.5) (2026-09-27)

### Tests

* **pdf-codec:** decode every filter abbreviation alias through decodeStream ([49a84bd](https://github.com/ExaDev/documents.js/commit/49a84bdaa5796cf2dc29ea8cab3b6d248d2f0862))

## [5.3.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.3...pdf-codec%405.3.4) (2026-09-27)

### Tests

* **pdf-codec:** pin the byte-level colour conversion helpers ([ccd5f02](https://github.com/ExaDev/documents.js/commit/ccd5f02a76f569454894934e780c5c03119fd592))

## [5.3.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.2...pdf-codec%405.3.3) (2026-09-27)

### Tests

* **pdf-codec:** pin the JBIG2 template tables in their T.88 orderings ([b226181](https://github.com/ExaDev/documents.js/commit/b2261819f00a30c54d886682049df14e8d605514))

## [5.3.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.1...pdf-codec%405.3.2) (2026-09-27)

### Code Refactoring

* **pdf-codec:** walk the colour transforms by entries; pin decoded length ([15d9c57](https://github.com/ExaDev/documents.js/commit/15d9c57a6e955cb16829357dd053f1eae4112cb6))

## [5.3.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.3.0...pdf-codec%405.3.1) (2026-09-27)

### Tests

* **pdf-codec:** pin the Symbol and ZapfDingbats glyph tables; raise breakThreshold to 80 ([6c8218c](https://github.com/ExaDev/documents.js/commit/6c8218c1b92db5341955e163d790d35bd790962a))

## [5.3.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.30...pdf-codec%405.3.0) (2026-09-26)

### Features

* **pdf-codec:** enforce the 800-line maxLines limit ([1b92be3](https://github.com/ExaDev/documents.js/commit/1b92be3d5c913492da8f15a5d2dd300a8560c913))

### Code Refactoring

* **pdf-codec:** extract the string and info-dict helpers from write.ts ([9da2689](https://github.com/ExaDev/documents.js/commit/9da2689f7c79aa390f8edbaa381218df3792cc14))
* **pdf-codec:** finish the last over-limit files ([2809e01](https://github.com/ExaDev/documents.js/commit/2809e016190e9bf901fd372d991df3803f462682))
* **pdf-codec:** split builtin-encoding-pua.test.ts further by family ([03a42dc](https://github.com/ExaDev/documents.js/commit/03a42dca31797ffb2d7b7e71431f3e66bde9bde7))
* **pdf-codec:** split cff-bounds.test.ts and images-read.test.ts by family ([9d96133](https://github.com/ExaDev/documents.js/commit/9d9613380105c819edde6d453d5d4a0f00191650))
* **pdf-codec:** split gsub-table.test.ts by suite family ([a5947be](https://github.com/ExaDev/documents.js/commit/a5947be4249abc5e2b27408cee96925f9617222d))
* **pdf-codec:** split interpret.test.ts by suite family ([b84be0c](https://github.com/ExaDev/documents.js/commit/b84be0c814be818ebacfaef686498337e161f62f))
* **pdf-codec:** split raster.test.ts by suite family ([d078069](https://github.com/ExaDev/documents.js/commit/d078069f4ad0f73d86648206e060e12d648fb01e))
* **pdf-codec:** split the AcroForm emission walk out of writePdf ([a1d067b](https://github.com/ExaDev/documents.js/commit/a1d067b7d04570075702d2fef1f23df2a3d59141))
* **pdf-codec:** split the cmap format builders out of test-support sfnt.ts ([9af3dba](https://github.com/ExaDev/documents.js/commit/9af3dbad91511682ab59e59fb998de4e20f7312c))
* **pdf-codec:** split the colour and shape-detection families out of interpret.ts ([dd6b2eb](https://github.com/ExaDev/documents.js/commit/dd6b2eb9a8029d5b013d3c257be41326a0b90a2a))
* **pdf-codec:** split the contextual-substitution family out of gsub-table.ts ([41c3936](https://github.com/ExaDev/documents.js/commit/41c3936b718f9162886df46b225eaa4992e9a09e))
* **pdf-codec:** split the document-structure fixtures out of test-support pdf.ts ([20f6e22](https://github.com/ExaDev/documents.js/commit/20f6e22cbb093acb27aeae2b56febf5aaaa3c974))
* **pdf-codec:** split the extracted-item conversion family out of read.ts ([2e90e62](https://github.com/ExaDev/documents.js/commit/2e90e62e46c0f0b3f15517137fe5f322325d1fc5))
* **pdf-codec:** split the glyph-name tables out of encoding.ts ([c1f794f](https://github.com/ExaDev/documents.js/commit/c1f794fb2813fd3048f97c36473c79213d821101))
* **pdf-codec:** split the image and annotation helpers out of write.ts ([7b2d30f](https://github.com/ExaDev/documents.js/commit/7b2d30faa46ba38f1a23964a61d79b12418f40f1))
* **pdf-codec:** split the JBIG2 regression corpus across three files ([1a26467](https://github.com/ExaDev/documents.js/commit/1a26467ebd4a287831e1f55aac51ce6e5ac55325))
* **pdf-codec:** split the outline emission out of writePdf ([4e660e0](https://github.com/ExaDev/documents.js/commit/4e660e0a54d85103012ad8a62954ae13bb09b9bc))
* **pdf-codec:** split the page-object emission loop out of writePdf ([2308e0e](https://github.com/ExaDev/documents.js/commit/2308e0e15bd5d08e62c0f6ef88eaec29732fe82b))
* **pdf-codec:** split the parent-tree and font emission out of writePdf ([aaccd05](https://github.com/ExaDev/documents.js/commit/aaccd0553cf6600800cd7ab64d93763bb6fb838e))
* **pdf-codec:** split the six remaining over-limit suites by family ([90d41ff](https://github.com/ExaDev/documents.js/commit/90d41ffdeef800c90693d5eaab3525101b5faa79))
* **pdf-codec:** split the text-outline family out of raster.ts ([5737676](https://github.com/ExaDev/documents.js/commit/5737676fff06fd0204528a16c9abe9f3b9f85e65))
* **pdf-codec:** split write.test.ts by suite family ([42ce6fc](https://github.com/ExaDev/documents.js/commit/42ce6fccd13e806d7be781c4631ebec0a0c9fdff))

## [5.2.30](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.29...pdf-codec%405.2.30) (2026-09-26)


### Dependencies

- Updated document-schema.js to 7.16.0

## [5.2.29](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.28...pdf-codec%405.2.29) (2026-09-25)


### Dependencies

- Updated byte-codec to 2.0.2

## [5.2.28](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.27...pdf-codec%405.2.28) (2026-09-25)

### Code Refactoring

* **pdf-codec:** enable magicNumbers ahead of naming every site ([75b3ae9](https://github.com/ExaDev/documents.js/commit/75b3ae9978af52a65156f59e93fba6c64d94cfec)), references [#1275](https://github.com/ExaDev/documents.js/issues/1275)
* **pdf-codec:** generate the WinAnsi identity ranges instead of listing them ([4f244d0](https://github.com/ExaDev/documents.js/commit/4f244d0fa4df5bd02b88244b578bdf96c6bea9c7))
* **pdf-codec:** name byte-split and BOM constants in math-content-write.ts ([afcf83b](https://github.com/ExaDev/documents.js/commit/afcf83b8a82f0c1dc9e137bd8425c1f6b8a70e7b))
* **pdf-codec:** name byte-split constants in embedded-font.ts ([4863f18](https://github.com/ExaDev/documents.js/commit/4863f18f08940cfef59b617d6f900baad213b4a4))
* **pdf-codec:** name byte-width constant in test-support/jpeg2000.ts ([332fbfc](https://github.com/ExaDev/documents.js/commit/332fbfcbabc05bb72cd033fd4ca5863a56d58d93))
* **pdf-codec:** name CCITT Group 4 encoder byte/bit constants ([e19166a](https://github.com/ExaDev/documents.js/commit/e19166a6d5aa1ddfb9fd6ab2b8ccd3fd7d99fede))
* **pdf-codec:** name ccitt-fax.ts's per-fixture pattern parameters ([d5ecb4c](https://github.com/ExaDev/documents.js/commit/d5ecb4ccf6f27da2aabc0652a9479f5314f58d72))
* **pdf-codec:** name CFF fixture-builder DICT/charstring constants ([13c43a1](https://github.com/ExaDev/documents.js/commit/13c43a147077c5ded88257f447f09d2163f81313))
* **pdf-codec:** name cff.ts's INDEX and DICT operand constants ([c191fbd](https://github.com/ExaDev/documents.js/commit/c191fbded6b391543ca797ba36294ec4b78171dc))
* **pdf-codec:** name composite glyph flag bits in glyf-contours.ts ([4900295](https://github.com/ExaDev/documents.js/commit/4900295ddaab0e036b25d896a580b0ee13d60b28))
* **pdf-codec:** name CR/LF byte constants in parse.ts ([70fff54](https://github.com/ExaDev/documents.js/commit/70fff54c3b3e3595610756cf807515f8e54a160d))
* **pdf-codec:** name encrypt-write.ts's permission bits and Algorithm 10 block layout ([0af4a0c](https://github.com/ExaDev/documents.js/commit/0af4a0c52e6fd6364adeb6595079664a663614c2))
* **pdf-codec:** name encrypt.ts's algorithm constants and derive its fixed byte strings ([a809485](https://github.com/ExaDev/documents.js/commit/a80948582241a5d6ee2ba807443a0a2c73fd72b5))
* **pdf-codec:** name every constant in the LZW, ASCII85, ASCIIHex, and RunLength filters ([bd086c9](https://github.com/ExaDev/documents.js/commit/bd086c9acc61d29a5e60dcbfbd336d3f97d47804))
* **pdf-codec:** name every field byte-offset in the GPOS table parser ([4af8dfd](https://github.com/ExaDev/documents.js/commit/4af8dfd7db43a91e8039e8f0aa26b632d7e02c1e))
* **pdf-codec:** name every marker-segment field in the JPEG 2000 codestream parser ([4928342](https://github.com/ExaDev/documents.js/commit/49283426221ce75138500b3832961a077bbf617f))
* **pdf-codec:** name every remaining CCITT constant and label the Huffman run-length tables ([e509d7b](https://github.com/ExaDev/documents.js/commit/e509d7bdd750915867c7a391629f288626c2dfb8))
* **pdf-codec:** name FIPS 180-4 SHA-2 round constants and rotation amounts ([8092185](https://github.com/ExaDev/documents.js/commit/80921855afe89097b6166a9f42d8f705ba378c92))
* **pdf-codec:** name gdef-table.ts's header field offsets ([8424e43](https://github.com/ExaDev/documents.js/commit/8424e432411284c0adb14a139ebd69ec11f6b45a))
* **pdf-codec:** name hmtx-table.ts's field offset and record size ([826d937](https://github.com/ExaDev/documents.js/commit/826d9371c4f221dae73cc526a52f8d2e71f7b480))
* **pdf-codec:** name jbig2-text.ts's context-bits type-safety fallbacks ([3a78f78](https://github.com/ExaDev/documents.js/commit/3a78f78daacd99970cacfb679b29c6e685dae3dc))
* **pdf-codec:** name jbig2.ts's segment header and region flag fields ([b7f917f](https://github.com/ExaDev/documents.js/commit/b7f917feaca82c5717fd0b3e4548c12cffe1d903))
* **pdf-codec:** name JPEG 2000 Tier-1 entropy coder constants ([f3414d8](https://github.com/ExaDev/documents.js/commit/f3414d8d471601c8c11d175612a38fddfac8d344))
* **pdf-codec:** name jpeg-info.ts's marker codes and segment field offsets ([9c36b16](https://github.com/ExaDev/documents.js/commit/9c36b1636bb5f32d1ca16530ce7dd6a7314ec7ff))
* **pdf-codec:** name lexer.ts's delimiter, escape, and digit-range bytes ([e4ad885](https://github.com/ExaDev/documents.js/commit/e4ad885d1f65fa221cdd452e7ddc5956f7a68936))
* **pdf-codec:** name magic numbers in aes.ts ([a05f338](https://github.com/ExaDev/documents.js/commit/a05f3387973d65ddf31604a2a4d58374da79b544))
* **pdf-codec:** name magic numbers in afm-widths.ts ([9727713](https://github.com/ExaDev/documents.js/commit/97277134032c78b3551b9ad68f12c71730bf548e))
* **pdf-codec:** name magic numbers in annotations.ts and tounicode.ts ([dfc1f73](https://github.com/ExaDev/documents.js/commit/dfc1f738d13ae88e72481fac0361ced15ca7f1ef))
* **pdf-codec:** name magic numbers in builtin-encoding.ts ([75f7ba5](https://github.com/ExaDev/documents.js/commit/75f7ba5b9f7bde3b2d27fafadcbc3542243895c1))
* **pdf-codec:** name magic numbers in bytes/crc32.ts ([88cfab3](https://github.com/ExaDev/documents.js/commit/88cfab392ae9f9ad224d237dea88c52d8bdaedbd))
* **pdf-codec:** name magic numbers in cmap-table.ts ([f132aad](https://github.com/ExaDev/documents.js/commit/f132aaded2e0e55e564c1fb523b41fb591110b6e))
* **pdf-codec:** name magic numbers in crypto/rc4.ts ([744a30f](https://github.com/ExaDev/documents.js/commit/744a30fda547dd2a9bb2ec6df9d10776d029dcf4))
* **pdf-codec:** name magic numbers in encoding.ts ([a8a6f5e](https://github.com/ExaDev/documents.js/commit/a8a6f5e4954d52ad5fee6951489eb644daa88d21))
* **pdf-codec:** name magic numbers in font-face.ts ([c865421](https://github.com/ExaDev/documents.js/commit/c865421e059cfa86d1cc3b70f3965c77f8efbe43))
* **pdf-codec:** name magic numbers in font-read.ts ([94c50b3](https://github.com/ExaDev/documents.js/commit/94c50b342ae7b70f1fa4d96e9332b95ae97f647e))
* **pdf-codec:** name magic numbers in gsub-table.ts ([0299a98](https://github.com/ExaDev/documents.js/commit/0299a9889b78b8007b65110be4e22e3825f32e33))
* **pdf-codec:** name magic numbers in image/jp2-boxes.ts ([577f13d](https://github.com/ExaDev/documents.js/commit/577f13d1828e5e3eeb4bf8190953096a069d286f))
* **pdf-codec:** name magic numbers in images-read.ts ([f2dfb50](https://github.com/ExaDev/documents.js/commit/f2dfb50cdb4f722fba3964ac0fe15e0726b4beed))
* **pdf-codec:** name magic numbers in jbig2-arith.ts ([5747cf0](https://github.com/ExaDev/documents.js/commit/5747cf04b31b0cc928357907da8f0b083eb27fd2)), references [#1275](https://github.com/ExaDev/documents.js/issues/1275)
* **pdf-codec:** name magic numbers in jbig2-bitmap.ts ([a7eb725](https://github.com/ExaDev/documents.js/commit/a7eb725bcdbd29de32718d83db1c6c5bf065d2d8))
* **pdf-codec:** name magic numbers in jbig2-generic.ts ([f429cf3](https://github.com/ExaDev/documents.js/commit/f429cf3a139efdaa05fc1f9f5788e7072d50269e))
* **pdf-codec:** name magic numbers in math-font-write.ts and matrix.ts ([0a2532b](https://github.com/ExaDev/documents.js/commit/0a2532b7e59838ccc900355d0a0ffcbf3493c6ba))
* **pdf-codec:** name magic numbers in math-table.ts ([f3c799b](https://github.com/ExaDev/documents.js/commit/f3c799b553470864455fa19c8de6a68158ae9d58))
* **pdf-codec:** name magic numbers in md5.ts ([ebd8153](https://github.com/ExaDev/documents.js/commit/ebd81535e0f22277758e942482cfb8873cdb7517))
* **pdf-codec:** name magic numbers in navigation.ts ([b34c010](https://github.com/ExaDev/documents.js/commit/b34c0108bb0eccf75ea5b3ab79caae7e80338959))
* **pdf-codec:** name magic numbers in predictors.ts ([b9be6f1](https://github.com/ExaDev/documents.js/commit/b9be6f1c5ffcf06efb130f4d9c43e550c3585eb8))
* **pdf-codec:** name magic numbers in serialize.ts ([27794fb](https://github.com/ExaDev/documents.js/commit/27794fb3f278762be5d36dc17ce8973c898654e1))
* **pdf-codec:** name magic numbers in sfnt-subset.ts ([78da1b4](https://github.com/ExaDev/documents.js/commit/78da1b486601a73413a42a001cce08be6121fb37))
* **pdf-codec:** name magic numbers in sfnt.ts ([2783a65](https://github.com/ExaDev/documents.js/commit/2783a6570a43f6fa1d9086f3873bcf075161cada))
* **pdf-codec:** name math-font.ts's sfnt field offsets and glyph-space scale ([0b815fe](https://github.com/ExaDev/documents.js/commit/0b815fefdf2deaa2f2f41692322258dace22c7c5))
* **pdf-codec:** name page-rotation degrees, the content-stream join byte, and hex radix ([1900fec](https://github.com/ExaDev/documents.js/commit/1900fec7ebe96c5faadec8cb7dabcfa0200e286d))
* **pdf-codec:** name PDF content-stream operator operand indices ([355f0d8](https://github.com/ExaDev/documents.js/commit/355f0d8078cff384de35f391679d59801a86a9ae))
* **pdf-codec:** name PDF header signature bytes in codec.ts ([93a30a5](https://github.com/ExaDev/documents.js/commit/93a30a571ab244ec630bfdf18f2ccbf1d3a30c75))
* **pdf-codec:** name PNG's five filter types and the signed-byte scoring constants ([f74b8ae](https://github.com/ExaDev/documents.js/commit/f74b8ae04abdd5d09823cef49cd7cccb3602861f))
* **pdf-codec:** name SFNT/OpenType fixture-builder byte offsets ([6095e02](https://github.com/ExaDev/documents.js/commit/6095e020bbee636de91be2b5b566466294b2d705))
* **pdf-codec:** name test-support/pdf.ts's fixture object numbers and byte constants ([f86c901](https://github.com/ExaDev/documents.js/commit/f86c901f9f3ede6d81ec449412ed156fbde415d1))
* **pdf-codec:** name text-group.ts's baseline and word-gap fraction denominators ([0311f56](https://github.com/ExaDev/documents.js/commit/0311f566ecf2640efefa20cea9ec4ac7a7946e43))
* **pdf-codec:** name the 5-3 filter's rounding divisor in jpeg2000-dwt ([88990b2](https://github.com/ExaDev/documents.js/commit/88990b2e837245f59cd438ef3dc4c22d09195201))
* **pdf-codec:** name the byte radix and bit-shift used by the CMap reader ([a9fa0de](https://github.com/ExaDev/documents.js/commit/a9fa0dea1872608bc0e00493b245205a2de295f1))
* **pdf-codec:** name the codestream decoder's spec constants in jpeg2000 ([3a1e35e](https://github.com/ExaDev/documents.js/commit/3a1e35e883c10b428fe7d78e1c6f1e6c4f049d93))
* **pdf-codec:** name the composite-glyph and header field offsets in glyf ([697032b](https://github.com/ExaDev/documents.js/commit/697032b4241b314ab0a36092042bdff5354466af))
* **pdf-codec:** name the delimiter bytes and radices in xref ([ae678d2](https://github.com/ExaDev/documents.js/commit/ae678d216e623e30e35b49db4c0bd56591b7282c))
* **pdf-codec:** name the inflate output ceiling in flate.ts ([34b41f9](https://github.com/ExaDev/documents.js/commit/34b41f9376a7a240c9085c50b794cc3bb2e521f5))
* **pdf-codec:** name the PNG signature, chunk layout, IHDR, and colour-type constants ([6990d33](https://github.com/ExaDev/documents.js/commit/6990d333c0b0a589e1711357d4031b494ecfa7e9))
* **pdf-codec:** name the rasteriser's geometry and layout constants in raster ([5938cc9](https://github.com/ExaDev/documents.js/commit/5938cc9e3c7b6cc2a22c6e5bfa0f8f7107007848))
* **pdf-codec:** name the sfnt table field offsets in font-tables ([9d54fbe](https://github.com/ExaDev/documents.js/commit/9d54fbe882aeb0ac2f05c5cb945c1115849f6a45))
* **pdf-codec:** name the shared range-record and ClassDef field offsets ([87992b1](https://github.com/ExaDev/documents.js/commit/87992b160deec844d70916bbebca0fe771df0417))
* **pdf-codec:** name the six ASCII whitespace byte values ([4348d5d](https://github.com/ExaDev/documents.js/commit/4348d5d968b6e12b7bbb7d5fd7477c7747b4c100))
* **pdf-codec:** name the stuffed-bit reader's constants in jpeg2000-tagtree ([f0d9317](https://github.com/ExaDev/documents.js/commit/f0d9317c2b20dfcfae85f105cdb87055fb730b53))
* **pdf-codec:** name the subband count and Table B.4 coding-pass prefix code ([2888fda](https://github.com/ExaDev/documents.js/commit/2888fdaaa51a8c8211b6933bcef255b7027bf7df))
* **pdf-codec:** name the Tz percentage conversion factor in content-write ([b8848a3](https://github.com/ExaDev/documents.js/commit/b8848a3b9851192aa74643bf27026927d6ac3da7))
* **pdf-codec:** name the UTF-16BE BOM bytes and shift width in pdf-text.ts ([b956ea5](https://github.com/ExaDev/documents.js/commit/b956ea5ec28cdcb4a822c1b7887ccdc04867dea3))
* **pdf-codec:** name the xref offset field width in write-pdf-fixture ([b69fd1d](https://github.com/ExaDev/documents.js/commit/b69fd1d4d93d6b787bc435d057eaf414d6c26d7a))
* **pdf-codec:** name Type 2 charstring interpreter constants ([ec23a2b](https://github.com/ExaDev/documents.js/commit/ec23a2b2991f44d836f25f6164e88fbc33713611))
* **pdf-codec:** name write.ts's byte-packing and xref record constants ([3d76cd1](https://github.com/ExaDev/documents.js/commit/3d76cd13a6f86e40892ca7b169cfb65b17a358cb))

## [5.2.27](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.26...pdf-codec%405.2.27) (2026-09-25)

### Code Refactoring

* **pdf-codec:** enable prefer-readonly params and stop mutating them ([818e57f](https://github.com/ExaDev/documents.js/commit/818e57f22ce05399f1f0a8dfd1cdca1aee896675))

## [5.2.26](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.25...pdf-codec%405.2.26) (2026-09-24)

### Code Refactoring

* **pdf-codec:** empty the eslint-config rule debt list ([590305b](https://github.com/ExaDev/documents.js/commit/590305b4b026cdea3462bd5ba94a8a19bb586eb8))


### Dependencies

- Updated document-schema.js to 7.15.3

## [5.2.25](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.24...pdf-codec%405.2.25) (2026-09-24)


### Dependencies

- Updated document-schema.js to 7.15.2

## [5.2.24](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.23...pdf-codec%405.2.24) (2026-09-24)


### Dependencies

- Updated byte-codec to 2.0.1

## [5.2.23](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.22...pdf-codec%405.2.23) (2026-09-24)


### Dependencies

- Updated document-schema.js to 7.15.1

## [5.2.22](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.21...pdf-codec%405.2.22) (2026-09-24)

### Code Refactoring

* **pdf-codec:** drop dead stores and implied checks from the tier-1 decoder ([66e24af](https://github.com/ExaDev/documents.js/commit/66e24af0e0c6091a8fe65ed1b7e8e628d3dbf880))
* **pdf-codec:** remove encrypt.ts branches no test could ever observe ([53a052b](https://github.com/ExaDev/documents.js/commit/53a052bfdc67296f73d3864c8423808f45698167))

### Tests

* **pdf-codec:** cover encrypt.ts's dispatch, key lengths and AES padding ([9f5a903](https://github.com/ExaDev/documents.js/commit/9f5a9035321af4082fdf4f4f11a70f679f37c339))
* **pdf-codec:** drive the tier-1 decoder from a hand-written Annex D encoder ([c99402a](https://github.com/ExaDev/documents.js/commit/c99402ae379c66ebe6f9089f29108d2ee7c38fc1))
* **pdf-codec:** scatter the tier-1 round-trip grids twice as wide ([6f736ad](https://github.com/ExaDev/documents.js/commit/6f736ad5b248d1aa165a57a88b84909520345ebb))

## [5.2.21](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.20...pdf-codec%405.2.21) (2026-09-24)


### Dependencies

- Updated byte-codec to 2.0.0

## [5.2.20](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.19...pdf-codec%405.2.20) (2026-09-24)

### Tests

* **pdf-codec:** close glyf.ts's mutation gap from 92 to 96 ([9c1f808](https://github.com/ExaDev/documents.js/commit/9c1f808d62cad48d4ce98ce6135ff803370fd9f9))

## [5.2.19](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.18...pdf-codec%405.2.19) (2026-09-24)

### Tests

* **pdf-codec:** close image/png-decode.ts's mutation gap from 65 to 96 ([5be60e3](https://github.com/ExaDev/documents.js/commit/5be60e3229acecd85d9a1dabcb771130485fd04e))

## [5.2.18](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.17...pdf-codec%405.2.18) (2026-09-24)

### Tests

* **pdf-codec:** close builtin-encoding.ts's mutation gap from 67 to 96 ([6cd9783](https://github.com/ExaDev/documents.js/commit/6cd978300cf5ce7616c3e006546c28e93a21fdaa))
* **pdf-codec:** close xref.ts's mutation gap from 65 to 92 ([da18e23](https://github.com/ExaDev/documents.js/commit/da18e236e45aa48e69b1a5202edbc36d60042731)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

## [5.2.17](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.16...pdf-codec%405.2.17) (2026-09-24)

### Code Refactoring

* **pdf-codec:** let the real-nibble chain's final branch be an else ([8252fe7](https://github.com/ExaDev/documents.js/commit/8252fe76775e2a50fb0a3994873d98f5553b83fd)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

### Tests

* **pdf-codec:** close cff.ts's mutation gap from 63 to 98 ([7e324b8](https://github.com/ExaDev/documents.js/commit/7e324b887386d739861a87c1b034908210ab89c2)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

## [5.2.16](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.15...pdf-codec%405.2.16) (2026-09-24)

### Tests

* **pdf-codec:** close write.ts's mutation gap from 85.8 to 98.3 ([a6969e9](https://github.com/ExaDev/documents.js/commit/a6969e9ed5c7d916968dcb62c4b9b6593e973518))

## [5.2.15](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.14...pdf-codec%405.2.15) (2026-09-24)

### Code Refactoring

* **pdf-codec:** drop cff-bounds guards that duplicate what their callees already check ([986f17a](https://github.com/ExaDev/documents.js/commit/986f17aa827cc68be37549213957a9c8ed9a4e4b)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

### Tests

* **pdf-codec:** close cff-bounds.ts's mutation gap from 83 to 93 ([cd1f5dc](https://github.com/ExaDev/documents.js/commit/cd1f5dc2bef90ad512f79f4f434995af9f6516e2)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

## [5.2.14](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.13...pdf-codec%405.2.14) (2026-09-23)

### Code Refactoring

* **pdf-codec:** remove equivalent-mutant shapes from the tier-2 packet decoder ([85865d8](https://github.com/ExaDev/documents.js/commit/85865d89e40b3ec9eff32827827757881f81deb9)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

### Tests

* **pdf-codec:** close jpeg2000-t2.ts's mutation gap from 70 to 100 ([76e608f](https://github.com/ExaDev/documents.js/commit/76e608f42a8cf819118db9e161a4ab187b5882c8)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

## [5.2.13](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.12...pdf-codec%405.2.13) (2026-09-23)

### Tests

* **pdf-codec:** cover read.ts's header search, residue and keyword-parsing gaps ([a821fb6](https://github.com/ExaDev/documents.js/commit/a821fb6178a06bb4fddac41716bba8178306550e)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

## [5.2.12](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.11...pdf-codec%405.2.12) (2026-09-23)

### Tests

* **pdf-codec:** cover images-read.ts's colour-space, sample-unpacking and boundary gaps ([88efab1](https://github.com/ExaDev/documents.js/commit/88efab1c928203f184876cf74ea705a35546eeaa)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

## [5.2.11](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.10...pdf-codec%405.2.11) (2026-09-23)

### Tests

* **pdf-codec:** cover gsub-table.ts's malformed-table and glyph-skip gaps ([ca933b6](https://github.com/ExaDev/documents.js/commit/ca933b6bd78bec12c4a763404512a991e0a4bae5)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

## [5.2.10](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.9...pdf-codec%405.2.10) (2026-09-23)


### Dependencies

- Updated byte-codec to 1.10.1

## [5.2.9](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.8...pdf-codec%405.2.9) (2026-09-23)

### Tests

* **pdf-codec:** cover interpret.ts's colour, marked-content and shape-boundary gaps ([30d5997](https://github.com/ExaDev/documents.js/commit/30d599794221fb7be6ff0d5d66fede088bde7968)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306)

## [5.2.8](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.7...pdf-codec%405.2.8) (2026-09-23)


### Dependencies

- Updated byte-codec to 1.10.0

## [5.2.7](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.6...pdf-codec%405.2.7) (2026-09-23)


### Dependencies

- Updated byte-codec to 1.9.0

## [5.2.6](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.5...pdf-codec%405.2.6) (2026-09-22)


### Dependencies

- Updated document-schema.js to 7.15.0

## [5.2.5](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.4...pdf-codec%405.2.5) (2026-09-22)

### Bug Fixes

* **workspace:** replace the spaced double-hyphen dash substitute with a real em-dash workspace-wide ([c42a9c7](https://github.com/ExaDev/documents.js/commit/c42a9c7e0bc7cd87456ca72204a5ac423a7ca341))


### Dependencies

- Updated byte-codec to 1.8.1
- Updated document-schema.js to 7.14.1

## [5.2.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.3...pdf-codec%405.2.4) (2026-09-21)


### Dependencies

- Updated byte-codec to 1.8.0
- Updated document-schema.js to 7.14.0

## [5.2.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.2...pdf-codec%405.2.3) (2026-09-21)


### Dependencies

- Updated document-schema.js to 7.13.0

## [5.2.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.1...pdf-codec%405.2.2) (2026-09-21)


### Dependencies

- Updated byte-codec to 1.7.0

## [5.2.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.2.0...pdf-codec%405.2.1) (2026-09-21)


### Dependencies

- Updated document-schema.js to 7.12.0

## [5.2.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.1.0...pdf-codec%405.2.0) (2026-09-20)

### Features

* **pdf-codec:** read vertical writing mode from a composite font's CMap ([1b6fd6b](https://github.com/ExaDev/documents.js/commit/1b6fd6be2db00b2fd035f0bccb48216e8790a603))

### Tests

* **pdf-codec:** check a vertical glyph's vector against an absolute position ([71ca7ee](https://github.com/ExaDev/documents.js/commit/71ca7eefc64b97ed97a2041c5b5fe5e9c7eff677))
* **pdf-codec:** measure a vertical run's advance rather than only its sign ([09d6684](https://github.com/ExaDev/documents.js/commit/09d66846ad1b19a9236d1034a5e17ca751de77b2))
* **pdf-codec:** pin a vertical glyph's own position vector and TJ axis ([9b03579](https://github.com/ExaDev/documents.js/commit/9b0357999678bfeb009d7653cdeca95f87f2f1c2))
* **pdf-codec:** pin a vertical glyph's position vector along both axes ([33d21bb](https://github.com/ExaDev/documents.js/commit/33d21bb0370275eb16afb392ae32402e16da4740))
* **pdf-codec:** pin the vertical metric parse and the CID-glyph identity ([3c14731](https://github.com/ExaDev/documents.js/commit/3c1473106dd0328b8469ee7d849e7e4d3aa3df2f))
* **pdf-codec:** tell a vertical column from a line that merely runs downward ([c5ec33b](https://github.com/ExaDev/documents.js/commit/c5ec33be2c061b66133c34b70294e1137ce670dc))

## [5.1.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.0.1...pdf-codec%405.1.0) (2026-09-20)

### Features

* **pdf-codec:** group positioned text runs into lines and words ([d991845](https://github.com/ExaDev/documents.js/commit/d9918458c9aefeaf660c35fc306fb92dd861ec3d))

### Bug Fixes

* **documents.js:** take PDF baseline tolerance and word gaps from pdf-codec ([32ec324](https://github.com/ExaDev/documents.js/commit/32ec3246f7c1c9cc6d335507b77382f14e9bbbcd))

### Code Refactoring

* **pdf-codec:** derive line clustering from runsShareBaseline itself ([41fa96e](https://github.com/ExaDev/documents.js/commit/41fa96e696780e4fce25f9e2580d7dc40f0107ff))
* **pdf-codec:** drop the unreachable branches in text-run grouping ([0101116](https://github.com/ExaDev/documents.js/commit/0101116c3179dfbb5cee1647f57f027d2588d323))

### Documentation

* **pdf-codec:** document how text runs group into lines and words ([88c56aa](https://github.com/ExaDev/documents.js/commit/88c56aac8488fde1702b5cf571a6d94dd4d31cc0))

### Tests

* **pdf-codec:** group text runs recovered from a real written PDF ([e9b2257](https://github.com/ExaDev/documents.js/commit/e9b22570a12ae795e60fb932c44c7d4cfc78a594))
* **pdf-codec:** pin the baseline tolerance override and the anchor choice ([c10197c](https://github.com/ExaDev/documents.js/commit/c10197cfdf9cd718681857cb56a873dbb52b7fba))

## [5.0.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%405.0.0...pdf-codec%405.0.1) (2026-09-20)

### Documentation

* make a hand-typed scoped mutation run find its package's Stryker config ([ed3297b](https://github.com/ExaDev/documents.js/commit/ed3297b6aa71b2d94913519e6960537ca5ac0f61))


### Dependencies

- Updated byte-codec to 1.6.3
- Updated document-schema.js to 7.11.5

## [5.0.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.17...pdf-codec%405.0.0) (2026-09-20)

### ⚠ BREAKING CHANGES

* **pdf-codec:** The pdf-codec/util/base64 deep import is removed.
  bytesToBase64 and base64ToBytes come from byte-codec now, and are
  still on this package's own barrel as well. The removal already
  shipped, unmarked, in 4.8.15.

### Documentation

* **pdf-codec:** state that base64 moved out of src/util ([22f352b](https://github.com/ExaDev/documents.js/commit/22f352b0e56ca07b5d3c63692fa3b8b894c2258d))


### Dependencies

- Updated byte-codec to 1.6.2

## [4.8.17](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.16...pdf-codec%404.8.17) (2026-09-20)

### Documentation

* **pdf-codec:** stop describing a base64 copy src/util/ no longer holds ([7ed643f](https://github.com/ExaDev/documents.js/commit/7ed643fb2bac56ac02ce86b380c3ffd12cfc63ce))

## [4.8.16](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.15...pdf-codec%404.8.16) (2026-09-20)

### Documentation

* **pdf-codec:** state the mutation threshold's method, not its measurement ([0e41539](https://github.com/ExaDev/documents.js/commit/0e41539cb528e69ff81ae1310042570bcc054224)), references [#1306](https://github.com/ExaDev/documents.js/issues/1306) [#1294](https://github.com/ExaDev/documents.js/issues/1294)


### Dependencies

- Updated byte-codec to 1.6.1

## [4.8.15](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.14...pdf-codec%404.8.15) (2026-09-20)

### Code Refactoring

* **pdf-codec:** encode and decode base64 through byte-codec ([03c9353](https://github.com/ExaDev/documents.js/commit/03c935326d354775c33f6d1365792dd0e842e602))

## [4.8.14](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.13...pdf-codec%404.8.14) (2026-09-20)


### Dependencies

- Updated document-schema.js to 7.11.4

## [4.8.13](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.12...pdf-codec%404.8.13) (2026-09-20)


### Dependencies

- Updated byte-codec to 1.6.0

## [4.8.12](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.11...pdf-codec%404.8.12) (2026-09-20)

### Bug Fixes

* **pdf-codec:** compute cffIndex's own offSize instead of hardcoding it to 1 ([6c9cd30](https://github.com/ExaDev/documents.js/commit/6c9cd309ac5216982ad81c492cb9c18649343037))
* **pdf-codec:** drop requiredRepeatCount's redundant empty-extenders guard ([04137e4](https://github.com/ExaDev/documents.js/commit/04137e4ad8a60deb8f48682cc00e60d21acc8020))
* **pdf-codec:** drop xmp's unreachable absent-capturing-group fallback ([2a28075](https://github.com/ExaDev/documents.js/commit/2a2807548342cbfb22c70eac0cf8f740d4a2ad77))
* **pdf-codec:** scope annotation subtype sets to readPageAnnotations and cover every branch ([fedcf29](https://github.com/ExaDev/documents.js/commit/fedcf29e6052d7a1b170f326ff9ebd8f1c9c8082))
* **pdf-codec:** scope font-style's subset-tag pattern and suffix list to their one caller ([d507b26](https://github.com/ExaDev/documents.js/commit/d507b2698bc4d2893cf7a23bce5e95eee5b7d639))
* **pdf-codec:** stop buildGsubTable racing a markFilteringSet write against its own subtable write ([84e7b66](https://github.com/ExaDev/documents.js/commit/84e7b66a25982e5772f94c64651ab00c2a50e694))

### Code Refactoring

* **pdf-codec:** build jp2-boxes' colour-space lookup inside the function that reads it ([bba666a](https://github.com/ExaDev/documents.js/commit/bba666abf405252e2347c8616ff0d6c1539c54fb))
* **pdf-codec:** build the 9-7 lifting constants inside inverse97Filter ([55a4a6a](https://github.com/ExaDev/documents.js/commit/55a4a6a57c7a84ed4719f4b3394dbf2029845449))
* **pdf-codec:** build the progression-order table inside readCodingDefaults ([90445eb](https://github.com/ExaDev/documents.js/commit/90445eb0675703c44e100edadf2595f9ffa38ee6))
* **pdf-codec:** drop inverseDwt53Level/97Level's own non-positive-dimension guard ([fee5ad4](https://github.com/ExaDev/documents.js/commit/fee5ad41c394b95fdb9f440cd5b4f26ef6eab0e5))
* **pdf-codec:** drop jp2-boxes guards that duplicate a later bounds check ([0c6ccc2](https://github.com/ExaDev/documents.js/commit/0c6ccc2e39f2a482797c52693e1b10df97f39dac))
* **pdf-codec:** drop mirrorIndex's redundant absolute-position round-trip ([dec2d9c](https://github.com/ExaDev/documents.js/commit/dec2d9c2ed02d2179f18ef5007dfdbfdd830718b))
* **pdf-codec:** drop trimTrailingEoc's own redundant length guard ([d8f0d03](https://github.com/ExaDev/documents.js/commit/d8f0d03c7bd96fec6e9b35d9157059752a5eab83))
* **pdf-codec:** drop widthForWidthsArray's dead zero-width branch ([02b794b](https://github.com/ExaDev/documents.js/commit/02b794b10bddf7f4d84fc6d365dfb9e84e8ec2ee))
* **pdf-codec:** expose interleave, mirrorIndex and synthesiseLine for testing ([1beb026](https://github.com/ExaDev/documents.js/commit/1beb026f2c2c09948f5b6dd80b4f087336af5169))
* **pdf-codec:** expose MarkerCursor and drop a redundant code-block-size check ([e473019](https://github.com/ExaDev/documents.js/commit/e47301954988a8f583edc4de930272ba2097a26e))
* **pdf-codec:** extract inverseDwt53Level/97Level's row loop into a testable primitive ([362b989](https://github.com/ExaDev/documents.js/commit/362b98915a29d9adf037aca9a34a7f5fe29e9331))

### Documentation

* **pdf-codec:** describe the unit timeout's real cost multiplier, not the old cipher cost ([dc931fe](https://github.com/ExaDev/documents.js/commit/dc931fe8f9ec91b4f7ae4dd71ef71d07daa998cb))

### Tests

* **pdf-codec:** add direct byte-level coverage for the MATH table parser ([1b1854e](https://github.com/ExaDev/documents.js/commit/1b1854efec145f1ea813b7973b4030d60a710be4))
* **pdf-codec:** add direct coverage for decodePdfString and parsePdfDate ([b53bb47](https://github.com/ExaDev/documents.js/commit/b53bb47c9bb2e133a7e38b2ffdf714f83d682113))
* **pdf-codec:** assert Jpeg2000ParseError/UnsupportedError carry their own name ([c427def](https://github.com/ExaDev/documents.js/commit/c427def7f0cde591c31c1f26b0dc8a5e54dadcdf))
* **pdf-codec:** assert randomBytes actually fills its buffer from the CSPRNG ([428c5bc](https://github.com/ExaDev/documents.js/commit/428c5bcd2a42017872b9efa70c174f5b258388e7))
* **pdf-codec:** cover a checkbox's own /V export-value derivation ([aa67372](https://github.com/ExaDev/documents.js/commit/aa673721b36f39a1aed7c58567f5a9560503e1d8))
* **pdf-codec:** cover CFF charset/encoding formats 1/2 and Type 1's PFB form ([b32c3cc](https://github.com/ExaDev/documents.js/commit/b32c3cccb789c6d679cf21bb6076e828e26ee239))
* **pdf-codec:** cover cffIndex's offSize boundaries and the two sfnt/CFF-table guards ([b3eadea](https://github.com/ExaDev/documents.js/commit/b3eadea2d6d79e19e41bea43c494e46fd2b19a5a))
* **pdf-codec:** cover decodeJpeg2000CodeBlock's unsupported code-block style rejection ([e1863f5](https://github.com/ExaDev/documents.js/commit/e1863f59bcee86d73bca078f518d59bfa30b1a2a))
* **pdf-codec:** cover endchar's own bare-width and width-plus-seac arities ([ad0dd02](https://github.com/ExaDev/documents.js/commit/ad0dd02ab6befc8b5798edd218342ffcdb6fce1d))
* **pdf-codec:** cover every internal-link destination view type ([51ba7b6](https://github.com/ExaDev/documents.js/commit/51ba7b69b8e44e10f827cde146d045740015c8dc))
* **pdf-codec:** cover every SEMANTIC_SUBTYPES entry in readPageAnnotations ([f35cdfc](https://github.com/ExaDev/documents.js/commit/f35cdfc97f1b4e4303b96b5d874e1917655fe01e))
* **pdf-codec:** cover every ToUnicode CMap error and boundary path ([f7d64d9](https://github.com/ExaDev/documents.js/commit/f7d64d951c45d7fb5a9557b94dca4d8f1d07a34d))
* **pdf-codec:** cover format 12 cmap subtables and the subtable-preference ranking ([449dc56](https://github.com/ExaDev/documents.js/commit/449dc5671884967355df80002b660d0c803268e5))
* **pdf-codec:** cover Info dict metadata, font flags, JPEG colour space, and embedded formulas ([a4b91f0](https://github.com/ExaDev/documents.js/commit/a4b91f0e580cd989fcc87ced8593a744462dce3e))
* **pdf-codec:** cover jpeg2000-codestream.ts's header-segment and cursor edge cases ([1e0406b](https://github.com/ExaDev/documents.js/commit/1e0406b2fd80c31671ac53b5eb06a9d80bea1d6c))
* **pdf-codec:** cover jpeg2000-codestream.ts's remaining header-segment boundaries ([d5ccf33](https://github.com/ExaDev/documents.js/commit/d5ccf3390cbbbf89ada788709b46152f3e75818b))
* **pdf-codec:** cover jpeg2000-dwt.ts's filter loop bounds and remaining edges ([1c22d88](https://github.com/ExaDev/documents.js/commit/1c22d8876a0056a2bbef81ed122cb4e4d0d46b07))
* **pdf-codec:** cover jpeg2000-dwt.ts's zero-size, boundary and index-arithmetic cases ([e972163](https://github.com/ExaDev/documents.js/commit/e9721630e4de2d73599c8fb52dbb70c66c443b1d))
* **pdf-codec:** cover loadMathFont's broken-parse guards ([d00b467](https://github.com/ExaDev/documents.js/commit/d00b467898974c758c9ee9b00beca272ab52be7f))
* **pdf-codec:** cover outline dict keys, attachment Desc, and AcroForm /FT and /Ff ([a182218](https://github.com/ExaDev/documents.js/commit/a182218907d22b15fbfdb89eee8b674cee3091d1))
* **pdf-codec:** cover parseFormat4's header and segment-count guards ([0185d5b](https://github.com/ExaDev/documents.js/commit/0185d5b72b97491f4622c0be4852988bfbcd2a15))
* **pdf-codec:** cover readOptionalContent's unresolved-OCG and layer-naming gaps ([ee58651](https://github.com/ExaDev/documents.js/commit/ee58651346d962de46bb4ba36d0b4548aa852f34))
* **pdf-codec:** cover remaining jpeg2000-codestream.ts header-segment cases ([3c9322e](https://github.com/ExaDev/documents.js/commit/3c9322ed1c3c3b755b4da0d114df4ab15af8cb69))
* **pdf-codec:** cover rmoveto/hmoveto/vmoveto width-shift and cubic-axis extrema ([f905dc7](https://github.com/ExaDev/documents.js/commit/f905dc79758fc487fbb1a16bc9f221e2afa6b5d8))
* **pdf-codec:** cover SCALED_COMPONENT_OFFSET applied to a component's own placement offset ([0befe4b](https://github.com/ExaDev/documents.js/commit/0befe4b4fce8d903d3cd6808b757665880aa2db0))
* **pdf-codec:** cover structure element dict keys and the /Lang attribute ([93e7126](https://github.com/ExaDev/documents.js/commit/93e7126be40b1d90107d97191f51f98f6295028b))
* **pdf-codec:** cover times() directly and pin inverse97Filter's F-12/F-13 boundaries ([b9520b4](https://github.com/ExaDev/documents.js/commit/b9520b4b7177b1c4e6f413b03c3c88e44c17b212))
* **pdf-codec:** draw after each interpreter-limit boundary to make success observable ([475affa](https://github.com/ExaDev/documents.js/commit/475affa4ca082c990eeaca61e0e99ad03f490083))
* **pdf-codec:** drive cff-bounds's interpreter through its untested operators ([84929f6](https://github.com/ExaDev/documents.js/commit/84929f6959ea946023853a37b4f94a26c5bad07f))
* **pdf-codec:** exercise widthOfCode's missing-AFM-width guard directly ([664110d](https://github.com/ExaDev/documents.js/commit/664110d0d0126419b89fb0b33d0c247b9b3c491a))
* **pdf-codec:** gate the package on its measured mutation score ([1ae1cd4](https://github.com/ExaDev/documents.js/commit/1ae1cd4aeeb50e618f82320d770403a517789999))
* **pdf-codec:** key the vendored-face cache by its own base64 constant ([e0954c7](https://github.com/ExaDev/documents.js/commit/e0954c71db1f5b7d26affb6dc0f9acdc1dfe9b03))
* **pdf-codec:** kill jp2-boxes.ts mutants left over from the JPEG 2000 decoder ([5477af1](https://github.com/ExaDev/documents.js/commit/5477af1439e781b365dc5159393e6f4d584219e1))
* **pdf-codec:** pin decodeUtf16BEString's odd-length trailing-byte boundary ([4ea6d07](https://github.com/ExaDev/documents.js/commit/4ea6d079fa9b94b140ffe2c444ae8dec7d01e425))
* **pdf-codec:** pin dict-key names, sort order, and empty-collection boundaries ([38e9e3a](https://github.com/ExaDev/documents.js/commit/38e9e3a961a98dbefecc01d0d8bb7fa6e0cff254))
* **pdf-codec:** pin flushWord's no-op guard for a whitespace-only run ([dd467dd](https://github.com/ExaDev/documents.js/commit/dd467ddb0913cd4160122958b1c34690d4c5625d))
* **pdf-codec:** pin passthrough image headers and destination-lookup-by-name ([5be8f05](https://github.com/ExaDev/documents.js/commit/5be8f058a0b96e2f843e0014ab8747229beadfd6))
* **pdf-codec:** pin readChunks' exact end-of-file chunk-header boundary ([14f9864](https://github.com/ExaDev/documents.js/commit/14f9864e0cc797bb0cd93a56e02c869b68e264b7))
* **pdf-codec:** pin subrBias's switch from the small to the medium bias ([2bfe027](https://github.com/ExaDev/documents.js/commit/2bfe027c5f4cb5cc68974bb555e144861d168276))
* **pdf-codec:** pin SUBSET_TAG_PATTERN's anchor and exact letter count ([a5ae2c7](https://github.com/ExaDev/documents.js/commit/a5ae2c7033071c3bedc173b7a88af37b773161c5))
* **pdf-codec:** pin widthOfCode's short-circuit for a monospace face ([7d86c8e](https://github.com/ExaDev/documents.js/commit/7d86c8eafcbcdbbefdb6de9d9da73a07e3544f1a))
* **pdf-codec:** update mirrorIndex/synthesiseLine tests for the offset-from-i0 signature ([5487580](https://github.com/ExaDev/documents.js/commit/54875805207a98279c45a6c4d7cd350fd6b92ff0))
* **pdf-codec:** verify assemblePdf's own byte structure directly ([e667048](https://github.com/ExaDev/documents.js/commit/e66704884caea536ba9f6847e8f3fb8d041be0a6))

## [4.8.11](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.10...pdf-codec%404.8.11) (2026-09-20)

### Bug Fixes

* **pdf-codec:** cover formatNumber's epsilon guard and escapeName's boundaries ([ecacab1](https://github.com/ExaDev/documents.js/commit/ecacab1a2eb0e9efeee438a429d6434162bf8411))
* **pdf-codec:** remove probeCff's redundant empty-Name-INDEX check ([3f860f8](https://github.com/ExaDev/documents.js/commit/3f860f87f65706b84ece100ee741ca9aef351ba4))

### Code Refactoring

* **pdf-codec:** build jpeg2000FixtureSamples' planes by length-mapping ([f81e995](https://github.com/ExaDev/documents.js/commit/f81e995d9a8363b7f621ce6253a719f587f69f54))
* **pdf-codec:** build rc4's initial state array by index-mapping ([b56640e](https://github.com/ExaDev/documents.js/commit/b56640ec6684a31f72e3583eec053626bde8e863))
* **pdf-codec:** build utf16BeWithBom's bytes by appending, not by computed offset ([52dd361](https://github.com/ExaDev/documents.js/commit/52dd3618786073c49a93653208a5db5ec07137f3))
* **pdf-codec:** compare parities directly in the checker8 fixture ([0f71a60](https://github.com/ExaDev/documents.js/commit/0f71a608569bc03575ce468ab37e62508f5ef941))
* **pdf-codec:** dedupe pdf.ts fixture builder's boilerplate literals ([131767a](https://github.com/ExaDev/documents.js/commit/131767a71f72d3158f579350d0c1f253930a4ae4))
* **pdf-codec:** drive rc4's keystream loop from data.forEach ([4861fe9](https://github.com/ExaDev/documents.js/commit/4861fe9191db63c74f331975bc5372e96a370554))
* **pdf-codec:** drop dead outline-face fields and a redundant length guard ([c05510f](https://github.com/ExaDev/documents.js/commit/c05510fd022410611afeff29c4b1e14d85a622a1))
* **pdf-codec:** drop padBigEndian's unreachable early-exit guard ([a9f2db4](https://github.com/ExaDev/documents.js/commit/a9f2db4513089e9281bb8a154e5225994122e39c))
* **pdf-codec:** eliminate sha256's round-expansion length equivalent mutant ([a357123](https://github.com/ExaDev/documents.js/commit/a357123562caa8aa534b992113eea5a564f27c3e))
* **pdf-codec:** eliminate two more redundant bounds guards ([18157e3](https://github.com/ExaDev/documents.js/commit/18157e36a6016684a50dde7bad862888110c01b3))
* **pdf-codec:** extract drawGlyphOutline for direct coverage of its own empty-subpaths branch ([7dbeecc](https://github.com/ExaDev/documents.js/commit/7dbeecc1e41015a56e9b59a99bf99214e06074f2))
* **pdf-codec:** narrow applyEncryptMethod off the unused identity method ([f3dab75](https://github.com/ExaDev/documents.js/commit/f3dab75a8bd39635aa14713b00cce7c2886ae803))
* **pdf-codec:** remove drawTextRun's dead glyphAdvance fallback ([3befa86](https://github.com/ExaDev/documents.js/commit/3befa86523c62b43d27c67b55eb42eed0051b765))
* **pdf-codec:** remove drawTextRun's redundant empty-contours check ([05cdcc1](https://github.com/ExaDev/documents.js/commit/05cdcc1c0386c63886befa389e82c7e137fef75b))
* **pdf-codec:** remove escapeName's dead whole-name safety check ([163cd0b](https://github.com/ExaDev/documents.js/commit/163cd0b727de489e8cae2fd3662688b85c2430a3))
* **pdf-codec:** remove formatNumber's unreachable -0 normalisation ([8e26233](https://github.com/ExaDev/documents.js/commit/8e2623323cbc70762e5d3fa122650704f0f4e511))
* **pdf-codec:** remove glyphOutlineSubpaths' redundant segment-count guard ([a1518e1](https://github.com/ExaDev/documents.js/commit/a1518e1a2b342737774afa846cbafb9d8ef89d32))
* **pdf-codec:** remove sfnt fixture builder's equivalent-mutant surface ([1e2af23](https://github.com/ExaDev/documents.js/commit/1e2af2326ffcccda98f1ce6d3860282cf00ddb92))
* **pdf-codec:** remove sha256's fixed-size-array equivalent mutants ([99f5e41](https://github.com/ExaDev/documents.js/commit/99f5e41147ed16823286754c93f714da177b7660))
* **pdf-codec:** remove the unreachable duplicate-name check in the /Dests dictionary loop ([95813be](https://github.com/ExaDev/documents.js/commit/95813be7726c5d7df4c3b507d4de370592227f34))
* **pdf-codec:** stop computing an unread MediaBox width/height for the rotation matrix ([4727b77](https://github.com/ExaDev/documents.js/commit/4727b77785b0067e42da798c9e7adc261cf121ce))
* **pdf-codec:** stop writing object 0's xref-stream row as a literal ([bdc55a2](https://github.com/ExaDev/documents.js/commit/bdc55a2fd43509e757c81e1b85f256a39185cc71))

### Tests

* **pdf-codec:** add a dedicated suite for parseHmtx ([cf12f67](https://github.com/ExaDev/documents.js/commit/cf12f671345447250c8d107f7809f3f2e84150cb))
* **pdf-codec:** add a dedicated suite for readXmpMetadata ([f7ea7aa](https://github.com/ExaDev/documents.js/commit/f7ea7aa28141e513aeaa8f516dfe63e8ce89becc))
* **pdf-codec:** add a direct test file for jbig2-generic.ts ([50abfe4](https://github.com/ExaDev/documents.js/commit/50abfe4d2b230fb32a33742eec2693e95d9bf54f))
* **pdf-codec:** align the too-small-headerSize fixture's own byte offsets ([a2f5d5d](https://github.com/ExaDev/documents.js/commit/a2f5d5db4107c23d8cfb16b0f714919bc249ed27))
* **pdf-codec:** assert every MATH constant field metricsAt exposes ([4cec514](https://github.com/ExaDev/documents.js/commit/4cec514c8c63f674f95cac01d6ea1fe05d806606))
* **pdf-codec:** assert the raw XMP residue matches byte-for-byte ([e72a6fb](https://github.com/ExaDev/documents.js/commit/e72a6fb45e433ae04c0c078857b014177f9de063))
* **pdf-codec:** assert throwIfAborted's DOMException name and message ([93b386b](https://github.com/ExaDev/documents.js/commit/93b386b7accf181bab306868150b2203c18df1c2))
* **pdf-codec:** close pdf.ts fixture-consumer gaps around vacuous negatives ([374ca5c](https://github.com/ExaDev/documents.js/commit/374ca5c385c04eb54f984e75519d5e0a02a79231))
* **pdf-codec:** close renderPdfPage's own boundary and geometry gaps ([be7b83a](https://github.com/ExaDev/documents.js/commit/be7b83a59ba08f94e72e1fca7a1640a555d84ba3))
* **pdf-codec:** close sfnt.ts's remaining coverage and equivalent-mutant gaps ([f3737a4](https://github.com/ExaDev/documents.js/commit/f3737a4250d33ca5062a94f8c229ce0260bad518))
* **pdf-codec:** cover buildSimpleFont/buildCompositeFont's BaseFont fallback ([d7d7b06](https://github.com/ExaDev/documents.js/commit/d7d7b06398cb8383f1909cdac2b5d554bbff4c54))
* **pdf-codec:** cover CIDToGIDMap's own trailing-unpaired-byte bound ([027701f](https://github.com/ExaDev/documents.js/commit/027701f4c42da41483f1c30f3d2f55243827d670))
* **pdf-codec:** cover computeFlags' FLAG_ITALIC bit ([f364845](https://github.com/ExaDev/documents.js/commit/f364845a70ba90b541e7f6c8294059b54e07bf89))
* **pdf-codec:** cover deflate's level option and inflate's size guard ([afde8d2](https://github.com/ExaDev/documents.js/commit/afde8d2ecbdf44fdbd65bc474775752d16283fef))
* **pdf-codec:** cover embedded-font-write's serif flag, subset tag arithmetic, and dict keys ([f6016cd](https://github.com/ExaDev/documents.js/commit/f6016cd0e2ec9c9d79f4d36649d846c27fc9be74))
* **pdf-codec:** cover encodeCcittFax's degenerate-geometry guard ([954ac33](https://github.com/ExaDev/documents.js/commit/954ac336c261ade25261f2844da5a32dab7ca0ee))
* **pdf-codec:** cover flattenCubic's max-distance and exact-tolerance boundaries ([3d35bde](https://github.com/ExaDev/documents.js/commit/3d35bdeb1f6c7f06ff1e047b4c6b21e95d69721e))
* **pdf-codec:** cover math-font-write's descriptor scaling, W array, and ToUnicode filtering ([0931722](https://github.com/ExaDev/documents.js/commit/093172247f7d9674b50fdfd041d2b9e0d33c1af5))
* **pdf-codec:** cover parseDestination's view types and the outline cycle guard ([e4bf177](https://github.com/ExaDev/documents.js/commit/e4bf17763f91311699125e61b296c0a379192250))
* **pdf-codec:** cover renderPdfPage's Type0/CIDFontType2 font-refusal branches ([f015bb6](https://github.com/ExaDev/documents.js/commit/f015bb668dd4ce8019769f75843bf127c068d7a5))
* **pdf-codec:** cover the empty-glyph skip, unstated descendant subtype, and header search window ([4c55431](https://github.com/ExaDev/documents.js/commit/4c55431b671f96150be0523d2945d85722af09f9))
* **pdf-codec:** cover the stroke branch of drawRect, drawEllipse, and drawPath ([9e8e1c8](https://github.com/ExaDev/documents.js/commit/9e8e1c8c3900ec759d104f013e3f91d7c3dd6637))
* **pdf-codec:** cover writeDoublePath's fill rule and zero-bisector case ([54744ec](https://github.com/ExaDev/documents.js/commit/54744ec6eeab5587cc27b794808b9ebd00a62a77))
* **pdf-codec:** cover writeFormulaContentStream's glyph-run, rule, and stroke items ([a0652a8](https://github.com/ExaDev/documents.js/commit/a0652a837ff378809951bb110b1a7db4db75275c))
* **pdf-codec:** distinguish isTrueTypeCollection's own two guards ([00602f4](https://github.com/ExaDev/documents.js/commit/00602f4cc569ef4c9cc14f5c40d6bff42503d6fe))
* **pdf-codec:** drive cff-bounds.ts's charstring interpreter with hand-built programs ([599b864](https://github.com/ExaDev/documents.js/commit/599b86459f4dac526af73d1ec186b3088313177d))
* **pdf-codec:** drive glyf-contours.ts's simple-glyph decoding with a fake GlyfTable ([26b4405](https://github.com/ExaDev/documents.js/commit/26b4405ee47456cfe3e9f45334af4a2c104f033f))
* **pdf-codec:** pick characters that actually distinguish math-content-write's byte packing ([8f32f8b](https://github.com/ExaDev/documents.js/commit/8f32f8b624ca6b4f297e279c73513291694be4a0))
* **pdf-codec:** pin drawPath's own dotted-stroke width scaling ([7b0e37a](https://github.com/ExaDev/documents.js/commit/7b0e37ad6a559b5529da14623f2409247aebb484))
* **pdf-codec:** pin equalCropBoxPdf's own declared CropBox bytes ([535bc6c](https://github.com/ExaDev/documents.js/commit/535bc6c33d13943fe453e451766940ec1c90621f))
* **pdf-codec:** pin FixtureBuilder's own byte-level mechanics directly ([d1dafe8](https://github.com/ExaDev/documents.js/commit/d1dafe8f891628a0ccb8d155775fa290a6cf0624))
* **pdf-codec:** pin flattenCubic's own subdivision arithmetic directly ([696614f](https://github.com/ExaDev/documents.js/commit/696614f88bbcd0e144906deaa60ad1cf5d0c78d6))
* **pdf-codec:** pin glyphOutlineSubpaths' contour walk directly ([4a7a52f](https://github.com/ExaDev/documents.js/commit/4a7a52fa438fd50f2010cc4b9d2f823b8b0d7abc))
* **pdf-codec:** pin header()'s default version and the first xref revision's own byte layout ([2503491](https://github.com/ExaDev/documents.js/commit/25034912dcaa9f54c9cfca790091dc396eae5d84))
* **pdf-codec:** pin parentTreeMissingEntryPdf's own struct element ([5685ede](https://github.com/ExaDev/documents.js/commit/5685edec9ecc43e746c06ac543808188cff7deb8))
* **pdf-codec:** pin renderPdfPage's abort checks, clip boundaries, and error codes ([7221cf3](https://github.com/ExaDev/documents.js/commit/7221cf3ce6a983b8c18571f02eb68087632346fd))
* **pdf-codec:** pin sfnt.ts fixture builders' own byte layout directly ([dd048d7](https://github.com/ExaDev/documents.js/commit/dd048d79d06380cffdbbb143fb1959f23eacb23b))
* **pdf-codec:** pin taggedFormPdf's struct elements and both fixtures' raw MCID spans ([c8137f3](https://github.com/ExaDev/documents.js/commit/c8137f3b5b789b8c4677a51bb9398eea36fd7369))
* **pdf-codec:** pin the /Contents array's own inter-chunk separator byte ([9663a12](https://github.com/ExaDev/documents.js/commit/9663a12c88a29ece32d24f073e4d81c0428bdd9a))
* **pdf-codec:** pin the dedup annotation's own parse and the manifest stream's bytes ([ede9b93](https://github.com/ExaDev/documents.js/commit/ede9b93d63fc9274c272b979614ac71847457a89))
* **pdf-codec:** pin the outline-refusal diagnostic's own face-name fallback ([3a834f5](https://github.com/ExaDev/documents.js/commit/3a834f515eba1a1286cf1b615a6b7a8c9f1361fa))
* **pdf-codec:** raise the unit suite's test timeout to absorb shared-machine contention ([0dbe1a0](https://github.com/ExaDev/documents.js/commit/0dbe1a0e4a0a60581edba960df64782d8d2b9add))
* **pdf-codec:** read a pageless document on the unaborted path ([4ccbca2](https://github.com/ExaDev/documents.js/commit/4ccbca28adaac56e0851313ea7b8328706cf78b8))
* **pdf-codec:** read the metadata fixture's own page alongside its metadata ([763b5cb](https://github.com/ExaDev/documents.js/commit/763b5cb3225b51f27fa9286b73b584da3cd66954))
* **pdf-codec:** refuse a font whose hhea declares zero horizontal metrics ([dba9eeb](https://github.com/ExaDev/documents.js/commit/dba9eebd79e581cb57611f8cf432eb5014119a26))
* **pdf-codec:** reject a non-1 major version whose body parses cleanly ([5d31080](https://github.com/ExaDev/documents.js/commit/5d31080d18793f66d5c4c8f90f0d79f43325f2b7))
* **pdf-codec:** round-trip a form array through LayoutDocumentSchema ([3e3b2a8](https://github.com/ExaDev/documents.js/commit/3e3b2a89a4da92b0771b434d6c1fc11d6bcffe6a))
* **pdf-codec:** serialize Stryker's own worker processes to one at a time ([b5e1a21](https://github.com/ExaDev/documents.js/commit/b5e1a218b8bd201e4c5e1d50ffde7226d3b48465))
* **pdf-codec:** share the write-side PDF fixture and assert CIDSystemInfo fields ([2611922](https://github.com/ExaDev/documents.js/commit/26119221801b662d9dfdc85bcab38c032d61e40e))
* **pdf-codec:** warn on a filespec whose /EF has no /F or /UF stream ([d25d929](https://github.com/ExaDev/documents.js/commit/d25d9295dfd6d8f0d38147076f871468a5fb1aa4))

## [4.8.10](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.9...pdf-codec%404.8.10) (2026-09-20)


### Dependencies

- Updated byte-codec to 1.5.8

## [4.8.9](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.8...pdf-codec%404.8.9) (2026-09-20)


### Dependencies

- Updated byte-codec to 1.5.7

## [4.8.8](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.7...pdf-codec%404.8.8) (2026-09-20)


### Dependencies

- Updated byte-codec to 1.5.6

## [4.8.7](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.6...pdf-codec%404.8.7) (2026-09-19)

### Performance Improvements

* **pdf-codec:** compute SHA-384 and SHA-512 on pairs of 32-bit words, not BigInt ([d3eadb7](https://github.com/ExaDev/documents.js/commit/d3eadb73a7f90d2de2c8647081af2f4d15904152))

### Code Refactoring

* **pdf-codec:** mask BigInt values with BigInt.asUintN instead of a mask constant ([137f5f0](https://github.com/ExaDev/documents.js/commit/137f5f01abe777818a12db57b8a85d090260f45c))

### Tests

* **pdf-codec:** check SHA-384 and SHA-512 against a BigInt reference and Node's hashes ([e1aa944](https://github.com/ExaDev/documents.js/commit/e1aa94460b1585c459fa8365b40619a0d8cfbfd1))

## [4.8.6](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.5...pdf-codec%404.8.6) (2026-09-19)

### Performance Improvements

* **pdf-codec:** run AES rounds from lookup tables instead of per-byte field arithmetic ([facc6ca](https://github.com/ExaDev/documents.js/commit/facc6caf40115effb7436ff03401d5b9a3065200))

### Tests

* **pdf-codec:** check AES-CBC against Node's crypto and an independent reference ([cb4aab0](https://github.com/ExaDev/documents.js/commit/cb4aab0ad4fa7106915f261ce7794d10a7eea153))
* **pdf-codec:** keep the AES differential tests inside the default timeout ([90b355e](https://github.com/ExaDev/documents.js/commit/90b355e2afb25c435fa903744d3b868c3603d313))

## [4.8.5](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.4...pdf-codec%404.8.5) (2026-09-14)

### Miscellaneous Chores

* bump pinned pnpm to 12.4.1 across the workspace ([4e81c2d](https://github.com/ExaDev/documents.js/commit/4e81c2dfdb08fff226c20a0f267baffa87758e0f))
* **lint:** except each package's own measured eslint-config 2.12.1 debt ([11c35bc](https://github.com/ExaDev/documents.js/commit/11c35bc61db74c68b4be725c34452509fba00c2a))


### Dependencies

- Updated byte-codec to 1.5.5
- Updated document-schema.js to 7.11.3

## [4.8.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.3...pdf-codec%404.8.4) (2026-09-13)


### Dependencies

- Updated byte-codec to 1.5.4

## [4.8.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.2...pdf-codec%404.8.3) (2026-09-13)


### Dependencies

- Updated byte-codec to 1.5.3
- Updated document-schema.js to 7.11.2

## [4.8.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.1...pdf-codec%404.8.2) (2026-09-12)


### Dependencies

- Updated byte-codec to 1.5.2

## [4.8.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.8.0...pdf-codec%404.8.1) (2026-09-11)

### Code Refactoring

* load stryker.config.ts directly instead of a jiti .mjs bootstrap ([4221520](https://github.com/ExaDev/documents.js/commit/42215205caa1c8fc6368ed38729d15836bdd613b))


### Dependencies

- Updated byte-codec to 1.5.1
- Updated document-schema.js to 7.11.1

## [4.8.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.7.0...pdf-codec%404.8.0) (2026-09-11)

### Features

* **pdf-codec:** define a PageRasteriser port and renderPdfPage over the read machinery ([847d8a8](https://github.com/ExaDev/documents.js/commit/847d8a8fcf60226901e495b2a7afcf6f4619d4c0))

## [4.7.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.6.0...pdf-codec%404.7.0) (2026-09-11)

### Features

* **pdf-codec:** re-embed a source's own JBIG2/JPX streams verbatim ([fc540d1](https://github.com/ExaDev/documents.js/commit/fc540d10ac64ea8331892fe61061287d42e8e3c1))

### Bug Fixes

* **pdf-codec:** budget the mutation dry run for the instrumented STIX test ([2c1dc98](https://github.com/ExaDev/documents.js/commit/2c1dc98cc7655778a2f9f018e7ea7682e9d3681e))


### Dependencies

- Updated byte-codec to 1.5.0
- Updated document-schema.js to 7.11.0

## [4.6.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.5.6...pdf-codec%404.6.0) (2026-09-11)

### Features

* **pdf-codec:** apply calt and clig through GSUB contextual lookups over GDEF glyph classes ([aa547b7](https://github.com/ExaDev/documents.js/commit/aa547b796f1cee00000cae6b5d56b5496776e8dd))
* **pdf-codec:** list each form-field widget in its page's /Annots array ([a6e96a9](https://github.com/ExaDev/documents.js/commit/a6e96a92ab5cfe1752ee50ce9b4de6419f8ffd46))


### Dependencies

- Updated document-schema.js to 7.10.0

## [4.5.6](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.5.5...pdf-codec%404.5.6) (2026-09-11)


### Dependencies

- Updated document-schema.js to 7.9.1

## [4.5.5](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.5.4...pdf-codec%404.5.5) (2026-09-10)


### Dependencies

- Updated document-schema.js to 7.9.0

## [4.5.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.5.3...pdf-codec%404.5.4) (2026-09-10)


### Dependencies

- Updated document-schema.js to 7.8.0

## [4.5.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.5.2...pdf-codec%404.5.3) (2026-09-10)


### Dependencies

- Updated document-schema.js to 7.7.0

## [4.5.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.5.1...pdf-codec%404.5.2) (2026-09-10)

### Documentation

* state the npm aliases as registered and republishing ([8bb4de8](https://github.com/ExaDev/documents.js/commit/8bb4de80a954b7dc728776a761cf63a344eb6f71))


### Dependencies

- Updated byte-codec to 1.4.2
- Updated document-schema.js to 7.6.1

## [4.5.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.5.0...pdf-codec%404.5.1) (2026-09-10)


### Dependencies

- Updated document-schema.js to 7.6.0

## [4.5.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.4.0...pdf-codec%404.5.0) (2026-09-10)

### Features

* **pdf-codec:** re-encode bilevel images as CCITT Group 4 on write ([a713d56](https://github.com/ExaDev/documents.js/commit/a713d56f7f7b546293e21f6a4e11ca6b0c585fe4))

### Bug Fixes

* **pdf-codec:** bound the g4 candidate against the flate size it competes with ([bc1a862](https://github.com/ExaDev/documents.js/commit/bc1a862955ba41c45a58d1b847b90a122bd07961))

## [4.4.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.3.0...pdf-codec%404.4.0) (2026-09-09)

### Features

* **pdf-codec:** write the document-level surfaces the reader extracts ([2a2ac6b](https://github.com/ExaDev/documents.js/commit/2a2ac6b91036bb1508bbc28ae995eb352c6e7fe2))

### Bug Fixes

* **pdf-codec:** never restore the source /OpenAction row on rewrite ([d2c4de4](https://github.com/ExaDev/documents.js/commit/d2c4de4e4213e909c0117a50ed5ae6df42869281))

## [4.3.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.2.0...pdf-codec%404.3.0) (2026-09-09)

### Features

* **pdf-codec:** apply GSUB default ligatures when shaping embedded text ([573eb45](https://github.com/ExaDev/documents.js/commit/573eb45a4758b72c444b236645d13a6a950d37e7)), closes [ExaDev/documents.js#960](https://github.com/ExaDev/documents.js/issues/960)

## [4.2.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.1.0...pdf-codec%404.2.0) (2026-09-09)

### Features

* **pdf-codec:** write embedded-file attachments through a Names tree ([5bb4a4f](https://github.com/ExaDev/documents.js/commit/5bb4a4f90356c107109e2b5a385f2334eb584b8a))
* **pdf-codec:** write the outline through an /Outlines tree ([8480758](https://github.com/ExaDev/documents.js/commit/8480758b7898308c413d8332918b6fb24b59caea))

## [4.1.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.13...pdf-codec%404.1.0) (2026-09-08)

### Features

* **pdf-codec:** add a portable CSPRNG helper for encryption salts and IVs ([f46aae7](https://github.com/ExaDev/documents.js/commit/f46aae71eb2d0ce3e08e5a3d09d0474893fe5d76))
* **pdf-codec:** implement standard security handler encryption for writePdf ([d924ccb](https://github.com/ExaDev/documents.js/commit/d924ccbf240603f636d2bcb659940ae07e889523))
* **pdf-codec:** wire an encryption option into writePdf ([707ac20](https://github.com/ExaDev/documents.js/commit/707ac2022f570ebec1cb68c895708aa0db4e93fd))

### Code Refactoring

* **pdf-codec:** export the standard security handler's shared primitives ([4ffd976](https://github.com/ExaDev/documents.js/commit/4ffd9760de12f600bcffd7b506ba82429def36db))

### Documentation

* **pdf-codec:** document writePdf's encryption option ([fe96807](https://github.com/ExaDev/documents.js/commit/fe968076ece2765e5c14bee56ce7d4d2ae386318))

### Tests

* **pdf-codec:** give the hardened-KDF write tests a 60s timeout ([94fe722](https://github.com/ExaDev/documents.js/commit/94fe722fbdcc3038499d4287f9060da39703e390))

## [4.0.13](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.12...pdf-codec%404.0.13) (2026-09-08)


### Dependencies

- Updated document-schema.js to 7.5.1

## [4.0.12](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.11...pdf-codec%404.0.12) (2026-09-08)

### Bug Fixes

* **pdf-codec:** recover dashed and dotted stroke styles from the d operator ([735063f](https://github.com/ExaDev/documents.js/commit/735063fb59de402842c9ec21d435d5179512d74f))

### Documentation

* **pdf-codec:** correct the Gotchas claim that stroke style never reads back ([39498e0](https://github.com/ExaDev/documents.js/commit/39498e0d59f0593b3bf864179de81b1955402b56))

### Tests

* **pdf-codec:** cover dash-array stroke-style recovery ([e861b88](https://github.com/ExaDev/documents.js/commit/e861b88bf4dc29ee935aacfacd82e6d30e19ee95))

## [4.0.11](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.10...pdf-codec%404.0.11) (2026-09-08)


### Dependencies

- Updated document-schema.js to 7.5.0

## [4.0.10](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.9...pdf-codec%404.0.10) (2026-09-08)

### Documentation

* **pdf-codec:** note document-outline.js as a LayoutPage consumer ([aa73489](https://github.com/ExaDev/documents.js/commit/aa73489c59ebb30114c3ffce2452953ac27f0382))


### Dependencies

- Updated document-schema.js to 7.4.0

## [4.0.9](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.8...pdf-codec%404.0.9) (2026-09-08)

### Bug Fixes

* **deps:** pin @vitest/coverage-v8 to match its vitest runner ([6912e0e](https://github.com/ExaDev/documents.js/commit/6912e0e5c602f0c21d9df12d2dc9899422bf5bd2))

### Miscellaneous Chores

* **deps:** pin every workspace dependency to an exact fixed version ([6a38142](https://github.com/ExaDev/documents.js/commit/6a38142facc043dfa499573f37431d3b32ff602e))


### Dependencies

- Updated byte-codec to 1.4.1
- Updated document-schema.js to 7.3.1

## [4.0.8](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.7...pdf-codec%404.0.8) (2026-09-07)


### Dependencies

- Updated document-schema.js to ^7.3.0

## [4.0.7](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.6...pdf-codec%404.0.7) (2026-09-07)


### Dependencies

- Updated document-schema.js to ^7.2.0

## [4.0.6](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.5...pdf-codec%404.0.6) (2026-09-07)


### Dependencies

- Updated document-schema.js to ^7.1.0

## [4.0.5](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.4...pdf-codec%404.0.5) (2026-09-07)


### Dependencies

- Updated document-schema.js to ^7.0.0

## [4.0.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.3...pdf-codec%404.0.4) (2026-09-07)

### Bug Fixes

* **workspace:** narrow discriminated unions and Uint8Array generics in worker tests ([54e92fa](https://github.com/ExaDev/documents.js/commit/54e92fad8aabe767b3f8a33423de819468fb1b54))


### Dependencies

- Updated document-schema.js to ^6.2.3

## [4.0.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.2...pdf-codec%404.0.3) (2026-09-07)


### Dependencies

- Updated document-schema.js to ^6.2.2

## [4.0.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.1...pdf-codec%404.0.2) (2026-09-07)


### Dependencies

- Updated document-schema.js to ^6.2.1

## [4.0.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%404.0.0...pdf-codec%404.0.1) (2026-09-06)


### Dependencies

- Updated document-schema.js to ^6.2.0

## [4.0.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.7.0...pdf-codec%404.0.0) (2026-09-06)

### ⚠ BREAKING CHANGES

* **pdf-codec:** the pdf-codec/image/png-encode subpath no longer
  exists. Import encodePng (and PngEncodeOptions) from byte-codec
  directly, or from pdf-codec's own root export, which already re-exports
  the same function.

### Bug Fixes

* **pdf-codec:** bound the JPXDecode read path's own dimensions before encodePng ([5e98a1f](https://github.com/ExaDev/documents.js/commit/5e98a1f5e9f2bb3af1b6c9a61b267f234560d7ac))
* **pdf-codec:** mirror encodePng's dimension and pixel-count ceilings ([6b2655a](https://github.com/ExaDev/documents.js/commit/6b2655a85bbd3c2ae6e68ffeaa3fb12c9ef967f0))
* **pdf-codec:** re-encode extracted images through byte-codec's own encodePng ([955b139](https://github.com/ExaDev/documents.js/commit/955b13992721c328a0a10f3ec61354f5deba00d5))
* **pdf-codec:** reject a fractional or NaN image /Width or /Height ([2cb8104](https://github.com/ExaDev/documents.js/commit/2cb8104a3205b4392a00beb4a88b678583c0b6a3))
* **pdf-codec:** reject an oversized JPXDecode canvas before decodeJpeg2000 allocates it ([7b6ebfc](https://github.com/ExaDev/documents.js/commit/7b6ebfc527e121dd5ad55819018ced31a199f843))

### Code Refactoring

* **pdf-codec:** remove its own duplicate PNG encoder in favour of byte-codec's ([dfe053d](https://github.com/ExaDev/documents.js/commit/dfe053d1907063d8afe850316d02e12c9943737c))


### Dependencies

- Updated byte-codec to ^1.4.0

## [3.7.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.6.6...pdf-codec%403.7.0) (2026-09-06)

### Features

* **workspace:** add per-package Stryker mutation testing configuration ([ff3eacc](https://github.com/ExaDev/documents.js/commit/ff3eacc124577b163a1c13a63b83484d9611ae5a))

### Bug Fixes

* **workspace:** drop the unused per-package @stryker-mutator/api dependency ([69270b6](https://github.com/ExaDev/documents.js/commit/69270b6e7ad7163c3b76cd085f4e5f367433994c))


### Dependencies

- Updated byte-codec to ^1.3.0
- Updated document-schema.js to ^6.1.0

## [3.6.6](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.6.5...pdf-codec%403.6.6) (2026-09-06)

### Tests

* **pdf-codec:** raise CI-flaky timeouts with real headroom over observed worst case ([d5742bb](https://github.com/ExaDev/documents.js/commit/d5742bbaf310e8b8c20af9d56bb18692e490d73d)), references [ExaDev/documents.js#1002](https://github.com/ExaDev/documents.js/issues/1002)

### Build System

* drop document-schema.js and pdf-codec from the test/workers typecheck fix ([6eb3f27](https://github.com/ExaDev/documents.js/commit/6eb3f2785e006481677cb73f6b802c5fd4bc3f53)), closes [#1021](https://github.com/ExaDev/documents.js/issues/1021), references [#1021](https://github.com/ExaDev/documents.js/issues/1021)
* typecheck test/workers across every package where it is currently clean ([f340428](https://github.com/ExaDev/documents.js/commit/f340428b51a669010c0c4e5edb4310fe6ea4789a)), closes [#1021](https://github.com/ExaDev/documents.js/issues/1021)


### Dependencies

- Updated byte-codec to ^1.2.2
- Updated document-schema.js to ^6.0.0

## [3.6.5](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.6.4...pdf-codec%403.6.5) (2026-09-05)


### Dependencies

- Updated byte-codec to ^1.2.1

## [3.6.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.6.3...pdf-codec%403.6.4) (2026-09-05)


### Dependencies

- Updated document-schema.js to ^5.6.0

## [3.6.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.6.2...pdf-codec%403.6.3) (2026-09-04)


### Dependencies

- Updated document-schema.js to ^5.5.1

## [3.6.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.6.1...pdf-codec%403.6.2) (2026-09-03)


### Dependencies

- Updated document-schema.js to ^5.5.0

## [3.6.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.6.0...pdf-codec%403.6.1) (2026-09-03)

### Tests

* **pdf-codec:** cover BT's identity reset and a full readPdf pass for [#851](https://github.com/ExaDev/documents.js/issues/851) ([380d38d](https://github.com/ExaDev/documents.js/commit/380d38d92a078c9829ce99b4a8483289f3086d73))

## [3.6.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.5.4...pdf-codec%403.6.0) (2026-09-03)

### Features

* **pdf-codec:** add the MacRoman and Standard encoding tables ([c41b3f9](https://github.com/ExaDev/documents.js/commit/c41b3f95f74bf45aab1133a98d5f085442d95cba))
* **pdf-codec:** expose every cmap subtable, and read format 0 ([656ffd2](https://github.com/ExaDev/documents.js/commit/656ffd22850542e6b1aff007f95f5c1811dce16f))
* **pdf-codec:** read a font's built-in encoding from its embedded program ([5a7ee19](https://github.com/ExaDev/documents.js/commit/5a7ee199742a474a20d7ef472cd1171b88652e73))
* **pdf-codec:** read glyph names out of a font's post table ([291070b](https://github.com/ExaDev/documents.js/commit/291070b38ab7157f0de4f5cadd023a5c9daffae1))
* **pdf-codec:** resolve a CFF SID to the glyph name it stands for ([5ad15ab](https://github.com/ExaDev/documents.js/commit/5ad15ab035f8ac04248dc6f9e79dda18730ee6e1))

### Bug Fixes

* **pdf-codec:** decode a glyph through the font's own built-in encoding ([844e185](https://github.com/ExaDev/documents.js/commit/844e1851654adc7bae2ce115087f4f894094e955)), closes [#834](https://github.com/ExaDev/documents.js/issues/834)
* **pdf-codec:** hold the text state parameters in the graphics state ([7efccd7](https://github.com/ExaDev/documents.js/commit/7efccd7cfd9b0da9d0e2cc75ed5a8ece9e2a3206))
* **pdf-codec:** keep the selected font across a BT with no Tf of its own ([0fd14da](https://github.com/ExaDev/documents.js/commit/0fd14da54211401fabe61017527d22df75d82042)), closes [#851](https://github.com/ExaDev/documents.js/issues/851)

### Performance Improvements

* **pdf-codec:** open an embedded font program only when a code needs it ([0245330](https://github.com/ExaDev/documents.js/commit/0245330e03f0de59b5a9ed89123ceb1297467b39))

## [3.5.4](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.5.3...pdf-codec%403.5.4) (2026-09-02)

### Miscellaneous Chores

* **deps:** bump document-schema.js to ^5.4.0 in pdf-codec [skip ci] ([b1641cd](https://github.com/ExaDev/documents.js/commit/b1641cd3b42bb9c87387c29d22c4a4c7cf3326b8))


### Dependencies

- Updated document-schema.js to ^5.4.0

## [3.5.3](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.5.2...pdf-codec%403.5.3) (2026-09-02)

### Miscellaneous Chores

* **deps:** bump document-schema.js to ^5.3.0 in pdf-codec [skip ci] ([212b078](https://github.com/ExaDev/documents.js/commit/212b07819c2c34997c2905c0eb5246ef41b72ee7))


### Dependencies

- Updated document-schema.js to ^5.3.0

## [3.5.2](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.5.1...pdf-codec%403.5.2) (2026-09-02)

### Bug Fixes

* **pdf-codec:** stop guessing WinAnsi glyphs for symbolic simple fonts ([dabebe1](https://github.com/ExaDev/documents.js/commit/dabebe18022226a9a11536a0b0955d853b9e2465))

## [3.5.1](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.5.0...pdf-codec%403.5.1) (2026-09-02)

### Miscellaneous Chores

* **deps:** bump document-schema.js to ^5.2.0 in pdf-codec [skip ci] ([67fb2fe](https://github.com/ExaDev/documents.js/commit/67fb2fecf9cad3796a3db5e52388dd5e893b909b))


### Dependencies

- Updated document-schema.js to ^5.2.0

## [3.5.0](https://github.com/ExaDev/documents.js/compare/pdf-codec%403.4.4...pdf-codec%403.5.0) (2026-08-24)

### Features

* **eslint:** enable strictTypeChecked across the workspace ([67eec04](https://github.com/ExaDev/documents.js/commit/67eec04a380b25142f5d1afd11cb9906ff2cfd5f))
* **eslint:** lint JSON, Markdown, and YAML alongside the TypeScript ([016b127](https://github.com/ExaDev/documents.js/commit/016b127119733c50aa7694bad6265e9bc26bb215))
* **prettier:** enforce formatting through eslint-plugin-prettier ([8c878dd](https://github.com/ExaDev/documents.js/commit/8c878ddd2eb6b3bdd42ac9eee61f10ae4f45b3aa))

### Code Refactoring

* clear what strictTypeChecked's non-deviated rules found ([92a9fc9](https://github.com/ExaDev/documents.js/commit/92a9fc98f76244fca3a42ff0a12312ab0ce1a79b))
* **eslint:** move the seven preset-using packages onto the shared config ([f91e3a5](https://github.com/ExaDev/documents.js/commit/f91e3a5d8708424963f10ebb7f2db07a11b5ff45))
* **tsconfig:** share the strict compiler options through one base config ([43af382](https://github.com/ExaDev/documents.js/commit/43af382f726d7d42754ac0b6bf6d91b0ae302e25))

### Styles

* format the workspace with prettier ([56c3a1d](https://github.com/ExaDev/documents.js/commit/56c3a1dd1b0f05fbeccfc9b5e8b1d27ca97486b4))

### Miscellaneous Chores

* **deps:** bump byte-codec to ^1.2.0 in pdf-codec [skip ci] ([feea6ed](https://github.com/ExaDev/documents.js/commit/feea6ede655524b89045e3e631d3c64b8ecc8d12))
* **deps:** bump document-schema.js to ^5.1.0 in pdf-codec [skip ci] ([b588b3c](https://github.com/ExaDev/documents.js/commit/b588b3cc2c22844e40d681d6c7551ef63fe65b1d))
* **deps:** drop the dependencies each package no longer uses ([80094aa](https://github.com/ExaDev/documents.js/commit/80094aa6db412392ef6e6457014d5963a5e910a7))


### Dependencies

- Updated document-schema.js to ^5.1.0
- Updated byte-codec to ^1.2.0

## [3.4.4](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.4.3...pdf-codec@3.4.4) (2026-08-23)


### Dependencies

- Updated document-schema.js to ^5.0.0

## [3.4.3](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.4.2...pdf-codec@3.4.3) (2026-08-23)

## [3.4.2](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.4.1...pdf-codec@3.4.2) (2026-08-23)


### Dependencies

- Updated document-schema.js to ^4.10.0

## [3.4.1](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.4.0...pdf-codec@3.4.1) (2026-08-23)


### Dependencies

- Updated document-schema.js to ^4.9.1

# [3.4.0](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.3.1...pdf-codec@3.4.0) (2026-08-22)


### Bug Fixes

* **pdf:** carry an enclosing page MCID into form XObject content that numbers none of its own ([5593550](https://github.com/ExaDev/documents.js/commit/55935508f1c3e2bbd9cf1e0f158d116b5325a617))
* **pdf:** key marked-content ownership by each page's /StructParents, not its index ([8c2c773](https://github.com/ExaDev/documents.js/commit/8c2c77314891f2c2e12d354c2894305794438ad9))


### Features

* **pdf:** read the tagged-PDF structure tree and its marked-content ownership ([a558c07](https://github.com/ExaDev/documents.js/commit/a558c07b543cb3ebe49331140b82d59658ee5875))

## [3.3.1](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.3.0...pdf-codec@3.3.1) (2026-08-22)


### Dependencies

- Updated document-schema.js to ^4.9.0

# [3.3.0](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.2.0...pdf-codec@3.3.0) (2026-08-21)


### Features

* **pdf:** read the crop box as the visible page region ([2f444b5](https://github.com/ExaDev/documents.js/commit/2f444b5b75f04477c14010684123b4dcdcd509a3)), closes [#759](https://github.com/ExaDev/documents.js/issues/759)

# [3.2.0](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.1.4...pdf-codec@3.2.0) (2026-08-21)


### Bug Fixes

* **pdf:** realign the read-entry smoke surface with the pdf-text split ([72a8b2e](https://github.com/ExaDev/documents.js/commit/72a8b2e266e5c23d1da54321f58046425952776c))


### Features

* **pdf:** read document language, mirror XMP Dublin Core, and quarantine package-level residue rows ([26b9f14](https://github.com/ExaDev/documents.js/commit/26b9f14edbaf48d7ed978bcfed7e294ac448ee1d))
* **pdf:** read embedded files from the name tree, file attachments, and /AF ([531b27c](https://github.com/ExaDev/documents.js/commit/531b27c1a1a58e62672b8b47c8fab67ca8c3ad56))
* **pdf:** read named destinations, the outline tree, and internal link annotations ([6c837bd](https://github.com/ExaDev/documents.js/commit/6c837bd1949fba55ceca2e71c3e004376b69d0ae)), closes [#721](https://github.com/ExaDev/documents.js/issues/721)
* **pdf:** read optional-content groups and stamp /OC membership on extracted items ([b4f3e71](https://github.com/ExaDev/documents.js/commit/b4f3e713e575d1f9bf5e13bb9e0626ab9ae5b475))
* **pdf:** read page annotations — sticky notes, FreeText, markup, and residue for the opaque kinds ([ce91db2](https://github.com/ExaDev/documents.js/commit/ce91db22aa1371dab9decdc1b7c55731868a9bf8))
* **pdf:** read the AcroForm field tree with types, values, flags, and widget placements ([1d2c0ec](https://github.com/ExaDev/documents.js/commit/1d2c0eca00afc58881ce8d810aad75c39d119547))


### Dependencies

- Updated document-schema.js to ^4.8.0

## [3.1.4](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.1.3...pdf-codec@3.1.4) (2026-08-21)


### Dependencies

- Updated document-schema.js to ^4.7.0

## [3.1.3](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.1.2...pdf-codec@3.1.3) (2026-08-21)


### Dependencies

- Updated document-schema.js to ^4.6.0

## [3.1.2](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.1.1...pdf-codec@3.1.2) (2026-08-21)


### Bug Fixes

* **read:** honour an aborted signal before the document-open phase runs ([f8ee39c](https://github.com/ExaDev/documents.js/commit/f8ee39cfb895ae123dab2a5c190fd60559f2c6ae))

## [3.1.1](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.1.0...pdf-codec@3.1.1) (2026-08-21)


### Dependencies

- Updated document-schema.js to ^4.5.0

# [3.1.0](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.0.12...pdf-codec@3.1.0) (2026-08-20)


### Bug Fixes

* stop the pdf read pipeline statically importing the write path ([a178c97](https://github.com/ExaDev/documents.js/commit/a178c97d09ed20537f9dfb44a8d9832f004f9ef0))


### Features

* declare pdf-codec/read as the read-only entry point ([6a1b029](https://github.com/ExaDev/documents.js/commit/6a1b029d388eb88688bff7bae8526fb847bc511f))

## [3.0.12](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.0.11...pdf-codec@3.0.12) (2026-08-20)


### Dependencies

- Updated document-schema.js to ^4.3.7
- Updated byte-codec to ^1.1.13

## [3.0.11](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.0.10...pdf-codec@3.0.11) (2026-08-20)


### Dependencies

- Updated document-schema.js to ^4.3.6
- Updated byte-codec to ^1.1.12

## [3.0.10](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.0.9...pdf-codec@3.0.10) (2026-08-20)


### Bug Fixes

* point package homepage and bugs URLs at the monorepo, not the old standalone repos ([1b605e8](https://github.com/ExaDev/documents.js/commit/1b605e846393f417001227758a8606347c04e219))


### Dependencies

- Updated document-schema.js to ^4.3.5
- Updated byte-codec to ^1.1.11

## [3.0.9](https://github.com/ExaDev/documents.js/compare/pdf-codec@3.0.8...pdf-codec@3.0.9) (2026-08-20)


### Dependencies

- Updated document-schema.js to ^4.3.4

## [3.0.4](https://github.com/ExaDev/pdf-codec/compare/v3.0.3...v3.0.4) (2026-08-19)

## [3.0.3](https://github.com/ExaDev/pdf-codec/compare/v3.0.2...v3.0.3) (2026-08-19)

## [3.0.2](https://github.com/ExaDev/pdf-codec/compare/v3.0.1...v3.0.2) (2026-08-18)

## [3.0.1](https://github.com/ExaDev/pdf-codec/compare/v3.0.0...v3.0.1) (2026-08-18)

# [3.0.0](https://github.com/ExaDev/pdf-codec/compare/v2.2.36...v3.0.0) (2026-08-18)


* feat!: own the Layout item family in src/layout.ts ([2193d71](https://github.com/ExaDev/pdf-codec/commit/2193d71dd3bdeb31e7471d53465feaa9e80693e9))


### BREAKING CHANGES

* the Layout item family (LayoutDocument, LayoutItem,
every item/page/image-asset schema and type, LAYOUT_FORMAT_VERSION)
is no longer exported by document-schema.js and now lives in
pdf-codec; import the same names from pdf-codec. This requires
document-schema.js ^4.0.0, whose own major also reshaped
ContentDocument and DocumentPackage.

## [2.2.36](https://github.com/ExaDev/pdf-codec/compare/v2.2.35...v2.2.36) (2026-08-17)

## [2.2.35](https://github.com/ExaDev/pdf-codec/compare/v2.2.34...v2.2.35) (2026-08-17)

## [2.2.34](https://github.com/ExaDev/pdf-codec/compare/v2.2.33...v2.2.34) (2026-08-17)

## [2.2.33](https://github.com/ExaDev/pdf-codec/compare/v2.2.32...v2.2.33) (2026-08-17)

## [2.2.32](https://github.com/ExaDev/pdf-codec/compare/v2.2.31...v2.2.32) (2026-08-17)

## [2.2.31](https://github.com/ExaDev/pdf-codec/compare/v2.2.30...v2.2.31) (2026-08-17)

## [2.2.30](https://github.com/ExaDev/pdf-codec/compare/v2.2.29...v2.2.30) (2026-08-17)

## [2.2.29](https://github.com/ExaDev/pdf-codec/compare/v2.2.28...v2.2.29) (2026-08-17)

## [2.2.28](https://github.com/ExaDev/pdf-codec/compare/v2.2.27...v2.2.28) (2026-08-17)

## [2.2.27](https://github.com/ExaDev/pdf-codec/compare/v2.2.26...v2.2.27) (2026-08-17)

## [2.2.26](https://github.com/ExaDev/pdf-codec/compare/v2.2.25...v2.2.26) (2026-08-13)

## [2.2.25](https://github.com/ExaDev/pdf-codec/compare/v2.2.24...v2.2.25) (2026-08-13)

## [2.2.24](https://github.com/ExaDev/pdf-codec/compare/v2.2.23...v2.2.24) (2026-08-13)

## [2.2.23](https://github.com/ExaDev/pdf-codec/compare/v2.2.22...v2.2.23) (2026-08-12)

## [2.2.22](https://github.com/ExaDev/pdf-codec/compare/v2.2.21...v2.2.22) (2026-08-12)

## [2.2.21](https://github.com/ExaDev/pdf-codec/compare/v2.2.20...v2.2.21) (2026-08-12)

## [2.2.20](https://github.com/ExaDev/pdf-codec/compare/v2.2.19...v2.2.20) (2026-08-12)

## [2.2.19](https://github.com/ExaDev/pdf-codec/compare/v2.2.18...v2.2.19) (2026-08-12)

## [2.2.18](https://github.com/ExaDev/pdf-codec/compare/v2.2.17...v2.2.18) (2026-08-12)

## [2.2.17](https://github.com/ExaDev/pdf-codec/compare/v2.2.16...v2.2.17) (2026-08-12)


### Bug Fixes

* **commitlint:** exempt dependabot commits from body-max-line-length ([d0b1474](https://github.com/ExaDev/pdf-codec/commit/d0b1474ba2c39c5995ce646925f59402a0462765))

## [2.2.16](https://github.com/ExaDev/pdf-codec/compare/v2.2.15...v2.2.16) (2026-08-12)

## [2.2.15](https://github.com/ExaDev/pdf-codec/compare/v2.2.14...v2.2.15) (2026-08-12)

## [2.2.14](https://github.com/ExaDev/pdf-codec/compare/v2.2.13...v2.2.14) (2026-08-12)

## [2.2.13](https://github.com/ExaDev/pdf-codec/compare/v2.2.12...v2.2.13) (2026-08-12)

## [2.2.12](https://github.com/ExaDev/pdf-codec/compare/v2.2.11...v2.2.12) (2026-08-12)

## [2.2.11](https://github.com/ExaDev/pdf-codec/compare/v2.2.10...v2.2.11) (2026-08-12)

## [2.2.10](https://github.com/ExaDev/pdf-codec/compare/v2.2.9...v2.2.10) (2026-08-10)

## [2.2.9](https://github.com/ExaDev/pdf-codec/compare/v2.2.8...v2.2.9) (2026-08-10)

## [2.2.8](https://github.com/ExaDev/pdf-codec/compare/v2.2.7...v2.2.8) (2026-08-10)

## [2.2.7](https://github.com/ExaDev/pdf-codec/compare/v2.2.6...v2.2.7) (2026-08-08)

## [2.2.6](https://github.com/ExaDev/pdf-codec/compare/v2.2.5...v2.2.6) (2026-08-07)

## [2.2.5](https://github.com/ExaDev/pdf-codec/compare/v2.2.4...v2.2.5) (2026-08-07)

## [2.2.4](https://github.com/ExaDev/pdf-codec/compare/v2.2.3...v2.2.4) (2026-08-07)

## [2.2.3](https://github.com/ExaDev/pdf-codec/compare/v2.2.2...v2.2.3) (2026-08-07)

## [2.2.2](https://github.com/ExaDev/pdf-codec/compare/v2.2.1...v2.2.2) (2026-08-07)

## [2.2.1](https://github.com/ExaDev/pdf-codec/compare/v2.2.0...v2.2.1) (2026-08-07)

# [2.2.0](https://github.com/ExaDev/pdf-codec/compare/v2.1.4...v2.2.0) (2026-08-07)


### Features

* ban split-statement import-then-export re-exports ([d7b14c4](https://github.com/ExaDev/pdf-codec/commit/d7b14c4ecc01c70ed61983770ff7564e37c84c9a))

## [2.1.4](https://github.com/ExaDev/pdf-codec/compare/v2.1.3...v2.1.4) (2026-08-07)

## [2.1.3](https://github.com/ExaDev/pdf-codec/compare/v2.1.2...v2.1.3) (2026-08-07)

## [2.1.2](https://github.com/ExaDev/pdf-codec/compare/v2.1.1...v2.1.2) (2026-08-06)

## [2.1.1](https://github.com/ExaDev/pdf-codec/compare/v2.1.0...v2.1.1) (2026-08-06)

# [2.1.0](https://github.com/ExaDev/pdf-codec/compare/v2.0.10...v2.1.0) (2026-08-06)


### Features

* cache typecheck/lint/test/build tasks with turbo ([9609c3f](https://github.com/ExaDev/pdf-codec/commit/9609c3fee641685ae18810816d84f1d0ec69620b))

## [2.0.10](https://github.com/ExaDev/pdf-codec/compare/v2.0.9...v2.0.10) (2026-08-06)

## [2.0.9](https://github.com/ExaDev/pdf-codec/compare/v2.0.8...v2.0.9) (2026-08-06)

## [2.0.8](https://github.com/ExaDev/pdf-codec/compare/v2.0.7...v2.0.8) (2026-08-06)

## [2.0.7](https://github.com/ExaDev/pdf-codec/compare/v2.0.6...v2.0.7) (2026-08-06)

## [2.0.6](https://github.com/ExaDev/pdf-codec/compare/v2.0.5...v2.0.6) (2026-08-06)

## [2.0.5](https://github.com/ExaDev/pdf-codec/compare/v2.0.4...v2.0.5) (2026-08-06)

## [2.0.4](https://github.com/ExaDev/pdf-codec/compare/v2.0.3...v2.0.4) (2026-08-06)

## [2.0.3](https://github.com/ExaDev/pdf-codec/compare/v2.0.2...v2.0.3) (2026-08-06)

## [2.0.2](https://github.com/ExaDev/pdf-codec/compare/v2.0.1...v2.0.2) (2026-08-06)

## [2.0.1](https://github.com/ExaDev/pdf-codec/compare/v2.0.0...v2.0.1) (2026-08-06)


### Bug Fixes

* use npx in husky hooks instead of pnpm exec + .npmrc ([367395c](https://github.com/ExaDev/pdf-codec/commit/367395cd147d5853b299dcbaffc5f07aa4ef755e))

# [2.0.0](https://github.com/ExaDev/pdf-codec/compare/v1.11.11...v2.0.0) (2026-08-05)


* refactor!: drop wrapRunsToWidth and rotatePointAboutCenter from the public API ([6aa5c99](https://github.com/ExaDev/pdf-codec/commit/6aa5c990b9eef7509d49b87be0d46bda3856e889))


### Bug Fixes

* update smoke export-parity check and README for the dropped primitives ([2475e33](https://github.com/ExaDev/pdf-codec/commit/2475e330d402414e63123bf79d99f6aea6448768))


### BREAKING CHANGES

* wrapRunsToWidth and rotatePointAboutCenter are no
longer exported from pdf-codec. Import them from documents.js (or copy
the ~5-line rotatePointAboutCenter) instead.

## [1.11.11](https://github.com/ExaDev/pdf-codec/compare/v1.11.10...v1.11.11) (2026-08-05)

## [1.11.10](https://github.com/ExaDev/pdf-codec/compare/v1.11.9...v1.11.10) (2026-08-05)

## [1.11.9](https://github.com/ExaDev/pdf-codec/compare/v1.11.8...v1.11.9) (2026-08-05)

## [1.11.8](https://github.com/ExaDev/pdf-codec/compare/v1.11.7...v1.11.8) (2026-08-04)

## [1.11.7](https://github.com/ExaDev/pdf-codec/compare/v1.11.6...v1.11.7) (2026-08-04)

## [1.11.6](https://github.com/ExaDev/pdf-codec/compare/v1.11.5...v1.11.6) (2026-08-04)

## [1.11.5](https://github.com/ExaDev/pdf-codec/compare/v1.11.4...v1.11.5) (2026-08-04)

## [1.11.4](https://github.com/ExaDev/pdf-codec/compare/v1.11.3...v1.11.4) (2026-08-04)

## [1.11.3](https://github.com/ExaDev/pdf-codec/compare/v1.11.2...v1.11.3) (2026-08-04)


### Bug Fixes

* **ci:** self-heal sibling-dependency-update PRs stranded by CONFLICTING status ([173b086](https://github.com/ExaDev/pdf-codec/commit/173b086bcd81709cca9471cc52ec996959d61b6d))

## [1.11.2](https://github.com/ExaDev/pdf-codec/compare/v1.11.1...v1.11.2) (2026-08-04)

## [1.11.1](https://github.com/ExaDev/pdf-codec/compare/v1.11.0...v1.11.1) (2026-08-04)

# [1.11.0](https://github.com/ExaDev/pdf-codec/compare/v1.10.10...v1.11.0) (2026-08-04)


### Features

* export readFontFace for inspecting standalone font files ([3b3db77](https://github.com/ExaDev/pdf-codec/commit/3b3db773e23e2bc7130307adc5e822527470a94d))

## [1.10.10](https://github.com/ExaDev/pdf-codec/compare/v1.10.9...v1.10.10) (2026-08-03)

## [1.10.9](https://github.com/ExaDev/pdf-codec/compare/v1.10.8...v1.10.9) (2026-08-03)


### Bug Fixes

* **ci:** use pull_request_target so dependabot auto-merge can read secrets ([44bb5c4](https://github.com/ExaDev/pdf-codec/commit/44bb5c40c4a4a2a3fae5b50c946d4067dfd70b71))

## [1.10.8](https://github.com/ExaDev/pdf-codec/compare/v1.10.7...v1.10.8) (2026-08-03)


### Bug Fixes

* **ci:** wait for a real check-run to register before requesting auto-merge ([531f352](https://github.com/ExaDev/pdf-codec/commit/531f352ccf4542de6535768997afdfd2d6b3cbbf))

## [1.10.7](https://github.com/ExaDev/pdf-codec/compare/v1.10.6...v1.10.7) (2026-08-03)


### Bug Fixes

* **ci:** use the GitHub App token for the branch push and PR creation too ([7264c24](https://github.com/ExaDev/pdf-codec/commit/7264c245ff11ee46064105093e2e2537562d5a02))

## [1.10.6](https://github.com/ExaDev/pdf-codec/compare/v1.10.5...v1.10.6) (2026-08-03)


### Bug Fixes

* **ci:** wrap the sibling-bump commit body onto two lines under commitlint's limit ([e94d873](https://github.com/ExaDev/pdf-codec/commit/e94d873fbf4150a53f6b7e63b802d84d4f39af31))

## [1.10.5](https://github.com/ExaDev/pdf-codec/compare/v1.10.4...v1.10.5) (2026-08-03)


### Bug Fixes

* **ci:** use single-quoted string literals in workflow if-conditions ([9a1395f](https://github.com/ExaDev/pdf-codec/commit/9a1395f57f5aca7c294749fc9690614b6cd66d7c))

## [1.10.4](https://github.com/ExaDev/pdf-codec/compare/v1.10.3...v1.10.4) (2026-08-03)

## [1.10.3](https://github.com/ExaDev/pdf-codec/compare/v1.10.2...v1.10.3) (2026-08-03)

## [1.10.2](https://github.com/ExaDev/pdf-codec/compare/v1.10.1...v1.10.2) (2026-08-03)

## [1.10.1](https://github.com/ExaDev/pdf-codec/compare/v1.10.0...v1.10.1) (2026-08-03)

# [1.10.0](https://github.com/ExaDev/pdf-codec/compare/v1.9.0...v1.10.0) (2026-08-03)


### Features

* draw dashed, dotted, and double line/path strokes ([a5d5d42](https://github.com/ExaDev/pdf-codec/commit/a5d5d422d7d332e465e790f457c7c55d8c70e3ac))

# [1.9.0](https://github.com/ExaDev/pdf-codec/compare/v1.8.0...v1.9.0) (2026-08-03)


### Features

* apply real pair kerning during embedded-font text layout ([49e1e31](https://github.com/ExaDev/pdf-codec/commit/49e1e314e4eaf2d2880c6eea3f758ee286f09c6d))
* read pair kerning from a font's own GPOS table ([2c14f2d](https://github.com/ExaDev/pdf-codec/commit/2c14f2da8e69c212b74330774f373c19ff36d515))

# [1.8.0](https://github.com/ExaDev/pdf-codec/compare/v1.7.0...v1.8.0) (2026-08-03)


### Features

* draw stretchy glyph constructions by glyph ID ([7d1aa09](https://github.com/ExaDev/pdf-codec/commit/7d1aa091106628086647311e622930fc56c1a24e))

# [1.7.0](https://github.com/ExaDev/pdf-codec/compare/v1.6.0...v1.7.0) (2026-08-03)


### Features

* add a hand-written JBIG2 decoder for ITU-T T.88 embedded streams ([edca3f1](https://github.com/ExaDev/pdf-codec/commit/edca3f13f1680261d5dff7a5d114a4c77391c93e))
* add a hand-written JPEG 2000 decoder for ISO/IEC 15444-1 codestreams ([dd8c107](https://github.com/ExaDev/pdf-codec/commit/dd8c107f6446a06fd0fb5323408fae0a7220c700))
* compute real glyph ink-tight bounding boxes from outline data ([d48a17a](https://github.com/ExaDev/pdf-codec/commit/d48a17a528c0de0d82cd0e4ade1caab9c06b4a78))
* decode JBIG2Decode image streams instead of skipping them ([6ccbfe7](https://github.com/ExaDev/pdf-codec/commit/6ccbfe7b5f07eeaaefb2a60a72f07559db124bd8))
* decode JPXDecode image streams instead of skipping them ([c7bb2bc](https://github.com/ExaDev/pdf-codec/commit/c7bb2bcbd0156ef920c8bbf3445ef1f16fd3b70a))
* parse MathVariants and assemble stretchy glyph constructions ([21aa48e](https://github.com/ExaDev/pdf-codec/commit/21aa48e2fd1f02d7b544e868e2c4bddd381866e3))

# [1.6.0](https://github.com/ExaDev/pdf-codec/compare/v1.5.0...v1.6.0) (2026-08-03)


### Bug Fixes

* separate the subset-tag hash inputs with a space, not a NUL byte ([cf11e8f](https://github.com/ExaDev/pdf-codec/commit/cf11e8fe6fb4c6aec886901c351b2f0a660bf502))
* split ToUnicode CMap entries into blocks of at most 100 ([d62991a](https://github.com/ExaDev/pdf-codec/commit/d62991a4671f6aa5dfa3c2bb5ea1476e61b741ab))


### Features

* add a FontRegistry with source/caller/vendored/standard-14 resolution precedence ([162b24c](https://github.com/ExaDev/pdf-codec/commit/162b24c08108def11bcb7861f69d60b0b44c8a27))
* add a GID-preserving TrueType font subsetter ([16ed0dc](https://github.com/ExaDev/pdf-codec/commit/16ed0dc9fe2392239f201801c88a507eefb8c397))
* add head/maxp/OS-2/post/name and glyf/loca table parsers; generalize cmap/hmtx ([8a80ecf](https://github.com/ExaDev/pdf-codec/commit/8a80ecff0474954ac39c91703ba07f46975fc97b))
* build the Type0/CIDFontType2 PDF object group for embedded TrueType fonts ([8ceabaa](https://github.com/ExaDev/pdf-codec/commit/8ceabaa8b496668b7935b4ef236b43fdab3f1de9))
* detect a CID-keyed CFF font program ([c4823b1](https://github.com/ExaDev/pdf-codec/commit/c4823b14b08fe1bdf6de5e7cefef2f8aaf775640))
* vendor Carlito and Caladea TrueType font assets ([d8f4287](https://github.com/ExaDev/pdf-codec/commit/d8f42870b0d7e8c0eff31f156c2b14c95e5b0dc0))
* wire embedded font resolution into measurement and PDF text writing ([44e6ed9](https://github.com/ExaDev/pdf-codec/commit/44e6ed97fc9f7a52ed29a42c46596bacbd606bd9))

# [1.5.0](https://github.com/ExaDev/pdf-codec/compare/v1.4.2...v1.5.0) (2026-08-02)


### Features

* decode CCITT Group 4 fax-encoded images ([15c9dfd](https://github.com/ExaDev/pdf-codec/commit/15c9dfd7de56bbed3b8f944b28a853da2974d8e7))
* decrypt PDFs with an empty user password (standard security handler) ([62cb7ee](https://github.com/ExaDev/pdf-codec/commit/62cb7eea95ce8cc9ac0c91a521a757713176e2fd))
* detect stroked rects, ellipses, and lines on general vector-path read ([57d9e5a](https://github.com/ExaDev/pdf-codec/commit/57d9e5aec2587d52b00584c7a412381c6567480c))

## [1.4.2](https://github.com/ExaDev/pdf-codec/compare/v1.4.1...v1.4.2) (2026-08-02)

## [1.4.1](https://github.com/ExaDev/pdf-codec/compare/v1.4.0...v1.4.1) (2026-08-02)

# [1.4.0](https://github.com/ExaDev/pdf-codec/compare/v1.3.1...v1.4.0) (2026-08-02)


### Features

* build one file per module, add wildcard deep-import exports ([afdd1c8](https://github.com/ExaDev/pdf-codec/commit/afdd1c875b11581bc75deaa6293162cc36d924c1))

## [1.3.1](https://github.com/ExaDev/pdf-codec/compare/v1.3.0...v1.3.1) (2026-08-02)

# [1.3.0](https://github.com/ExaDev/pdf-codec/compare/v1.2.1...v1.3.0) (2026-08-02)


### Features

* ban anything but re-exports in src/index.ts ([c502d3c](https://github.com/ExaDev/pdf-codec/commit/c502d3c44d3b0332cfbbea1dba9cf35f65caeeb4))

## [1.2.1](https://github.com/ExaDev/pdf-codec/compare/v1.2.0...v1.2.1) (2026-08-02)


### Bug Fixes

* don't flag or fix an alias whose source is mutated elsewhere ([3115925](https://github.com/ExaDev/pdf-codec/commit/31159259b4a6250c96921bcc5c076b9e4c0100a9))

# [1.2.0](https://github.com/ExaDev/pdf-codec/compare/v1.1.6...v1.2.0) (2026-08-02)


### Features

* add custom pointless-reassignment autofix rule, ban re-exports outside src/index.ts ([d5ba949](https://github.com/ExaDev/pdf-codec/commit/d5ba949e390d5bd81517d401d8c030122d2dab6e))

## [1.1.6](https://github.com/ExaDev/pdf-codec/compare/v1.1.5...v1.1.6) (2026-08-02)

## [1.1.5](https://github.com/ExaDev/pdf-codec/compare/v1.1.4...v1.1.5) (2026-08-02)

## [1.1.4](https://github.com/ExaDev/pdf-codec/compare/v1.1.3...v1.1.4) (2026-08-01)

## [1.1.3](https://github.com/ExaDev/pdf-codec/compare/v1.1.2...v1.1.3) (2026-08-01)

## [1.1.2](https://github.com/ExaDev/pdf-codec/compare/v1.1.1...v1.1.2) (2026-08-01)

## [1.1.1](https://github.com/ExaDev/pdf-codec/compare/v1.1.0...v1.1.1) (2026-08-01)

# [1.1.0](https://github.com/ExaDev/pdf-codec/compare/v1.0.0...v1.1.0) (2026-08-01)


### Features

* publish pdf-codec.js and pdf-parser.js as additional npm aliases ([8ffefe3](https://github.com/ExaDev/pdf-codec/commit/8ffefe38cc25d241d9baf8c120bd86edb9c3ca25))

# 1.0.0 (2026-08-01)


### Features

* extract hand-written PDF codec into standalone pdf-codec package ([a6aec06](https://github.com/ExaDev/pdf-codec/commit/a6aec06f87facfd74dd377ab93d0314d99b1d49c))
