# DSH FlowCanvas 使用指南

在 DSH 对话正文里阅读解释、操作实验与界面预览，并点选其中一处继续追问。

## 安装

在 DSH 0.2.2-rc.5 中安装发布包：

```sh
curl -fLO https://github.com/LaplaceYoung/dsh-flowcanvas/releases/download/v0.21.0/dsh-stem-canvas-0.21.0.tgz
dsh plugin --profile web add "$PWD/dsh-stem-canvas-0.21.0.tgz"
```

重启 DSH Web，打开会话并切换到「画布」。Desktop 可用插件界面添加同一归档，或用桌面应用自带 CLI 和 `--profile desktop` 安装。插件沿用 `dsh-stem-canvas` 标识。

## 在画布上审查

1. 在「加入画布」中填入网站地址、当前会话的工作区文件路径，或选择某轮记录中的代码改动。「会话来源」中可以打开会话里的可交互图和生成式预览。
2. 拖动标题摆放卡片。在空白处拖动或滚动可平移，按住 Ctrl 或 ⌘ 滚动可围绕光标缩放。画布获得焦点后，可用方向键平移、加号和减号缩放、Home 键重置视角。「查找卡片」可居中显示匹配项，「查看全部对象」可回到整个工作区。
3. 在网页上标记位置，或选中文档、代码和 Diff 中的文字，再选择「批注或提问」。有行号的预览会保留选区和行号。
4. 打开「画布批注」，在画布旁查看已保存的意见。勾选要讨论的内容，一次加入 DSH 原生草稿。草稿会保留加入时的批注文本和位置。

卡片布局和保存的批注按会话存放在当前浏览器。文件预览支持 Markdown、代码、纯文本、PDF 和常见图片。限制嵌入的网站可通过卡片中的链接打开原页。代码 Diff 使用选定轮次的改动快照，由 DSH 保留到宿主会话结束。Office 文档通过 DSH 侧栏预览。[观看卡片查找实录](media/flowcanvas-board-navigation.gif) · [观看网页和文件批注实录](media/flowcanvas-board-comments.gif)

## 在正文里试用

- [环路增益与相位裕度](../examples/loop-reading.md) 将简短讲解和带标题的公式并排，让双面板波特图独占一行。窄屏保持先读说明，再看公式或图。

给 Agent 一句指令：

> 用 stem-canvas 讲解 PWM 占空比。在一小段解释旁放可调滑块，给三个工况的表，并把频率推导折叠起来。

- [RC 低通实验样例](../examples/rc-lab.md) 让读者调整电阻和电容，实时看时间常数、截止频率与扫描曲线。
- [RC 阶跃响应](../examples/rc-measurements.md) 用同一个时间游标读电压和电流，比较理想曲线与带误差棒的模拟采样。[观看 DSH Web 固定回复实录](media/flowcanvas-linked-plots.gif)
- [RC 扫描进度样例](../examples/ag-ui-progress.md) 在正文展示运行阶段、状态和百分比。回复流式更新，重开会话后从已保存的事件还原显示。
- [课程卡片表单](../examples/design-brief.md) 可以只带宽度和密度做对比，也可以补齐使用场景再请求生成原型。操作将当时的选项和值加入草稿，用户确认后自行发送。
- [A2UI 课程卡片](../examples/a2ui-course-card.md) 共享一个分数滑块，可分别请求完整或紧凑版。点击按钮时，当时的分数和版式进入原生草稿。[观看 DSH Web 固定回复实录](media/flowcanvas-a2ui.gif)
- [TeX 图形样例](../examples/tikz-figures.md) 在正文中编译 CircuitikZ 原理图和 PGFPlots 曲线，支持查看源码和下载 SVG。
- [RC 工作区连接](../examples/workspace-connections.md) 把电路图和增益曲线连起来，再回到任一原文或一次引用两张图。
- [TeX 画布样例](../examples/tex-canvas.md)把交换图和说明并排，并将分子结构展开到工作区。用[候选样例](../examples/tex-canvas-revision.md)比较羟基高亮效果，应用后可撤销。把示例地址换成实际会话中引用的地址。
- [PWM 排版样例](../examples/reading-layout.md) 把说明、交互控件、数据表和可展开推导串在一段回答里。图文可以在宽屏并排，窄屏从解释读到控件。
- [Buck 与课程卡片样例](../examples/workspace.md) 可以点选电感电流拐点或界面按钮。输入栏收到可移除的引用，发送时带上对象版本和点选时的状态。
- [表单实录](media/flowcanvas-native-forms.gif) 使用 DSH Web 固定回复展示从修改设置到发送追问。
- [课程卡片修改样例](../examples/course-card-revision.md) 可以在同一宽度比较基版与候选，并检查断点以外的效果。样例假定初始对象地址为 `42/course-card`。用于实际会话时，从输入栏引用取出地址和版本。

「在旁边展开」与正文共享值。「复制到工作区」保留预览当前的参数，用于独立对照。拖动空白处平移，拖动对象标题或按方向键移动。工作区按会话保存在当前设备。较早的对象可能需要先加载历史。

在「整理对象」中勾选多个对象，可以对齐边缘、排成一行或一列。拖动一个已选中的标题，或聚焦标题后按方向键，可以一起移动。保存命名分组后，点击组名即可重新选中成员并定位。移除分组会保留对象。[观看 DSH Web 固定回复实录](media/flowcanvas-workspace-groups.gif)

要连接两个对象，先在「整理对象」中选中它们，再打开「连接」，确认方向并命名。点击连接名可以一起定位两端。「起点原文」和「终点原文」跳到工作区当前显示的版本。「引用连接」把名称、两端地址和版本一起加到草稿。重开会话可从当前设备恢复连接。[观看 DSH Web 固定回复实录](media/flowcanvas-connections.gif)

在「会话对象目录」中，按标题或地址筛选已加载的对象，再跳到正文或定位工作区。对象下的「版本历史」可跳到各个候选，并下载包含当前版本、已加载候选和源码或设置的 JSON。候选回复中的「查看具体改动」会显示 TeX 源码或 HTML 设置的差异。[观看 DSH Web 固定回复实录](media/flowcanvas-version-history.gif)

## 阅读长会话

打开画布时，先显示 DSH 已加载的最近 32 条消息。可按批展开已加载的早期消息。如果 DSH 仍有更早的历史，可先用「加载较早消息」读取一页。

「查找消息」可搜索已加载记录的正文、数值和 TeX 源文。点击带高亮的摘要会打开早期消息及其上下文，并把焦点移到正文。也可从会话对象目录跳到对应图表。近期消息仍可阅读，点击「跳到最新消息」可返回结尾。[观看 64 轮固定回复会话实录](media/flowcanvas-long-session.gif) · [长会话与对象关系的设计调研](../research/长会话与对象关系.md)

## 让 Agent 生成内容

用 `stem-chat` 让 Agent 把绘图源码放在引导读图的段落后。图以透明 SVG 在原处显示，按正文宽度等比缩放，无外加底色和边框。可以打开 DSH 原生预览、查看源码或下载 SVG。[三种源码示例](../examples/code-figures.md) · [DSH Web 实录](media/flowcanvas-code-figures.gif)

| 围栏 | 写法 |
| --- | --- |
| `tikz` | 写 TikZ、CircuitikZ、PGFPlots 或 Chemfig 图。首行可用 `% alt:` 说明图形。 |
| `latex-figure` | 写需要导出为图的公式或短表格。公式可用 `\[...\]`，表格可用 `tabular`。首行可加 `% alt:`。普通数学推导沿用 Markdown 公式。 |
| `html-figure 420x112` | 写静态 HTML 或内嵌 SVG，尺寸单位为像素。支持部分内联 CSS，包括网格和弹性布局。用 `currentColor` 让文字和线条随主题换色，用 `<!-- alt: ... -->` 描述图片。尺寸范围为 32×24 至 1200×900，源码限 12 KiB。此路径仅处理静态内容，适合做波形、图解和组件样式预览。 |

教材原图可以放在指引读图的段落后。网页直接引用图片地址。PDF 可用 `pdf-figure.py` 从页码和坐标导出透明 PNG，并生成 Markdown。矢量图、照片和手写扫描件都可以走这条流程。[大学教材来源、逐图清单和裁图命令](../research/大学理工科教材图复现.md)

[模电与电力电子教材图](../research/模电与电力电子教材图.md)收录 Fiore 运放整章与 MIT 两章整流讲义的 64 张图，包含练习电路、仿真截图和多联时序图。[源码例题](../examples/electronics-textbook-reading.md)可在正文渲染反相放大器、增益公式与全波整流波形。

[静力学、化学与统计教材图](../research/静力学化学统计教材图.md)收录七个选定节次的 55 项原图、表格与 PDF 裁图。[源码例题](../examples/stem-textbook-reading.md)在一条回复中展示节点受力图、概率密度图、符号与单位对照表及乙烯结构式。

正文图片默认无外加底色和边框。单色图用 `stem-lineart` 去纸底并随主题换色。透明彩图用 `stem-lineart contrast` 提亮深色主题下的黑字、刻度和细线。照片与自带白底的彩图用普通 Markdown。小 SVG 或声明了百分比宽高的 SVG 可用 `stem-lineart contrast 330px` 或 `stem-lineart original 330px` 指定正文宽度，图片等比缩放。点击可打开原生预览。

常用图可以让 Agent 加载短指南 `stem-chat`。用 `stem-chart` 比较分类数据或显示热力矩阵。条形图共用零线，热力矩阵保留单元格精确数值，用空值标记缺测。标题和说明紧跟讲解段落。窄屏下宽矩阵可在自己的区域内滚动。[Agent 短指南](../skills/stem-chat/SKILL.md) · [温升比较例题](../examples/thermal-comparison.md)

用 `stem-derive` 将推导和图上的观察点联动。选择某一步，DSH 显示对应说明和 LaTeX 公式，并把图移到该步的采样点。宽屏图文并排，窄屏先读说明和公式。可以自由移动游标、回到本步观察点，或展开完整推导。「引用这一步」会把公式、本步读数和另选的采样点一起加到草稿。[串联 RLC 例题](../examples/rlc-resonance.md) · [DSH Web 固定回复实录](media/flowcanvas-guided-derivation.gif)

用 `stem-plot` 绘制折线、散点和对称误差棒。在图上点选或用键盘移动滑块，可让最多三张图一起定位到同一时刻。读数来自原始采样，缺值显示「无采样」。「查看原始数据」展开数据表，「引用此采样点」将当前坐标、读数、单位和不确定度加到 DSH 草稿。用 `type: "plot"` 可在 `stem-sheet` 中将小图放在短段落旁。

波特图等频率响应可设置 `x.scale` 为 `"log"`。横坐标用实际频率和单位，游标按图上距离选择最近的原始采样。

多条曲线共用一组采样坐标时，把递增坐标写进 `x.at`，每条曲线只给一组 `values`。每项是读数、`[读数, 不确定度]` 或表示缺测的 `null`。各自使用不同坐标的曲线仍可用原来的 `samples` 格式。

用 `stem-topology` 绘制控制框图、状态转移和依赖关系。节点支持中文，连线支持箭头、虚线和平行边。空间足够时从左往右阅读，窄屏改为纵排。点选节点或用 Tab 定位后按 Enter，即可查看相关连线。「引用此节点」把节点和连线加入草稿。用 `type: "topology"` 可把小图嵌进 `stem-sheet`。描述元件和实际接线时仍用 CircuitikZ。[Buck 电压反馈示例](../examples/buck-feedback.md)

用 `ag-ui-progress` 展示实际任务进度，每行写一条 AG-UI 事件。支持运行与阶段的起止、错误、状态快照，以及更新标题、简述和百分比的 JSON Patch。Chat 和画布都从 DSH 消息读取事件。用于演示时，请标明固定回放。

用 `a2ui` 在已完成的 DSH 回复中布局 Text、Row、Column、Card、Slider 和 Button。组件可绑定扁平数据模型。按钮只把该动作声明的值放进草稿，请确认后手动发送。不受支持的配置会显示可读的源码。

用 `stem-form` 生成文本、数值、单选下拉框和复选框，也可用 `type: "form"` 嵌入 `stem-sheet`。每个动作声明它需要的字段，点击时验证并引用这些字段。重置表单后，已经插入草稿的引用仍保留原值。

[`stem-canvas` skill](../skills/stem-canvas/SKILL.md) 提供写法和样例。`stem-lab` 声明原生控件、计算步骤和曲线。`stem-sheet` 用于图文、表格和补充内容的正文排版。`canvas-object` 提供稳定的对象地址，支持点选引用、打开旁侧工作区和版本比较。可为 HTML 目标设置宽度断点内的垂直内边距，也可以为 TeX 对象提交新源码。TeX 候选图渲染成功后才可应用，引用会保留当时的版本和源码。

把 TeX 图形放进单独一个 `tikz` 围栏。使用额外宏包时，先写 `\usepackage`，然后写完整的 `document` 环境。编译器提供 `standalone` 文档类。可在第一行加 `% alt:` 说明图形。已验证 TikZ、CircuitikZ、PGFPlots、`tikz-cd`、Chemfig 和 `tikz-3dplot`。图内 CJK 文字、外部图片和自定义字体暂未支持，中文说明可放在 Markdown 正文中。
