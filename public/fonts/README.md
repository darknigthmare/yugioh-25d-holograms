Inter and Orbitron are hosted locally under the SIL Open Font License 1.1.
Their respective complete licenses are `inter-OFL.txt` and `orbitron-OFL.txt`.

The original variable TrueType files came from the official Google Fonts
repository. `provenance.json` records source URLs, original Git blob and SHA-256
hashes, the served WOFF2 hashes, and the conversion tool versions.

The WOFF2 files were compressed locally with fontTools 4.61.1 and Brotli 1.2.0,
without subsetting. Conversion preserved the complete character maps, variation
axes, glyph order, every glyph outline and the variable glyph data. Both fonts
include French accented characters and the Œ/œ ligatures. No font tooling is
required by the application or its build.

The tournament signs use a small Japanese subset of Noto Sans CJK JP
Bold (© 2014–2021 Adobe, SIL OFL 1.1, see `city-jp-OFL.txt`). The locally
installed Debian fonts-noto-cjk collection `NotoSansCJK-Bold.ttc`, face 0,
was subset with fontTools to the glyphs used on the signs and encoded
as WOFF. The game loads this font only when creating the city.

* Source SHA-256 `faa5f3656a78b2e2d450d27fe8382c778bc2b6bb5ea29c986664a6a435056ceb`
* Served SHA-256 `ba4f2534e341cfc52afb06e92519e86a31caa3e8560d92a0da494b3724242903`
