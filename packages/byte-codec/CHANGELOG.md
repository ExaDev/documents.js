## [2.1.4](https://github.com/ExaDev/documents.js/compare/byte-codec%402.1.3...byte-codec%402.1.4) (2026-12-21)

### Bug Fixes

* **byte-codec:** read MathType MT Extra's characters in a PDF's text ([cee9d47](https://github.com/ExaDev/documents.js/commit/cee9d47bf8e5a319c02b90c8fa6800630e02b27e))

## [2.1.3](https://github.com/ExaDev/documents.js/compare/byte-codec%402.1.2...byte-codec%402.1.3) (2026-12-21)

### Code Refactoring

* **byte-codec:** hold the symbol-font character tables for every format to read ([6a43004](https://github.com/ExaDev/documents.js/commit/6a4300491345bcf43b6f6d3ad8005dd8e03822c2))

## [2.1.2](https://github.com/ExaDev/documents.js/compare/byte-codec%402.1.1...byte-codec%402.1.2) (2026-12-03)

### Tests

* **byte-codec:** push and decode a list without spreading it into the call ([62073e4](https://github.com/ExaDev/documents.js/commit/62073e4bf9da36f06201620ab66da21d83f2ebb4))

## [2.1.1](https://github.com/ExaDev/documents.js/compare/byte-codec%402.1.0...byte-codec%402.1.1) (2026-11-25)

### Reverts

* **deps:** restore the dependency set before the 55-update bump that broke main ([2f450ce](https://github.com/ExaDev/documents.js/commit/2f450ce714cd9d27c46638f3e5361001641d3a9b))

### Build System

* **deps:** bump the minor-and-patch group across 1 directory with 55 updates ([13242be](https://github.com/ExaDev/documents.js/commit/13242bebca2e6da058b55fa29ade1b801df6a186))

## [2.1.0](https://github.com/ExaDev/documents.js/compare/byte-codec%402.0.3...byte-codec%402.1.0) (2026-11-17)

### Features

* **byte-codec:** filter a PNG's rows from a callback, and encode without an interleaved copy ([8f2be29](https://github.com/ExaDev/documents.js/commit/8f2be290ac901e4c1e3208328ce4bfbccdde5dc8))

### Performance Improvements

* **byte-codec:** encode a PNG's truecolour form before its palette ([b16234b](https://github.com/ExaDev/documents.js/commit/b16234bb20034770fc2f0e9bf9049befcf334ca8))

## [2.0.3](https://github.com/ExaDev/documents.js/compare/byte-codec%402.0.2...byte-codec%402.0.3) (2026-11-08)

### Documentation

* name the pnpm version by its source, not its number ([0be21b9](https://github.com/ExaDev/documents.js/commit/0be21b9f6b6a54c7781a8cd6928ce3667d7a5f56))

## [2.0.2](https://github.com/ExaDev/documents.js/compare/byte-codec%402.0.1...byte-codec%402.0.2) (2026-09-25)

### Bug Fixes

* **byte-codec:** name magic numbers in bytes/, image/, and most of text/ ([5cbac8f](https://github.com/ExaDev/documents.js/commit/5cbac8fd490b58e7aa3ccab00f8fe7f8517ca629))
* **byte-codec:** name magic numbers in image/png-decode.ts and text/decode-dbcs.ts ([38a5d13](https://github.com/ExaDev/documents.js/commit/38a5d13d62aa6c025e45ef5bcea90a39970e9663))

## [2.0.1](https://github.com/ExaDev/documents.js/compare/byte-codec%402.0.0...byte-codec%402.0.1) (2026-09-24)

### Bug Fixes

* **byte-codec:** enable max-lines ([926148c](https://github.com/ExaDev/documents.js/commit/926148cdeeaed388274f689a1ca53c1c46e05959))

### Tests

* **byte-codec:** cover expectMalformed and the pointer boundary search helpers directly ([019e0e5](https://github.com/ExaDev/documents.js/commit/019e0e581ec1a8d83236732a8798ea48efefa986))

## [2.0.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.10.1...byte-codec%402.0.0) (2026-09-24)

### ⚠ BREAKING CHANGES

* **byte-codec:** appendCodePoint's exported signature changes from
  (units: number[], codePoint: number) to (sink: CodeUnitSink, codePoint:
  number). No package in this workspace calls it directly; every caller was
  one of this package's own decoders, updated in the same change.

### Bug Fixes

* **byte-codec:** thread appendCodePoint's accumulator through a sink object ([ca94560](https://github.com/ExaDev/documents.js/commit/ca94560177eb9233f1ee5e5519b38eacb94077f3))

## [1.10.1](https://github.com/ExaDev/documents.js/compare/byte-codec%401.10.0...byte-codec%401.10.1) (2026-09-23)

### Bug Fixes

* **byte-codec:** type onWarning test mocks to genuinely return void ([08cc1c4](https://github.com/ExaDev/documents.js/commit/08cc1c49d71f36562396e7547bc76c174dc97735)), references [ExaDev/documents.js#1275](https://github.com/ExaDev/documents.js/issues/1275)

## [1.10.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.9.0...byte-codec%401.10.0) (2026-09-23)

### Features

* **byte-codec:** decode ISO-2022-JP's stateful escape-sequence encoding in decodeText ([afa58eb](https://github.com/ExaDev/documents.js/commit/afa58ebb83e7d601dfb6dedf16c92088b35c19bf))

### Bug Fixes

* **byte-codec:** read JIS0208 through pointerCodePoint in ISO-2022-JP ([c21e535](https://github.com/ExaDev/documents.js/commit/c21e535500cde57ef7fa2ea498825b0458e8ce57))

## [1.9.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.8.1...byte-codec%401.9.0) (2026-09-23)

### Features

* **byte-codec:** decode Shift_JIS, EUC-JP, EUC-KR, GBK, gb18030 and Big5 in decodeText ([3863db5](https://github.com/ExaDev/documents.js/commit/3863db5ea60768b348c878b8a804df2a3ca70436)), references [ExaDev/documents.js#1388](https://github.com/ExaDev/documents.js/issues/1388)
* **byte-codec:** generate WHATWG index tables for legacy multi-byte CJK encodings ([22b5270](https://github.com/ExaDev/documents.js/commit/22b52700f847d60ee73d7fe8c7bd73dd7fcf6b12))

### Bug Fixes

* **byte-codec:** drop the dead odd-length guard from dbcs-tables.ts's astral map ([61a1297](https://github.com/ExaDev/documents.js/commit/61a1297a2b9d89ffde7551b3f48fbc2a000b63df))
* **byte-codec:** store DBCS index tables as strings instead of number arrays ([cd51602](https://github.com/ExaDev/documents.js/commit/cd5160254cd7157f8ad9e7e0c953b53f2174dbd8))

### Tests

* **byte-codec:** give exhaustive DBCS table sweeps a longer timeout ([7cfd290](https://github.com/ExaDev/documents.js/commit/7cfd290572e01d0997cba7449b02b9bb309a0f1b))

## [1.8.1](https://github.com/ExaDev/documents.js/compare/byte-codec%401.8.0...byte-codec%401.8.1) (2026-09-22)

### Bug Fixes

* **workspace:** replace the spaced double-hyphen dash substitute with a real em-dash workspace-wide ([c42a9c7](https://github.com/ExaDev/documents.js/commit/c42a9c7e0bc7cd87456ca72204a5ac423a7ca341))

## [1.8.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.7.0...byte-codec%401.8.0) (2026-09-21)

### Features

* **byte-codec:** accept every WHATWG legacy single-byte encoding in decodeText's declared option ([83010c9](https://github.com/ExaDev/documents.js/commit/83010c95c0bf70c95d0cd7a50510e71af07dca97))
* **byte-codec:** export a byte order mark detector ([2e87a0d](https://github.com/ExaDev/documents.js/commit/2e87a0d2de77a8aa21c34446bf7a204e46664da2))
* **byte-codec:** resolve a document's declared encoding label onto a decodeText encoding ([06a69ae](https://github.com/ExaDev/documents.js/commit/06a69ae84bc78f6392e805613957be0fc6c14766))

## [1.7.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.6.3...byte-codec%401.7.0) (2026-09-21)

### Features

* **byte-codec:** decode text by detecting its character encoding ([1bca454](https://github.com/ExaDev/documents.js/commit/1bca4547101e11f8c4c1c3aec1a3f81c224e1a77))

### Bug Fixes

* **byte-codec:** judge a UTF-16 reading on the characters it produced ([06fa519](https://github.com/ExaDev/documents.js/commit/06fa5197ea8d146b582a1ab0da9f899570d6a7b2))

### Code Refactoring

* **byte-codec:** state the ASCII and unit-parity checks in observable terms ([b82c0c5](https://github.com/ExaDev/documents.js/commit/b82c0c54b24ed987b099a25291050c56c220073d))

### Documentation

* **byte-codec:** describe how decodeText settles an encoding ([2f6afa2](https://github.com/ExaDev/documents.js/commit/2f6afa22cdb07e713c6761deb4904f72724d1f9f))
* **byte-codec:** note that the supported set also bounds what can be declared ([1cd08a5](https://github.com/ExaDev/documents.js/commit/1cd08a56a7d9c8d0beefca1e056bdfb708ed0250))

### Tests

* **byte-codec:** decode windows-1252, UTF-16 and UTF-32 inside a workerd isolate ([5a730c8](https://github.com/ExaDev/documents.js/commit/5a730c8a53d772708267e02fd393bb654ed63848))

## [1.6.3](https://github.com/ExaDev/documents.js/compare/byte-codec%401.6.2...byte-codec%401.6.3) (2026-09-20)

### Documentation

* make a hand-typed scoped mutation run find its package's Stryker config ([ed3297b](https://github.com/ExaDev/documents.js/commit/ed3297b6aa71b2d94913519e6960537ca5ac0f61))

## [1.6.2](https://github.com/ExaDev/documents.js/compare/byte-codec%401.6.1...byte-codec%401.6.2) (2026-09-20)

### Styles

* write the base64 module's own prose without a double hyphen ([c58e8b5](https://github.com/ExaDev/documents.js/commit/c58e8b5035dfbe940aeff377773948b7e5c5c8c1))

## [1.6.1](https://github.com/ExaDev/documents.js/compare/byte-codec%401.6.0...byte-codec%401.6.1) (2026-09-20)

### Bug Fixes

* **markdown-codec:** stop importing base64 from a module that no longer exports it ([8aed93d](https://github.com/ExaDev/documents.js/commit/8aed93d64b6354249a3aedf4a7b9a97a1bbaf58c))

## [1.6.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.5.8...byte-codec%401.6.0) (2026-09-20)

### Features

* **byte-codec:** add shared base64 encode and decode over bytes ([6061c9f](https://github.com/ExaDev/documents.js/commit/6061c9f48558e82a72a6df8cecf3169e4efef9dc))

## [1.5.8](https://github.com/ExaDev/documents.js/compare/byte-codec%401.5.7...byte-codec%401.5.8) (2026-09-20)

### Performance Improvements

* **byte-codec:** decode PNG rows without a new array per row or per pixel ([37453f8](https://github.com/ExaDev/documents.js/commit/37453f83ce9c66a766d9c8d2d78fe7f5d1592da3))

### Tests

* **byte-codec:** check decodePng against a reference for every colour type and bit depth ([9148352](https://github.com/ExaDev/documents.js/commit/9148352a2ba178409a198018ff6eaac406bda7e6))

## [1.5.7](https://github.com/ExaDev/documents.js/compare/byte-codec%401.5.6...byte-codec%401.5.7) (2026-09-20)

### Performance Improvements

* **byte-codec:** filter and score each PNG row in one pass over padded rows ([b2fd4ba](https://github.com/ExaDev/documents.js/commit/b2fd4bac7dfdd4b19e70ad80177d637e7ad48496))

## [1.5.6](https://github.com/ExaDev/documents.js/compare/byte-codec%401.5.5...byte-codec%401.5.6) (2026-09-20)

### Performance Improvements

* **byte-codec:** stop building an index array for every scanline and every pixel ([80df3e5](https://github.com/ExaDev/documents.js/commit/80df3e5ba6e45582d9e372c8e973a915ce684263))

### Tests

* **byte-codec:** pin the PNG scanline filters and the encode and decode path ([d7913ba](https://github.com/ExaDev/documents.js/commit/d7913babaa5a9714a07aa09eabd9de4f62fd9724))

## [1.5.5](https://github.com/ExaDev/documents.js/compare/byte-codec%401.5.4...byte-codec%401.5.5) (2026-09-14)

### Miscellaneous Chores

* bump pinned pnpm to 12.4.1 across the workspace ([4e81c2d](https://github.com/ExaDev/documents.js/commit/4e81c2dfdb08fff226c20a0f267baffa87758e0f))
* **lint:** except each package's own measured eslint-config 2.12.1 debt ([11c35bc](https://github.com/ExaDev/documents.js/commit/11c35bc61db74c68b4be725c34452509fba00c2a))

## [1.5.4](https://github.com/ExaDev/documents.js/compare/byte-codec%401.5.3...byte-codec%401.5.4) (2026-09-13)

### Tests

* **byte-codec:** raise the 256/257-colour PNG encode tests' timeout to 60s ([96a9d9c](https://github.com/ExaDev/documents.js/commit/96a9d9c24f59fb246f9a648ac9077725ebdaf859))

## [1.5.3](https://github.com/ExaDev/documents.js/compare/byte-codec%401.5.2...byte-codec%401.5.3) (2026-09-13)

### Code Refactoring

* **byte-codec:** bound the JPEG marker scan by the data itself ([9a23cd2](https://github.com/ExaDev/documents.js/commit/9a23cd2d17143907758b0cee14bf6a8c09870c5f))
* **byte-codec:** bound the tolerant-inflate recovery ladder by the data itself ([9d9f574](https://github.com/ExaDev/documents.js/commit/9d9f574879acc0e2288b583d072d852257d08474))
* **byte-codec:** drop ByteWriter.writeBytes's redundant empty-chunk guard ([bc894e5](https://github.com/ExaDev/documents.js/commit/bc894e5c1c30559b9eb4a9571bfb33335b9e2ac9))
* **byte-codec:** eliminate redundant loop bounds and branches in PNG decoding ([ddcad7c](https://github.com/ExaDev/documents.js/commit/ddcad7c6e3f54d703f380304a1133bbc629bd8fe))
* **byte-codec:** pack the palette-detection key as a bitfield and drop redundant loop bounds ([fa20eb6](https://github.com/ExaDev/documents.js/commit/fa20eb679e7decf6882b25eea8c35ee8a5e96c5f))
* **byte-codec:** restate PNG filter tie-breaking and loop bounds without pairwise comparisons ([f5c1130](https://github.com/ExaDev/documents.js/commit/f5c11307aee3a026df3bf0e5193dc023078760fc))

### Tests

* **byte-codec:** cover a JPEG marker scan that runs out of bytes with no EOI ([0f851b8](https://github.com/ExaDev/documents.js/commit/0f851b865558be03986c0c1323a5258c110b746b))

### Miscellaneous Chores

* **byte-codec:** describe the mutation gate without referencing disable comments ([48351e2](https://github.com/ExaDev/documents.js/commit/48351e2bedee5e5d6473a7320bfecbbd1eda0872))

## [1.5.2](https://github.com/ExaDev/documents.js/compare/byte-codec%401.5.1...byte-codec%401.5.2) (2026-09-12)

### Tests

* **byte-codec:** reach a 100% mutation score ([e68567c](https://github.com/ExaDev/documents.js/commit/e68567ca87f4aa1ae0b03ce812b0e801d6877be4))

## [1.5.1](https://github.com/ExaDev/documents.js/compare/byte-codec%401.5.0...byte-codec%401.5.1) (2026-09-11)

### Code Refactoring

* load stryker.config.ts directly instead of a jiti .mjs bootstrap ([4221520](https://github.com/ExaDev/documents.js/commit/42215205caa1c8fc6368ed38729d15836bdd613b))

## [1.5.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.4.2...byte-codec%401.5.0) (2026-09-11)

### Features

* **ci:** gate each measured package on its first CI mutation baseline ([9f8fa69](https://github.com/ExaDev/documents.js/commit/9f8fa6947795b2089bed03c936691893643ce2ae))

## [1.4.2](https://github.com/ExaDev/documents.js/compare/byte-codec%401.4.1...byte-codec%401.4.2) (2026-09-10)

### Documentation

* state the npm aliases as registered and republishing ([8bb4de8](https://github.com/ExaDev/documents.js/commit/8bb4de80a954b7dc728776a761cf63a344eb6f71))

## [1.4.1](https://github.com/ExaDev/documents.js/compare/byte-codec%401.4.0...byte-codec%401.4.1) (2026-09-08)

### Bug Fixes

* **hooks:** remove stale per-package lint-staged fields ([1b85b5a](https://github.com/ExaDev/documents.js/commit/1b85b5a545fb9762879310ed4ea73b68fa73d00d))

### Miscellaneous Chores

* **deps:** pin every workspace dependency to an exact fixed version ([6a38142](https://github.com/ExaDev/documents.js/commit/6a38142facc043dfa499573f37431d3b32ff602e))

## [1.4.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.3.0...byte-codec%401.4.0) (2026-09-06)

### Features

* **byte-codec:** encode indexed-colour PNGs when the palette is small enough ([3693ff9](https://github.com/ExaDev/documents.js/commit/3693ff917d80d73409a07a57e17aefb31c8c023e))

### Bug Fixes

* **byte-codec:** bound encodePng's pixel count, not just each dimension ([fcd60a9](https://github.com/ExaDev/documents.js/commit/fcd60a96d22c5f09fa3a70ddb5a57c072cd12b6c))
* **byte-codec:** default a missing PNG sample to 0 in detectPalette, matching writeTruecolorPng ([dd08e0b](https://github.com/ExaDev/documents.js/commit/dd08e0bcd28cdfeedae855bdc9da07652c8b8932))
* **byte-codec:** encode both indexed and truecolour, keep whichever is smaller ([2e56095](https://github.com/ExaDev/documents.js/commit/2e560954dbd7a2377f8fdf548669413979157582))
* **byte-codec:** reject a PNG width or height at or above 2^31 ([6b1d6f9](https://github.com/ExaDev/documents.js/commit/6b1d6f9d64a2215b38cfe19faed7d9a168159bfe))
* **byte-codec:** reject a zero-dimension image outright instead of an invalid truecolour fallback ([c956c70](https://github.com/ExaDev/documents.js/commit/c956c70685381eb82029feff49d1875b7ac1ecf3))
* **byte-codec:** reject NaN and fractional PNG dimensions, not just non-positive ones ([6f38a41](https://github.com/ExaDev/documents.js/commit/6f38a41f5df187d4891edc2fd3ba5723b84b6547))
* **byte-codec:** reject the indexed path for a zero-dimension image ([6128620](https://github.com/ExaDev/documents.js/commit/6128620963d6a60463eef7880f9fffc2a65ea1f2))
* **byte-codec:** stop encodePng emitting an invalid zero-length tRNS chunk ([c89d64f](https://github.com/ExaDev/documents.js/commit/c89d64f8a9b1df1b385d17302bd0a10839b61f9a))

### Documentation

* **byte-codec:** cite libpng's real source instead of an in-file verification that doesn't exist ([7268133](https://github.com/ExaDev/documents.js/commit/7268133c42e08f7e4c6117b3a9d67d561d9aeb54))
* **byte-codec:** correct PNG_MAX_PIXELS comment's sensor and timing claims ([00a6dec](https://github.com/ExaDev/documents.js/commit/00a6dec2a404be6547462d15769bc682a326f362))
* **byte-codec:** describe encodePng's indexed-colour output ([66f175f](https://github.com/ExaDev/documents.js/commit/66f175f1a8780c3a1e704c6f8295c7da72a08eef))
* **byte-codec:** document encodePng's throw-on-invalid-dimensions behaviour ([b507acd](https://github.com/ExaDev/documents.js/commit/b507acd7d90ea9ff93ccd614030d464bd73de4ef))
* **byte-codec:** fix a fabricated libpng quote and a PNG-spec misattribution ([6105940](https://github.com/ExaDev/documents.js/commit/6105940508fe506c6c1437410a5c73aa1839ac7d))
* **byte-codec:** fix a reintroduced IHDR spec-section citation ([96b3759](https://github.com/ExaDev/documents.js/commit/96b37591252d6ecf4f3cda9b9b35bd22e2296a25))
* **byte-codec:** note encodePng's double-encode cost for indexed-eligible images ([d55c978](https://github.com/ExaDev/documents.js/commit/d55c978eae981c0b67fc3233fd24370bd3833cb8))

### Tests

* **byte-codec:** cover a short data or alpha plane through the indexed PNG path ([62d3334](https://github.com/ExaDev/documents.js/commit/62d3334c43caf06e7ded0f7f2966099feb15c81a))
* **byte-codec:** cover generic PNG round-trips and cross-check IDAT against Node's own zlib ([e57fca0](https://github.com/ExaDev/documents.js/commit/e57fca091a2554029616122b924b4913869783a9))
* **byte-codec:** cover NaN and fractional dimensions in the invalid-dimension regression test ([491dc18](https://github.com/ExaDev/documents.js/commit/491dc185e392b2a18d748f75497d7a12ff849667))
* **byte-codec:** give the 256-colour indexed-selection test a longer timeout ([a9d2eb8](https://github.com/ExaDev/documents.js/commit/a9d2eb84f4fe03ac38177c7f162aeb2e746676fc))

## [1.3.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.2.2...byte-codec%401.3.0) (2026-09-06)

### Features

* **workspace:** add per-package Stryker mutation testing configuration ([ff3eacc](https://github.com/ExaDev/documents.js/commit/ff3eacc124577b163a1c13a63b83484d9611ae5a))

### Bug Fixes

* **workspace:** drop the unused per-package @stryker-mutator/api dependency ([69270b6](https://github.com/ExaDev/documents.js/commit/69270b6e7ad7163c3b76cd085f4e5f367433994c))

## [1.2.2](https://github.com/ExaDev/documents.js/compare/byte-codec%401.2.1...byte-codec%401.2.2) (2026-09-06)

### Build System

* typecheck test/workers across every package where it is currently clean ([f340428](https://github.com/ExaDev/documents.js/commit/f340428b51a669010c0c4e5edb4310fe6ea4789a)), closes [#1021](https://github.com/ExaDev/documents.js/issues/1021)

## [1.2.1](https://github.com/ExaDev/documents.js/compare/byte-codec%401.2.0...byte-codec%401.2.1) (2026-09-05)

### Continuous Integration

* add the missing _test:coverage script to nine packages ([bc658d0](https://github.com/ExaDev/documents.js/commit/bc658d094b6ffbd0616cc225c57d5c0595374172))

## [1.2.0](https://github.com/ExaDev/documents.js/compare/byte-codec%401.1.13...byte-codec%401.2.0) (2026-08-24)

### Features

* **eslint:** enable strictTypeChecked across the workspace ([67eec04](https://github.com/ExaDev/documents.js/commit/67eec04a380b25142f5d1afd11cb9906ff2cfd5f))
* **eslint:** lint JSON, Markdown, and YAML alongside the TypeScript ([016b127](https://github.com/ExaDev/documents.js/commit/016b127119733c50aa7694bad6265e9bc26bb215))

### Code Refactoring

* clear what strictTypeChecked's non-deviated rules found ([92a9fc9](https://github.com/ExaDev/documents.js/commit/92a9fc98f76244fca3a42ff0a12312ab0ce1a79b))
* **eslint:** put type-aware linting on the last six packages ([384e3be](https://github.com/ExaDev/documents.js/commit/384e3be118c912ba811bb9b00767ef689417deab))
* **tsconfig:** share the strict compiler options through one base config ([43af382](https://github.com/ExaDev/documents.js/commit/43af382f726d7d42754ac0b6bf6d91b0ae302e25))

### Styles

* format the workspace with prettier ([56c3a1d](https://github.com/ExaDev/documents.js/commit/56c3a1dd1b0f05fbeccfc9b5e8b1d27ca97486b4))

### Miscellaneous Chores

* **deps:** drop the dependencies each package no longer uses ([80094aa](https://github.com/ExaDev/documents.js/commit/80094aa6db412392ef6e6457014d5963a5e910a7))

## [1.1.13](https://github.com/ExaDev/documents.js/compare/byte-codec@1.1.12...byte-codec@1.1.13) (2026-08-20)

## [1.1.12](https://github.com/ExaDev/documents.js/compare/byte-codec@1.1.11...byte-codec@1.1.12) (2026-08-20)

## [1.1.11](https://github.com/ExaDev/documents.js/compare/byte-codec@1.1.10...byte-codec@1.1.11) (2026-08-20)


### Bug Fixes

* point package homepage and bugs URLs at the monorepo, not the old standalone repos ([1b605e8](https://github.com/ExaDev/documents.js/commit/1b605e846393f417001227758a8606347c04e219))

## [1.1.10](https://github.com/ExaDev/documents.js/compare/byte-codec@1.1.9...byte-codec@1.1.10) (2026-08-20)

## [1.1.9](https://github.com/ExaDev/byte-codec/compare/v1.1.8...v1.1.9) (2026-08-12)

## [1.1.8](https://github.com/ExaDev/byte-codec/compare/v1.1.7...v1.1.8) (2026-08-12)

## [1.1.7](https://github.com/ExaDev/byte-codec/compare/v1.1.6...v1.1.7) (2026-08-12)

## [1.1.6](https://github.com/ExaDev/byte-codec/compare/v1.1.5...v1.1.6) (2026-08-12)

## [1.1.5](https://github.com/ExaDev/byte-codec/compare/v1.1.4...v1.1.5) (2026-08-12)

## [1.1.4](https://github.com/ExaDev/byte-codec/compare/v1.1.3...v1.1.4) (2026-08-09)

## [1.1.3](https://github.com/ExaDev/byte-codec/compare/v1.1.2...v1.1.3) (2026-08-06)

## [1.1.2](https://github.com/ExaDev/byte-codec/compare/v1.1.1...v1.1.2) (2026-08-06)

## [1.1.1](https://github.com/ExaDev/byte-codec/compare/v1.1.0...v1.1.1) (2026-08-06)

# [1.1.0](https://github.com/ExaDev/byte-codec/compare/v1.0.10...v1.1.0) (2026-08-06)


### Features

* cache typecheck/lint/test/build tasks with turbo ([ea8abe8](https://github.com/ExaDev/byte-codec/commit/ea8abe89f568bc8a3682bc3b7405ee0e4c83463c))

## [1.0.10](https://github.com/ExaDev/byte-codec/compare/v1.0.9...v1.0.10) (2026-08-06)

## [1.0.9](https://github.com/ExaDev/byte-codec/compare/v1.0.8...v1.0.9) (2026-08-06)

## [1.0.8](https://github.com/ExaDev/byte-codec/compare/v1.0.7...v1.0.8) (2026-08-06)

## [1.0.7](https://github.com/ExaDev/byte-codec/compare/v1.0.6...v1.0.7) (2026-08-06)

## [1.0.6](https://github.com/ExaDev/byte-codec/compare/v1.0.5...v1.0.6) (2026-08-06)

## [1.0.5](https://github.com/ExaDev/byte-codec/compare/v1.0.4...v1.0.5) (2026-08-06)

## [1.0.4](https://github.com/ExaDev/byte-codec/compare/v1.0.3...v1.0.4) (2026-08-05)

## [1.0.3](https://github.com/ExaDev/byte-codec/compare/v1.0.2...v1.0.3) (2026-08-05)


### Bug Fixes

* make sibling-notification dispatch resilient ([eb7b3e7](https://github.com/ExaDev/byte-codec/commit/eb7b3e77d619148ca43afe21d546e25a0142022e))

## [1.0.2](https://github.com/ExaDev/byte-codec/compare/v1.0.1...v1.0.2) (2026-08-05)


### Bug Fixes

* remove unused imports in rename-dts script ([f5f358c](https://github.com/ExaDev/byte-codec/commit/f5f358c130687bfa366ad2f6508ddc02db183f28))
* rename hashed dts files in build step for tsdown 0.12 compat ([5a055bd](https://github.com/ExaDev/byte-codec/commit/5a055bdf7a834d9876a096a3ad3d69c3d8e3e813))
* upgrade tsdown to 0.22 for clean declaration filenames ([3e5c3e4](https://github.com/ExaDev/byte-codec/commit/3e5c3e4913e4a17c756b4d9a152630633c3ae8a5))

## [1.0.1](https://github.com/ExaDev/byte-codec/compare/v1.0.0...v1.0.1) (2026-08-05)


### Bug Fixes

* add files field and prepublishOnly build step ([ab5a6bb](https://github.com/ExaDev/byte-codec/commit/ab5a6bb071591b040e53a090201371b949c64dcd))

# 1.0.0 (2026-08-05)


### Bug Fixes

* ci test and smoke steps for byte-codec's script set ([a64531d](https://github.com/ExaDev/byte-codec/commit/a64531df7cec8969ffe2f99cb4b100020b549ad4))
* ci yaml — remove stray key, fix job name, correct alias ([c1c6291](https://github.com/ExaDev/byte-codec/commit/c1c629166831899be2b07f761fafdd130babbe78))


### Features

* initial byte-codec package — generic byte/image utilities ([698c6ab](https://github.com/ExaDev/byte-codec/commit/698c6abd755e72e40759569a3ffa6b0f2f5d9f21))
