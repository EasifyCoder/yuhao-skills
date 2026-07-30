# yuhao-skills

一组用于提升日常内容创作效率的 Agent Skills。

## Skills

| Skill | 说明 |
|-------|------|
| [`yh-x-tweet-analyzer`](./yh-x-tweet-analyzer) | 将导出的 X/Twitter JSON 加工成交互式 HTML 分析报告，并生成博主风格画像。 |

## 安装

### 使用 `npx skills` 安装

安装全部 Skills：

```bash
npx skills add EasifyCoder/yuhao-skills
```

只安装指定 Skill：

```bash
npx skills add EasifyCoder/yuhao-skills \
  --skill yh-x-tweet-analyzer
```

安装到用户级目录，使其可用于多个项目：

```bash
npx skills add EasifyCoder/yuhao-skills \
  --global
```

指定安装到 Codex 或 Claude Code：

```bash
npx skills add EasifyCoder/yuhao-skills \
  --global \
  --agent codex \
  --agent claude-code
```

查看仓库中可安装的 Skills：

```bash
npx skills add EasifyCoder/yuhao-skills --list
```

### 从源码克隆

```bash
git clone git@github.com:EasifyCoder/yuhao-skills.git
cd yuhao-skills
```

## 调用 Skill

安装完成后，可以在支持 Agent Skills 的 Agent 中直接描述任务，Agent 会根据 Skill 的名称和描述自动判断是否调用。

也可以显式调用：

```text
使用 yh-x-tweet-analyzer 分析这份 X/Twitter 推文数据。
```

在不同 Agent 中，也可以使用对应的显式调用语法：

- Codex：输入 `$yh-x-tweet-analyzer`，或在提示词中明确提及 Skill 名称
- Claude Code：输入 `/yh-x-tweet-analyzer`
- 其他 Agent：直接在提示词中写明 `yh-x-tweet-analyzer`

## 更新已安装的 Skills

```bash
npx skills update
```

## 本地开发

每个 Skill 都是一个包含 `SKILL.md` 的目录。以 `yh-x-tweet-analyzer` 为例：

```text
yh-x-tweet-analyzer/
├── SKILL.md
├── README.md
├── scripts/
├── references/
└── assets/
```

修改 Skill 后，可以从本地目录测试安装：

```bash
npx skills add . --list
```

## 许可证

[MIT License](./LICENSE)
