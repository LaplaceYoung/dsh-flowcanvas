# DSH FlowCanvas

A text-first conversation canvas for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Read Markdown, interact with STEM figures and HTML previews, point to an element in the composer, and compare versions in the same session.

在 DSH 0.2.2-rc.5 中，切换到「画布」可以在 Markdown 正文里操作 Buck 实验和 HTML 预览，引用其中一处，再用同一输入栏继续对话。插件附有 Buck 和课程卡片样例，模型可通过 `stem-canvas` skill 学习写法。

```sh
npm ci
npm test
npm pack --pack-destination dist
dsh plugin --profile web add "$PWD/dist/dsh-stem-canvas-0.2.1.tgz"
```

安装包仍使用 `dsh-stem-canvas` 标识，便于升级现有插件。安装后重启 DSH，并打开一个已有会话。

Desktop 使用相同的归档，在 DSH 插件界面添加，或用桌面应用自带 CLI 和 `--profile desktop`。

1. 让 Agent 用 `stem-canvas` 展示可引用的 Buck 波形和课程卡片，或用 [固定回复样例](examples/workspace.md) 测试。
2. 在「画布」拖动占空比并点选关断拐点，或切到 360 px 预览，点选课程卡片的主按钮。输入栏显示可移除引用，发送时带上对象版本和捕获的工况。
3. 「在旁边展开」与正文共享控件值。「复制为对照」会保留独立状态。拖动空白处平移，拖动对象标题或按方向键移动，使用视图按钮缩放和定位。
4. 针对 HTML 元素提出窄屏垂直内边距的修改。候选回复会显示目标、生效条件和内边距。打开「查看版本对比」即可在同一宽度操作两版预览，切换到断点外检查，再应用或返回原文。窄屏从上到下排列两版。过期候选仍可查看，已应用的版本可在原文撤销。

[课程卡片修改样例](examples/course-card-revision.md) 假定创建对象的消息序号为 42。用于实际会话时，把两个 `42/course-card` 替换成输入栏引用里的地址和版本。[对象级版本比较调研](research/对象级版本比较.md) 记录了布局依据和验收流程。

工作区及已操作的值存于当前浏览器或 Desktop 配置，按会话隔离。较早对象可能需要先加载历史。原生 Chat 提供 `canvas-object` 预览，也继续支持 `stem-sheet`。对象引用、旁侧布局和版本应用从画布进行。附件、工具轨迹和原生分支从 DSH 自带视图进入。

从源码构建需要 Node.js 24.9 或以上。插件包包含编译后的客户端代码、Agent skill、示例和依赖许可文本。
