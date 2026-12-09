'use strict';
const vscode = require('vscode');
const core = require('./core');

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function bar(percent, extraClass = '') {
  return `<div class="bar ${extraClass}"><div class="fill" style="width:${Math.max(0, Math.min(100, percent))}%"></div></div>`;
}

class Dashboard {
  constructor(handlers) {
    this.handlers = handlers; // { onAction(type, payload), onOpenProblem(id) }
    this.view = null;
    this.data = null;
  }

  resolveWebviewView(view) {
    this.view = view;
    view.webview.options = { enableScripts: true };
    view.webview.onDidReceiveMessage(async (msg) => {
      if (!msg || !msg.type) return;
      if (msg.type === 'open' && msg.id != null) {
        await this.handlers.onOpenProblem(msg.id);
      } else {
        await this.handlers.onAction(msg.type, msg);
      }
    });
    if (this.data) this.render(this.data);
  }

  update(data) {
    this.data = data;
    if (this.view) this.render(data);
  }

  render(data) {
    const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const t = data.totals;
    const routeRows = data.routes
      .slice()
      .sort((a, b) => b.percent - a.percent)
      .map(
        (r) => `<div class="row" data-route="${esc(r.id)}" title="点击定位到路线列表">
        <div class="rowhead"><span class="rname">${esc(r.name)}</span><span class="rnum">${r.ac}/${r.total} · ${r.percent}%</span></div>
        ${bar(r.percent)}
        <div class="sub">已通过 ${r.ac} · 本地有题解 ${r.files} 题</div>
      </div>`
      )
      .join('');

    const stageRows = data.curriculum.stages
      .map(
        (s) => `<div class="row compact">
        <div class="rowhead"><span class="rname">${esc(s.name)}</span><span class="rnum">${s.ac}/${s.total}</span></div>
        ${bar(s.percent, 'thin')}
      </div>`
      )
      .join('');

    const recent = data.recent.length
      ? data.recent
          .map(
            (r) => `<div class="recent" data-id="${r.id}">
          <span class="dot ${r.status}"></span><span class="rtitle">${r.id}. ${esc(r.title)}</span>
          <span class="rmeta">${esc(r.level)}${r.score != null ? ' · ' + r.score : ''}</span></div>`
          )
          .join('')
      : '<div class="empty">还没有打开过题，点任一题目开始。</div>';

    const acRate = t.problems ? Math.round((t.ac / t.problems) * 100) : 0;
    const n = data.next;
    const nextBox = n
      ? `<div class="nextbox">
      <div class="nexthead"><span>当前题目 · ${esc(data.nextRoute || '')}${n.sample ? ' · 样题' : ''}${n.redo ? ' · 待重刷' : ''}</span><span>第 ${n.index}/${n.total} 题 · 已过 ${n.ac}</span></div>
      <div class="nexttitle" data-next-id="${n.id}">${n.id}. ${esc(n.title)}</div>
      <div class="sub">${esc(n.level)}${n.score != null ? ' · 难度分 ' + n.score : ''} · 点标题打开${n.sampleReason ? '<br/>样题要点：' + esc(n.sampleReason) : ''}</div>
    </div>`
      : `<div class="nextbox"><div class="nexthead"><span>当前题目 · ${esc(data.nextRoute || '')}</span></div><div class="nexttitle done">这条路线已经全部通过（或剩下的都被跳过了）</div></div>`;

    this.view.webview.html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';" />
<style>
  :root { color-scheme: light dark; }
  body { margin:0; padding:12px 14px 24px; font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); color: var(--vscode-foreground); background: transparent; }
  h2 { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--vscode-descriptionForeground); margin: 18px 0 8px; font-weight: 600; }
  .hero { background: var(--vscode-editorWidget-background); border: 1px solid var(--vscode-editorWidget-border, transparent); border-radius: 8px; padding: 12px 14px; }
  .hero .big { font-size: 26px; font-weight: 600; line-height: 1.1; }
  .hero .big small { font-size: 12px; font-weight: 400; color: var(--vscode-descriptionForeground); }
  .hero .hint { margin-top: 6px; color: var(--vscode-descriptionForeground); font-size: 11px; }
  .nextbox { margin-top: 10px; padding: 8px 10px; border-radius: 6px; background: var(--vscode-editor-background); border: 1px solid var(--vscode-editorWidget-border, rgba(128,128,128,.25)); }
  .nexthead { display:flex; justify-content: space-between; gap: 8px; font-size: 10px; color: var(--vscode-descriptionForeground); letter-spacing: .04em; }
  .nexttitle { margin-top: 2px; font-weight: 600; cursor: pointer; }
  .nexttitle:hover { text-decoration: underline; }
  .nexttitle.done { cursor: default; font-weight: 500; color: var(--vscode-descriptionForeground); }
  .nexttitle.done:hover { text-decoration: none; }
  .actions { display:flex; gap:6px; margin-top:10px; flex-wrap: wrap; }
  button { font-family: inherit; font-size: 11px; padding: 4px 10px; border-radius: 4px; border: 1px solid var(--vscode-button-border, transparent); background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); cursor: pointer; }
  button.primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
  button:hover { filter: brightness(1.1); }
  .bar { height: 6px; border-radius: 3px; background: var(--vscode-progressBar-background); opacity: .35; overflow: hidden; margin: 4px 0 2px; }
  .bar .fill { height: 100%; background: var(--vscode-charts-green, #3fb950); opacity: 1; }
  .bar.thin { height: 4px; }
  .row { padding: 6px 0; border-bottom: 1px solid var(--vscode-editorWidget-border, rgba(128,128,128,.15)); cursor: default; }
  .row[data-route] { cursor: pointer; }
  .row[data-route]:hover .rname { text-decoration: underline; }
  .rowhead { display:flex; justify-content: space-between; gap: 8px; align-items: baseline; }
  .rname { font-weight: 500; }
  .rnum { color: var(--vscode-descriptionForeground); font-size: 11px; font-variant-numeric: tabular-nums; }
  .sub { color: var(--vscode-descriptionForeground); font-size: 10px; }
  .compact .rname { font-weight: 400; }
  .recent { display:flex; align-items:center; gap:8px; padding: 4px 0; cursor:pointer; }
  .recent:hover .rtitle { text-decoration: underline; }
  .recent .rtitle { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .recent .rmeta { color: var(--vscode-descriptionForeground); font-size: 10px; }
  .dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--vscode-disabledForeground); }
  .dot.ac { background: var(--vscode-testing-iconPassed, #3fb950); }
  .dot.local { background: var(--vscode-charts-blue, #3794ff); }
  .dot.attempted { background: var(--vscode-editorWarning-foreground, #d29922); }
  .empty { color: var(--vscode-descriptionForeground); font-size: 11px; }
  .note { color: var(--vscode-descriptionForeground); font-size: 10px; margin: -2px 0 6px; }
  .foot { margin-top: 18px; color: var(--vscode-descriptionForeground); font-size: 10px; line-height: 1.6; }
</style></head>
<body>
  <div class="hero">
    <div class="big">${t.ac}<small> / ${t.problems} 题已通过 · ${acRate}%</small></div>
    <div class="hint">本地有题解 ${t.localTotal || t.files} 题（路线内 ${t.files}）· 题库缓存 ${data.meta.cacheCount} 题（AC ${data.meta.acInCache}）</div>
    ${nextBox}
    <div class="actions">
      <button class="primary" data-act="next">${data.next ? '打开当前题' : '重新检查'}</button>
      <button data-act="preview">${data.next ? '查看当前题面' : '查看当前文件题面'}</button>
      ${data.next && data.next.redo ? '<button data-act="redoDone">完成重刷</button>' : ''}
      ${data.next ? '<button data-act="skip">跳过该题</button>' : ''}
      <button class="primary" data-act="syncAll">一键同步 GitHub</button>
      <button data-act="sync">同步刷题状态</button>
      <button data-act="commit">提交并推送</button>
      <button data-act="refresh">刷新</button>
    </div>
  </div>

  <h2>${esc(data.curriculum.name)}</h2>
  <div class="note">难度分 ≤ ${data.curriculum.maxScore}、排除选做；点上面的路线可定位到左侧树。</div>
  <div>${stageRows || '<div class="empty">暂无</div>'}</div>

  <h2>全部路线（${data.routes.length}）</h2>
  <div>${routeRows}</div>

  <h2>最近打开</h2>
  <div>${recent}</div>

  <div class="foot">
    路线数据 ${esc(data.meta.generatedAt)} 生成，共 ${data.meta.sourceItems} 条题目入口；难度分与选做标记来自灵神题单原文。${data.meta.hidePremium ? '会员题（缓存 locked）已从路线里隐藏。' : ''}<br />
    通过状态读取自 LeetCode 插件缓存：${esc(data.meta.cachePath)}${data.meta.stateFileRel ? `<br />跨设备状态文件：${esc(data.meta.stateFileRel)}（快照 AC ${data.meta.acSnapshotCount || 0} · 待重刷 ${data.meta.redoCount || 0} · 跳过 ${data.meta.skippedCount || 0}）` : ''}
  </div>

<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
    vscode.postMessage({ type: b.getAttribute('data-act') });
  }));
  document.querySelectorAll('[data-route]').forEach((el) => el.addEventListener('click', () => {
    vscode.postMessage({ type: 'focusRoute', id: el.getAttribute('data-route') });
  }));
  document.querySelectorAll('.recent[data-id]').forEach((el) => el.addEventListener('click', () => {
    vscode.postMessage({ type: 'open', id: Number(el.getAttribute('data-id')) });
  }));
  document.querySelectorAll('[data-next-id]').forEach((el) => el.addEventListener('click', () => {
    vscode.postMessage({ type: 'open', id: Number(el.getAttribute('data-next-id')) });
  }));
</script>
</body></html>`;
  }
}

function buildDashboardData(routes, stateMap, options) {
  const t = { problems: 0, ac: 0, local: 0, files: 0, localTotal: options.localTotal || 0, routes: Math.max(0, routes.length - 1) };
  const seen = new Set();
  for (const r of routes) {
    for (const ch of r.chapters) {
      for (const sec of ch.sections) {
        for (const it of sec.items) {
          const key = String(it.id);
          if (seen.has(key)) continue;
          seen.add(key);
        }
      }
    }
  }
  const curriculumRoute = routes.find((r) => r.id === 'curriculum');
  const summaries = routes
    .filter((r) => r.id !== 'curriculum')
    .map((r) => {
      const st = core.routeStats(r, stateMap);
      return { id: r.id, name: r.name, total: st.total, ac: st.ac, files: st.files, percent: st.percent };
    });

  // 全量去重后的总进度
  for (const id of seen) {
    const s = stateMap.get(id);
    const status = s ? s.status : 'todo';
    if (status === 'ac') t.ac++;
    if (s && s.file) t.files++;
  }
  t.problems = seen.size;

  const stages = curriculumRoute
    ? curriculumRoute.chapters.map((ch) => {
        const st = core.routeStats({ chapters: [ch] }, stateMap);
        return { name: ch.title, total: st.total, ac: st.ac, percent: st.percent };
      })
    : [];

  const recent = (options.recent || [])
    .map((id) => {
      const s = stateMap.get(String(id));
      if (!s) return null;
      return { id: s.id, title: s.title, status: s.status, level: core.levelCn(s.level), score: options.scoreOf ? options.scoreOf(s.id) : null };
    })
    .filter(Boolean)
    .slice(0, 6);

  const nextInfo = options.nextInfo || null;
  const next =
    nextInfo && nextInfo.item
      ? {
          id: nextInfo.item.id,
          title: nextInfo.item.title || (stateMap.get(String(nextInfo.item.id)) || {}).title || '',
          level: core.levelCn((stateMap.get(String(nextInfo.item.id)) || {}).level),
          score: options.scoreOf ? options.scoreOf(nextInfo.item.id) : null,
          index: nextInfo.index,
          total: nextInfo.total,
          ac: nextInfo.ac,
          sample: Boolean(nextInfo.item.sample),
          sampleReason: nextInfo.item.sampleReason || '',
          redo: Boolean((stateMap.get(String(nextInfo.item.id)) || {}).redo),
        }
      : null;

  return {
    totals: t,
    next,
    nextRoute: options.nextRouteName || '',
    routes: summaries,
    curriculum: { name: curriculumRoute ? curriculumRoute.name : '新手村', maxScore: curriculumRoute ? curriculumRoute.maxScore : 1400, stages },
    recent,
    meta: {
      generatedAt: options.generatedAt,
      sourceItems: options.sourceItems,
      cacheCount: options.cacheCount,
      acInCache: options.acInCache,
      cachePath: options.cachePath,
      stateFileRel: options.stateFileRel || '',
      stateFileExists: Boolean(options.stateFileExists),
      acSnapshotCount: options.acSnapshotCount || 0,
      redoCount: options.redoCount || 0,
      skippedCount: options.skippedCount || 0,
      hidePremium: options.hidePremium !== false,
    },
  };
}

module.exports = { Dashboard, buildDashboardData };
