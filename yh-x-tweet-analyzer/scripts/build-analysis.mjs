#!/usr/bin/env node
/**
 * yh-x-tweet-analyzer: build-analysis.mjs
 * 
 * Reads a yh-x-tweet-exporter JSON, classifies each tweet by hook type and topic,
 * computes monthly stats, viral tweets, topic/hook groups, and outputs structured JSON.
 *
 * Usage:
 *   node build-analysis.mjs --input <path> --output <path> [--top-n-viral 15] [--top-n-per-group 50]
 */

import { readFileSync, writeFileSync } from 'fs';

// --- Parse CLI args ---
function parseArgs() {
  const args = process.argv.slice(2);
  const opts = { topNViral: 15, topNPerGroup: 50 };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && args[i+1]) opts.input = args[++i];
    else if (args[i] === '--output' && args[i+1]) opts.output = args[++i];
    else if (args[i] === '--top-n-viral' && args[i+1]) opts.topNViral = parseInt(args[++i], 10);
    else if (args[i] === '--top-n-per-group' && args[i+1]) opts.topNPerGroup = parseInt(args[++i], 10);
  }
  if (!opts.input || !opts.output) {
    console.error('Usage: node build-analysis.mjs --input <json> --output <json> [--top-n-viral N] [--top-n-per-group N]');
    process.exit(1);
  }
  return opts;
}

// --- Hook classification ---
const HOOK_RULES = [
  { id: 'fear_shock',       re: /恐怖|震惊|吓|危险|警觉|千万别|小心|毁了|完了|崩了|被割|骗局|清醒一下|醒醒/ },
  { id: 'discovery',        re: /发现了一个|发现一个|偶得|刚好看到|挖到|宝藏|安利|推一个|种草|私藏/ },
  { id: 'emotional_burst',  re: /卧槽|牛逼|绝了|无敌|太强了|疯了|离谱|笑了|哭了|爱了|破防|天塌了|炸了/ },
  { id: 'continuation',     re: /继续|追更|更新|后续|Part|part|番外|连载|补充一下|接着聊/ },
  { id: 'counter_intuitive', re: /其实|真相是|并不是|你以为的|反过来想|反直觉|颠覆|误解|误区|很多人不知道|大部分人/ },
  { id: 'number_impact',    re: /\d+[万亿%]|第[一二三四五六七八九十]|千万|百万|10x|100x|效率提升|提升\d+/ },
  { id: 'question',         re: /[？?]$|你觉得|你怎么看|有没有人|谁知道|想问|求推荐|为什么/ },
  { id: 'personal_exp',     re: /我今天|我最近|我的|我用|我试|我做|我自己|亲身|体验了|试了/ },
  { id: 'money',            re: /赚钱|变现|收入|月入|副业|搞钱|成本|利润|付费|免费|商业模式|ROI|营收/ },
  { id: 'empathy_myth',     re: /别再|不要|停止|真正|说实话|讲真|老实说|坦白说|有一个扎心|扎心/ },
  { id: 'tutorial',         re: /教程|攻略|指南|手把手|步骤|方法论|如何|怎么|完整版|全攻略|保姆级/ },
  { id: 'challenge',        re: /你敢|你能|试一试|赌|挑战/ },
  { id: 'direct_share',     re: /分享|推荐|转发|这个不错|值得看|必看|必读|值得收藏|建议收藏/ },
  { id: 'casual_share',     re: /私下|朋友说|圈子里|群里|有人跟我说|刚刚/ },
];

function classifyHook(text, isReply) {
  if (isReply) return 'reply';
  const t = text.replace(/https?:\/\/\S+/g, '').replace(/@\w+/g, '').trim();
  if (t.length < 10) return 'short_exclamation';
  for (const rule of HOOK_RULES) {
    if (rule.re.test(t)) return rule.id;
  }
  return 'narrative';
}

// --- Topic classification ---
const TOPIC_RULES = [
  { id: 'ai_agent',         re: /agent|agentic|autogpt|crewai|langchain|llamaindex|mcp|a2a|tool\s*use|function.?call|openai.*sdk|claude.*api|gemini.*api|gpt-4|gpt4|llm|大模型|模型|prompt|rag|embedding|fine.?tun/i },
  { id: 'opensource_tools',  re: /开源|github|open.?source|repo|npm|pypi|release|v\d+\.\d+|框架|library|cli|terminal|cursor|windsurf|vscode|codex/i },
  { id: 'business',          re: /赚钱|变现|收入|副业|商业模式|融资|估值|startup|创业|定价|pricing|付费|saas|arr|mrr|pmf|用户增长|增长/i },
  { id: 'design_aesthetic',  re: /设计|design|ui|ux|figma|审美|配色|排版|字体|图标|icon|界面|截图|app.?store/i },
  { id: 'growth',            re: /学习|读书|成长|思维|认知|方法论|习惯|效率|时间管理|复盘|反思/ },
  { id: 'career',            re: /招聘|求职|远程|remote|自由职业|freelance|团队|管理|领导/ },
  { id: 'aesthetic',         re: /审美|灵感|creative|art|illustration|插画|摄影|photo|壁纸/i },
];

function classifyTopic(text) {
  const t = text.toLowerCase();
  for (const rule of TOPIC_RULES) {
    if (rule.re.test(t)) return rule.id;
  }
  return 'general';
}

// --- Labels ---
const HOOK_LABELS = {
  fear_shock: '恐惧/震惊', discovery: '发现/偶得', emotional_burst: '情绪爆发',
  continuation: '继续/追更', counter_intuitive: '反常识/反转', number_impact: '数字冲击',
  question: '疑问/好奇', personal_exp: '个人经历', money: '赚钱/变现',
  empathy_myth: '共情/破误区', tutorial: '教程/指南', challenge: '质疑读者',
  direct_share: '直接分享', casual_share: '私聊分享', short_exclamation: '短感叹',
  narrative: '叙事判断', reply: '回复'
};

const TOPIC_LABELS = {
  ai_agent: 'AI / Agent / 大模型', opensource_tools: '开源 / 工具 / 开发',
  business: '商业 / 创业 / 变现', design_aesthetic: '设计 / 审美',
  growth: '学习 / 成长 / 认知', career: '职业 / 远程 / 自由职业',
  aesthetic: '灵感 / 创意', general: '日常 / 观点 / 其他'
};

const HOOK_ORDER = [
  'fear_shock','discovery','emotional_burst','continuation','counter_intuitive',
  'number_impact','question','personal_exp','money','empathy_myth','tutorial',
  'challenge','direct_share','casual_share','short_exclamation','narrative','reply'
];
const TOPIC_ORDER = [
  'ai_agent','opensource_tools','business','design_aesthetic','growth','career','aesthetic','general'
];

// --- Main ---
const opts = parseArgs();
console.log(`Reading: ${opts.input}`);
const raw = JSON.parse(readFileSync(opts.input, 'utf8'));

const tweets = (raw.rows || raw.tweets).filter(r => !r.is_retweet);
console.log(`Tweets after filtering retweets: ${tweets.length}`);

// Classify
const processed = tweets.map(r => {
  const hook = classifyHook(r.text, r.is_reply);
  const topic = classifyTopic(r.text);
  const month = r.created_at_utc.substring(0, 7);
  return { ...r, hook, topic, month };
});

// Serialize tweet (strip heavy fields)
function slim(t) {
  return {
    id: t.id, text: t.text, url: t.url,
    likes: t.likes, views: t.views, replies: t.replies,
    retweets: t.retweets, quotes: t.quotes, bookmarks: t.bookmarks,
    is_reply: t.is_reply, is_quote: t.is_quote, is_retweet: t.is_retweet,
    hook: t.hook, topic: t.topic, created_at_utc: t.created_at_utc,
    photos: t.photos, videos: t.videos
  };
}

// Monthly stats
const months = [...new Set(processed.map(r => r.month))].sort().reverse();
const monthlyStats = months.map(m => {
  const mt = processed.filter(r => r.month === m);
  const originals = mt.filter(r => !r.is_reply && !r.is_quote);
  const replies = mt.filter(r => r.is_reply);
  const quotes = mt.filter(r => r.is_quote);
  const totalLikes = mt.reduce((s, r) => s + (r.likes || 0), 0);
  const totalViews = mt.reduce((s, r) => s + (r.views || 0), 0);
  const hookDist = {};
  mt.forEach(r => { hookDist[r.hook] = (hookDist[r.hook] || 0) + 1; });
  const topicDist = {};
  mt.forEach(r => { topicDist[r.topic] = (topicDist[r.topic] || 0) + 1; });
  return {
    month: m, total: mt.length, originals: originals.length,
    replies: replies.length, quotes: quotes.length,
    totalLikes, totalViews,
    avgLikes: mt.length ? Math.round(totalLikes / mt.length) : 0,
    avgViews: mt.length ? Math.round(totalViews / mt.length) : 0,
    hookDist, topicDist,
    tweets: mt.sort((a, b) => new Date(b.created_at_utc) - new Date(a.created_at_utc)).map(slim)
  };
});

// Viral by month
const viralByMonth = months.map(m => {
  const mt = processed.filter(r => r.month === m && !r.is_reply);
  const sorted = mt.sort((a, b) => (b.likes || 0) - (a.likes || 0)).slice(0, opts.topNViral);
  return { month: m, tweets: sorted.map(slim) };
});

// Topic groups
const topicGroups = TOPIC_ORDER
  .filter(id => processed.some(r => r.topic === id))
  .map(id => ({
    topic: id, label: TOPIC_LABELS[id] || id, count: processed.filter(r => r.topic === id).length,
    tweets: processed.filter(r => r.topic === id).sort((a, b) => (b.likes || 0) - (a.likes || 0)).slice(0, opts.topNPerGroup).map(slim)
  }));

// Hook groups
const hookGroups = HOOK_ORDER
  .filter(id => processed.some(r => r.hook === id))
  .map(id => ({
    hook: id, label: HOOK_LABELS[id] || id, count: processed.filter(r => r.hook === id).length,
    tweets: processed.filter(r => r.hook === id).sort((a, b) => (b.likes || 0) - (a.likes || 0)).slice(0, opts.topNPerGroup).map(slim)
  }));

// Compute summary stats
const totalTweets = processed.length;
const totalLikes = processed.reduce((s, r) => s + (r.likes || 0), 0);
const totalViews = processed.reduce((s, r) => s + (r.views || 0), 0);
const dateMin = processed.reduce((m, r) => r.created_at_utc < m ? r.created_at_utc : m, '9999');
const dateMax = processed.reduce((m, r) => r.created_at_utc > m ? r.created_at_utc : m, '0000');
const daysSpan = Math.max(1, Math.round((new Date(dateMax) - new Date(dateMin)) / 86400000));
const dailyAvg = (totalTweets / daysSpan).toFixed(1);
const monthCount = months.length;

// Username from path or data
const username = (opts.input.match(/\/([^/]+)\/[^/]+\.json$/) || [])[1] || 'unknown';

const output = {
  meta: { username, totalTweets, totalLikes, totalViews, dailyAvg, monthCount, dateMin, dateMax },
  monthlyStats, viralByMonth, topicGroups, hookGroups,
  HOOK_LABELS, TOPIC_LABELS
};

writeFileSync(opts.output, JSON.stringify(output));
console.log(`\nOutput: ${opts.output}`);
console.log(`Total: ${totalTweets} tweets, ${monthCount} months, ${daysSpan} days`);
console.log(`Likes: ${totalLikes}, Views: ${totalViews}, Daily avg: ${dailyAvg}`);
console.log(`Hook types: ${hookGroups.length}, Topic categories: ${topicGroups.length}`);
