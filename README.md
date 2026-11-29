![FlowCanvas banner showing a signal connecting prose, a waveform, and an interface preview](docs/media/banner.jpg)

# DSH FlowCanvas

FlowCanvas is a text-first conversation view for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Read an explanation, interact with the figure or preview it describes, and point to an element as you follow up in the same conversation.

[Quick start](#quick-start) · [Examples](#examples) · [中文使用指南](docs/zh-CN.md) · [Report an issue](https://github.com/LaplaceYoung/dsh-flowcanvas/issues)

## Demo

![DSH Web showing an inline PWM explanation, a duty-cycle control, a table of values, and an expandable explanation](docs/media/flowcanvas-demo.gif)

Recorded in DSH Web 0.2.2-rc.5 using the fixed [PWM example reply](examples/reading-layout.md).

## What you can do

- **Learn in place.** Change a Buck or Boost duty cycle and see the formulas, circuit, and plots in the reply. Compare a few values in a table or expand a derivation when you need it.
- **Point to what you mean.** Select a waveform point or an element in an HTML preview. DSH's composer receives a removable reference with the object, its version, and the selected state.
- **Review changes in context.** Compare an HTML element's base and candidate at the same width, then apply, undo, or copy a preview into the workspace.
- **Arrange and revisit.** Open objects alongside the conversation, pan or zoom the workspace, and return to the original passage. Layout and controls are saved locally per session.

## Quick start

You need [DSH 0.2.2-rc.5](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.5) and Node.js 24.9 or newer to build the plugin.

Build the 0.3.0 preview from its public branch:

```sh
git clone --branch devin/1795969157-inline-version-comparison https://github.com/LaplaceYoung/dsh-flowcanvas.git
cd dsh-flowcanvas
npm ci
npm pack --pack-destination dist
dsh plugin --profile web add "$PWD/dist/dsh-stem-canvas-0.3.0.tgz"
```

Restart DSH Web, open a conversation, and select **Canvas**. Try asking the Agent:

> Use stem-canvas to explain PWM duty cycle. Put a slider next to a short explanation, show three operating points in a table, and make the frequency derivation expandable.

For Desktop, add the same archive through DSH's plugin UI, or use the Desktop CLI with `--profile desktop`. The install identifier is `dsh-stem-canvas`.

## Examples

| Example | What to try |
| --- | --- |
| [PWM reading layout](examples/reading-layout.md) | Scan the explanation, adjust the slider, then expand the derivation. On narrow panes the explanation comes first. |
| [Buck and course card](examples/workspace.md) | Select the inductor-current peak or use the course card at a 360 px preview width. |
| [Course-card revision](examples/course-card-revision.md) | Compare vertical padding inside and outside the breakpoint. The sample uses `42/course-card`; substitute the address and version from your own reference. |

`stem-sheet` defines reading layouts. `canvas-object` gives a figure or HTML preview an address so it can be quoted, expanded, or revised. See the [Agent guide](skills/stem-canvas/SKILL.md) for both formats.

## Development

```sh
npm test
npm run build
```

The plugin registers a conversation view and Markdown fence renderers. It uses DSH's Markdown renderer, theme tokens, and composer. HTML previews run in a sandboxed iframe. The current revision schema supports vertical padding at a configurable width breakpoint.

Design notes cover [reading layouts and inline content](research/正文排版与行内内容.md) and [object version comparison](research/对象级版本比较.md). When reporting a rendering issue, include the DSH version, theme, window width, and a small example reply.
