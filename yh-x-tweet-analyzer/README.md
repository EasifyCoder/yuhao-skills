# yh-x-tweet-analyzer

Turn exported X/Twitter JSON into an interactive HTML analytics page and a reusable author style profile.

## What it does

- Analyze exported tweet data
- Generate a self-contained HTML report
- Build a structured style profile for writing in a specific author's voice
- Match content ideas to existing style profiles

## Prerequisites

- Node.js 18+
- A JSON export from `yh-x-tweet-exporter`
- For best results, run inside a Codex-compatible skill environment

## Quick start

```bash
# 1. Prepare input
INPUT_JSON="$HOME/.yuhao-skills/yh-x-tweet-exporter/<username>/<run>/<file>.json"

# 2. Build analysis data
node scripts/build-analysis.mjs \
  --input "$INPUT_JSON" \
  --output /tmp/tweet-analysis-data.json \
  --top-n-viral 15 \
  --top-n-per-group 50

# 3. Generate HTML report
node scripts/gen-html.mjs \
  --data /tmp/tweet-analysis-data.json \
  --output html/<username>/<username>-tweet-analysis.html
```

## Notes

- Large generated HTML reports are gitignored by default.
- Style profiles are stored outside the repo by default.
- This skill is intended for public account analysis and does not bypass platform access controls.
