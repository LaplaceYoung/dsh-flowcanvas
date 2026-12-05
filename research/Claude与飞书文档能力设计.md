# Claude Docs / DOCX 与飞书文档能力和设计调研

调研日期：2026-12-05  
范围：Claude Docs、Claude 生成/编辑 `.docx`、Claude for Word、飞书文档产品能力、飞书 Docx OpenAPI，以及用户提供的《飞书文档原子能力全景示例》截图。  
限制：用户提供的飞书链接在未登录状态下会跳转到飞书登录页，正文无法直接抓取；本文对用户文档的判断来自用户提供的长截图，截图保存在 `research/assets/feishu-docx-atomic-capabilities.png`。Claude Docs 的公开开发者写入 API 本次未发现，不能把合规导出能力等同于通用读写 API。

## 核心结论

1. Claude 的文档能力分成三层：Claude Docs 是 AI 原生的在线协作文档；文件生成/编辑能力把 `.docx` 当作可交付文件；Claude for Word 把 Claude 嵌入 Word 的原生修订、批注和样式体系。三层不是同一个产品表面，但共同原则是「对话驱动、可审查、可导出、尊重宿主文档格式」。[Claude Docs](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs) [文件创建](https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude) [Claude for Word](https://claude.com/docs/office-agents/word)
2. 飞书文档是一个以 Block 树为核心的协作操作系统。它不仅表达正文，还表达布局、媒体、业务对象、嵌入应用、权限、评论和文档级资源。OpenAPI 明确暴露 `document_id`、`block_id`、`revision_id`、父子关系和原子块操作。[Docx 概述](https://open.feishu.cn/document/server-docs/docs/docs/docx-v1/docx-overview?lang=zh-CN) [Block 数据结构](https://open.feishu.cn/document/docs/docs/data-structure/block?lang=zh-CN)
3. 两者最关键的设计差异是：Claude 优先让 Agent 直接产出可信的文档结果，飞书优先把文档变成可编程、可嵌入、可协作的结构化对象。前者偏「AI 文档工作流」，后者偏「结构化协作内容平台」。
4. 对 FlowCanvas 最有价值的交集不是富文本本身，而是「稳定对象身份 + 原子编辑 + 可审查变更 + 评论即指令 + 嵌入式资源对象 + 版本/修订闭环」。这应成为画布中文档对象的基础模型。
5. 用户提供的飞书原子能力文档展示了一个重要事实：产品可见能力多于开放 API 可创建能力。HTML5 Block、按钮、Figure 视图、画板二次编辑、部分业务对象嵌入等在用户界面中是强能力，但在公开 OpenAPI 中未必有同名、同粒度的可写 primitive。FlowCanvas 不能把「能渲染」误当成「能编程创建」。

## 1. 产品形态对比

| 形态 | 本质 | 主要用户动作 | Agent/系统动作 | 关键边界 |
| --- | --- | --- | --- | --- |
| Claude Docs | Claude 账号内的在线富文本文档/Artifact | 对话创建、直接编辑、评论、分享、导出 | 起草、改写、解释、回应评论、插入图表 | 本次未发现公开块级写入 API；合规导出为 ZIP 内 `.docx` |
| Claude 文件生成/编辑 | 用沙盒代码生成 `.docx`、`.xlsx`、`.pptx`、PDF | 在对话中要求生成或修改文件 | 写代码操作 OOXML/文档库，返回可下载文件 | 文件大小、沙盒网络 egress、格式保真和视觉验证 |
| Claude for Word | Microsoft Word 加载项 | 在 Word 内选段、看引用、接受修订、处理批注 | 语义导航、局部改写、生成 Word 原生修订/批注、模板填充 | 依赖 Word/Microsoft 365 宿主和权限 |
| 飞书文档 | 云协作 Block 文档平台 | 多人编辑、插入块、评论、版本、权限、嵌入业务对象 | 通过 OpenAPI 创建/读取/更新/删除块、导入导出、权限和评论 | API 能力矩阵不是所有产品可见块都可创建或编辑 |

## 2. Claude Docs 能力

### 2.1 创建与上下文

Claude Docs 是保存到 Claude 账号的富文本文档，可包含标题、表格、格式和多个文档标签页，文档保存在 Artifacts 中。创建入口包括对话中直接要求、`/docs`、Output 选择 Docs、Artifacts 模板库、Web/Desktop、Claude Code、iOS/Android。Claude 会利用当前对话、上传文件、记忆、项目、技能和已连接应用作为上下文，并可能在起草前追问澄清问题。[Get started with Claude Docs](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs)

设计含义：文档不是空白编辑器优先，而是「上下文编译结果」优先。用户意图、已有材料和 Agent 记忆共同成为初稿输入。

### 2.2 编辑与协作

Claude 起草时会在屏幕上直接生成文档，并可能留下评论解释选择或提出问题。用户可以在 Claude 工作时直接编辑，修改会自动保存并实时出现。用户也可以通过对话或在评论中 `@Claude` 让 Claude 修改，Claude 随后会回复说明改了什么、为什么这样改。[Get started with Claude Docs](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs)

权限模型是 owner、viewer、commenter、editor。viewer 可读，commenter 可读和评论，editor 可读、编辑、评论、导出，owner 才能重命名和删除；删除不可恢复。Claude 只在已登录用户要求时行动，且只能在该用户权限范围内行动，变更归属于人或 Claude。[Get started with Claude Docs](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs)

设计含义：这是「用户始终可编辑 + Agent 并行工作 + 评论作为指令总线」的模式。权限不是只控制人，也约束 Agent 可执行的动作。

### 2.3 内容结构与键盘交互

Claude Docs 支持 `/` 插入表格、代码、清单、日期等块，`@` 提及人员、日期、文档标签页或其他文档，`:` 插入表情。文档支持 H1-H6、编号列表、项目符号、待办清单、引用、代码块、评论、标签页导航、标题导航、折叠章节、表格导航，以及 Claude 尚未写完章节的占位符。[Claude Docs shortcuts](https://support.claude.com/en/articles/17458093-claude-docs-keyboard-shortcuts)

键盘模型也显示其内容对象不只是纯文本：表格、图片、链接和文档标签页都有专门焦点与操作路径。`Cmd+/`/`Ctrl+/` 可打开快捷键清单，Escape 在正文、浮层和 artifact 面板之间移动焦点。[Claude Docs shortcuts](https://support.claude.com/en/articles/17458093-claude-docs-keyboard-shortcuts)

### 2.4 图表、标签页与导出

Claude 可以基于已连接应用数据添加图表、图示、时间线等视觉内容，但这些内容不会自动更新，需要用户再次要求 Claude 刷新。导出格式包括 Word `.docx`、PDF `.pdf`、Markdown `.md`、Google Docs，也可以要求 Claude 把文档转换成 Claude Slides 演示。[Get started with Claude Docs](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs)

合规导出 `artifact_type=claude_docs` 必须使用 `multi_file_format=zip`；ZIP 中按标签页顺序包含 `.docx` 文件，如 `NN-.docx`，单标签页为 `01-document.docx`。导出不含评论、上传文件和编辑历史，超过 16 MiB 会报错。[Compliance artifact download](https://platform.claude.com/docs/en/api/compliance/apps/code/artifacts/download)

## 3. Claude 生成/编辑 `.docx` 能力

### 3.1 运行时模型

Claude 可以在对话中通过沙盒代码执行直接创建 Excel、PowerPoint、Word 和 PDF 文件。每个文件上传/下载上限为 30 MB，生成文件可下载或保存到 Google Drive。沙盒网络 egress 可配置为关闭、仅包管理器、选定域名或全部域名；关闭外发可降低提示注入和数据外泄风险，但连接器/MCP 仍可能传输数据。[Create and edit files](https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude)

在 API 侧，Agent Skills 提供预置 `pptx`、`xlsx`、`docx`、`pdf` 技能。技能放在 `container.skills` 中，每次请求最多 20 个，并依赖 code execution tool。生成文件返回 `file_id`，必须通过 Files API 下载；输入文件也可上传到 Files API 并作为 container upload 引用。[Agent Skills](https://platform.claude.com/docs/en/build-with-claude/skills-guide) [Files API](https://platform.claude.com/docs/en/build-with-claude/files) [Code execution](https://platform.claude.com/docs/en/agents-and-tools/tool-use/code-execution-tool)

### 3.2 开源 `docx` Skill 的操作模型

Anthropic 的开源 `docx` skill 把 `.docx` 视为 ZIP 包内的 XML 文件集：

| 任务 | 推荐方式 |
| --- | --- |
| 新建文档 | 用 npm `docx` 写生成脚本 |
| 编辑已有文档 | 解包后直接编辑 `word/document.xml`，再重新 zip；`docx-js` 不能打开已有文件 |
| 读取内容 | `pandoc -t markdown file.docx` |
| 视觉验证 | 转 PDF，再渲染成图片检查 |
| 校验 | 用 OOXML/XSD 校验脚本验证产出 |

该 skill 的 OOXML 细节包括：默认页面尺寸可能是 A4 而非 US Letter；横向页面需要同时调整宽高和方向；表格宽度要在表格与单元格层同时用 DXA 表达；项目符号必须使用 numbering XML 而不是字面 `•`；图片要用正确的 `ImageRun type`；分页符在段落内部；换行不能用 `\n`，必须拆段落；目录依赖显式 heading style 和 outline level。[anthropics/skills docx](https://github.com/anthropics/skills/blob/main/skills/docx/SKILL.md)

设计含义：`.docx` 不是「文本文件」，而是一套强结构、强兼容性、强格式细节的 XML 容器。可靠的 Agent 编辑必须经过结构校验和视觉渲染验证，不能只看 XML 修改成功。

### 3.3 修订与批注

该 skill 要求修订使用 Word/OOXML 原生插入、删除结构 `w:ins`/`w:del`，包含 ID、作者、日期等元数据；批注需要跨多个 XML 部件建立锚点、范围、作者与关系。这意味着 AI 编辑不应直接覆盖原稿，而应在需要审阅的场景生成可接受/拒绝的原生修订。[anthropics/skills docx](https://github.com/anthropics/skills/blob/main/skills/docx/SKILL.md)

## 4. Claude for Word 能力

Claude for Word 是 Word 加载项，支持 Word Web、Windows Microsoft 365 2205 build 15202.10000+、Mac 16.61 build 22040100+。主要能力包括：[Claude for Word](https://claude.com/docs/office-agents/word)

- 可点击的章节引用：回答中的引用可以跳到对应文档位置。
- 选中片段编辑：只改选中内容，同时保留周围样式、编号和格式。
- Word 原生 tracked changes：修改进入 Word 审阅体系，用户可接受/拒绝。
- 批注线程驱动编辑：Claude 读取并回复批注，把评论变成可执行修改请求。
- 红线总结：总结 counterparty redline，标出需要反驳或关注的变化。
- 模板填充：继承文档样式，避免表格重排。
- 语义导航：按主题而不是关键词定位内容。
- Word/Excel/PowerPoint/Outlook 的跨应用上下文，支持 connectors、skills 和 `/` 调用技能。
- Word 专用持久指令；长会话自动 compact；模型按 Office 任务策展。

企业侧支持 Microsoft 365 Admin Center 部署、自定义 manifest、Bedrock/Vertex/Foundry/LLM gateway 等第三方平台连接，以及 OpenTelemetry 审计 span。审计字段包括会话标识、surface、工具输入输出、prompt、文档引用和 sensitivity label 处理。[Claude for Word](https://claude.com/docs/office-agents/word)

设计含义：Word 场景的竞争优势不是生成一段文字，而是把 AI 修改嵌入专业文档审阅制度：修订、批注、样式、引用、审计、权限。

## 5. 飞书文档产品能力

### 5.1 基础编辑与协作

飞书文档是云协作富文本编辑器，支持多人同时编辑、云端自动保存、离线编辑后重连同步、@ 提及、评论、点赞、本地文件导入和模板。[Get started with Docs](https://www.feishu.cn/hc/en-US/articles/945900971706-get-started-with-docs)

编辑入口包括空白行 `/` 快速插入、行首悬浮 `+`、块左侧拖动手柄、选中文本后的浮动格式工具栏、Markdown 与快捷键。块可单独拖拽；折叠标题后可拖动或复制整个章节。[快速插入支持的内容类型缩写](https://www.feishu.cn/hc/zh-CN/articles/273504118179-%E5%BF%AB%E9%80%9F%E6%8F%92%E5%85%A5%E6%94%AF%E6%8C%81%E7%9A%84%E5%86%85%E5%AE%B9%E7%B1%BB%E5%9E%8B%E7%BC%A9%E5%86%99)

`/ 插入` 文档化条目包括 H1/H2/H3、有序/无序列表、引用、分割线、链接、待办、图片、文件/视频、表格、分栏、高亮块、日期/提醒、群聊卡片、云文档、投票、电子表格、代码块、流程图、UML、公式、多维表格、Figma、墨刀、Canva、飞书问卷、信息收集、倒计时、日历、思维导图、书签/网页卡片。[快速插入支持的内容类型缩写](https://www.feishu.cn/hc/zh-CN/articles/273504118179-%E5%BF%AB%E9%80%9F%E6%8F%92%E5%85%A5%E6%94%AF%E6%8C%81%E7%9A%84%E5%86%85%E5%AE%B9%E7%B1%BB%E5%9E%8B%E7%BC%A9%E5%86%99)

### 5.2 文档信息、历史、版本和修订

文档详情包含所有者、创建时间、字数/字符数、浏览者、浏览量、点赞、评论和查看历史；编辑历史按时间倒序。版本管理允许在同一个文档内管理多个版本，不需要复制文档，也能分享指定版本。修订模式中，编辑者从「编辑」切换到「修订」，修改会变成右侧修订建议卡片，其他人可接受、拒绝、回复和讨论，所有者会收到通知。[版本管理与修订模式](https://www.feishu.cn/content/feishu-documents-new-revision-mode-meet-professional-needs-boost-collaboration-efficiency)

设计含义：飞书把「版本」和「修订」分开。版本是文档级快照/发布单元，修订是块或文本级建议审批流。这个区分对 Agent 很重要，因为 Agent 的一次任务可能既需要产生修订建议，也需要最终形成一个命名版本。

### 5.3 AI、翻译、同步块和引用网络

AI 速览在阅读模式下为较长文档生成摘要，文档编辑后超过 30 分钟会自动更新，也可手动更新；摘要可复制、隐藏，不可编辑，权限和加密状态与文档一致。[AI 速览](https://www.feishu.cn/hc/zh-CN/articles/338082285897-%E5%9C%A8%E6%96%87%E6%A1%A3%E4%B8%AD%E4%BD%BF%E7%94%A8-ai-%E9%80%9F%E8%A7%88)

翻译支持全文和评论，支持双语对照或仅译文，也可把翻译插入原文并保留格式，或另存为另一个文档。[文档翻译](https://www.feishu.cn/hc/zh-CN/articles/446972352418-%E5%9C%A8%E6%96%87%E6%A1%A3%E4%B8%AD%E4%BD%BF%E7%94%A8%E7%BF%BB%E8%AF%91%E5%8A%9F%E8%83%BD)

同步块可在多份文档或同一文档多个位置双向同步。可复制粘贴普通块为同步块，也可把已有段落转换成同步块；系统会显示同步数量和位置，但每个人只能看到自己有权限访问的位置。同步块还能独立分享，只暴露同步块内容而不泄露所在文档其他内容。[同步块](https://www.feishu.cn/hc/zh-CN/articles/479618550246-%E5%9C%A8%E6%96%87%E6%A1%A3%E4%B8%AD%E4%BD%BF%E7%94%A8%E5%90%8C%E6%AD%A5%E5%9D%97)

用户截图中的文档尾部还展示了「反向引用」「本文引用」和关系图。这说明文档不是孤立页面，而是知识网络节点；但截图只能证明产品表面存在该能力，不能证明公开 OpenAPI 有对应写入 primitive。

## 6. 用户提供的飞书原子能力文档

用户文档把飞书原子能力分为三层：内容块负责结构，行内元素负责局部表达，资源与协作对象负责把外部信息接入文档。它的能力地图包括结构块、行内元素、媒体资源、协作扩展和文档操作五类。

### 6.1 截图展示的正文可见块

| 类别 | 用户文档中展示的能力 |
| --- | --- |
| 文本 | 左/中/右对齐、段内硬换行、粗体、斜体、下划线、删除线、文字色、背景色、链接、行内公式、上下标 |
| 标题 | H1-H9，自动编号随层级和顺序更新 |
| 列表 | 无序嵌套、有序子级、起始序号、待办状态和对齐 |
| 引用/高亮 | 引用块内多段落、Callout 中放段落/列表/链接/待办，emoji、背景色、边框色表达语义 |
| 表格 | 表头、列宽、颜色、对齐、横向/纵向合并、单元格内多段落、有序列表、图片或其他块 |
| 分栏 | 两栏 35%/65%、三栏，列仍是独立容器 |
| 代码/公式 | 多语言代码块、JSON 示例、行内公式和独立公式 |
| 链接/引用 | 行内链接、书签块、@人、@文档、参考资料容器 |
| 图片/附件 | 本地图片上传、居中、尺寸、图注、独立附件、行内附件、附件卡片/预览视图、文件元信息 |
| 画板 | Mermaid 画板、SVG 导入后尽量映射为可编辑节点、空白画板自由绘制 |
| HTML5 | 文档内运行计数器、输入框、状态开关、进度条等自定义交互 |
| 电子表格 | 文档中嵌入可继续编辑的电子表格资源 |
| 操作按钮 | 打开链接、复制本页、关注本页 |
| 时间与提醒 | 时间语义块和提醒示例 |

这些是从用户截图提取的产品可见行为；其中 HTML5、按钮、Figure/Preview 视图、SVG 节点映射等不应直接假定为公开 OpenAPI 的同名可写 block type。

### 6.2 截图展示的文档级操作

用户文档明确把不可见但关键的能力列为文档级原子操作：

- 读取与定位：全文、目录、章节、区间、关键词读取，按 block ID 精确定位并生成直达链接。
- 块编辑：插入、替换、删除、移动、复制；可作用于单块或同一父容器中的连续范围。
- 文本编辑：行内查找替换、富文本样式替换。
- 评论协作：读取、保留、回复、解决评论；精确引用依赖 comment refs。
- 历史版本：版本列表、回滚、回滚状态查询。
- 媒体资源：上传、预览、下载图片和附件；画板缩略图和文档素材可单独获取。
- 文档封面：下载、更新、删除。
- 云空间与权限：复制、移动、导入导出、权限管理。
- 实时协作：多人编辑、版本递增、修改前重新读取以避免覆盖协作者新内容。

这份文档的关键设计观点是：原子能力不等于每一种产品入口，而是由文档结构可表达的最小能力及其类型边界组成。

## 7. 飞书 Docx OpenAPI 能力

### 7.1 对象模型

新版文档类型为 `docx`，URL 形如 `/docx/:docx_token`；旧文档类型是 `doc`，API 行为不同。新版文档使用 Block 树，而不是旧文档的 Location 寻址。[Docx 概述](https://open.feishu.cn/document/server-docs/docs/docs/docx-v1/docx-overview?lang=zh-CN)

文档元数据包括 `document_id`、`revision_id`、`title`、展示设置和封面信息。每篇文档有唯一根 Page block，其 `block_id` 等于 `document_id`。Block 具有 `block_id`、`block_type`、`parent_id`、`children`、`comment_ids` 和类型特定数据。[Docx 概述](https://open.feishu.cn/document/server-docs/docs/docs/docx-v1/docx-overview?lang=zh-CN) [Block 数据结构](https://open.feishu.cn/document/docs/docs/data-structure/block?lang=zh-CN)

### 7.2 Block 类型谱系

公开文档列出 50 多种 block type，可按功能归类：

| 类别 | 类型示例 |
| --- | --- |
| 根与文本 | `page`、`text`、`heading1`-`heading9`、`bullet`、`ordered`、`code`、`quote`、`todo` |
| 数据 | `table`、`table_cell`、`sheet`、`bitable`、`view` |
| 视觉/媒体 | `image`、`file`、`board`、`mindnote`、`diagram` |
| 协作/业务 | `task`、`okr`、`objective`、`key_result`、`progress`、`chat_card`、`jira_issue` |
| 布局/容器 | `grid`、`grid_column`、`quote_container`、`callout` |
| 嵌入/外部 | `iframe`、`isv`、`add_ons`、`link_preview` |
| 会议/议程 | `agenda`、`agenda_item`、`agenda_item_title`、`agenda_item_content` |
| 知识/引用 | `wiki_catalog`、`source_synced`、`reference_synced`、`sub_page_list` |
| 其他 | `divider`、`ai_template`、`undefined` |

父子关系受约束：只有特定文本/容器块能容纳子块；Page 唯一；Grid column、table cell、view 有特殊创建规则；Mindnote 和 Diagram 不能作为子块添加。[Block 数据结构](https://open.feishu.cn/document/docs/docs/data-structure/block?lang=zh-CN)

### 7.3 文本模型

文本类 BlockData 由 `style` 和 `elements` 组成。块级样式包括对齐、待办完成态、折叠态、代码语言/换行、块背景色、首行缩进、有序列表序号。行内元素样式包括粗体、斜体、删除线、下划线、行内代码、文字颜色、背景色、链接和评论 ID。文本元素包括 `text_run`、`mention_user`、`mention_doc`、`reminder`、行内文件、行内块、公式和未定义元素。[Block 数据结构](https://open.feishu.cn/document/docs/docs/data-structure/block?lang=zh-CN)

设计含义：飞书的评论不是外挂文本层，而能通过 `comment_ids` 绑定到块或行内元素。FlowCanvas 若要把评论变成指令，也需要这种稳定锚点模型。

### 7.4 文档和块 API

文档 API 支持获取基本信息、获取纯文本、列出所有块、创建文档。块 API 支持获取块、创建子块、创建嵌套后代、更新块、批量更新、删除子块范围、列出子块。[Docx 概述](https://open.feishu.cn/document/server-docs/docs/docs/docx-v1/docx-overview?lang=zh-CN)

更新块的操作包括：`update_text_elements`、`update_text_style`、`update_table_property`、`insert_table_row`、`insert_table_column`、`delete_table_rows`、`delete_table_columns`、`merge_table_cells`、`unmerge_table_cells`、`insert_grid_column`、`delete_grid_column`、`update_grid_column_width_ratio`、`replace_image`、`replace_file`、`update_text`、`update_task`。[更新块](https://open.feishu.cn/document/server-docs/docs/docs/docx-v1/document-block/patch?lang=zh-CN)

编辑限流为单个应用 3 请求/秒、每个文档 3 个并发编辑操作/秒；编辑操作包括创建、创建嵌套、删除、更新和批量更新。创建子块时 `children` 长度为 1-50，单请求最多 5 个 Sheet block，`index` 控制插入位置。`document_revision_id=-1` 表示最新版本，`client_token` 支持幂等。错误信息还暴露了内容纯文本最大 10,485,760 字符、修订差异不超过 1000、单请求资源数量上限等约束。[更新块](https://open.feishu.cn/document/server-docs/docs/docs/docx-v1/document-block/patch?lang=zh-CN)

设计含义：Agent 不应把整篇文档重写为一次大操作，而应形成小块编辑事务，携带 revision 和 idempotency token，并在冲突后重读最新状态。

### 7.5 能力矩阵与边界

公开支持矩阵显示，不同 block 的创建/读取/编辑能力不一致。典型边界包括：Iframe 可创建和读取但不能编辑；Mindnote 不能创建；Diagram 不能创建、读取、编辑；Task 不能创建；AI Template 是只读/不可创建；部分嵌入资源需要先创建 token，再用对应资源 API 操作。[Block 数据结构](https://open.feishu.cn/document/docs/docs/data-structure/block?lang=zh-CN)

这与用户截图形成对照：产品 UI 中可以出现画板、HTML5、任务、OKR、群聊、同步块等对象，但 API 客户端不一定能凭空创建这些对象。可靠的集成必须维护「产品可显示能力」和「API 可编程能力」两张表。

### 7.6 导入导出与资源规模

导入支持 Word `.docx`/`.doc` 最大 600 MB 转为新文档，TXT/Markdown/HTML 最大 20 MB，Excel `.xlsx` 最大 800 MB 转为表格或多维表格。导出新文档为 Word `.docx` 时内部资源总量需不超过 1 GB，导出 PDF 不超过 128 MB。导出是三步异步任务，完成后的文件仅保留 10 分钟；租户或用户身份会影响水印。[导入指南](https://open.feishu.cn/document/server-docs/docs/drive-v1/import_task/import-user-guide?lang=zh-CN) [导出指南](https://open.feishu.cn/document/server-docs/docs/drive-v1/export_task/export-user-guide?lang=zh-CN)

### 7.7 权限、评论和事件

云文档资源模型包括云空间、文件夹、文件、文档、电子表格、多维表格、Wiki 节点和评论。应用拥有的文档位于应用云空间，用户资源使用用户 token 访问；访问其他用户文档需要分享/授权或把应用加入文档。[云文档概述](https://open.feishu.cn/document/server-docs/docs/docs-overview?lang=zh-CN)

权限 API 可添加用户、群组、部门、用户组协作者并控制阅读、编辑、管理能力；权限设置覆盖外部分享、复制/创建副本/打印/下载、评论、添加/移除协作者、链接分享、互联网任何人可读/可编辑等。[云文档概述](https://open.feishu.cn/document/server-docs/docs/docs-overview?lang=zh-CN)

评论 API 的创建接口只能创建全文/全局评论，不能创建局部锚定评论；列表接口能返回全局和局部评论并用 `is_whole` 区分。API 还支持回复、更新回复、解决和恢复评论。[创建评论](https://open.feishu.cn/document/server-docs/docs/CommentAPI/create?lang=zh-CN) [列出评论](https://open.feishu.cn/document/server-docs/docs/CommentAPI/list?lang=zh-CN)

事件订阅要求订阅者是文档所有者或管理员。文件编辑事件 `drive.file.edit_v1` 通过 webhook 推送文件 token、类型、操作者 ID 和订阅者 ID。本次调研未确认公开的评论专用事件。[事件订阅](https://open.feishu.cn/document/server-docs/docs/drive-v1/event/subscribe?lang=zh-CN)

## 8. 原子能力对比矩阵

| 能力域 | Claude Docs | Claude `.docx` / Word | 飞书文档 |
| --- | --- | --- | --- |
| 文档创建 | 对话、模板、Artifact、多平台入口 | 代码生成新 `.docx` | 手工创建、模板、导入、OpenAPI 创建 |
| 文档结构 | 富文本 + 多标签页 + 表格/代码/清单/日期等 | OOXML 段落、run、表格、样式、关系部件 | Block 树，50+ typed blocks，父子约束 |
| 对象身份 | 公开资料未暴露块级 ID API | OOXML 内部 XML 节点，不稳定且格式复杂 | `document_id`、`block_id`、`revision_id` 明确 |
| 行内样式 | 粗斜体、链接、提及、日期等 | OOXML run/style | 行内元素样式 + mention/reminder/equation/file |
| AI 起草 | 核心能力，先提问再写，可留解释评论 | 核心能力，生成文件 | AI 速览偏摘要；开放模型不是文档 API 核心 |
| AI 局部编辑 | 对话或评论驱动 | 选段编辑、tracked changes | OpenAPI 可精确块编辑，但 AI 产品化程度不如 Claude |
| 修订审批 | Claude Docs 偏实时协作与评论；导出不含历史 | Word 原生修订是核心优势 | 修订模式生成建议卡，可接受/拒绝/讨论 |
| 评论即指令 | `@Claude` 评论可触发修改并解释 | 读取批注线程并回复/修改 | 评论 API 可读可回复，创建局部评论受限；产品评论强 |
| 版本 | Artifact/导出边界，公开版本 API 未确认 | 文件级版本依赖外部系统 | 文档内多版本、编辑历史、修订建议分离 |
| 嵌入资源 | 图表、连接应用数据、可转 Slides | Office 文件/模板/文档内容 | 画板、表格、多维表格、业务对象、 iframe、HTML5/ISV 等 |
| 第三方扩展 | Skills/connectors | Office 加载项 + connectors/skills | ISV/add-ons、iframe、业务 token、开放 API |
| 导出 | `.docx`/PDF/Markdown/Google Docs | 原生 `.docx` 文件 | `.docx`/PDF，异步任务且限时下载 |
| 企业治理 | 权限归属和合规导出 | M365 部署、审计 span、 sensitivity label | 租户权限、链接分享、外部协作、复制/下载/打印控制 |
| 最适合场景 | 从对话快速形成可协作文档 | 专业 Word 审阅、合同、红线、模板 | 组织内结构化知识、业务流程、实时协作和平台集成 |

## 9. 交互设计模式

### 9.1 Claude 的模式

Claude Docs 把文档生成过程做成可见协作：先问清楚，再写，用户可以边写边改，评论可以反过来驱动 Agent。它降低了「 prompt 一次性猜中」的压力，把文档变成一个持续协商对象。

Claude for Word 则反过来尊重宿主编辑器的专业制度。它不试图替代 Word 的审阅模型，而是把 AI 输出约束在 Word 原生修订、批注、样式和引用中。

共同点是 provenance 和可审查性：谁改的、为什么改、改了哪里、如何接受或拒绝，和最终文本一样重要。

### 9.2 飞书的模式

飞书把文档拆成强类型 Block 树，正文只是其中一类节点。表格、业务对象、画板、嵌入应用、按钮、提醒、群聊、OKR、引用网络都能进入文档，使文档成为工作系统入口。

同步块和独立分享体现了更细粒度权限设计：协作单元不一定是整篇文档，也可以是一个可跨文档复用的块。反向引用和关系图把文档从页面提升为知识图节点。

开放 API 进一步把这种设计制度化：块级 ID、修订号、幂等 token、批量原子操作、资源上限、异步导入导出、权限和评论边界都被显式建模。

## 10. 对 FlowCanvas 的设计启发

### 10.1 文档对象模型

FlowCanvas 应把文档对象建模为：

```text
Document
  documentId
  revision
  rootBlockId
  blocks: Record<BlockId, Block>
  children: Record<BlockId, BlockId[]>
  comments: Record<CommentId, CommentAnchor[]>
  resources: Record<ResourceId, Resource>
```

关键要求：

- 每个块有稳定 ID，不能用纯文本 offset 作为长期身份。
- 每次读取记录 revision；写入前重读或携带 revision 条件。
- 评论锚点独立于评论文本，能指向块、行内范围、表格单元格、嵌入资源。
- 嵌入资源是 first-class object，不是图片占位符。
- 产品显示能力和 API 可写能力分层建模。

### 10.2 Agent 编辑协议

推荐 Agent 操作不是「重写文档」，而是生成一组可审查的原子命令：

| 命令 | 用途 |
| --- | --- |
| `insert_block(parent_id, index, block)` | 插入标题、段落、列表、表格、媒体等 |
| `replace_block(block_id, block)` | 替换整个块 |
| `update_text_elements(block_id, elements)` | 更新行内内容和样式 |
| `move_block(block_id, parent_id, index)` | 改结构位置 |
| `delete_range(parent_id, start, end)` | 删除连续块 |
| `replace_resource(block_id, resource)` | 替换图片/附件/嵌入对象 |
| `attach_comment(anchor, body)` | 创建审查意见或 Agent 指令 |
| `suggest_change(anchor, patch, rationale)` | 生成可接受/拒绝的修订建议 |

每条命令应携带 `base_revision`、`idempotency_key`、作者、来源会话、原因和可撤销信息。批量命令应有事务或部分失败语义。

### 10.3 评论即指令

应吸收 Claude 的 `@Claude` 评论模式和飞书的 comment anchor 模型：

- 用户在画布或文档预览中选择对象并评论。
- Agent 把评论解析成结构化指令，而不是只读自然语言。
- Agent 回复评论说明计划、修改范围和结果。
- 对有风险的修改生成建议而非直接覆盖。
- 用户接受建议后，系统应用原子命令并保留 provenance。

### 10.4 修订与版本闭环

应同时支持两层：

1. 对象级修订：具体块或文本的建议、接受、拒绝、讨论。
2. 文档级版本：一次任务完成后的命名快照、回滚、比较和分享。

这正好衔接现有「对象级版本比较」研究方向：用户需要看清改的是哪里、基于哪一版、在什么条件下生效、应用后正文显示什么。

### 10.5 资源与嵌入对象

飞书的启发是：嵌入对象不是装饰，而是画布价值核心。FlowCanvas 应把网页、文档、代码 diff、PDF、图像、表格、画板、HTML/iframe、外部业务对象都视为 typed resource，至少有：

- 渲染方式：preview/card/full interactive。
- 可编辑性：只读、可替代、可二次编辑、可运行。
- 来源与刷新：静态快照、手动刷新、自动同步。
- 权限：继承父文档、独立分享、无权限时显示占位。
-  provenance：导入源、创建者、生成会话、更新时间。

### 10.6 能力矩阵优先于类型名

不要只存 `block_type`。每个块类型应有能力矩阵：

```text
canRender / canCreate / canRead / canEdit / canDelete / canMove /
canComment / canExport / canRunScript / canSync / needsExternalObject
```

这能避免把飞书 UI 中的 HTML5、画板、按钮等能力误当成开放 API 可创建能力，也能适配 Claude/Word/Feishu 的不同宿主限制。

## 11. 风险与未决问题

1. Claude Docs 公开资料中没有确认通用块级读写 API。若 FlowCanvas 要直接驱动 Claude Docs，需要进一步验证是否有内部 API、MCP 或合规外接口。
2. 用户文档中 HTML5 Block、按钮、Figure 视图、SVG 可编辑映射等能力需要实测确认其 block type、权限和 API 可创建性。
3. 飞书公开结构中 Grid 文档描述与部分错误提示对列数上限表述不一致，需要以实测为准。
4. 飞书评论 API 创建局部评论受限，若 FlowCanvas 要把画布评论写回飞书块内锚点，需要验证是否存在隐藏参数、文档应用能力或只能由 UI 创建。
5. 修订模式、版本管理、编辑历史三者在公开 OpenAPI 中的可编程边界仍需专项验证。
6. `.docx` 编辑的格式保真必须依赖 OOXML 校验和视觉渲染，不适合仅用 Markdown round-trip 判断成功。

## 12. 建议优先级

| 优先级 | 建议 | 理由 |
| --- | --- | --- |
| P0 | 建立统一 Block/Resource/Comment/Revision 对象模型 | 所有文档集成的地基 |
| P0 | 定义原子编辑命令和幂等执行协议 | 避免整篇覆盖和协作冲突 |
| P0 | 实现评论锚点和「评论转指令」闭环 | 同时吸收 Claude 与飞书核心优势 |
| P1 | 实现对象级修订建议、接受/拒绝、版本快照 | 建立可信赖的 Agent 编辑体验 |
| P1 | 建立能力矩阵驱动的块渲染/编辑 UI | 防止跨平台能力误判 |
| P1 | 支持 `.docx` 导入导出并进行视觉验证 | 连接专业 Office 工作流 |
| P2 | 支持嵌入资源二次编辑和状态刷新 | 发挥 FlowCanvas 画布优势 |
| P2 | 建立跨文档同步块/引用图模型 | 面向知识网络和复用场景 |

## 主要来源

- [Get started with Claude Docs](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs)
- [Claude Docs keyboard shortcuts](https://support.claude.com/en/articles/17458093-claude-docs-keyboard-shortcuts)
- [Create and edit files with Claude](https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude)
- [Claude for Word](https://claude.com/docs/office-agents/word)
- [Anthropic Agent Skills guide](https://platform.claude.com/docs/en/build-with-claude/skills-guide)
- [Anthropic Files API](https://platform.claude.com/docs/en/build-with-claude/files)
- [Claude code execution tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/code-execution-tool)
- [Claude artifact compliance download](https://platform.claude.com/docs/en/api/compliance/apps/code/artifacts/download)
- [anthropics/skills docx SKILL.md](https://github.com/anthropics/skills/blob/main/skills/docx/SKILL.md)
- [飞书 Docx 概述](https://open.feishu.cn/document/server-docs/docs/docs/docx-v1/docx-overview?lang=zh-CN)
- [飞书 Block 数据结构](https://open.feishu.cn/document/docs/docs/data-structure/block?lang=zh-CN)
- [飞书更新块 API](https://open.feishu.cn/document/server-docs/docs/docs/docx-v1/document-block/patch?lang=zh-CN)
- [飞书云文档概述](https://open.feishu.cn/document/server-docs/docs/docs-overview?lang=zh-CN)
- [飞书导入指南](https://open.feishu.cn/document/server-docs/docs/drive-v1/import_task/import-user-guide?lang=zh-CN)
- [飞书导出指南](https://open.feishu.cn/document/server-docs/docs/drive-v1/export_task/export-user-guide?lang=zh-CN)
- [飞书评论创建](https://open.feishu.cn/document/server-docs/docs/CommentAPI/create?lang=zh-CN) / [评论列表](https://open.feishu.cn/document/server-docs/docs/CommentAPI/list?lang=zh-CN)
- [飞书事件订阅](https://open.feishu.cn/document/server-docs/docs/drive-v1/event/subscribe?lang=zh-CN)
- [飞书文档入门](https://www.feishu.cn/hc/en-US/articles/945900971706-get-started-with-docs)
- [飞书快速插入](https://www.feishu.cn/hc/zh-CN/articles/273504118179-%E5%BF%AB%E9%80%9F%E6%8F%92%E5%85%A5%E6%94%AF%E6%8C%81%E7%9A%84%E5%86%85%E5%AE%B9%E7%B1%BB%E5%9E%8B%E7%BC%A9%E5%86%99)
- [飞书同步块](https://www.feishu.cn/hc/zh-CN/articles/479618550246-%E5%9C%A8%E6%96%87%E6%A1%A3%E4%B8%AD%E4%BD%BF%E7%94%A8%E5%90%8C%E6%AD%A5%E5%9D%97)
- [飞书 AI 速览](https://www.feishu.cn/hc/zh-CN/articles/338082285897-%E5%9C%A8%E6%96%87%E6%A1%A3%E4%B8%AD%E4%BD%BF%E7%94%A8-ai-%E9%80%9F%E8%A7%88)
- [飞书翻译](https://www.feishu.cn/hc/zh-CN/articles/446972352418-%E5%9C%A8%E6%96%87%E6%A1%A3%E4%B8%AD%E4%BD%BF%E7%94%A8%E7%BF%BB%E8%AF%91%E5%8A%9F%E8%83%BD)
- [飞书版本和修订模式](https://www.feishu.cn/content/feishu-documents-new-revision-mode-meet-professional-needs-boost-collaboration-efficiency)
- 用户提供：《飞书文档原子能力全景示例》长截图，`research/assets/feishu-docx-atomic-capabilities.png`
