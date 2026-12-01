![FlowCanvas banner showing a signal connecting prose, a waveform, and an interface preview](docs/media/banner.jpg)

# DSH FlowCanvas

FlowCanvas extends [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) with interactive figures in Chat and a separate infinite canvas for review. Arrange websites, documents, code diffs, and generated previews on the canvas, then bring selected comments into the same conversation.

[Install](#quick-start) · [Canvas guide](#review-in-canvas) · [Examples](#examples) · [Releases](https://github.com/LaplaceYoung/dsh-flowcanvas/releases) · [中文使用指南](docs/zh-CN.md)

## Demo

![An HTML waveform, a LaTeX equation, and a CircuitikZ schematic inline in DSH Chat in light and dark themes](docs/media/flowcanvas-code-figures.gif)

Recorded in DSH Web 0.2.2-rc.5 in a fixed-reply test session.

<details>
<summary>More DSH demos</summary>

- **Read textbook figures** · [Ethylene bonds and binomial plots in light and dark Chat](docs/media/flowcanvas-stem-textbooks.gif). The demo crops OpenIntro's binomial plots (Diez, Çetinkaya-Rundel and Barr, CC BY-SA 3.0) and adjusts dark-theme ink on the ethylene diagram (Farmer, Kennepohl et al. via LibreTexts, CC BY-SA 4.0). [Textbook credits and sources](research/静力学化学统计教材图.md)
- **Read an explanation** · [Charts and heatmaps](docs/media/flowcanvas-chat-charts.gif) · [Guided RLC derivation](docs/media/flowcanvas-guided-derivation.gif) · [Tables and derivations](docs/media/flowcanvas-demo.gif) · [Inline TeX](docs/media/flowcanvas-tikz.gif) · [Interactive calculations](docs/media/flowcanvas-rc-lab.gif) · [Linked data plots](docs/media/flowcanvas-linked-plots.gif) · [Long conversations](docs/media/flowcanvas-long-session.gif)
- **Interact in the reply** · [A2UI components](docs/media/flowcanvas-a2ui.gif) · [Native forms](docs/media/flowcanvas-native-forms.gif) · [Streaming progress](docs/media/flowcanvas-ag-ui-progress.gif)
- **Use the workspace** · [Pan and zoom](docs/media/flowcanvas-infinite-canvas.gif) · [Find cards](docs/media/flowcanvas-board-navigation.gif) · [Annotate a website and file](docs/media/flowcanvas-board-comments.gif) · [Connections](docs/media/flowcanvas-connections.gif) · [Groups](docs/media/flowcanvas-workspace-groups.gif) · [Version history](docs/media/flowcanvas-version-history.gif) · [Compare TeX versions](docs/media/flowcanvas-tex-versions.gif)

</details>

## What you can do

- **Read scientific figures in Chat.** Render TikZ, LaTeX, and static HTML as transparent images within the explanation. Compare categories with zero-based bars and read numeric heatmaps. Use linked plots with shared cursors, uncertainties, and exact readings.
- **Interact with an experiment or interface.** Vary RC and power-converter parameters, fill in native forms, use A2UI previews, or follow streamed AG-UI progress. Reference the current readings or selection in the composer.
- **Review work in Canvas.** Arrange websites, files, recorded code diffs, and figures from the conversation on a panning and zooming workspace. Compare versions, or group and connect related cards.
- **Ask with context.** Mark a spot on a website or select lines from a file or diff. Save your comments individually, then put the ones you want to discuss into one DSH draft.

## Quick start

Install the release archive in [DSH 0.2.2-rc.5](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.5):

```sh
curl -fLO https://github.com/LaplaceYoung/dsh-flowcanvas/releases/download/v0.21.0/dsh-stem-canvas-0.21.0.tgz
dsh plugin --profile web add "$PWD/dsh-stem-canvas-0.21.0.tgz"
```

Restart DSH Web and open a conversation. In **Chat**, try asking the Agent:

> Use stem-chat to explain an RC step response. Show capacitor voltage and charging current with a shared time axis, and tell me what to look for before each figure.

For Desktop, add the same archive through DSH's plugin UI, or use the Desktop CLI with `--profile desktop`. The install identifier is `dsh-stem-canvas`.

## Review in Canvas

1. Open **Canvas** and choose **Add to canvas**. Enter a website URL or a path in the session's workspace. Choose **Code diff** to pick a file from a recorded turn. Open **Conversation sources** for generated previews and figures.
2. Drag a card by its title. On the background, drag or scroll to pan, or hold Ctrl/Command while scrolling to zoom around the pointer. After focusing the canvas, use arrow keys to pan, +/− to zoom, or Home to reset. **Find cards** centers a matching card and **Fit objects** shows the board.
3. Choose **Comment or ask**. Mark a spot in a site or select text in a document or diff before writing your comment. File and diff references capture line numbers when the preview shows them.
4. Open **Canvas comments** to review your notes alongside the board. Select the comments to discuss and add them as a single reference to the DSH draft. The draft keeps the selection and wording from when it was added.

Card positions and saved comments stay with the conversation in the current browser. Workspace previews support Markdown, code, plain text, PDF, and common raster images. Sites open in a sandboxed browser frame, with an original-site link for pages that restrict embedding. The code diff uses the selected turn's snapshot, which DSH retains for the lifetime of the Host session. Office documents use the DSH sidebar.

## Examples

| Example | What to try |
| --- | --- |
| [RC low-pass lab](examples/rc-lab.md) | Sweep resistance, pick a capacitor, and see the computed cutoff and full response update. |
| [RC step response](examples/rc-measurements.md) | Compare voltage and current at the same time, inspect simulated uncertainty, and reference the exact sample. |
| [RLC resonance](examples/rlc-resonance.md) | Follow the equations from capacitive behavior to resonance and half power, with a CircuitikZ schematic and linked amplitude and phase plots. |
| [Loop gain and phase margin](examples/loop-reading.md) | Read captioned equations beside the explanation, then use the shared cursor in a full-width, two-panel Bode plot. |
| [Thermal comparison](examples/thermal-comparison.md) | Compare signed temperature changes, then find missing readings in a matrix of load and ambient temperature. |
| [Buck voltage feedback](examples/buck-feedback.md) | Follow a negative-feedback loop, select the sense node, and reference its incoming and outgoing signals. |
| [RC sweep progress](examples/ag-ui-progress.md) | Follow the stage checklist and percentage as AG-UI events arrive, then reopen the transcript to see the final state. |
| [Course-card design brief](examples/design-brief.md) | Choose a width and density for a comparison, or fill in the remaining fields to draft a prototype request. |
| [A2UI course card](examples/a2ui-course-card.md) | Set the score and draft either a full or compact card using the same slider. |
| [Code to inline image](examples/code-figures.md) | Read an HTML waveform, a LaTeX equation, and a CircuitikZ schematic in one reply. |
| [RC schematic and gain plot](examples/tikz-figures.md) | Compile a CircuitikZ circuit and PGFPlots curve in the same answer, view the source, and download either SVG. |
| [Connect an RC circuit to its gain plot](examples/workspace-connections.md) | Link two figures, go back to either message, and include both versions in a follow-up. |
| [TeX in the workspace](examples/tex-canvas.md) · [candidate](examples/tex-canvas-revision.md) | Read a commuting diagram alongside prose, open a Chemfig object in the workspace, and compare a candidate that highlights the hydroxyl group. Replace the example address with the address in your own Canvas quote. |
| [PWM reading layout](examples/reading-layout.md) | Scan the explanation, adjust the slider, then expand the derivation. On narrow panes the explanation comes first. |
| [Buck and course card](examples/workspace.md) | Select the inductor-current peak or use the course card at a 360 px preview width. |
| [Course-card revision](examples/course-card-revision.md) | Compare vertical padding inside and outside the breakpoint. The sample uses `42/course-card`; substitute the address and version from your own reference. |

`stem-sheet` defines reading layouts. Pair a short passage with a captioned LaTeX formula or compact visual, and use a stacked pair for wide figures. `stem-lab` renders controls, calculated values, and parameter sweeps. `stem-form` renders text, bounded number, choice, and checkbox fields. Each action validates its own fields and adds a snapshot of them to the DSH composer. Review the draft, add any follow-up, and send it when you are ready. `canvas-object` gives a figure or HTML preview an address so it can be quoted, expanded, or revised. See the [Agent guide](skills/stem-canvas/SKILL.md) for examples and schema details.

### Textbook figures

Use Markdown images for publisher assets. For a PDF, run [`pdf-figure.py`](tools/pdf-figure.py) with PyMuPDF to export a page or figure crop as a transparent workspace PNG and get a ready-to-paste Markdown reference. It renders vector diagrams, embedded photos, and scanned handwriting. Keep the figure number and source beside the image. [Reproduce a crop and browse the textbook coverage](research/大学理工科教材图复现.md)

Browse [64 figures from Fiore’s op-amp chapter and MIT’s two rectifier chapters](research/模电与电力电子教材图.md) and [55 figures, charts and tables from statics, organic chemistry and statistics textbooks](research/静力学化学统计教材图.md). Try the [STEM textbook example](examples/stem-textbook-reading.md) for a TikZ free-body diagram, a PGFPlots probability curve, a LaTeX notation table and a Chemfig molecular structure.

Chat images display without an added background or frame. Use `stem-lineart` for dark ink on white paper and `stem-lineart contrast` to lift dark lines and labels on transparent color figures in dark mode. Use plain Markdown for photos and opaque color figures. Click an image to open the native preview.

Add a width to size small textbook SVGs or ones with percentage dimensions, for example `stem-lineart contrast 330px` or `stem-lineart original 330px`. The figure keeps its aspect ratio and fits the available space.

## Render source as an inline image

Put one closed fence after the paragraph that introduces the figure. Each renderer produces a transparent SVG at its natural size and scales to fit Chat. Open the image in DSH's native preview or download the SVG. Source is available below the figure.

| Fence | Source |
| --- | --- |
| `tikz` | A TikZ drawing or diagram using bundled TeX packages such as CircuitikZ, PGFPlots, and Chemfig. |
| `latex-figure` | A compact LaTeX fragment, such as an equation inside `\[...\]` or a `tabular` environment. Use Markdown math for formulas that should stay in the text. |
| `html-figure 420x112` | A static HTML fragment or embedded SVG. Set the canvas dimensions in pixels and size the content to fit. Use inline styles for supported layout and paint, including grid and flex. Add a leading `<!-- alt: ... -->`. The renderer accepts up to 12 KiB with a 32×24 to 1200×900 px canvas. Scripts, external assets, stylesheets, and interactive controls are excluded. |

Keep the outer area transparent. Use `currentColor` for HTML labels and strokes that should follow the theme. See the [ready-to-paste examples](examples/code-figures.md).

A `tikzpicture` can be used directly. When the figure needs a package, add a preamble and a document body as in the [TeX examples](examples/tikz-figures.md). The compiler supplies the standalone document class. Add a first-line `% alt:` description to either TeX fence.

The host uses [Node-TikZJax](https://github.com/prinsss/node-tikzjax) to compile e-TeX with bundled packages and fonts. Each figure has a 12 KiB source limit and an eight-second compile limit. SVG downloads include glyph outlines and work offline. Tested packages include TikZ, CircuitikZ, PGFPlots, `tikz-cd`, Chemfig, and `tikz-3dplot`. External images, custom fonts, CJK text inside the figure, and arbitrary document classes are outside this release's support. Use Markdown captions for CJK text.

Use a `type: "tikz"` visual in `stem-sheet` to put a diagram beside a short passage on wide screens. In Canvas, `renderer: "tikz"` gives a diagram an address and versions. Quote the current figure to pass its address, version, and TeX source to the Agent. A candidate can be applied once its preview has rendered. Undo restores the earlier version in Canvas and in any live workspace panes.

## Linked data plots

For aligned series, list the increasing coordinates once in `x.at` and use `values` for each series. Each entry is a number, `[reading, uncertainty]`, or `null` for a missing sample. Existing `samples` arrays remain supported for independently spaced readings. The bundled [stem-chat skill](skills/stem-chat/SKILL.md) gives the Agent a short guide to figures, charts, and reading layouts. Use [stem-canvas](skills/stem-canvas/SKILL.md) for TeX packages, interactive experiments, and object revisions.

Use a `stem-plot` fence for line or scatter data. Each panel has its own vertical scale and shares the horizontal axis. Click a plot or use the slider with the arrow keys to select an input coordinate. The readout shows the supplied sample and its symmetric uncertainty. A series with no sample at that coordinate shows **No sample**.

Set `x.scale` to `"log"` for a logarithmic horizontal axis. Supply positive x coordinates in the displayed unit. The cursor selects the nearest supplied coordinate by distance on the rendered axis.

**Show source data** opens the data tables. **Reference this sample** adds the coordinate, units, values, and uncertainty to the DSH draft. Use a `type: "plot"` block inside `stem-sheet` to place a compact chart beside a short Markdown explanation.

## Guided derivations

Use `stem-derive` to connect two to five named steps to a shared plot in Chat or Canvas. Each step has a short Markdown explanation, display TeX, and an `at` coordinate from the plot. The current explanation and equations appear before the graph in narrow panes and alongside it where space allows. **Read the full derivation** opens all steps in order.

Choose a step to move the cursor to its checkpoint. Explore adjacent samples from the plot and select **Go to checkpoint** to return. **Reference this step** adds the equations, checkpoint, and any separately inspected coordinate to the DSH draft. See the [RLC example](examples/rlc-resonance.md) and the [Agent guide](skills/stem-canvas/SKILL.md).

## Interactive topologies

Use `stem-topology` for signal flow, finite state machines, and dependencies. Supply nodes and edges with readable labels. When the horizontal layout fits it runs left to right. Narrow panes switch to a top-to-bottom layout, with large diagrams scrollable within the figure. Node selection shows a text description of the connected paths, including direction. **Reference this node** adds the node and its connections to the draft. Add `type: "topology"` to use the same graph in a `stem-sheet` layout.

Choose CircuitikZ for physical wiring and component symbols, `stem-topology` for functional relationships, and `stem-plot` for sampled curves. Use the [Agent guide](skills/stem-canvas/SKILL.md) for topology field names and limits.

## Organize the workspace

Open objects next to the text and select them under **Organize objects**. Align their edges, arrange them in a row or column, or move the selection by dragging a selected title or pressing an arrow key with that title focused. Save the selection under a group name. Activating the name later selects the members and brings them into view. Removing a group keeps its objects in the workspace.

The **Objects in this conversation** directory searches loaded messages. Jump to the source or locate its live pane. Open **Version history** at the object to visit each candidate or download JSON containing the current version, the loaded candidates, their bases, and their source or settings. In a candidate reply, **Show exact changes** displays the TeX source or HTML settings that changed.

To connect two panes, select them in **Organize objects** and open **Connections**. Check the direction, name the connection, and select **Connect objects**. Select the connection name to fit both panes. Use **Source message** and **Target message** to revisit the versions shown in those panes. **Reference connection** adds the connection name and both addresses and versions to the composer. Connections are restored locally with the workspace.

## Read long conversations

Canvas opens with the latest 32 messages available from DSH. Select **Show earlier loaded messages** to expand history in batches. If DSH has more history available, **Load earlier messages** fetches another page.

**Find in messages** shows matching excerpts from loaded messages, including those outside the visible range. Select an excerpt to open the surrounding messages and move focus to the match. The object directory also opens and focuses a figure's source. **Go to latest message** takes you back to the end.

## Inline run progress

An `ag-ui-progress` fence displays a run from newline-delimited [AG-UI events](https://docs.ag-ui.com/concepts/events) carried in the DSH reply. It handles run and step boundaries, state snapshots, and JSON Patch deltas for the progress title, detail, and percentage. DSH Chat and Canvas show valid events as the reply streams. Reopening a saved reply rebuilds the display from its text. The fence accepts up to 100 lines and 24,000 characters.

For a live update, the producer must emit events from actual work. The example is a fixed replay. The integration uses DSH's message transport.

## Generated components with A2UI

An `a2ui` fence carries a short sequence of [A2UI 1.0](https://a2ui.org/specification/v1.0-a2ui/) JSON messages. A settled reply renders the resulting surfaces in Chat and Canvas. Use Text, Row, Column, Card, Slider, and Button with a flat data model. Buttons resolve their declared context into a removable DSH draft reference. Review the reference and send it from the composer. Unsupported components or bindings leave the source readable.

## Development

Check out the release tag or development branch. Building from source requires Node.js 24.9 or newer.

```sh
npm ci
npm test
npm run build
npm pack --pack-destination dist
```

The plugin registers a conversation view and Markdown fence renderers. It uses DSH's Markdown renderer, theme tokens, and composer. HTML previews run in a sandboxed iframe. HTML revisions can update vertical padding at a configurable width breakpoint. TeX revisions replace the source of a figure.

Design notes cover [reading layouts and inline content](research/正文排版与行内内容.md), [object version comparison](research/对象级版本比较.md), and [navigation in long conversations and between figures](research/长会话与对象关系.md). When reporting a rendering issue, include the DSH version, theme, window width, and a small example reply.
