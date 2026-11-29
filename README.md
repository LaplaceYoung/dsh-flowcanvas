![FlowCanvas banner showing a signal connecting prose, a waveform, and an interface preview](docs/media/banner.jpg)

# DSH FlowCanvas

FlowCanvas is a text-first conversation view for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Read an explanation, interact with the figure or preview it describes, and point to an element as you follow up in the same conversation.

[Install](#quick-start) · [Examples](#examples) · [Releases](https://github.com/LaplaceYoung/dsh-flowcanvas/releases) · [中文使用指南](docs/zh-CN.md)

## Demo

![Changing resistance and capacitance in an inline RC lab updates the time constant, cutoff frequency, and plot](docs/media/flowcanvas-rc-lab.gif)

Recorded in DSH Web 0.2.2-rc.5 using the fixed [RC lab example reply](examples/rc-lab.md). See the [inline PWM layout demo](docs/media/flowcanvas-demo.gif) for tables and expandable derivations.

## What you can do

- **Learn in place.** Change a Buck or Boost duty cycle and see the formulas, circuit, and plots in the reply. Compare a few values in a table or expand a derivation when you need it.
- **Generate an experiment.** Describe inputs, linked calculations, and a parameter sweep. FlowCanvas renders native controls and updates the values and chart in place.
- **Point to what you mean.** Select a waveform point or an element in an HTML preview. DSH's composer receives a removable reference with the object, its version, and the selected state.
- **Review changes in context.** Compare an HTML element's base and candidate at the same width, then apply, undo, or copy a preview into the workspace.
- **Arrange and revisit.** Open objects alongside the conversation, pan or zoom the workspace, and return to the original passage. Layout and controls are saved locally per session.

## Quick start

Install the release archive in [DSH 0.2.2-rc.5](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.5):

```sh
curl -fLO https://github.com/LaplaceYoung/dsh-flowcanvas/releases/download/v0.4.0/dsh-stem-canvas-0.4.0.tgz
dsh plugin --profile web add "$PWD/dsh-stem-canvas-0.4.0.tgz"
```

Restart DSH Web, open a conversation, and select **Canvas**. Try asking the Agent:

> Use stem-canvas to explain an RC low-pass. Let me vary the resistance and select a capacitor, then show how the cutoff changes.

For Desktop, add the same archive through DSH's plugin UI, or use the Desktop CLI with `--profile desktop`. The install identifier is `dsh-stem-canvas`.

## Examples

| Example | What to try |
| --- | --- |
| [RC low-pass lab](examples/rc-lab.md) | Sweep resistance, pick a capacitor, and see the computed cutoff and full response update. |
| [PWM reading layout](examples/reading-layout.md) | Scan the explanation, adjust the slider, then expand the derivation. On narrow panes the explanation comes first. |
| [Buck and course card](examples/workspace.md) | Select the inductor-current peak or use the course card at a 360 px preview width. |
| [Course-card revision](examples/course-card-revision.md) | Compare vertical padding inside and outside the breakpoint. The sample uses `42/course-card`; substitute the address and version from your own reference. |

`stem-sheet` defines reading layouts. `stem-lab` renders controls, calculated values, and parameter sweeps. `canvas-object` gives a figure or HTML preview an address so it can be quoted, expanded, or revised. See the [Agent guide](skills/stem-canvas/SKILL.md) for examples and schema details.

## Development

Check out the release tag or development branch. Building from source requires Node.js 24.9 or newer.

```sh
npm ci
npm test
npm run build
npm pack --pack-destination dist
```

The plugin registers a conversation view and Markdown fence renderers. It uses DSH's Markdown renderer, theme tokens, and composer. HTML previews run in a sandboxed iframe. The current revision schema supports vertical padding at a configurable width breakpoint.

Design notes cover [reading layouts and inline content](research/正文排版与行内内容.md) and [object version comparison](research/对象级版本比较.md). When reporting a rendering issue, include the DSH version, theme, window width, and a small example reply.
