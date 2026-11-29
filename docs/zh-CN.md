# DSH FlowCanvas 使用指南

在 DSH 对话正文里阅读解释、操作实验与界面预览，并点选其中一处继续追问。插件可从 0.3.0 源码自行打包。

## 安装

需要 DSH 0.2.2-rc.5 和 Node.js 24.9 或更新版本。以下命令从公开分支构建 0.3.0 预览版。

```sh
git clone --branch devin/1795969157-inline-version-comparison https://github.com/LaplaceYoung/dsh-flowcanvas.git
cd dsh-flowcanvas
npm ci
npm pack --pack-destination dist
dsh plugin --profile web add "$PWD/dist/dsh-stem-canvas-0.3.0.tgz"
```

重启 DSH Web，打开会话并切换到「画布」。Desktop 可用插件界面添加同一归档，或用桌面应用自带 CLI 和 `--profile desktop` 安装。插件沿用 `dsh-stem-canvas` 标识。

## 在正文里试用

给 Agent 一句指令：

> 用 stem-canvas 讲解 PWM 占空比。在一小段解释旁放可调滑块，给三个工况的表，并把频率推导折叠起来。

- [PWM 排版样例](../examples/reading-layout.md) 把说明、交互控件、数据表和可展开推导串在一段回答里。图文可以在宽屏并排，窄屏从解释读到控件。
- [Buck 与课程卡片样例](../examples/workspace.md) 可以点选电感电流拐点或界面按钮。输入栏收到可移除的引用，发送时带上对象版本和点选时的状态。
- [课程卡片修改样例](../examples/course-card-revision.md) 可以在同一宽度比较基版与候选，并检查断点以外的效果。样例假定初始对象地址为 `42/course-card`。用于实际会话时，从输入栏引用取出地址和版本。

「在旁边展开」与正文共享值。「复制到工作区」保留预览当前的参数，用于独立对照。拖动空白处平移，拖动对象标题或按方向键移动。工作区按会话保存在当前设备。较早的对象可能需要先加载历史。

## 让 Agent 生成内容

[`stem-canvas` skill](../skills/stem-canvas/SKILL.md) 提供两种写法。`stem-sheet` 用于图文、表格和补充内容的正文排版。`canvas-object` 提供稳定的对象地址，支持点选引用、打开旁侧工作区和版本比较。当前局部修改支持为 HTML 目标设置宽度断点内的垂直内边距。
