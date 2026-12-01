---
name: stem-chat
description: Explain with inline formulas, code-rendered images, textbook figures, or charts in DSH Chat.
---

Start with the result and its assumptions. Give each paragraph one step or observation. Put the figure after the sentence that says what to look at. Continue with what the reader can infer from it. Use a heading when the task changes. Label simulated or illustrative data and include its units.

Use Markdown with dollar-delimited LaTeX for most formulas. For a compact visual beside a short passage, use a `stem-sheet` fence with `{"blocks":[{"type":"pair","text":"Short Markdown passage","visual":block}]}`. The passage comes first on narrow screens. For a dense visual, use a separate fence after the passage. A pair with `"layout":"stack"` stays vertical.

For a downloadable static image, use one closed fence after the reading cue. Use `tikz` for diagrams and `latex-figure` for compact LaTeX fragments such as `\[\frac{1}{1+sRC}\]` or a `tabular`. Start the TeX with `% alt: ...`. Use `html-figure 420x112` for static HTML or SVG sized inside that pixel canvas and start with `<!-- alt: ... -->`. Use inline grid/flex styles or SVG paths, `currentColor` for theme ink, and a transparent root. Keep HTML self-contained with no scripts, remote assets or stylesheets. See [code figures](../../examples/code-figures.md).

Use a closed `stem-chart` JSON fence for categorical comparisons and numeric matrices. Add `"type":"chart"` to embed the same object in a sheet.

```stem-chart
{"kind":"bar","title":"Peak temperature change","unit":"°C","rows":[["Wider copper",-4.2],["Faster fan",-1.8]]}
```

```stem-chart
{"kind":"heatmap","title":"Hotspot temperature","unit":"°C","columns":["50%","100%"],"rows":[["Room",48,63],["Warm",58,null]]}
```

Rows and columns need unique labels. Use 1–12 rows and 2–8 heatmap columns. A heatmap row starts with its label and has one number or `null` (unmeasured) per column.

For line or scatter data on a shared x axis, write the x coordinates once, in increasing order. Each series has one value per coordinate. A value is a number, `[reading,uncertainty]` with nonnegative uncertainty, or `null` for a missing sample. Use `"mode":"scatter"` for independent readings. For log plots, add `"scale":"log"` to `x` and use positive x coordinates.

```stem-plot
{"title":"RC step","x":{"label":"Time","unit":"ms","at":[0,1,2]},"panels":[{"name":"Output","y":{"label":"Voltage","unit":"V"},"series":[{"name":"Model","values":[0,3.16,4.32]}]}]}
```

Use the publisher's image URL for a textbook figure. For a PDF, render its page region to a workspace PNG with the bundled `tools/pdf-figure.py` (Python with PyMuPDF) or an available PDF renderer. Run the tool from the session workspace with `--page N --clip LEFT TOP RIGHT BOTTOM --output ./figures/name.png --alt "Figure description"`. Pages start at 1. Bounds are in PDF points from the displayed page's upper left. Inspect the crop for axes, labels and subfigures, then paste the emitted Markdown after the reading cue and cite the original.

For an op-amp or rectifier figure, look up the chapter and figure number in the [electronics inventory](../../research/模电与电力电子教材图清单.json). Use the listed image or PDF crop for textbook comparison. For a derivation, use short CircuitikZ topology or PGFPlots expressions as in the [electronics example](../../examples/electronics-textbook-reading.md). Keep synchronous circuit and waveform panels together.

For trusses, orbital and bond diagrams, or distribution plots, look up the [textbook inventory](../../research/静力学化学统计教材图清单.json). See the [reading example](../../examples/stem-textbook-reading.md) for Chemfig, force notation, probability axes and a table of symbols and units.

Use `stem-lineart` (export with `--lineart`) for dark-on-white monochrome drawings. Use `stem-lineart contrast` (`--contrast`) to lift dark ink in a transparent color figure. Use plain Markdown for photos and opaque color figures. When an SVG is tiny or sizes itself in percentages, add a width such as `stem-lineart contrast 330px` or use `stem-lineart original 330px` to keep the original pixels. Use the catalog's `widthPx` when listed.

Load `stem-canvas` for TeX package examples, control diagrams, interactive experiments, guided derivations, custom interfaces, or object revisions.
