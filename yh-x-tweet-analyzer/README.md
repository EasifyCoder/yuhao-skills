# yh-x-tweet-analyzer

将导出的 X/Twitter JSON 加工成交互式 HTML 分析页面，并生成可复用的博主风格画像。

## 功能

- 分析导出的推文数据
- 生成自包含的 HTML 分析报告
- 生成用于模仿特定博主写作风格的结构化画像
- 将内容选题与已有风格画像进行匹配

## 前置条件

- Node.js 18 或更高版本
- `yh-x-tweet-exporter` 导出的 JSON 文件
- 建议在兼容 Agent Skills 的 Codex 环境中运行

## 安装

使用 `npx skills` 安装：

```bash
npx skills add EasifyCoder/yuhao-skills \
  --skill yh-x-tweet-analyzer
```

如果希望在所有项目中使用，并安装到指定 Agent：

```bash
npx skills add EasifyCoder/yuhao-skills \
  --global \
  --agent codex
```

也可以先克隆仓库，再从本地安装：

```bash
git clone git@github.com:EasifyCoder/yuhao-skills.git
cd yuhao-skills
npx skills add . --skill yh-x-tweet-analyzer
```

## 调用 Skill

安装完成后，可以直接在 Agent 中描述任务。当请求与本 Skill 的功能描述匹配时，Agent 会自动判断是否调用它。

也可以显式调用：

```text
使用 yh-x-tweet-analyzer 分析这份 X/Twitter 推文数据。
```

不同 Agent 的显式调用方式：

- Codex：输入 `$yh-x-tweet-analyzer`
- Claude Code：输入 `/yh-x-tweet-analyzer`
- 其他兼容 Agent：在提示词中明确写出 `yh-x-tweet-analyzer`

## 快速开始

以下命令需要在 `yh-x-tweet-analyzer` 目录中执行。

```bash
# 1. 准备输入文件
INPUT_JSON="$HOME/.yuhao-skills/yh-x-tweet-exporter/<username>/<run>/<file>.json"

# 2. 构建分析数据
node scripts/build-analysis.mjs \
  --input "$INPUT_JSON" \
  --output /tmp/tweet-analysis-data.json \
  --top-n-viral 15 \
  --top-n-per-group 50

# 3. 生成 HTML 报告
node scripts/gen-html.mjs \
  --data /tmp/tweet-analysis-data.json \
  --output html/<username>/<username>-tweet-analysis.html
```

## 注意事项

- 大型 HTML 分析报告默认已加入 Git 忽略规则。
- 风格画像默认存储在仓库之外。
- 本 Skill 仅用于分析公开账号，不会绕过平台的访问控制。
