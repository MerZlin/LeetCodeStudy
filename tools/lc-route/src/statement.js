'use strict';
const fs = require('fs');
const path = require('path');
const vscode = require('vscode');
const cfg = require('./config');
const core = require('./core');
const leetcode = require('./leetcode');

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function sanitizeBodyHtml(html) {
  return String(html || '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
}

function defaultUrl(id, slug, endpoint) {
  const host = endpoint === 'leetcode' ? 'leetcode.com' : 'leetcode.cn';
  if (slug) return `https://${host}/problems/${slug}/description/`;
  return `https://${host}/problemset/?search=${encodeURIComponent(String(id))}`;
}

function readFromCache(id, slug, cacheDir) {
  const dir = cacheDir || path.dirname(cfg.statusCachePath());
  const key = String(Number(id) || id);
  let entries;
  try {
    entries = fs.readdirSync(dir);
  } catch {
    return null;
  }

  const prefix = `${key}.`;
  const candidates = entries.filter((name) => name !== 'problems.json' && name.startsWith(prefix) && name.endsWith('.json'));
  if (!candidates.length) return null;

  if (slug) {
    const exactPrefix = `${key}.${slug}.`;
    candidates.sort((a, b) => Number(b.startsWith(exactPrefix)) - Number(a.startsWith(exactPrefix)));
  }

  for (const name of candidates) {
    let obj;
    try {
      obj = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
    } catch {
      continue;
    }
    if (!obj || typeof obj !== 'object') continue;
    const objId = String(obj.fid != null ? obj.fid : obj.id);
    if (objId !== key) continue;
    if (typeof obj.desc !== 'string' || !obj.desc.trim()) continue;

    return {
      ok: true,
      source: 'cache',
      id: key,
      title: obj.name || '',
      slug: obj.slug || slug || '',
      url: obj.link || defaultUrl(key, obj.slug || slug, cfg.endpoint()),
      category: obj.category || '',
      difficulty: obj.level || '',
      percent: typeof obj.percent === 'number' ? obj.percent : null,
      likes: obj.likes ?? null,
      dislikes: obj.dislikes ?? null,
      totalAC: obj.totalAC || '',
      totalSubmit: obj.totalSubmit || '',
      tags: Array.isArray(obj.tags) ? obj.tags : [],
      bodyHtml: obj.desc,
    };
  }
  return null;
}

function parseCliDescription(stdout, item = {}, state = {}) {
  const text = String(stdout || '').replace(/\r\n/g, '\n');
  if (!text.trim()) {
    return { ok: false, premium: false, reason: 'CLI 没有返回题面内容' };
  }

  const lines = text.split('\n');
  const firstLine = lines.find((l) => l.trim()) || '';
  if (/\[ERROR\]|locked problem/i.test(text) && !/<(p|div|pre|ul|ol|table)\b/i.test(text)) {
    const premium = /locked/i.test(text);
    return {
      ok: false,
      premium,
      reason: premium ? '会员题（需要订阅，官方 CLI 拿不到题面内容）' : firstLine.trim(),
    };
  }

  const key = String(item.id != null ? item.id : '');
  let title = item.title || (state && state.title) || key;
  const titleMatch = /^\[[^\]]+\]\s*(.+?)\s*$/.exec(lines[0] || '');
  if (titleMatch && titleMatch[1]) title = titleMatch[1];

  let url = '';
  let tags = [];
  let category = '';
  let difficulty = (state && state.level) || '';
  let percent = state && typeof state.percent === 'number' ? state.percent : null;
  let likes = null;
  let dislikes = null;
  let totalAC = '';
  let totalSubmit = '';
  let bodyStart = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!url && /^https?:\/\/\S+/.test(line)) {
      url = line;
      continue;
    }
    if (line.startsWith('Tags:')) {
      tags = line.slice(5).trim().split(/\s+/).filter(Boolean);
      continue;
    }
    const diffMatch = /^\*\s*(Easy|Medium|Hard)(?:\s*\(([\d.]+)%\))?/i.exec(line);
    if (diffMatch) {
      difficulty = diffMatch[1][0].toUpperCase() + diffMatch[1].slice(1).toLowerCase();
      if (diffMatch[2] != null) percent = Number(diffMatch[2]);
      continue;
    }
    if (line.startsWith('* Likes:')) {
      likes = line.slice(8).trim();
      continue;
    }
    if (line.startsWith('* Dislikes:')) {
      dislikes = line.slice(11).trim();
      continue;
    }
    if (line.startsWith('* Total Accepted:')) {
      totalAC = line.slice(17).trim();
      continue;
    }
    if (line.startsWith('* Total Submissions:')) {
      totalSubmit = line.slice(20).trim();
      continue;
    }
    if (line.startsWith('* Testcase Example:')) {
      bodyStart = i + 1;
      break;
    }
    if (!category && /^\*\s+([a-zA-Z0-9_-]+)\s*$/.test(line)) {
      category = line.replace(/^\*\s+/, '').trim();
      continue;
    }
    if (bodyStart < 0 && /^<(p|div|pre|ul|ol|table|blockquote|h[1-6])\b/i.test(line)) {
      bodyStart = i;
      break;
    }
  }

  if (bodyStart < 0) {
    return { ok: false, premium: false, reason: '无法解析题面内容' };
  }

  const bodyHtml = lines.slice(bodyStart).join('\n').trim();
  if (!bodyHtml || !/<[a-z][\s\S]*>/i.test(bodyHtml)) {
    return { ok: false, premium: false, reason: '无法解析题面内容' };
  }

  const slug = item.slug || (state && state.slug) || '';
  return {
    ok: true,
    source: 'cli',
    id: key,
    title,
    slug,
    url: url || defaultUrl(key, slug, cfg.endpoint()),
    category,
    difficulty,
    percent,
    likes,
    dislikes,
    totalAC,
    totalSubmit,
    tags,
    bodyHtml,
  };
}

function difficultyBadge(level) {
  const l = String(level || '').toLowerCase();
  const cn = core.levelCn(level) || level;
  if (l === 'easy') return { text: cn || '简单', cls: 'diff-easy' };
  if (l === 'medium') return { text: cn || '中等', cls: 'diff-medium' };
  if (l === 'hard') return { text: cn || '困难', cls: 'diff-hard' };
  return null;
}

function baseStyles() {
  return `
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 18px 22px 36px;
    font-family: var(--vscode-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
    font-size: var(--vscode-font-size, 14px);
    line-height: 1.65;
    color: var(--vscode-foreground);
    background: var(--vscode-editor-background);
  }
  a { color: var(--vscode-textLink-foreground); text-decoration: none; }
  a:hover { text-decoration: underline; }
  .header {
    padding-bottom: 12px;
    border-bottom: 1px solid var(--vscode-editorWidget-border, rgba(128, 128, 128, 0.25));
    margin-bottom: 14px;
  }
  .title {
    margin: 0 0 10px;
    font-size: 20px;
    font-weight: 600;
    line-height: 1.35;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    font-size: 12px;
    color: var(--vscode-descriptionForeground);
  }
  .badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-weight: 500;
    background: var(--vscode-badge-background, rgba(128, 128, 128, 0.2));
    color: var(--vscode-badge-foreground, var(--vscode-foreground));
  }
  .diff-easy { background: rgba(63, 185, 80, 0.16); color: var(--vscode-charts-green, #3fb950); }
  .diff-medium { background: rgba(210, 153, 34, 0.18); color: var(--vscode-editorWarning-foreground, #d29922); }
  .diff-hard { background: rgba(248, 81, 73, 0.16); color: var(--vscode-errorForeground, #f85149); }
  .sample-badge { background: rgba(55, 148, 255, 0.16); color: var(--vscode-charts-blue, #3794ff); }
  .sample-tip {
    margin: 0 0 14px;
    padding: 8px 12px;
    border-radius: 6px;
    border-left: 3px solid var(--vscode-charts-blue, #3794ff);
    background: rgba(55, 148, 255, 0.08);
    font-size: 12.5px;
    line-height: 1.5;
  }
  details.tags {
    margin-bottom: 14px;
    font-size: 12px;
    color: var(--vscode-descriptionForeground);
  }
  details.tags summary { cursor: pointer; user-select: none; }
  .tag-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .tag {
    padding: 2px 8px;
    border-radius: 4px;
    background: var(--vscode-textCodeBlock-background, rgba(128, 128, 128, 0.14));
    color: var(--vscode-foreground);
  }
  .content { overflow-wrap: break-word; }
  .content p { margin: 0 0 10px; }
  .content ul, .content ol { padding-left: 22px; margin: 0 0 12px; }
  .content li { margin: 4px 0; }
  .content pre {
    padding: 10px 12px;
    border-radius: 6px;
    background: var(--vscode-textCodeBlock-background, rgba(128, 128, 128, 0.14));
    border: 1px solid var(--vscode-editorWidget-border, rgba(128, 128, 128, 0.2));
    white-space: pre-wrap;
    word-break: break-word;
    font-family: var(--vscode-editor-font-family, Consolas, monospace);
    font-size: var(--vscode-editor-font-size, 13px);
    line-height: 1.5;
    margin: 8px 0 14px;
  }
  .content code {
    font-family: var(--vscode-editor-font-family, Consolas, monospace);
    font-size: 0.92em;
    padding: 1px 4px;
    border-radius: 3px;
    background: var(--vscode-textCodeBlock-background, rgba(128, 128, 128, 0.14));
  }
  .content pre code { padding: 0; background: transparent; }
  .content table {
    border-collapse: collapse;
    margin: 10px 0;
    width: auto;
    max-width: 100%;
  }
  .content th, .content td {
    border: 1px solid var(--vscode-editorWidget-border, rgba(128, 128, 128, 0.3));
    padding: 5px 10px;
    text-align: left;
  }
  .content img { max-width: 100%; height: auto; border-radius: 4px; }
  .content blockquote {
    margin: 10px 0;
    padding: 4px 12px;
    border-left: 3px solid var(--vscode-textBlockQuote-border, var(--vscode-textLink-foreground));
    background: var(--vscode-textBlockQuote-background, transparent);
  }
  .footer {
    margin-top: 22px;
    padding-top: 12px;
    border-top: 1px solid var(--vscode-editorWidget-border, rgba(128, 128, 128, 0.25));
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
  }
  .links, .btns { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  button {
    font-family: inherit;
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 4px;
    border: 1px solid var(--vscode-button-border, transparent);
    background: var(--vscode-button-secondaryBackground);
    color: var(--vscode-button-secondaryForeground);
    cursor: pointer;
  }
  button.primary {
    background: var(--vscode-button-background);
    color: var(--vscode-button-foreground);
  }
  button:hover { filter: brightness(1.08); }
  .status-box {
    padding: 16px;
    border-radius: 6px;
    background: var(--vscode-editorWidget-background, rgba(128, 128, 128, 0.08));
    border: 1px solid var(--vscode-editorWidget-border, rgba(128, 128, 128, 0.2));
  }
  .status-box p { margin: 0 0 12px; color: var(--vscode-descriptionForeground); }
  `;
}

function makeNonce() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function wrapHtml(title, bodyInner, scriptInner = '') {
  const nonce = makeNonce();
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http: data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';" />
<title>${esc(title)}</title>
<style>${baseStyles()}</style>
</head>
<body>
${bodyInner}
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
document.querySelectorAll('[data-cmd]').forEach((btn) => {
  btn.addEventListener('click', () => vscode.postMessage({ type: btn.getAttribute('data-cmd') }));
});
${scriptInner}
</script>
</body>
</html>`;
}

function renderStatementHtml(data, opts = {}) {
  const titleText = `${data.id}. ${data.title || opts.fallbackTitle || data.id}`;
  const url = data.url || defaultUrl(data.id, data.slug, cfg.endpoint());
  const baseUrl = url.replace(/\/description\/?$/, '');
  const solutionsUrl = `${baseUrl}/solutions/`;
  const submissionsUrl = `${baseUrl}/submissions/`;

  const metaParts = [];
  if (opts.sample) metaParts.push('<span class="badge sample-badge">本节样题</span>');
  const diff = difficultyBadge(data.difficulty);
  if (diff) metaParts.push(`<span class="badge ${diff.cls}">${esc(diff.text)}</span>`);
  if (opts.score != null) metaParts.push(`<span class="badge">难度分 ${esc(opts.score)}</span>`);
  if (typeof data.percent === 'number' && !Number.isNaN(data.percent)) {
    metaParts.push(`<span>通过率 ${data.percent.toFixed(1)}%</span>`);
  }
  if (data.likes != null && data.likes !== '' && data.likes !== '-') {
    metaParts.push(`<span>👍 ${esc(data.likes)}</span>`);
  }

  const tags = Array.isArray(data.tags) ? data.tags.filter(Boolean) : [];
  const tagsHtml = tags.length
    ? `<details class="tags"><summary>标签（${tags.length}）</summary><div class="tag-list">${tags
        .map((t) => `<span class="tag">${esc(t)}</span>`)
        .join('')}</div></details>`
    : '';
  const sampleTipHtml = opts.sampleReason
    ? `<div class="sample-tip"><strong>样题要点：</strong>${esc(opts.sampleReason)}</div>`
    : '';

  const hasNote = Boolean(opts.hasNote);
  const body = `
  <div class="header">
    <h1 class="title"><a href="${esc(url)}">${esc(titleText)}</a></h1>
    <div class="meta">${metaParts.join('')}</div>
  </div>
  ${tagsHtml}
  ${sampleTipHtml}
  <div class="content">${sanitizeBodyHtml(data.bodyHtml)}</div>
  <div class="footer">
    <div class="links">
      <a href="${esc(url)}">在 LeetCode 打开</a>
      <span>·</span>
      <a href="${esc(solutionsUrl)}">题解</a>
      <span>·</span>
      <a href="${esc(submissionsUrl)}">提交记录</a>
    </div>
    <div class="btns">
      ${hasNote ? '<button data-cmd="openNote">查看经验笔记</button>' : ''}
      <button data-cmd="retry">刷新题面</button>
    </div>
  </div>`;

  return wrapHtml(titleText, body);
}

function renderLoadingHtml(item, state = {}) {
  const title = `${item.id}. ${item.title || (state && state.title) || item.id}`;
  const url = defaultUrl(item.id, item.slug || (state && state.slug), cfg.endpoint());
  return wrapHtml(
    title,
    `<div class="header"><h1 class="title"><a href="${esc(url)}">${esc(title)}</a></h1></div>
     <div class="status-box"><p>正在加载题面内容…</p></div>`
  );
}

function renderErrorHtml(item, state = {}, reason = '') {
  const title = `${item.id}. ${item.title || (state && state.title) || item.id}`;
  const url = defaultUrl(item.id, item.slug || (state && state.slug), cfg.endpoint());
  const hasNote = Boolean(state && state.note);
  return wrapHtml(
    title,
    `<div class="header"><h1 class="title"><a href="${esc(url)}">${esc(title)}</a></h1></div>
     <div class="status-box">
       <p>暂时无法获取题面：${esc(reason || '请确认 LeetCode 插件已登录或网络正常')}</p>
       <div class="btns">
         <button class="primary" data-cmd="retry">重试加载</button>
         <button data-cmd="openOfficial">用官方题面打开</button>
         ${hasNote ? '<button data-cmd="openNote">查看经验笔记</button>' : ''}
         <a href="${esc(url)}">在浏览器打开</a>
       </div>
     </div>`
  );
}

class StatementPanel {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.panel = null;
    this.listeners = [];
    this.seq = 0;
    this.current = null;
  }

  ensurePanel(title) {
    if (this.panel && this.panel.viewColumn !== vscode.ViewColumn.Two) {
      this.panel.dispose();
    }
    if (!this.panel) {
      this.panel = vscode.window.createWebviewPanel(
        'lcRoute.statement',
        title,
        { viewColumn: vscode.ViewColumn.Two, preserveFocus: true },
        { enableScripts: true, enableFindWidget: true, retainContextWhenHidden: true }
      );
      this.listeners.push(
        this.panel.onDidDispose(() => {
          this.panel = null;
          while (this.listeners.length) {
            const d = this.listeners.pop();
            try {
              d.dispose();
            } catch {
              /* ignore */
            }
          }
        }),
        this.panel.webview.onDidReceiveMessage(async (msg) => {
          if (!msg || !msg.type || !this.current) return;
          if (msg.type === 'retry') {
            await this.show(this.current.item, this.current.state, { ...this.current.opts, forceRefresh: true });
          } else if (msg.type === 'openNote' && this.handlers.onOpenNote) {
            await this.handlers.onOpenNote(this.current.state);
          } else if (msg.type === 'openOfficial' && this.handlers.onOpenOfficial) {
            await this.handlers.onOpenOfficial(this.current.item, this.current.state);
          }
        })
      );
    } else {
      this.panel.title = title;
      this.panel.reveal(vscode.ViewColumn.Two, true);
    }
    return this.panel;
  }

  async show(item, state = {}, opts = {}) {
    if (!item || item.id == null) return { ok: false, reason: '缺少题号' };
    const token = ++this.seq;
    this.current = { item, state, opts };

    const id = String(item.id);
    const title = item.title || (state && state.title) || id;
    const slug = item.slug || (state && state.slug) || '';
    const panelTitle = `${id}. ${title}`;
    const renderOpts = {
      score: opts.score != null ? opts.score : item.score ?? null,
      sample: Boolean(opts.sample || item.sample),
      sampleReason: opts.sampleReason || item.sampleReason || '',
      hasNote: Boolean(state && state.note),
      fallbackTitle: title,
    };

    if (!opts.forceRefresh) {
      const cached = readFromCache(id, slug);
      if (cached) {
        const panel = this.ensurePanel(panelTitle);
        panel.webview.html = renderStatementHtml(cached, renderOpts);
        return { ok: true, source: 'cache' };
      }
    }

    const panel = this.ensurePanel(panelTitle);
    panel.webview.html = renderLoadingHtml({ id, title, slug }, state);

    const cli = cfg.findLeetCodeCli();
    if (!cli) {
      if (token !== this.seq || !this.panel) return { ok: false, stale: true };
      const reason = '找不到 LeetCode 插件自带的 CLI';
      this.panel.webview.html = renderErrorHtml({ id, title, slug }, state, reason);
      return { ok: false, reason };
    }

    const args = ['show', id, '-x'];
    const useTranslation = vscode.workspace.getConfiguration('leetcode').get('useEndpointTranslation', true);
    if (useTranslation === false) args.push('-T');

    const res = await leetcode.runCli(cli, args);
    if (token !== this.seq || !this.panel) return { ok: false, stale: true };

    const afterCache = readFromCache(id, slug);
    if (afterCache) {
      this.panel.webview.html = renderStatementHtml(afterCache, renderOpts);
      return { ok: true, source: 'cache' };
    }

    const parsed = parseCliDescription(res.out, { id, title, slug }, state);
    if (parsed.ok) {
      this.panel.webview.html = renderStatementHtml(parsed, renderOpts);
      return { ok: true, source: 'cli' };
    }

    const reason = parsed.reason || (res.err || '').split('\n').filter(Boolean).slice(-2).join(' ') || '获取题面失败';
    this.panel.webview.html = renderErrorHtml({ id, title, slug }, state, reason);
    return { ok: false, reason };
  }

  dispose() {
    if (this.panel) {
      this.panel.dispose();
      this.panel = null;
    }
  }
}

module.exports = {
  StatementPanel,
  readFromCache,
  parseCliDescription,
  sanitizeBodyHtml,
  renderStatementHtml,
  renderLoadingHtml,
  renderErrorHtml,
};
