---
name: stem-chat
description: Explain with inline formulas, bar charts, heatmaps or simple linked plots in DSH Chat.
---

Start with the result and its assumptions. Give each paragraph one step or observation. Put the figure after the sentence that says what to look at. Continue with what the reader can infer from it. Use a heading when the task changes. Label simulated or illustrative data and include its units.

Use Markdown with dollar-delimited LaTeX for most formulas. For a compact visual beside a short passage, use a `stem-sheet` fence with `{"blocks":[{"type":"pair","text":"Short Markdown passage","visual":block}]}`. The passage comes first on narrow screens. For a dense visual, use a separate fence after the passage. A pair with `"layout":"stack"` stays vertical.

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

Generate diagrams with a transparent background and let the Chat theme supply the ink. For a textbook original, cite the source and use a Markdown image with a descriptive figure number and alt text. Use a direct image URL or a cropped workspace image for a PDF figure.

Wrap one Markdown image in a `stem-lineart` fence for verified dark-on-white monochrome line drawings, equations, or timing diagrams. Keep photos, colored plots, and images with meaningful color in plain Markdown.

Load `stem-canvas` for TikZ or CircuitikZ, control diagrams, interactive experiments, guided derivations, custom interfaces, or object revisions.
