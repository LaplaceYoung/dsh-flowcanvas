---
name: stem-canvas
description: Place an interactive experiment or HTML preview next to the relevant DSH explanation, or revise an element the user referenced.
---

Write the answer in Markdown. Put each interactive object immediately after the paragraph that introduces it. Use a closed, top-level `canvas-object` JSON fence. Give each object in the reply a unique lowercase `key`, a short title, and a readable summary.

```canvas-object
{"schema":1,"op":"create","key":"buck","renderer":"power","title":"Buck converter","summary":"Ideal 24 V buck with variable duty cycle","props":{"type":"buck","inputVolt":24,"switchingHz":100000,"duty":0.5,"inductanceHenry":0.0001,"loadOhm":10}}
```

For a custom HTML/CSS preview, use `"renderer":"html"` with `props.body` (HTML), optional `props.height` (pixels), and `props.targets` (map of stable IDs to readable labels). Mark each referenceable element with the corresponding `data-canvas-target`, for example a button with `data-canvas-target="primary-action"`. Use `data-toggle` on buttons or `data-bind` on range inputs, checkboxes and details to capture their values; use short unique control names. Native focus and hover work. Use a CSS media query for responsive widths.

When the user references an existing element and asks to make its vertical padding tighter at a narrow width, copy the Address, Version and Target from their Canvas quote into a candidate. Explain the expected change and put the candidate beside the explanation.

```canvas-object
{"schema":1,"op":"revise","key":"compact-button","object":"42/course-card","base":"42/course-card","target":"primary-action","change":{"maxWidthPx":380,"paddingBlockPx":6}}
```

Use the addresses in the user's reference. For other kinds of design revisions, provide a new HTML preview for comparison and describe the affected area.

Use `stem-sheet` when the reader needs an inline layout without object identity. Put `blocks` in reading order. Add a `title` when the sheet starts a distinct section, or omit it when a heading in surrounding prose already names the topic.

- `{"type":"markdown","text":"…"}` for explanations, equations, tables and Markdown images.
- `{"type":"pair","position":"end","text":"…","visual":block}` for one short Markdown explanation and one compact `html`, `table` or `power` block. Use `"position":"start"` when the visual is already established and should sit to the left on a wide layout. Keep the introduction readable on its own. On a narrow layout the prose comes first and the visual follows.
- `{"type":"table","caption":"Measured response","columns":["Time (ms)","Output (V)"],"rows":[[0,0],[1,3.16]]}` for a small set of values the reader needs to compare now. Each row must have one cell per column. Use 2–6 columns and up to 12 rows.
- `{"type":"disclosure","label":"Derive the time constant","blocks":[block]}` for an optional derivation, assumption, or longer example. Give the label a specific task or question. Keep prerequisites and the conclusion in visible prose.
- `{"type":"grid","columns":[[block],[block]]}` for two or three related columns. Read the left column first. Columns stack on narrow panes.
- `{"type":"power","setup":{"type":"buck","inputVolt":24,"switchingHz":100000,"duty":0.5,"inductanceHenry":0.0001,"loadOhm":10}}` for an ideal Buck or Boost with synchronized equations, circuit and plots.
- `{"type":"html","title":"…","height":180,"body":"…"}` for a custom component. Use HTML with inline styles or a style element. Give a range input a unique `data-bind="level"`. An `output` or `meter` with `data-value="level"` updates live. CSS can use `var(--level)`. Details panels, checkboxes and radio controls use native HTML behavior. Use labels on all inputs.

Start each paragraph with the claim or step it explains. Introduce the variable, visual, or decision before asking the reader to use it, then place its node immediately afterward. Write prose between nodes to connect the observations. Use descriptive headings when the reader is changing tasks. Keep long waveforms and broad tables on their own rows. State what changing a control is meant to teach.
