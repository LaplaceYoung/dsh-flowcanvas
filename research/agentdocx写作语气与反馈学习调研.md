# agentdocx 写作、语气学习、反馈固化与 artideck 能力调研

日期：2026-12-05  
范围：AI 如何写好文档、如何学习用户语气并减少 AI 感、用户对文档的修改如何被 Agent 感知并固化为习惯、Innei/artideck 的文档能力。  
方法：一手官方文档、larkcli/artideck 实机验证、pstack `technical-writing` 与 `unslop` 写作规则、前一份 agentdocx 需求分析。

## 核心结论

1. AI 写好文档不是靠「更会写」的单个 prompt，而是一条写作流水线：确定读者任务和文档模式，收集证据，先结构后句子，用真实材料起草，再经过事实、结构、语气、AI slop 四轮编辑。
2. 学习用户语气不能只写「简洁、专业、自然」这类形容词。NN/g 的测试显示，单个语气词会让模型夸张模仿；多个细腻语气词更好，现有文本样例效果最好，多个备选稿也明显有用。最有效的做法是建立带证据的用户写作画像，并持续用用户修改校正。[NN/g: ChatGPT and Tone](https://www.nngroup.com/articles/chatgpt-and-tone/)
3. 用户对交付文档的改动是最高质量反馈信号。它比点赞、评分、评论更具体，因为它直接给出 `before -> after`。agentdocx 应把每次修改变成结构化 Correction Event，再归纳为有范围、有证据、有置信度的 Habit Rule。
4. 「固化为习惯」不应理解为直接训练模型权重。正确做法是显式记忆和规则系统：用户偏好、项目规范、文档类型规则、反 AI slop 规则分层注入，必要时进入 skills/AGENTS.md/项目规则。Claude Code、Copilot、Cursor、ChatGPT 都在往这个方向走，而不是把偏好藏进黑盒。[Claude Code memory](https://code.claude.com/docs/en/memory) [GitHub Copilot Memory](https://docs.github.com/en/copilot/concepts/prompting-and-context/copilot-memory) [Cursor Rules](https://cursor.com/docs/rules) [ChatGPT Memory](https://help.openai.com/en/articles/8590148-memory-in-chatgpt)
5. artideck 证明了你要的方向在产品上成立：本地 artifact、XML 文档、稳定 block ID、浏览器编辑、Agent/人合并、评论回传、内联问题、修改 diff、已读回执、跨 artifact 引用、检查命令。agentdocx 要覆盖这些能力，但不能复制其受限制的技能内容或闭源实现。
6. agentdocx 的独特机会是把 artideck 的「评论/选择/验收回传」再进一步：把用户的每一次正文修改也当作反馈，并把它转化为写作习惯。这是 artideck 文档能力之外、但与你目标最匹配的差异化。

## 1. AI 怎样才能写好文档

### 1.1 先选文档模式，再开始写

Diátaxis 把文档分成 tutorial、how-to、reference、explanation 四类。四类回答的问题、读者状态和写法都不同。混在一起是 AI 文档最常见的结构问题：教程里塞满解释，参考文档里加入营销话术，设计文档里既有结论又没有证据。[Diátaxis](https://diataxis.fr/)

agentdocx 应要求 Agent 在生成前声明：

```json
{
  "document_mode": "explanation | how_to | reference | tutorial | design | review | report",
  "audience": "谁会读",
  "reader_task": "读完要决定或执行什么",
  "tone_profile": "使用哪个用户/项目语气画像",
  "evidence_sources": ["对话", "代码", "日志", "链接", "用户文件"]
}
```

这和 larkcli 的创建工作流一致：先判断读者、读者任务、表达模式和硬约束，再扫描事实与表达机会，最后生成 XML 并做 parse/check。

### 1.2 好文档的最小流水线

| 阶段 | Agent 应该做什么 | 不该做什么 |
| --- | --- | --- |
| 读者任务 | 明确读者是谁、要决定什么、读完后做什么 | 按作者思路罗列功能 |
| 信息架构 | 先结论、后证据；按问题和决策组织 | 先写背景、流水账、空泛介绍 |
| 证据收集 | 使用真实代码、日志、用户文本、数据、来源链接 | 编造事实、引用不存在来源 |
| 表达选择 | 表格做精确比较，图示表达关系，步骤表达流程，正文表达理由 | 所有内容都写成段落或列表 |
| 初稿 | 用短句、具体名词、真实数字、主动语态 | 用宏大抽象词填满篇幅 |
| 编辑 | 分别检查事实、结构、读者任务、语气、AI slop | 一次性「润色」导致事实被改写 |
| 验收 | 用用户修改率、追问率、纠正复发率衡量 | 用「看起来完整」衡量 |

Google developer documentation style guide 强调清晰、一致、主动语态、第二人称、面向全球读者和项目规则优先；Microsoft Style Guide 强调简单、人性化、快速进入重点、写扫描优先的内容；plain language 指南强调用户能找到、理解并使用内容。[Google style](https://developers.google.com/style) [Microsoft brand voice](https://learn.microsoft.com/en-us/style-guide/brand-voice-above-all-simple-human) [Plain language guidelines](https://github.com/GSA/plainlanguage.gov/blob/main/_pages/guidelines/index.md)

### 1.3 技术文档的写作标准可直接产品化

pstack `technical-writing` 给了一个适合固化为 Agent 规则的标准：

- 一个文档一种 Diátaxis 模式，不混写。
- 写给疲惫工程师，第一遍就能读懂。
- 一句一个意思，一个指令一句。
- 用真实文件、命令、符号和数字，不用抽象隐喻。
- 条件放在指令前，常见情况先写。
- reference 保持干燥，explanation 才允许观点。
- 不写 buzzwords、废话、空洞总结、chatbot 语气。

这些规则不应只放在 prompt 里。agentdocx 应把它们拆成两层：

1. 生成前注入的短规则。
2. 生成后执行的 deterministic lint 和模型复审。

## 2. 怎样减少 AI 感

### 2.1 已验证有效的方法

NN/g 的实验结论很适合直接变成产品规则：[ChatGPT and Tone](https://www.nngroup.com/articles/chatgpt-and-tone/)

| 方法 | 效果 | 对 agentdocx 的启发 |
| --- | --- | --- |
| 只给一个语气词，如 formal、happy | 容易夸张、不自然 | 不要把 tone 存成一个形容词 |
| 多个细腻语气词 | 比一个词好 | tone profile 可以多维，但不能只靠标签 |
| 给现有文本样例 | 效果最好，模型能快速模仿结构和声音 | 必须保存用户真实语料和修改后文本 |
| 让 AI 分析样例语气并保存结果 | 可复用 | 写作画像要有证据和计数 |
| 生成多个备选 | 更容易找到自然版本 | 高价值段落可生成 2-3 个候选 |
| 人工编辑仍是必要环节 | 初稿不是终稿 | 用户编辑必须回流成反馈，而不是流程外损失 |

Claude Academy 的 `Write in my voice` 也采用同样方向：读取用户真实 sent mail/messages，统计开头、结尾、句长、用词、签名等习惯，每个习惯附证据，用户纠正后保存成可复用 skill。[Claude Academy: Write in my voice](https://academy.claude.com/use-cases/my-voice)

### 2.2 AI slop 应被当作可检测缺陷

pstack `unslop` 给了一组非常适合产品化的反模式：

- 不用空泛 AI 词汇：crucial、delve、enhance、foster、pivotal、showcase、underscore、vibrant 等。
- 不用「not just X, but Y」、强行三点式、虚假排比。
- 不写无事实的 `-ing` 尾句、模糊归因、空洞总结。
- 一个对象一个名字，重复同一个名字。
- 删除 chatbot 话术、过度加粗、装饰 emoji、抽象隐喻名词。
- 用普通词：use，不用 utilize/leverage。
- 一句一个意思，主动语态，给数字和机制。

agentdocx 应内置 `slop lint`：

```text
XML document
  -> extract plain text blocks
  -> run deterministic banned-pattern checks
  -> run style consistency checks
  -> run model critic only on remaining judgment cases
  -> output block-anchored suggestions
```

关键设计：lint 结果必须锚定 block，而不是输出一整段「本文还有提升空间」。用户不接受的建议不能再次强推。

### 2.3 「不像 AI」的本质

去 AI 感不是把句子写得更花。它通常来自：

- 有明确立场，知道哪些话不该说。
- 使用读者领域里的真实词汇。
- 细节具体，数字、名称、约束是真的。
- 句子节奏有变化，不每句同样长度。
- 没有万能开头、空泛结尾和过度解释。
- 遵循用户自己的语言习惯，而不是通用互联网文风。

因此 agentdocx 的风格系统应同时保存「该写什么」和「不该写什么」。只保存喜欢词汇不够，必须保存用户删掉了什么。

## 3. 用户语气学习系统

### 3.1 不是 tone label，而是写作画像

推荐的 `VoiceProfile`：

```json
{
  "scope": "user | project | document_type | audience",
  "language": "zh-CN",
  "summary": "用户偏好直接、密集、短句、少解释、强结论",
  "measured_traits": {
    "sentence_length": {"median_words": 14, "evidence": ["..."]},
    "opening_style": {"pattern": "先给结论或命令", "evidence": ["..."]},
    "ending_style": {"pattern": "不写客套结尾", "evidence": ["..."]},
    "preferred_terms": [{"use": "验证", "instead_of": "赋能"}],
    "forbidden_patterns": ["空洞总结", "AI 味排比", "过度分点"]
  },
  "examples": [
    {"kind": "user_original", "text": "...", "source": "doc/revision"},
    {"kind": "corrected_pair", "before": "...", "after": "...", "source": "revision"}
  ],
  "confidence": "low | medium | high",
  "updated_from": ["revision ids"]
}
```

Claude 的方向值得借鉴：每条习惯都要有用户真实文本证据，不确定处明说，用户纠正后再保存。[Claude Academy](https://academy.claude.com/use-cases/my-voice)

### 3.2 语气规则分层

| 层级 | 内容 | 例子 |
| --- | --- | --- |
| 通用写作规则 | 好文档基本功 | 主动语态、具体、短句、结构先行 |
| 反 AI slop 规则 | 通用负面模式 | 不用 delve、crucial、空洞总结 |
| 文档类型规则 | 设计文档、研究报告、PRD、复盘各自结构 | 设计文档必须有 non-goals 和 tradeoffs |
| 项目规则 | 当前项目术语和约束 | FlowCanvas 称对象，不叫元素实例 |
| 用户规则 | 用户个人语气 | 直接、短句、中文、少解释 |
| 场景规则 | 当前读者和任务 | 给老板看先结论，给工程师看给命令 |

优先级应从具体到宽泛：场景规则 > 项目规则 > 用户规则 > 文档类型规则 > 通用规则。冲突时保留事实和用户硬约束。

## 4. 用户修改如何被 Agent 感知

### 4.1 修改必须是一等事件

用户修改不能只是文件被覆盖后的副作用。agentdocx 需要文档引擎产生结构化事件：

```json
{
  "type": "document.edit",
  "document_id": "doc_123",
  "revision_before": 41,
  "revision_after": 42,
  "actor": "user",
  "blocks": [
    {
      "block_id": "p_abc",
      "op": "replace_text",
      "before": "这个功能极大地提升了用户体验",
      "after": "这个改动能减少一次手动操作",
      "selection": {"start": 0, "end": 15}
    }
  ],
  "created_at": "..."
}
```

artideck 已经有这个方向：`changes` 命令专门显示人类在 document/slides 中改了什么，`--detail` 提供完整 diff，使用后要 `changes ack --receipt` 确认消费。这是非常重要的能力，不应只停留在评论层面。

### 4.2 实时协同和离线合并

artideck 的 document engine 使用 Loro。Loro 是 CRDT 库，能用 update bytes 同步并发编辑，并保证相同更新下文档收敛。[Loro docs](https://loro.dev/docs) [Loro sync](https://loro.dev/docs/tutorial/sync)

agentdocx 可以采用两层策略：

- MVP：本地文件 + revision + atomic diff。用户编辑后生成 before/after，不做多人实时协同。
- 完整版：CRDT document engine。用户和 Agent 可以并发编辑，保留操作历史、作者、版本向量和合并结果。

无论选哪层，都必须保留：作者、block ID、before/after、revision、时间、原始上下文。没有这些字段，后续学习只能猜测。

### 4.3 修改感知不等于立即打扰 Agent

用户修改有三种处理方式：

| 修改类型 | Agent 行为 |
| --- | --- |
| 用户正在打字 | 只记录，不打断 |
| 用户停顿或保存 | 更新文档状态，必要时重渲染 |
| 用户明确提交/评论/提问 | 立即进入 Agent 会话 |
| 修改与 Agent 正在写的位置冲突 | 提示冲突，让用户或 Agent 选择基于哪一版 |

「Agent 可知」不等于每次按键都通知。正确模型是 change feed + delivery semantics：可读、可确认、可分页、可重放，并区分 unread、delivered、acknowledged。

## 5. 修改如何固化为习惯

### 5.1 Correction Event 分类

每次修改先变成 Correction Event，再分类：

| 类型 | 例子 | 可固化程度 |
| --- | --- | --- |
| 事实修正 | 改数字、日期、命令、链接 | 通常不固化，除非有项目事实源 |
| 术语偏好 | 「赋能」改成「支持」 | 高 |
| 语气修正 | 长句拆短、删客套话 | 高 |
| 结构修正 | 把结论移到开头 | 高 |
| 视觉/格式偏好 | 表格替代长列表 | 中 |
| 内容增删 | 删除背景、补风险 | 中 |
| 文档类型习惯 | 复盘必须写「下次停止做什么」 | 高 |
| 一次性上下文 | 这篇只给老板看 | 低，不能泛化 |

### 5.2 从修改到 Habit Rule

不能把一次修改直接当规则。推荐流程：

```text
捕获 correction
  -> 归因分类
  -> 与原输出组成 before/after pair
  -> 查找历史相似 correction
  -> 达到阈值或用户明确说“以后都这样”
  -> 生成 candidate habit
  -> 用历史样本回放验证
  -> active habit
```

Habit Rule 结构：

```json
{
  "id": "habit_zh_direct_opening",
  "scope": "user",
  "applies_to": ["design", "report", "review"],
  "rule": "开头先给结论或行动，不写背景铺垫",
  "negative_example": "随着业务的发展……",
  "positive_example": "结论：先支持飞书 XML 子集。",
  "evidence_revision_ids": ["r41", "r58", "r77"],
  "confidence": "medium",
  "status": "candidate | active | rejected | expired",
  "created_by": "system-inference | user-confirmed",
  "last_confirmed_at": "..."
}
```

### 5.3 习惯如何生效

| 阶段 | 用法 |
| --- | --- |
| 生成前 | 只注入与当前文档类型、项目、读者相关的少量规则 |
| 生成中 | 用用户 corrected pair 做 few-shot，而不是只写抽象规则 |
| 生成后 | 跑 slop lint、术语替换、结构检查和模型复审 |
| 交付前 | 报告「本次应用了哪些习惯」，让用户能纠错 |
| 用户修改后 | 更新 habit evidence、置信度和冲突状态 |

### 5.4 防止错误固化

必须有治理机制：

- 单次编辑默认低置信度，不自动变成强规则。
- 同一规则至少出现两次，或用户明确说「以后都这样」才提升。
- 规则带 scope，不把一篇文档的特殊要求泛化到所有文档。
- 新规则与旧规则冲突时，更具体的 scope 优先；同 scope 则新的用户确认优先。
- 用户可以查看、编辑、禁用、删除规则。
- 敏感内容不进入全局记忆，只能留在项目或文档本地。
- 记忆是上下文，不是绝对约束。需要强约束时应进入项目规则、lint 或 hook。Claude Code 文档也明确说 CLAUDE.md/auto memory 是 context，不是 enforced configuration。[Claude Code memory](https://code.claude.com/docs/en/memory)

## 6. 怎样衡量 Agent 是否真的学会了

用户的修改本身就是最佳评估集。推荐指标：

| 指标 | 含义 | 目标 |
| --- | --- | --- |
| user_edit_ratio | 用户修改字符数 / Agent 交付字符数 | 越低越好，但不能追求零编辑而压抑协作 |
| untouched_block_rate | 未被用户改动的块占比 | 上升 |
| style_correction_rate | 每千字语气/术语/结构修正数 | 下降 |
| repeat_offense_rate | 同一 habit 被再次纠正的比例 | 快速接近 0 |
| clarification_ask_rate | 用户划线问「什么意思」的块占比 | 下降 |
| correction_precision | 系统归纳出的 habit 被后续接受的比例 | 高 |
| correction_recall | 用户重复纠正中被已有 habit 覆盖的比例 | 高 |
| time_to_first_meaningful_edit | 用户多久开始真正改内容 | 结合场景解释，不能单独优化 |

这让「用户修改」同时成为三种东西：协作输入、训练信号、评估集。

## 7. artideck 文档能力调研

### 7.1 产品定位

artideck 是「Artifacts for Coding Agents」：让 Agent 把可视化和可审查交付物放到本地页面里，用户直接在页面上选择、评论、修改和验收，反馈回到 Agent 会话。它支持 Claude Code、Codex、Cursor、Gemini CLI、OpenCode、Copilot CLI、Pi、Antigravity、Kimi Code、Qwen Code、Devin、Droid 等。[artideck README](https://github.com/Innei/artideck)

它的 artifact 类型包括：

- Artboard：多个视觉方向并排，用户选择。
- Document：设计文档，内联问题，逐句评论，用户可直接编辑。
- Whiteboard：共同绘制结构。
- HTML：单页可调参数 bench。
- Slides：演示文稿和演讲者模式。
- Report：脚本数据源驱动的数据报告。
- Storyboard：视频分镜、时间线、导出。
- Verify：构建结果与已批准设计并排验收，以及证据报告。

### 7.2 Document artifact 的核心机制

我实际运行了 `npx artideck@1.126.0` 创建 `document/retry-policy` 并执行 `check`。直接观察到：

- artifact 源文件在项目的 `.artideck/artifacts/document/<id>/doc.xml`。
- `check` 通过后输出 `clean`。
- 服务会把没有 ID 的顶层块规范化并分配稳定 ID，例如 `<h1 id="...">`、`<p id="...">`。
- 服务会规范化缩进和别名。
- `properties.json` 由 server 管理，包含 lineage、baseline、batches 等字段。
- artifact 有 purpose/discipline 元数据，创建时要求从受控标签中选择。

这与官方 skill 文档一致：人类、Agent、server 都可能写 `doc.xml`；Agent 应直接编辑 XML，但要保留人类修改和稳定 ID；每次批量修改后运行 check，check 记录调用 Agent 和模型用于合并归因。[artideck artifacts skill](https://github.com/Innei/artideck/blob/main/skills/artifacts/SKILL.md)

### 7.3 Document 的 LiteXML 表达能力

artideck document 使用一个封闭式 `<doc>` 词汇表，和飞书 XML 思路相似但更小、更面向 Agent artifact：

| 类别 | 能力 |
| --- | --- |
| 基础块 | h1-h6、p、blockquote、ul/ol/li、table/tr/th/td、hr |
| 行内 | b/i/u/s/code/sub/sup/mark/a/br，部分 HTML 别名 |
| 列表 | 有序列表 start，checklist |
| 代码 | codeblock + lang，支持 CDATA |
| 图示 | 原生 mermaid |
| 数学 | inline/block LaTeX |
| 媒体 | img + assets 路径、alt、caption、width |
| 语义容器 | alert note/tip/important/warning/caution，details 折叠，steps/step |
| 引注 | footnote 和 footnote-section |
| 数据图 | chart，内置 ChartSpec JSON，支持 bar/line/area/pie/scatter/slope/treemap/sunburst/waffle/split/radar/beeswarm |
| 动态块 | dynamic，沙盒 HTML，props 注入，控件状态在重写时可保留 |
| 待补内容 | pending intent，防止 Agent 假装完成 |
| 提问 | inline ask/option，支持推荐项、开放回答、草稿、提交、note |
| 引用 | ref 可指向 document/block/html/artboard/whiteboard/frame/slides/slide/verify |
| 嵌入 | whiteboard ref 可以 embed，实时跟随原 whiteboard |

这套能力的重点不是兼容飞书，而是把「Agent 需要用户决策」嵌入文档本身：ask 是文档语义的一部分，不是评论区里的附加消息。

### 7.4 评论、提问、修改回传

artideck 的反馈机制比一般文档产品更适合 Agent：

- 评论可锚定 document block 和 quote。
- 如果 block 是 mermaid，还能锚定 node 或 edge。
- artboard 可锚定 board 或坐标；whiteboard 可锚定 element/page/坐标；slides 锚定 slide；report 可锚定 chart point/table row；storyboard 可锚定 shot/line/time。
- `comment list` 支持 threads/asks/groups/rounds 分区读取、分页、snapshot、cursor、detail。
- 完整读取 thread 后才算 delivered；resolve 会拒绝未读消息；`ack` 消费 receipt。
- document 的 `ask` 有 draft/submitted/applied/note 状态；Agent 应用答案后必须写 note，不能把用户未答的问题当作已决定。
- `changes` 专门读取人类对 document/slides 的正文修改，支持完整 diff、保存 diff、receipt ack。
- 在支持的 harness 中，浏览器评论、选择、答案和 verdict 可直接注入 Agent 会话。

这正是你说的「用户对文档的改动应当需要 agent 可知」的成熟先例。

### 7.5 artideck 的本地与协作架构

- 本地优先，artifact 存于项目 `.artideck/artifacts/`，不需要账号。
- 一台机器一个 server，覆盖多个项目；library 可搜索、过滤、预览所有 artifact。
- 稳定随机浏览器 ID 与人类可读 slug 分离，重命名后链接仍可工作。
- Cloud publish 只在需要外部分享时发生。
- XML/文档引擎支持人和 Agent 合并编辑，server 管理 normalization、comments、状态和 properties。
- CLI 输出分 Brief/JSON/JSONL，专为 Agent 消费设计，并有 effects、warnings、next、error 等机器可读字段。

## 8. agentdocx 应覆盖的 artideck 能力清单

| 能力 | agentdocx 覆盖优先级 | 说明 |
| --- | --- | --- |
| XML 文档源文件 | P0 | 但使用飞书兼容 XML + agentdocx 扩展，而不是照搬 LiteXML |
| 稳定 block ID | P0 | 编辑、评论、提问、diff、学习都依赖它 |
| check/validate 命令 | P0 | Agent 每次写后必须验证，失败不能交付 |
| 人和 Agent 合并编辑 | P0/P1 | MVP 可 revision+diff，完整版用 CRDT |
| 用户正文修改 diff | P0 | 这是你提出的核心差异化，要强于 artideck 的学习闭环 |
| change feed + receipt ack | P0 | 防止 Agent 重复消费或漏读 |
| 块级/选区级评论 | P0 | 必须支持 quote 和 text range，不能只支持块 |
| 内联 ask/option | P1 | 对设计决策和文档澄清非常有用 |
| pending intent | P1 | 防止 Agent 交付半成品却声称完成 |
| alert/details/steps/footnote | P1 | 通用文档表达能力强 |
| chart/mermaid/math/dynamic | P1/P2 | 先渲染，后编辑；dynamic 必须 sandbox |
| 跨 artifact ref | P1 | FlowCanvas/agentdocx 的图纸、报告、验证结果需要互联 |
| embedded live whiteboard | P2 | 强能力，但实现成本高 |
| artifact library | P1 | 本地项目索引和搜索很重要 |
| slides/report/storyboard/verify | P2 | 可作为后续 artifact type，不应阻塞 document core |
| cloud publish | P2 | 先做本地优先和宿主内闭环 |
| CLI machine envelope | P1 | Agent 产品必须考虑机器可读输出和状态 |

## 9. 法律与实现边界

artideck 的 README 明确说明：skills、harness integrations 和 docs 使用 Artideck License 1.1，属于 source-available 而不是开源许可证；对 Schedule A 中列出的中国大型平台公司及其 Agent/IDE 产品有 marketplace、产品内置和模型训练限制；npm 上的 `artideck` 应用本身是 proprietary/`UNLICENSED`。[artideck README license](https://github.com/Innei/artideck#license)

因此 agentdocx 应该：

- 学习其产品机制和交互模式。
- 不复制其 skill 文案、文档、代码、命名或实现。
- 不使用其闭包或反编译内容。
- 如果要兼容其 artifact 格式或 ecosystem，先做法律审查。
- 自己实现飞书 XML 兼容、文档引擎、侧边栏和反馈学习机制。

## 10. 对 agentdocx 的新增产品需求

### P0：文档写作质量系统

1. 每次生成前必须有 `WritingBrief`：读者、任务、文档模式、证据来源、语气画像、结构计划。
2. 初稿后必须经过四层检查：事实、结构、语气、AI slop。
3. 内置 Diátaxis/设计文档/研究报告/复盘/提案等文档模式。
4. 内置 deterministic slop lint 和 block-anchored 修改建议。
5. 高价值文档支持 2-3 个候选开头、摘要或关键段落，而不是整篇重复生成。

### P0：修改感知系统

1. 文档引擎必须记录 user/agent/server 三类作者。
2. 每次编辑产生 block-anchored before/after diff。
3. 提供 change feed、snapshot、cursor、receipt ack。
4. Agent 写文档期间，用户编辑不能被覆盖；至少提示 conflict，理想情况下 CRDT merge。
5. 用户提交、评论、提问与正文修改分开建模。

### P0：反馈固化系统

1. Correction Event 是核心数据模型。
2. Habit Rule 是显式、可查看、可禁用、可删除的规则，不是黑盒记忆。
3. 每条 habit 必须有 evidence、scope、confidence、status。
4. 重复修改才自动固化；用户明确说「以后都这样」可立即固化。
5. 交付时说明应用了哪些 habit，给用户纠正入口。

### P1：用户语气画像

1. 从用户原始文档、修改后文本、聊天记录、项目文档中提取画像。
2. 画像包含统计特征和真实例子，不只保存形容词。
3. corrected pair 是最重要语料：before 是错误，after 是目标。
4. 生成时按场景检索少量相关例子，而不是把所有记忆塞进上下文。
5. 用户可以查看「系统认为你的语气是什么」并修改。

### P1：评估系统

1. 把用户后续修改自动转成 regression corpus。
2. 每次写作规则变化后，在历史 corrections 上回放。
3. 核心指标是 repeat offense rate、style correction rate、untouched block rate。
4. 不能只看模型自评或人工感觉。

## 11. 推荐的数据流

```text
Agent writes XML
  -> canonical document model
  -> render/edit view
  -> user edits
  -> DocumentEdit events with author/block/revision/diff
  -> CorrectionExtractor classifies edits
  -> HabitMiner groups repeated corrections
  -> HabitStore saves scoped candidate/active rules
  -> WritingBrief retrieves relevant habits
  -> Agent writes next document with examples + rules
  -> SlopLint + StyleChecker validate output
  -> user edits again, closing the loop
```

## 12. 需要实验验证的问题

1. CRDT 是否值得进入 MVP。实验：同一文档用户和 Agent 并发编辑，比较 revision+diff 与 Loro/Automerge 的复杂度和冲突体验。
2. before/after corrected pair 是否比抽象 habit rule 更有效。实验：同一只语料，分别用 rule-only、example-only、rule+example 生成，比较用户修改率。
3. 自动固化阈值。实验：1 次、2 次、3 次重复修改分别提升规则，观察误固化率。
4. 用户是否愿意看到「本次应用的习惯」。实验：透明报告是否提升信任，还是造成打扰。
5. 哪种修改分类最有学习价值。术语、句式、结构、事实、视觉格式的收益分别衡量。

## 13. 最终判断

artideck 已经证明：Agent 交付物可以从聊天中解放出来，成为本地、可编辑、可评论、可验收、可回传的 artifact。agentdocx 不应只做它的飞书 XML 版本。

agentdocx 应该再向前一步：把用户每次纠正都变成 Agent 的写作记忆。真正的产品闭环不是「Agent 写，用户改」，而是：

```text
Agent 写 -> 用户改 -> Agent 看见 ->  generalized -> 下次少犯同一个错
```

如果这个闭环成立，agentdocx 的核心价值就不是渲染，而是「越用越像用户自己写的 Agent 文档系统」。
