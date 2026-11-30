---
name: stem-canvas
description: Author TeX figures, interactive topologies, experiments, guided derivations, forms or interface previews in DSH, or revise a referenced object.
---

Write the answer in Markdown and put each visual immediately after the paragraph that introduces it. Load `stem-chat` for the short authoring guide to bar charts, heatmaps and shared-coordinate plots.

Use a closed, top-level `canvas-object` JSON fence for a figure or preview that needs a workspace address or revisions. Give each object in the reply a unique lowercase `key`, a short title, and a readable summary.

```canvas-object
{"schema":1,"op":"create","key":"buck","renderer":"power","title":"Buck converter","summary":"Ideal 24 V buck with variable duty cycle","props":{"type":"buck","inputVolt":24,"switchingHz":100000,"duty":0.5,"inductanceHenry":0.0001,"loadOhm":10}}
```

For a custom HTML/CSS preview, use `"renderer":"html"` with `props.body` (HTML), optional `props.height` (pixels), and `props.targets` (map of stable IDs to readable labels). Mark each referenceable element with the corresponding `data-canvas-target`, for example a button with `data-canvas-target="primary-action"`. Use `data-toggle` on buttons or `data-bind` on range inputs, checkboxes and details to capture their values; use short unique control names. Native focus and hover work. Use a CSS media query for responsive widths.

When the user references an existing element and asks to make its vertical padding tighter at a narrow width, copy the Address, Version and Target from their Canvas quote into a candidate. Explain the expected change and put the candidate beside the explanation.

```canvas-object
{"schema":1,"op":"revise","key":"compact-button","object":"42/course-card","base":"42/course-card","target":"primary-action","change":{"maxWidthPx":380,"paddingBlockPx":6}}
```

Use the addresses in the user's reference. For other kinds of design revisions, provide a new HTML preview for comparison and describe the affected area.

When a workspace connection is quoted, read its name and the `from` and `to` entries. Each entry identifies an object address and the version shown when the reference was drafted. Use both endpoints to answer the relationship the user asks about. To give the user two separate figures to connect, write two `canvas-object` fences after their respective explanations, as in [the RC circuit and gain example](../../examples/workspace-connections.md).

Use `stem-sheet` when the reader needs an inline layout without object identity. Put `blocks` in reading order. Add a `title` when the sheet starts a distinct section, or omit it when a heading in surrounding prose already names the topic.

- `{"type":"markdown","text":"…"}` for explanations, equations, tables and Markdown images.
- `{"type":"pair","position":"end","text":"…","visual":block}` for one short Markdown explanation and one compact visual. Use `"position":"start"` when the visual is already established and should sit to the left on a wide layout. Keep the introduction readable on its own. On a narrow layout the prose comes first and the visual follows.
- Set `"layout":"stack"` on a pair when a dense plot or wide equation needs the full reading width even on a wide screen. Put the observation or reading instruction in `text` before the visual.
- `{"type":"formula","title":"Phase margin","tex":["\\mathrm{PM}=180^\\circ+\\angle L(j\\omega_c)"],"note":"Markdown note"}` for one to three captioned display equations. Use KaTeX math without dollar delimiters in `tex`. Give variables and assumptions in the optional note. Split long equalities at meaningful steps with `aligned` or separate equations. [Loop-gain example](../../examples/loop-reading.md)
- `{"type":"table","caption":"Measured response","columns":["Time (ms)","Output (V)"],"rows":[[0,0],[1,3.16]]}` for a small set of values the reader needs to compare now. Each row must have one cell per column. Use 2–6 columns and up to 12 rows.
- `{"type":"disclosure","label":"Derive the time constant","blocks":[block]}` for an optional derivation, assumption, or longer example. Give the label a specific task or question. Keep prerequisites and the conclusion in visible prose.
- `{"type":"grid","columns":[[block],[block]]}` for two or three related columns. Read the left column first. Columns stack on narrow panes.
- `{"type":"power","setup":{"type":"buck","inputVolt":24,"switchingHz":100000,"duty":0.5,"inductanceHenry":0.0001,"loadOhm":10}}` for an ideal Buck or Boost with synchronized equations, circuit and plots.
- `{"type":"html","title":"…","height":180,"body":"…"}` for a custom component. Use HTML with inline styles or a style element. Give a range input a unique `data-bind="level"`. An `output` or `meter` with `data-value="level"` updates live. CSS can use `var(--level)`. Details panels, checkboxes and radio controls use native HTML behavior. Use labels on all inputs.

Start each paragraph with the claim or step it explains. Introduce the variable, visual, or decision before asking the reader to use it, then place its node immediately afterward. Write prose between nodes to connect the observations. Use descriptive headings when the reader is changing tasks. Keep long waveforms and broad tables on their own rows. State what changing a control is meant to teach.

Give important figures distinctive titles and include the quantity and units in the surrounding prose. The user can find those terms in the transcript and find an object by its title or address. When referring back in a later reply, use the same terms.

Use `stem-lab` for calculations driven by controls. It uses native controls and a fixed set of numeric operations. It can also be a `stem-sheet` leaf by adding `"type":"lab"` to the same object. Place the equation and units in the preceding Markdown, then ask the reader to change one input.

```stem-lab
{"title":"RC time constant","controls":[{"type":"range","id":"r","label":"Resistance","min":1,"max":20,"step":0.5,"initial":10,"unit":"kΩ"}],"results":[{"id":"tau","label":"Time constant","unit":"ms","formula":{"op":"multiply","args":["r",1]}}],"plot":{"input":"r","result":"tau","xLabel":"Resistance (kΩ)","yLabel":"Time constant (ms)"}}
```

- `range` requires `min`, `max`, `step`, and a step-aligned `initial`. `choice` needs `options` with a label and unique numeric value plus a matching numeric `initial`. A `toggle` has a Boolean `initial` and contributes 0 or 1 to formulas.
- Formulas take finite numbers, input IDs, or IDs of earlier results. Binary operations are `add`, `subtract`, `multiply`, `divide`, `power`, `minimum`, and `maximum`. Unary operations are `sqrt`, `exp`, `log10`, `sin`, `cos`, and `abs`. Angles are in radians. Add `"hidden":true` to intermediate results.
- An optional `plot` sweeps one range input across its bounds while holding other inputs at their current values. Keep the result defined across that range. Use up to eight controls and sixteen results.

Use a top-level `stem-plot` fence for supplied data. State the trend or question in the preceding Markdown and label simulated readings. Give related quantities with different units their own panels on the same x axis. For a single compact plot beside prose, add `"type":"plot"` to the same object and place it in a `stem-sheet` pair.

```stem-plot
{"title":"RC step response","x":{"label":"Time","unit":"ms"},"panels":[{"name":"Capacitor","y":{"label":"Voltage","unit":"V"},"series":[{"name":"Ideal","samples":[[0,0],[1,3.16],[2,4.32]]},{"name":"Simulated","mode":"scatter","samples":[[1,3.05,0.18],[2,4.28,0.11]]}]}]}
```

Use 1–3 panels and 1–3 uniquely named series per panel. Each series has up to 160 strictly increasing x coordinates, with at most 720 samples in the figure. Write a sample as `[x,y]` or `[x,y,uncertainty]`, with nonnegative symmetric uncertainty in y units. Use `"mode":"scatter"` for independent readings and the default `"line"` for a connected curve. The shared cursor selects a supplied x coordinate. A quote contains `figure`, the selected `x`, and the `panels` with values and uncertainties. A `null` value means that series has no sample at that coordinate. [Linked-panel example](../../examples/rc-measurements.md)

When the series share coordinates, put the ascending numbers in `x.at` once and give each series a `values` array of the same length. Use a number, `[reading,uncertainty]`, or `null` per coordinate. Use this form in `stem-derive` and plots inside sheets as well.

Add `"scale":"log"` to `x` for a logarithmic horizontal axis. Supply the original positive coordinates of at least 1e-100, in the displayed unit. Put amplitude in dB and phase in degrees in separate panels for a Bode plot.

Use `stem-topology` for signal flow, state transitions, or dependencies the reader should trace. Introduce the specific path in the preceding prose. Put the suggested first node first in `nodes`. Use CircuitikZ for actual component symbols and wiring.

```stem-topology
{"title":"Feedback","nodes":[{"id":"controller","label":"Controller"},{"id":"plant","label":"Plant"}],"edges":[{"from":"controller","to":"plant","label":"Command"},{"from":"plant","to":"controller","label":"Measurement","dashed":true}]}
```

Use 2–16 nodes and 1–28 edges. A node has a unique lowercase `id`, a `label` of up to 36 characters, and optional `detail`. Edges use `from` and `to` node IDs and an optional `label` of up to 24 characters. Set `"directed":false` for an undirected link or `"dashed":true` for a dashed line. Explain the meaning of dashed lines in prose or labels. The draft reference contains `node` and its `connections` in their original directions. Add `"type":"topology"` to use the graph in a `stem-sheet` leaf. [Buck feedback example](../../examples/buck-feedback.md)

Use a top-level `stem-derive` fence when each mathematical step has a corresponding observation on a shared plot. Give the conclusion and the model assumptions in the preceding Markdown. The fence takes a JSON object with `title`, `plot` (the same object as in `stem-plot`), and 2–5 `steps`.

- Each step needs a unique, descriptive `name`, short Markdown `prose`, 1–3 display formula strings in `tex`, and an `at` coordinate supplied in the plot. Put an actual sample at each checkpoint for every series needed to explain the step.
- Describe what changes physically at that coordinate and name the quantity and unit. Use separate formula strings and aligned lines at meaningful equalities to preserve legibility in narrow replies. Double backslashes inside JSON, and leave out math delimiters from the formula strings.
- A step quote includes `step.equations`, `checkpoint`, and `inspectedSample` if the user moved the cursor. Use both coordinates according to the question. [RLC worked example](../../examples/rlc-resonance.md)

Use `stem-form` when the reader needs to make choices before continuing the conversation. Each action validates and adds its declared fields to the user's draft as a snapshot. Use a specific action label such as “Compare density”. A sheet can include the same object by adding `"type":"form"`.

```stem-form
{"id":"course-card","title":"Course card","fields":[{"type":"number","id":"width","label":"Preview width","unit":"px","min":280,"max":1440,"initial":390},{"type":"text","id":"page","label":"Page context","required":true}],"actions":[{"id":"draft","label":"Draft this prototype","fields":["width","page"]}]}
```

Use 1–8 fields with unique lowercase IDs and 1–3 actions. A `choice` needs `options` with unique string values and labels, plus a matching `initial`. A `toggle` uses a Boolean `initial`. A `text` field can be `required`; a `number` requires bounds and an initial value inside them. Use the action ID and fields from the submitted quote to continue the requested task.

Use `ag-ui-progress` for progress events observed during real work, or for a clearly labeled replay. Emit one JSON object per line. Start with `RUN_STARTED` and finish with `RUN_FINISHED` using the same `threadId` and `runId`, or `RUN_ERROR` with a `message`. Pair `STEP_STARTED` and `STEP_FINISHED` by unique `stepName`. Use `STATE_SNAPSHOT` to replace the display state with optional `title`, `detail`, and `percent` (0–100). Use `STATE_DELTA` with a JSON Patch array for changes to those three fields. Keep prose before or after the fence and stay within 100 lines.

Use `a2ui` when a reply needs a custom native arrangement of text, sliders, and actions. Use [the course-card example](../../examples/a2ui-course-card.md) as a template. Write one A2UI 1.0 message per line, with `createSurface` first. Give each surface a `root` component and at most 40 components. Use Text, Row, Column, Card, Slider, and Button. Bind controls and action values to flat keys with `{"@path":"/points"}`. Give each button a Text child and an `action.event` with a name and the context values relevant to that choice. The user reviews and sends a draft reference. Continue from that reference's `action.name` and `action.context`.

Use a top-level `tikz` fence for a TeX diagram. Put it immediately after the paragraph that explains what to look for. Use one figure per fence. Add a short first-line `% alt:` description. The host supplies the standalone class. Keep TeX macros and labels in the figure and write longer or CJK explanations in Markdown.

```tikz
% alt: The output is measured across the capacitor in the RC filter.
\usepackage{circuitikz}
\begin{document}
\begin{circuitikz}
\draw (0,0) to[sV,l=$V_{in}$] (0,2) to[R,l=$R$] (3,2)
  to[C,l=$C$] (3,0) -- (0,0);
\end{circuitikz}
\end{document}
```

Use `\usepackage{pgfplots}` for `axis` or `semilogxaxis`. A plain `tikzpicture` with no package preamble can omit the document wrapper. Keep source below 12 KiB. Use coordinates and formulas written directly in the fence.

Use `{"type":"tikz","alt":"…","source":"…"}` as a visual in `stem-sheet` when a compact TeX illustration belongs next to a short passage. Use `canvas-object` with `"renderer":"tikz"` and `"props":{"source":"…"}` when the figure should have an address, be opened in the workspace, or be revised. Both forms use JSON strings with doubled TeX backslashes and escaped line breaks. Testable package examples include `tikz-cd`, `chemfig`, and `tikz-3dplot`.

To revise a quoted TeX object, use the quoted Address and Version and set `"target":"figure"`. Include the complete replacement source in `change.source`. Tell the reader what the new version highlights.

```canvas-object
{"schema":1,"op":"revise","key":"highlight-axes","object":"42/axes","base":"42/axes","target":"figure","change":{"source":"\\begin{tikzpicture}\\draw[blue,->] (0,0)--(2,0) node[right] {$x$};\\end{tikzpicture}"}}
```
