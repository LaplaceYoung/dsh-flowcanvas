# agentdocx 产品需求分析

日期：2026-12-05  
方法：按 pstack 的 `in-your-own-words`、`reframe`、`sharpen` 三个 skill 分析：先复述目标，再用邻近领域术语重述问题，最后给出更深版本的执行提示词。

## 1. 用自己的话复述：你想要的到底是什么

你要做的不是一个普通文档编辑器，也不是一个飞书克隆，而是一个跨 Agent 宿主的「智能交付文档层」。

未来 Codex、Claude Code、Antigravity、Devin 等 Agent 交付的不只是聊天文字或零散文件，而是一份结构化 XML 文档。`agentdocx` 负责把这份 XML 渲染成比飞书更好看、更聚焦重点、可编辑、可向 Agent 追问的文档体验，并尽量嵌入用户正在使用的 Agent 侧边栏。

核心闭环是：

```text
Agent 生成 XML
  -> agentdocx 解析为结构化文档模型
  -> 在侧边栏/面板中高级渲染
  -> 用户阅读、编辑、划线
  -> 用户就某个块或选区提问
  -> agentdocx 把精确上下文路由回 Agent
  -> Agent 回答或修改文档
  -> 修改被审查、接受并序列化回兼容 XML
```

因此，`agentdocx` 的本质是「Agent-native document runtime」：一套文档协议、解析器、渲染器、编辑器、宿主适配器和 Agent 回传桥。

## 2. 它最可能是哪一种产品问题

这个名字和描述可能被理解成三个不同产品：

| 可能问题 | 专家术语 | 判断信号 | 是否符合你的描述 |
| --- | --- | --- | --- |
| 跨 Agent 的结构化交付物运行时 | Agent-native artifact runtime | 重点是 Agent 交付、侧边栏渲染、提问回传 | 最符合 |
| 飞书 XML 的独立渲染器/编辑器 | Structured document renderer + round-trip editor | 重点是兼容飞书 XML 和可编辑 | 是核心子系统，但不是全部 |
| 新一代协作文档产品 | Collaborative block editor | 重点是多人协同、版本、权限、评论 | 以后可能需要，但不是当前最锋利的问题 |

我选择按「Agent-native artifact runtime」理解。原因是你的关键句子不是「做一个文档编辑器」，而是「以后 agent 交付的文档内容都将会是一个 xml 的文档」「在 codex、claude code、antigravity、devin 侧边栏显示」「随时划线提问 agent」。这三句共同指向 Agent 交付协议与宿主集成，而不是单纯编辑器。

## 3. 专家词汇：这些词会改变你怎样建它

| 术语 | 含义 | 对应你的描述 | 真实参照 | 它让你能要求什么 |
| --- | --- | --- | --- | --- |
| Canonical document model | 中间规范化文档模型，所有导入、渲染、编辑都围绕它 | XML 只是交换格式，不应直接当编辑器状态 | [ProseMirror document model](https://prosemirror.net/docs/guide/) | 「先把飞书 XML 编译成受控 schema，再渲染和编辑」 |
| Transaction | 每次编辑都是可记录、可重放、可审查的事务 | 用户修改、Agent 修改都需要 provenance | [ProseMirror transactions](https://prosemirror.net/docs/guide/) | 「所有修改走 transaction/command，禁止直接改 DOM」 |
| Round-trip fidelity | 导入再导出后语义不丢，未知内容不破坏 | 兼容飞书 XML，不只是能显示 | [Pandoc](https://pandoc.org/) 的多格式转换思想 | 「建立 XML -> model -> XML 的 golden corpus round-trip」 |
| Anchored annotation | 评论/提问锚定在文本选区或块上，而不是单独聊天 | 划线提问某部分是什么意思 | [W3C Web Annotation Data Model](https://www.w3.org/TR/annotation-model/) | 「用 selector/anchor 表达选区、引用文本和块 ID」 |
| MCP App | MCP 工具随结果返回可交互 HTML UI，并与宿主双向通信 | Antigravity 等宿主侧边栏显示 | [MCP Apps overview](https://modelcontextprotocol.io/extensions/apps/overview) | 「把 agentdocx 做成 MCP server + ui resource」 |
| Extension host / Webview | 宿主编辑器提供受限 Web UI 容器 | Codex/Claude Code/VS Code 系侧边栏 | [VS Code Webview API](https://code.visualstudio.com/api/extension-guides/webview) | 「核心 UI 只写一次，用 Webview adapter 嵌入」 |
| Progressive enhancement | 能力强的宿主给完整交互，能力弱宿主至少可读 | 各 Agent 宿主能力不一致 | [MDN progressive enhancement](https://developer.mozilla.org/en-US/docs/Glossary/Progressive_Enhancement) | 「定义 capability matrix 和降级路径」 |
| Sandboxed iframe | 嵌入 HTML5 widget 时隔离脚本和权限 | 飞书 XML 有 `html5-block` | [MDN iframe sandbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe#sandbox) | 「HTML5 块默认 sandbox，显式声明权限」 |
| Structured deliverable / Artifact | Agent 产生的可审查、可复用交付物，不只是聊天消息 | Agent 交付文档 | [Antigravity Artifacts](https://antigravity.google/docs/artifacts/) | 「把文档当 artifact，有版本、来源和审查状态」 |
| Capability matrix | 每类块/宿主能力分开标记，不把可渲染等同可编辑或可创建 | 飞书 UI 能力多于公开 API 能力 | 本次 Claude/飞书调研结论 | 「每个 block 和宿主都维护 canRender/canEdit/canAsk/canEmbed」 |

## 4. larkcli 的飞书 XML 给了什么基础

你提到参考 larkcli 是正确方向。larkcli 的 XML 不是随意 HTML，而是一套为 Agent 写作优化的结构化文档协议：

- 顶层是纵向块级文档流，默认宽度约 820px，宽版约 1020px。
- 有唯一 `<title>`，正文标题 `<h1>` 到 `<h9>`，支持 `seq="auto"` 自动编号。
- 常用块包括 `p`、`blockquote`、`hr`、`pre/code`、`img`、`source`、`checkbox`、`table`、`grid`、`callout`。
- 行内元素包括 `b`、`em`、`u`、`del`、`span`、`a`、`latex`、`cite`。
- 扩展块包括 `whiteboard`、`bookmark`、`button`、`time`、`sheet`、`task`、`chat_card`、`sub-page-list`、`okr`、`html5-block`。
- 资源可用 `path`、`href`、`src/token` 三类方式表达；复杂资源通过 `reference_map` 作为 sidecar。
- `docs +fetch` 能按 outline、section、range、keyword 局部读取；`with-ids/full` 能返回 block ID 和完整结构。
- `docs +update` 提供 `str_replace`、`block_insert_after`、`block_replace`、`block_delete`、`block_move_after`、`append`、`overwrite` 等块级命令。
- `docs +script parse` 可对本地 XML 做 profile、字数、块数量和资源预检。

来源：[lark-doc-xml.md](https://github.com/larksuite/cli/blob/main/skills/lark-doc/references/lark-doc-xml.md)、[lark-doc-xml-extended-blocks.md](https://github.com/larksuite/cli/blob/main/skills/lark-doc/references/lark-doc-xml-extended-blocks.md)、[lark-doc-fetch.md](https://github.com/larksuite/cli/blob/main/skills/lark-doc/references/lark-doc-fetch.md)、[lark-doc-update.md](https://github.com/larksuite/cli/blob/main/skills/lark-doc/references/lark-doc-update.md)、[lark-doc-create-workflow.md](https://github.com/larksuite/cli/blob/main/skills/lark-doc/references/lark-doc-create-workflow.md)

关键判断：larkcli XML 适合当「交换格式」和「Agent authoring format」，但不应直接当编辑器内部状态。编辑器内部需要一个更严格的 canonical document model。

## 5. 产品组成拆解

### 5.1 文档协议层

需要定义 `agentdocx XML` 与飞书 XML 的关系：

- 第一优先级：兼容 larkcli/Feishu XML 的合法子集，能无修改渲染和编辑常见块。
- 第二优先级：对 agentdocx 独有能力使用显式扩展属性或扩展标签，不污染飞书兼容路径。
- 第三优先级：未知标签和未知属性必须保留或安全降级，不能因为编辑器不认识就丢失。
- 必须有 schema/version 字段或协商机制，否则未来无法演进。
- 需要 `reference_map` 或等价机制承载 HTML5、图片、附件、画板、外部资源、评论锚点。

### 5.2 渲染层

「和飞书类似并且更好看」不是简单换皮。它意味着：

- 保持飞书用户熟悉的块语义：标题、列表、表格、分栏、高亮、待办、附件、画板、嵌入资源。
- 用更高级的设计系统提升可读性：更强排版节奏、清晰标题层级、克制的语义色、现代化表格、卡片式资源、代码块行号/复制/折叠、目录导航、重点摘要。
- 强调 Agent 交付场景：结论、风险、行动项、变更点、证据来源应被视觉突出。
- 不应过度装饰。颜色用于语义，不用于 AI 风堆砌渐变和卡片。

### 5.3 编辑层

用户可更改内容意味着必须解决 round-trip：

```text
XML parse -> canonical model -> editable view -> user transactions -> canonical model -> XML serialize
```

不能用 `contenteditable` 直接改 HTML 后再粗糙导出，因为飞书 XML 有大量结构约束：

- `<pre>` 下必须有 `<code>`。
- 子列表必须在 `<li>` 内。
- `<callout>` 只允许部分子块。
- 表格合并单元格有 `colspan/rowspan` 且被合并单元格不写入。
- 资源块引用 token/path/href，不能序列化成普通文本。
- `html5-block` 在读取时可能只是 `data-ref` 占位，真实内容在 `reference_map`。

### 5.4 划线提问层

「划线提问 agent 该部分什么意思」是产品灵魂，不是附加聊天框。它需要：

1. 选区定位：记录 block ID、文本范围、quote、上下文前后块。
2. 提问封装：把用户问题、选区内容、文档 revision、相关引用一起打包。
3. 宿主路由：送回原 Agent 会话，或至少生成可粘贴/可自动填充的高质量 prompt。
4. 回答回写：回答可以出现在侧边评论、气泡、文档注解，必要时生成修改建议。
5. provenance：记录谁问、谁答、基于哪一版、是否已解决。

这本质上是 anchored annotation + agent bridge。

### 5.5 宿主适配层

四个目标宿主不能假设有同一种集成能力。

| 宿主 | 已确认表面 | 关键机会 | 主要风险 |
| --- | --- | --- | --- |
| Codex | 官方 IDE 扩展支持 VS Code/Cursor/Windsurf，命令可打开 Codex Sidebar：[Codex IDE](https://learn.chatgpt.com/docs/codex/ide) | 用户在 VS Code 系编辑器中工作，可用独立 Webview sidebar 共存 | 不能假定能注入 Codex 自家 sidebar 内部 |
| Claude Code | 官方 VS Code extension 提供原生图形界面、会话侧栏：[Claude Code VS Code](https://code.claude.com/docs/en/vs-code) | 同样可用独立 VS Code Webview；Claude 生态也支持 MCP Apps于部分 Claude 客户端 | Claude Code 对 MCP Apps 渲染支持不明确/曾有缺失证据 |
| Antigravity | 官方 MCP Apps 支持 inline、side panel、full page、file viewer：[MCP Apps](https://antigravity.google/docs/mcp-apps/) | 最贴近你的目标，可做原生 side panel artifact | 需要严格实现 MCP Apps 协议与降级文本 |
| Devin | Devin VS Code extension 有自己的会话 sidebar：[devin-extension](https://github.com/CognitionAI/devin-extension)；Devin Web 会话附件可展示 HTML | 可通过附件/独立 Webview/未来宿主能力接入 | 未发现公开的「把第三方 UI 注入 Devin 原生侧边栏」扩展 API |

重要结论：第一阶段不应承诺「统一注入四个 Agent 自己的侧边栏内部」。更现实的承诺是：

- 一个共享 Web 文档运行时。
- VS Code 系编辑器里的独立 agentdocx sidebar。
- Antigravity 的 MCP App side panel。
- Devin 中先通过自包含 HTML artifact/附件或独立面板降级，再等待/验证官方扩展点。

## 6. 必须早点回答的硬问题

### 6.1 XML 是源格式还是交换格式

推荐答案：XML 是交换格式和持久化格式之一，不是编辑器唯一内部状态。内部状态应是 canonical document model。否则编辑、撤销、选区、协作、局部更新都会被 XML 字符串操作拖死。

### 6.2 兼容性到底是哪一种

需要分开定义：

| 兼容级别 | 含义 | 验收 |
| --- | --- | --- |
| Parse compatible | 能解析合法 larkcli XML | golden corpus 全部 parse 成功 |
| Render compatible | 飞书中的视觉语义能映射 | 截图/块级快照对比通过 |
| Edit compatible | 编辑后仍生成合法 larkcli XML | `lark-cli docs +script parse` 通过 |
| API compatible | 能用于飞书创建/更新 | `docs +create/+update` 真实或 dry-run 验证 |
| Lossless compatible | 未知节点、属性、资源引用不丢 | round-trip semantic diff 为空 |

### 6.3 编辑后如何回到 Agent

这比渲染更难。每个宿主都需要一个 bridge：

```text
interface AgentBridge {
  sendQuestion(question, anchor, documentRevision): Promise<Answer>
  applySuggestion(patch): Promise<Revision>
  openComposer(prefilledPrompt): Promise<void>
}
```

能力弱的宿主至少支持 `openComposer` 或复制 prompt；能力强的宿主才支持直接发消息和自动回写。

### 6.4 HTML5 block 的安全边界

`html5-block` 很强，但也最危险。必须默认 sandbox，限制脚本、网络、弹窗、剪贴板、下载、表单和存储；并按宿主 CSP 再降级。不能让任意 Agent 生成的 HTML 在用户侧边栏中无限制执行。

### 6.5 版本与冲突

用户编辑时，Agent 也可能正在改同一文档。MVP 可以先做本地 revision + optimistic locking；长期要处理 revision conflict、patch rebase、审计历史。不要一开始就做完整多人 CRDT，但从一开始就不要把 revision 丢掉。

## 7. MVP 应该如何切

### P0：证明文档内核成立

1. 建立真实 XML golden corpus：覆盖标题、段落、行内样式、列表、表格、分栏、callout、代码、公式、图片、附件、书签、画板、HTML5、sheet、按钮、time、cite。
2. 实现 XML parser -> canonical document model。
3. 实现只读 renderer，视觉达到「像飞书但更高级」。
4. 实现 serializer，完成 XML -> model -> XML round-trip。
5. 用 larkcli `parse` 做外部验收。

### P1：证明编辑和提问闭环成立

1. 支持文本、标题、列表、待办、表格基础编辑。
2. 每次编辑生成 transaction/patch，保留 undo/redo 和 revision。
3. 支持划线/选块提问，生成 anchor + quote + context。
4. 至少打通一个强宿主 bridge。优先 Antigravity MCP App，因为它公开支持 side panel。
5. VS Code Webview sidebar 中显示同一运行时，覆盖 Codex/Claude Code 用户的编辑器场景。

### P2：交付体验和产品化

1. 目录、折叠、搜索、重点摘要、阅读模式。
2. 评论/问答面板、已解决状态、回答回写。
3. Agent 修改建议、接受/拒绝、语义 diff。
4. 导出 Feishu XML、Markdown、HTML、PDF/Word。
5. 资源预览、图片/附件下载、画板快照、HTML5 sandbox。
6. Devin 适配路径验证。

### 明确不做或暂缓

- 暂缓完整多人实时协同。先做好人机协同。
- 暂缓完整飞书业务对象编辑。OKR、任务、群聊、多维表格先渲染/降级，不承诺写。
- 暂缓把 XML 当通用 HTML 支持。只支持受控 schema 和可解释扩展。
- 暂缓承诺注入所有 Agent 原生聊天侧栏内部。

## 8. 推荐架构

```text
agentdocx/
  packages/
    schema/          # XML schema、类型、能力矩阵、版本协商
    parser/          # Feishu/lark XML -> canonical model
    serializer/      # canonical model -> compatible XML
    document-model/  # blocks、inline nodes、resources、anchors、revision
    renderer/        # 高质量只读渲染，主题和设计系统
    editor/          # transactions、selection、commands、undo/redo
    bridge/          # AgentBridge 抽象和各宿主实现
    mcp-server/      # MCP tools + MCP Apps ui resource
    vscode-extension/# VS Code/Cursor/Windsurf/Codex/Claude 共存 sidebar
    web/             # standalone/debug/preview host
```

编辑器技术选型需要实验。ProseMirror/TipTap 的自然匹配点是 schema、transaction、document model；风险是飞书 XML 的块约束和资源 sidecar 需要大量自定义 node spec。自研渲染器的风险是编辑复杂度高。这个问题不该靠讨论决定，应该用同一组 golden XML 做 thin slice 对比。

## 9. 顶级专业团队会做但你还没明确要求的事

1. 先写协议 conformance suite，再写漂亮 UI。
2. 收集真实 Agent 生成的 XML，而不是只用手写样例。
3. 用 larkcli/Feishu 作为外部 oracle，验证生成 XML 是否被接受。
4. 做 host capability certification matrix，逐一实测 Codex、Claude Code、Antigravity、Devin，而不是按宣传页假设。
5. 把安全性当核心功能：HTML5 sandbox、CSP、外链、资源下载、token 泄露都需要威胁模型。
6. 设计 provenance：每个回答、修改、版本、选区提问都记录来源和 base revision。
7. 做视觉回归测试和内容快照，不让「更好看」停留在主观描述。
8. 做键盘导航和可访问性，因为侧边栏窄宽度、高密度文档更需要键盘流。
9. 把「Agent 重点突出」形式化为文档结构，如 summary、decision、risk、action item、evidence，而不是只靠颜色。
10. 明确失败降级：宿主不支持交互时至少返回可读文本、静态 HTML 或 Markdown。

## 10. 最原始的验证材料

顶级团队不会从二手总结开始，而会从这些原材料开始：

- larkcli 的 XML 参考、fetch/update/create 工作流和 parse 诊断。
- 真实飞书文档经 larkcli `docs +fetch --doc-format xml --detail full` 得到的 XML 与 `reference_map`。
- Codex、Claude Code、Antigravity、Devin 的真实宿主版本、日志、能力协商和渲染结果。
- 真实 Agent 任务产生的交付文档，而非人为编写的漂亮 demo。
- 用户真实阅读时的划线、提问、编辑、接受/拒绝行为记录。

## 11. 结果正确的外部证据

不是「我觉得好看」，而是：

- `lark-cli docs +script parse` 对生成 XML 通过。
- XML -> model -> XML round-trip 的语义 diff 为空。
- 飞书 `docs +create/+update` 能接受兼容子集，或 dry-run/schema 证明请求合法。
- Antigravity side panel 真的挂载 agentdocx MCP App。
- VS Code Webview 真的在目标编辑器中打开并渲染同一文档。
- 用户划线后，Agent 收到包含 quote、block ID、上下文和 revision 的提问，而不是只有一句「这是什么意思」。
- HTML5 block 在 sandbox 中无法越权访问宿主页面或本地资源。
- 大文档在侧边栏宽度下仍然可读、可滚动、可搜索。

## 12. sharpen 后的更深版执行提示词

后续可以让实现 Agent 按下面提示工作：

```text
为 agentdocx 实现最小可行产品内核，不要先做完整产品。

目标：验证「兼容 larkcli/飞书 XML 的 Agent 交付文档，可以被解析、渲染、编辑，并围绕选区向 Agent 提问」这一核心闭环。

要求：
1. 从真实材料开始：读取 larksuite/cli 的 lark-doc XML、fetch、update、create-workflow、script parse 文档；构造覆盖常见块和扩展块的 golden XML corpus。
2. 先定义 canonical document model、capability matrix、anchor/revision/provenance 模型，再写 UI。
3. 实现 XML -> canonical model -> renderer -> editor transaction -> compatible XML 的 thin slice。
4. 对编辑器技术做实验性比较：分别用 ProseMirror/TipTap 和现有渲染自研路径实现同一个 thin slice，比较 round-trip 保真、块约束表达、选区 anchor、代码复杂度和视觉可控性；根据观察推荐一个方案。
5. 用 lark-cli docs +script parse 作为外部 oracle；通过 golden corpus round-trip、视觉快照、交互测试证明结果。
6. 打通一个最强宿主适配：优先验证 Antigravity MCP App side panel；同时实现一个 VS Code Webview sidebar 原型，证明 Codex/Claude Code 所在编辑器可共存显示。
7. Devin 先只做能力调研和最小降级路径，不要假装存在公开注入 API。
8. 对 html5-block 使用 sandboxed iframe 和最小权限模型。
9. 每步留下证据：命令输出、截图、round-trip diff、宿主挂载结果、失败原因。

不要决定视觉品牌、最终主题和商业化定位；这些是无法用实验解决的产品偏好。凡实验能解决的问题，必须用原型和观察结果推荐方案。
```

## 13. 我现在对需求的结论

你已经想清楚的部分：

- 产品名：`agentdocx`。
- 交付格式：XML，参考并兼容 larkcli/飞书 XML。
- 目标宿主：Codex、Claude Code、Antigravity、Devin 侧边栏。
- 核心体验：渲染精美、重点突出、用户可编辑、可划线问 Agent。
- 长期方向：更多强大好用的文档/Agent 功能。

建议默认决策：

- 首发双轨：Antigravity MCP App 验证原生侧边栏，VS Code 系 Webview 覆盖 Codex/Claude Code 用户所在编辑器。
- XML 采用「飞书兼容子集 + agentdocx 显式扩展超集」，而不是把自己限制死在飞书现有能力里。
- 第一阶段只让文本、标题、列表、待办、表格可编辑；画板、HTML5、sheet、OKR、任务等复杂资源先高质量渲染和只读降级。
- 提问优先路由回原 Agent 会话；宿主做不到时进入 agentdocx 的统一提问层，并保留可复制 prompt。
- 视觉风格以技术文档为核心，吸收 Linear 的克制和 Stripe Press 的排版质感，保留飞书用户的块语义熟悉度。
- 产品形态先做本地优先的开放运行时和适配器，再考虑云端协作或 SaaS；不要一开始就把账号、多人协同和存储成本做进核心路径。

最重要的产品判断：先把「XML 文档运行时 + 编辑 round-trip + 选区提问 bridge」做深，不要先把宿主数量、块类型数量和视觉功能做宽。这个产品真正的护城河是协议保真和 Agent 交互闭环，而不是一个漂亮文档页面。
