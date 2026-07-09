#!/usr/bin/env node
/**
 * yh-x-tweet-analyzer: gen-html.mjs
 *
 * Reads processed analysis JSON and generates a self-contained dark-themed HTML page
 * with 4-dimensional navigation: Timeline, Viral, Topics, Hooks.
 *
 * Usage:
 *   node gen-html.mjs --data <path> --output <path> [--theme dark|light]
 */

import { readFileSync, writeFileSync } from 'fs';

function parseArgs() {
  const args = process.argv.slice(2);
  const opts = { theme: 'dark' };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--data' && args[i+1]) opts.data = args[++i];
    else if (args[i] === '--output' && args[i+1]) opts.output = args[++i];
    else if (args[i] === '--theme' && args[i+1]) opts.theme = args[++i];
  }
  if (!opts.data || !opts.output) {
    console.error('Usage: node gen-html.mjs --data <json> --output <html> [--theme dark|light]');
    process.exit(1);
  }
  return opts;
}

function esc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function formatNum(n) {
  if (n >= 1000000) return (n/1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n/1000).toFixed(1) + 'K';
  return String(n);
}

function formatDate(s) {
  const d = new Date(s);
  return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

// --- Main ---
const opts = parseArgs();
const data = JSON.parse(readFileSync(opts.data, 'utf8'));
const { meta, monthlyStats, viralByMonth, topicGroups, hookGroups, HOOK_LABELS, TOPIC_LABELS } = data;

function renderTweet(t) {
  const hasMedia = (t.photos && t.photos.trim()) || (t.videos && t.videos.trim());
  const mediaBadge = hasMedia ? `<span class="media-badge">📎 含媒体</span>` : '';
  const typeBadge = t.is_reply ? '<span class="type-badge reply">回复</span>'
    : t.is_quote ? '<span class="type-badge quote">引用</span>'
    : '<span class="type-badge original">原创</span>';
  const hookBadge = `<span class="hook-badge">${esc(HOOK_LABELS[t.hook] || t.hook)}</span>`;
  const topicBadge = `<span class="topic-badge">${esc(TOPIC_LABELS[t.topic] || t.topic)}</span>`;

  return `
    <div class="tweet-card" data-is-reply="${t.is_reply ? 1 : 0}" data-is-quote="${t.is_quote ? 1 : 0}" data-likes="${t.likes || 0}">
      <div class="tweet-filter-meta">
        <span class="timeline-badge ${esc(t.is_reply ? 'reply' : t.is_quote ? 'quote' : 'original')}">${esc(t.is_reply ? '回复' : t.is_quote ? '引用' : '原创')}</span>
      </div>
      <div class="tweet-header">
        <div class="tweet-meta">
          <span class="tweet-date">${formatDate(t.created_at_utc)}</span>
          ${typeBadge}${hookBadge}${topicBadge}${mediaBadge}
        </div>
        <a class="tweet-link" href="${esc(t.url)}" target="_blank" rel="noopener">𝕏 原文</a>
      </div>
      <div class="tweet-text">${esc(t.text)}</div>
      <div class="tweet-stats">
        <span class="stat">❤️ ${formatNum(t.likes || 0)}</span>
        <span class="stat">💬 ${formatNum(t.replies || 0)}</span>
        <span class="stat">🔁 ${formatNum(t.retweets || 0)}</span>
        <span class="stat">👁 ${formatNum(t.views || 0)}</span>
        <span class="stat">🔖 ${formatNum(t.bookmarks || 0)}</span>
      </div>
    </div>`;
}

function buildTimeline() {
  let html = '<div class="timeline-global-filter"><label><input type="checkbox" class="timeline-show-reply" checked onchange="applyTimelineFilter()"> 回复</label><label><input type="checkbox" class="timeline-show-quote" checked onchange="applyTimelineFilter()"> 引用</label><label>❤️ ≥ <input type="number" class="timeline-min-likes" value="0" min="0" onchange="applyTimelineFilter()"> 点赞</label></div>';
  for (const m of monthlyStats) {
    html += `
    <div class="month-section">
      <div class="month-header" onclick="toggleMonth('${m.month}')">
        <div class="month-title">
          <h2>${m.month}</h2>
          <span class="toggle-icon" id="icon-${m.month}">▶</span>
        </div>
        <div class="month-stats-bar">
          <span class="ms-item">📝 ${m.total} 条</span>
          <span class="ms-item">✍️ ${m.originals} 原创</span>
          <span class="ms-item">↩️ ${m.replies} 回复</span>
          <span class="ms-item">💬 ${m.quotes} 引用</span>
          <span class="ms-item">❤️ ${formatNum(m.totalLikes)}</span>
          <span class="ms-item">👁 ${formatNum(m.totalViews)}</span>
          <span class="ms-item">📊 均赞 ${m.avgLikes} / 均阅 ${formatNum(m.avgViews)}</span>
        </div>
        <div class="month-distributions">
          <div class="dist-row">
            <strong>钩子分布：</strong>
            ${Object.entries(m.hookDist).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>`<span class="dist-tag">${esc(HOOK_LABELS[k]||k)} ${v}</span>`).join('')}
          </div>
          <div class="dist-row">
            <strong>选题分布：</strong>
        ${Object.entries(m.topicDist).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>`<span class="dist-tag">${esc(TOPIC_LABELS[k]||k)} ${v}</span>`).join('')}
          </div>
        </div>
      </div>
      <div class="timeline-month-count" id="count-${m.month}">${m.tweets.length} 条</div>
      <div class="month-tweets hidden" id="tweets-${m.month}">
        ${m.tweets.map(renderTweet).join('')}
      </div>
    </div>`;
  }
  return html;
}

function buildViral() {
  let html = '';
  for (const m of viralByMonth) {
    html += `
    <div class="month-section">
      <div class="month-header" onclick="toggleMonth('viral-${m.month}')">
        <div class="month-title">
          <h2>${m.month} 爆款</h2>
          <span class="toggle-icon" id="icon-viral-${m.month}">▶</span>
        </div>
        <div class="month-stats-bar">
          <span class="ms-item">🏆 Top ${m.tweets.length} 推文（按点赞排序）</span>
          <span class="ms-item">❤️ 最高 ${formatNum(m.tweets[0]?.likes || 0)}</span>
          <span class="ms-item">👁 最高 ${formatNum(m.tweets[0]?.views || 0)}</span>
        </div>
      </div>
      <div class="month-tweets hidden" id="tweets-viral-${m.month}">
        ${m.tweets.map((t, i) => `<div class="viral-rank">#${i+1}</div>${renderTweet(t)}`).join('')}
      </div>
    </div>`;
  }
  return html;
}

function buildTopics() {
  let html = '<div class="topic-nav">';
  for (const g of topicGroups) {
    html += `<button class="topic-btn" onclick="showTopic('${g.topic}')" id="tbtn-${g.topic}">${esc(g.label)} (${g.count})</button>`;
  }
  html += '</div>';
  for (const g of topicGroups) {
    html += `
    <div class="topic-section" id="topic-${g.topic}">
      <div class="section-title">${esc(g.label)} <span class="count">— ${g.count} 条，展示 Top ${g.tweets.length}</span></div>
      ${g.tweets.map(renderTweet).join('')}
    </div>`;
  }
  return html;
}

function buildHooks() {
  let html = '<div class="hook-nav">';
  for (const g of hookGroups) {
    html += `<button class="hook-btn" onclick="showHook('${g.hook}')" id="hbtn-${g.hook}">${esc(g.label)} (${g.count})</button>`;
  }
  html += '</div>';
  for (const g of hookGroups) {
    html += `
    <div class="hook-section" id="hook-${g.hook}">
      <div class="section-title">${esc(g.label)} <span class="count">— ${g.count} 条，展示 Top ${g.tweets.length}</span></div>
      ${g.tweets.map(renderTweet).join('')}
    </div>`;
  }
  return html;
}

// --- Assemble HTML ---
const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>@${esc(meta.username)} 推文全分析</title>
<style>
:root {
  --bg: #0a0a0a; --card: #161616; --border: #2a2a2a; --text: #e7e9ea;
  --muted: #71767b; --accent: #1d9bf0; --green: #00ba7c; --orange: #ff7a00;
  --pink: #f91880; --purple: #7856ff; --yellow: #ffd400;
}
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }
.hero { text-align: center; padding: 48px 20px 32px; }
.hero h1 { font-size: 2rem; font-weight: 800; margin-bottom: 8px; }
.hero .subtitle { color: var(--muted); font-size: 1rem; margin-bottom: 24px; }
.stats-row { display: flex; justify-content: center; gap: 24px; flex-wrap: wrap; }
.stat-box { text-align: center; }
.stat-box .num { font-size: 1.8rem; font-weight: 800; color: var(--accent); }
.stat-box .label { font-size: 0.78rem; color: var(--muted); }
.nav-tabs { display: flex; justify-content: center; gap: 4px; padding: 16px 20px; border-bottom: 1px solid var(--border); position: sticky; top: 0; background: var(--bg); z-index: 100; }
.nav-tab { padding: 14px 24px; border: none; background: transparent; color: var(--muted); font-size: 0.95rem; font-weight: 600; cursor: pointer; border-bottom: 3px solid transparent; transition: all 0.2s; }
.nav-tab:hover { color: var(--text); }
.nav-tab.active { color: var(--accent); border-bottom-color: var(--accent); }
.container { max-width: 900px; margin: 0 auto; padding: 0 20px 60px; }
.tab-content { display: none; }
.tab-content.active { display: block; }
.month-section { border: 1px solid var(--border); border-radius: 12px; margin-bottom: 16px; overflow: hidden; }
.month-header { padding: 20px; cursor: pointer; transition: background 0.2s; }
.month-header:hover { background: rgba(255,255,255,0.03); }
.month-title { display: flex; align-items: center; justify-content: space-between; }
.month-title h2 { font-size: 1.2rem; }
.toggle-icon { font-size: 0.85rem; color: var(--muted); transition: transform 0.2s; }
.toggle-icon.open { transform: rotate(90deg); }
.month-stats-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.ms-item { font-size: 0.78rem; color: var(--muted); background: rgba(255,255,255,0.05); padding: 3px 10px; border-radius: 12px; }
.timeline-global-filter { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 12px 16px; border: 1px solid var(--border); border-radius: 12px; background: rgba(255,255,255,0.02); margin-bottom: 16px; }
.timeline-global-filter label { font-size: 0.82rem; color: var(--muted); }
.timeline-global-filter input[type="checkbox"] { margin-right: 6px; }
.timeline-global-filter input[type="number"] { width: 100px; padding: 5px 8px; border-radius: 8px; border: 1px solid var(--border); background: var(--card); color: var(--text); }
.timeline-month-count { font-size: 0.78rem; color: var(--muted); margin-top: 10px; }
.month-distributions { margin-top: 10px; }
.dist-row { font-size: 0.8rem; color: var(--muted); margin-top: 4px; }
.dist-tag { display: inline-block; margin-left: 8px; background: rgba(255,255,255,0.05); padding: 2px 8px; border-radius: 8px; }
.month-tweets { padding: 0 20px 20px; }
.hidden { display: none; }
.tweet-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin-top: 12px; }
.tweet-filter-meta { margin-bottom: 8px; }
.timeline-badge { font-size: 0.7rem; padding: 2px 8px; border-radius: 10px; display: inline-block; }
.timeline-badge.original { background: rgba(0,186,124,0.15); color: var(--green); }
.timeline-badge.reply { background: rgba(29,155,240,0.15); color: var(--accent); }
.timeline-badge.quote { background: rgba(120,86,255,0.15); color: var(--purple); }
.tweet-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
.tweet-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.tweet-date { font-size: 0.78rem; color: var(--muted); }
.type-badge, .hook-badge, .topic-badge, .media-badge { font-size: 0.7rem; padding: 2px 8px; border-radius: 10px; }
.type-badge.original { background: rgba(0,186,124,0.15); color: var(--green); }
.type-badge.reply { background: rgba(29,155,240,0.15); color: var(--accent); }
.type-badge.quote { background: rgba(120,86,255,0.15); color: var(--purple); }
.hook-badge { background: rgba(249,24,128,0.12); color: var(--pink); }
.topic-badge { background: rgba(255,212,0,0.12); color: var(--yellow); }
.media-badge { background: rgba(255,122,0,0.12); color: var(--orange); }
.tweet-link { font-size: 0.78rem; color: var(--accent); text-decoration: none; white-space: nowrap; }
.tweet-link:hover { text-decoration: underline; }
.tweet-text { white-space: pre-wrap; word-break: break-word; font-size: 0.92rem; line-height: 1.65; margin-bottom: 12px; color: #ddd; }
.tweet-stats { display: flex; gap: 16px; flex-wrap: wrap; }
.stat { font-size: 0.8rem; color: var(--muted); }
.viral-rank { font-size: 1.1rem; font-weight: 800; color: var(--orange); margin-top: 16px; padding-left: 4px; }
.topic-nav, .hook-nav { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; padding: 16px 0; border-bottom: 1px solid var(--border); }
.topic-btn, .hook-btn { padding: 8px 16px; border-radius: 20px; border: 1px solid var(--border); background: transparent; color: var(--text); font-size: 0.85rem; cursor: pointer; transition: all 0.2s; }
.topic-btn:hover, .hook-btn:hover { border-color: var(--accent); color: var(--accent); }
.topic-btn.active { background: rgba(255,212,0,0.15); border-color: var(--yellow); color: var(--yellow); }
.hook-btn.active { background: rgba(249,24,128,0.15); border-color: var(--pink); color: var(--pink); }
.topic-section, .hook-section { display: none; }
.section-title { font-size: 1.2rem; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid var(--border); }
.section-title .count { font-size: 0.85rem; color: var(--muted); font-weight: 400; }
@media (max-width: 640px) {
  .nav-tab { padding: 12px 14px; font-size: 0.82rem; }
  .hero h1 { font-size: 1.5rem; }
  .month-stats-bar { gap: 6px; }
  .ms-item { font-size: 0.72rem; padding: 2px 6px; }
  .stats-row { gap: 16px; }
  .stat-box .num { font-size: 1.4rem; }
}
</style>
</head>
<body>
<div class="hero">
  <h1>@${esc(meta.username)} 推文全分析</h1>
  <p class="subtitle">${meta.dateMin?.substring(0,7) || ''} — ${meta.dateMax?.substring(0,7) || ''} · ${meta.totalTweets} 条推文 · 4 维度深度拆解</p>
  <div class="stats-row">
    <div class="stat-box"><div class="num">${meta.totalTweets}</div><div class="label">推文总数</div></div>
    <div class="stat-box"><div class="num">${formatNum(meta.totalLikes)}</div><div class="label">总点赞</div></div>
    <div class="stat-box"><div class="num">${formatNum(meta.totalViews)}</div><div class="label">总浏览</div></div>
    <div class="stat-box"><div class="num">${meta.dailyAvg}</div><div class="label">日均推文</div></div>
    <div class="stat-box"><div class="num">${hookGroups.length}</div><div class="label">钩子类型</div></div>
    <div class="stat-box"><div class="num">${topicGroups.length}</div><div class="label">选题方向</div></div>
  </div>
</div>
<div class="nav-tabs">
  <button class="nav-tab active" onclick="switchTab('timeline',this)">📅 时间线</button>
  <button class="nav-tab" onclick="switchTab('viral',this)">🔥 爆款</button>
  <button class="nav-tab" onclick="switchTab('topics',this)">📂 选题</button>
  <button class="nav-tab" onclick="switchTab('hooks',this)">🪝 钩子</button>
</div>
<div class="container">
  <div class="tab-content active" id="tab-timeline">${buildTimeline()}</div>
  <div class="tab-content" id="tab-viral">${buildViral()}</div>
  <div class="tab-content" id="tab-topics">${buildTopics()}</div>
  <div class="tab-content" id="tab-hooks">${buildHooks()}</div>
</div>
<script>
function switchTab(name, btn) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  btn.classList.add('active');
}
function toggleMonth(id) {
  const el = document.getElementById('tweets-' + id);
  const icon = document.getElementById('icon-' + id);
  if (el.classList.contains('hidden')) { el.classList.remove('hidden'); icon.classList.add('open'); }
  else { el.classList.add('hidden'); icon.classList.remove('open'); }
}
function applyTimelineFilter() {
  const replyOn = document.querySelector('.timeline-show-reply')?.checked ?? true;
  const quoteOn = document.querySelector('.timeline-show-quote')?.checked ?? true;
  const minLikes = Number(document.querySelector('.timeline-min-likes')?.value || 0);
  document.querySelectorAll('#tab-timeline .month-tweets').forEach(container => {
    let visible = 0;
    container.querySelectorAll('.tweet-card').forEach(card => {
      const isReply = card.dataset.isReply === '1';
      const isQuote = card.dataset.isQuote === '1';
      const likes = Number(card.dataset.likes || 0);
      const show = (!isReply || replyOn) && (!isQuote || quoteOn) && likes >= minLikes;
      card.classList.toggle('hidden', !show);
      if (show) visible++;
    });
    const countEl = document.getElementById('count-' + container.id.replace('tweets-', ''));
    if (countEl) countEl.textContent = visible + ' 条';
  });
}
function showTopic(topic) {
  document.querySelectorAll('.topic-section').forEach(el => el.style.display = 'none');
  document.querySelectorAll('.topic-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('topic-' + topic).style.display = 'block';
  document.getElementById('tbtn-' + topic).classList.add('active');
}
function showHook(hook) {
  document.querySelectorAll('.hook-section').forEach(el => el.style.display = 'none');
  document.querySelectorAll('.hook-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('hook-' + hook).style.display = 'block';
  document.getElementById('hbtn-' + hook).classList.add('active');
}
</script>
</body>
</html>`;

writeFileSync(opts.output, html);
console.log(`HTML written to: ${opts.output}`);
console.log(`Size: ${(html.length / 1024).toFixed(0)} KB`);
