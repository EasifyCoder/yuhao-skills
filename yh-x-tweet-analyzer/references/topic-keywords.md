# 选题分类关键词规则

基于推文全文的 topic 领域分类。
匹配顺序：按列表顺序，先命中先返回，无命中归为 `general`。

## 8 大选题方向

| ID | 标签 | 触发关键词（不区分大小写） |
|---|---|---|
| ai_agent | AI / Agent / 大模型 | agent、agentic、autogpt、crewai、langchain、llamaindex、mcp、a2a、tool use、function call、openai sdk、claude api、gemini api、gpt-4、gpt4、llm、大模型、模型、prompt、rag、embedding、fine tune |
| opensource_tools | 开源 / 工具 / 开发 | 开源、github、open source、repo、npm、pypi、release、v\d+\.\d+、框架、library、cli、terminal、cursor、windsurf、vscode、codex |
| business | 商业 / 创业 / 变现 | 赚钱、变现、收入、副业、商业模式、融资、估值、startup、创业、定价、pricing、付费、saas、ARR、MRR、PMF、用户增长、增长 |
| design_aesthetic | 设计 / 审美 | 设计、design、ui、ux、figma、审美、配色、排版、字体、图标、icon、界面、截图、app store |
| growth | 学习 / 成长 / 认知 | 学习、读书、成长、思维、认知、方法论、习惯、效率、时间管理、复盘、反思 |
| career | 职业 / 远程 / 自由职业 | 招聘、求职、远程、remote、自由职业、freelance、团队、管理、领导 |
| aesthetic | 灵感 / 创意 | 审美、灵感、creative、art、illustration、插画、摄影、photo、壁纸 |
| general | 日常 / 观点 / 其他 | 以上均未命中的默认分类 |

## 分类逻辑说明

- **预处理**：全文转小写后匹配
- **正则**：使用 `new RegExp(keyword, 'i')` 匹配
- **每个 topic 的关键词数组**在脚本中定义，支持正则模式（如 `\d+\.\d+`）
- **general** 为兜底分类，不触发任何关键词时命中
