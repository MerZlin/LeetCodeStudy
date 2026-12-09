'use strict';
const fs = require('fs');
const path = require('path');
const vscode = require('vscode');

const cfg = require('./src/config');
const core = require('./src/core');
const data = require('./src/data');
const problems = require('./src/problems');
const leetcode = require('./src/leetcode');
const { RouteTree } = require('./src/tree');
const { Dashboard, buildDashboardData } = require('./src/dashboard');
const { StatusBar } = require('./src/statusbar');
const lang = require('./src/lang');
const ld = require('./src/langdata');
const stagefolders = require('./src/stagefolders');
const relocate = require('./src/relocate');
const commit = require('./src/commit');
const statefile = require('./src/statefile');
const { StatementPanel } = require('./src/statement');

const RECENT_KEY = 'lcRoute.recent';
const ROUTE_KEY = 'lcRoute.lastRoute';
const SKIP_KEY = 'lcRoute.skipped';

let ctx;
let index = { stateMap: new Map(), cacheCount: 0, acCount: 0, cachePath: '' };
let routes = [];
let scoreById = new Map();
let treeProvider;
let treeView;
let dashboardProvider;
let statusBar;
let statementPanel;
let refreshTimer = null;
let cacheWatcher = null;
let stateWatcher = null;
let stageMap = new Map();
let nextInfo = null;

function legacyRedoIds() {
  const v = cfg.config().get('redoIds');
  return Array.isArray(v) ? v.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [];
}

function legacySkippedIds() {
  const v = ctx && ctx.globalState.get(SKIP_KEY);
  return Array.isArray(v) ? v.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [];
}

function legacyRecentIds() {
  const v = ctx && ctx.globalState.get(RECENT_KEY);
  return Array.isArray(v) ? v.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [];
}

function readSharedState() {
  const sfPath = cfg.stateFilePath();
  if (sfPath) {
    const sf = statefile.readStateFile(sfPath);
    if (sf) return sf;
  }
  let base = statefile.normalizeState({
    redoIds: legacyRedoIds(),
    skippedIds: legacySkippedIds(),
    recentIds: legacyRecentIds(),
  });
  if (cfg.saveAcSnapshot() && Array.isArray(index.cache) && index.cache.length) {
    base = statefile.mergeCacheIntoState(base, index.cache);
  }
  return base;
}

async function persistSharedState(mutator) {
  const cur = readSharedState();
  let next = statefile.normalizeState(mutator(cur) || cur);
  if (cfg.saveAcSnapshot() && Array.isArray(index.cache) && index.cache.length) {
    next = statefile.mergeCacheIntoState(next, index.cache);
  }
  const sfPath = cfg.stateFilePath();
  if (sfPath) {
    statefile.writeStateFile(sfPath, next);
    if (ctx && ctx.globalState) {
      await ctx.globalState.update(SKIP_KEY, next.skippedIds);
      await ctx.globalState.update(RECENT_KEY, next.recentIds);
    }
    return next;
  }
  if (ctx && ctx.globalState) {
    await ctx.globalState.update(SKIP_KEY, next.skippedIds);
    await ctx.globalState.update(RECENT_KEY, next.recentIds);
  }
  await cfg.config().update('redoIds', next.redoIds, vscode.ConfigurationTarget.Workspace);
  return next;
}

function skippedIds() {
  return readSharedState().skippedIds;
}

async function setSkipped(ids) {
  const uniq = statefile.normalizeIds(ids);
  const next = await persistSharedState((s) => ({ ...s, skippedIds: uniq }));
  return next.skippedIds;
}

function redoIds() {
  return readSharedState().redoIds;
}

async function setRedoIds(ids) {
  const uniq = statefile.normalizeIds(ids);
  const next = await persistSharedState((s) => ({ ...s, redoIds: uniq }));
  return next.redoIds;
}

function snapshot() {
  return {
    routes,
    stateMap: index.stateMap,
    skipped: new Set(skippedIds().map(String)),
    hideSolved: !!cfg.config().get('hideSolved'),
    showOptional: cfg.config().get('showOptional') !== false,
  };
}

function totalsOf(routesArr, stateMap) {
  const seen = new Set();
  for (const r of routesArr) {
    for (const ch of r.chapters) for (const sec of ch.sections) for (const it of sec.items) seen.add(String(it.id));
  }
  let ac = 0;
  let local = 0;
  for (const id of seen) {
    const s = stateMap.get(id);
    if (!s) continue;
    if (s.status === 'ac') ac++;
    else if (s.status === 'local') local++;
  }
  return { problems: seen.size, ac, local };
}

function recentIds() {
  return readSharedState().recentIds;
}

async function rememberRecent(id) {
  const list = recentIds().filter((x) => String(x) !== String(id));
  list.unshift(Number(id));
  await persistSharedState((s) => ({ ...s, recentIds: list.slice(0, statefile.MAX_RECENT) }));
}

function scheduleRefresh(delay = 800) {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    refresh().catch(() => undefined);
  }, delay);
}

async function refresh() {
  index = await problems.buildIndex();
  // 若状态文件已存在且本地 LeetCode 缓存出现了新的 AC/notac，静默并入快照（无变化不写盘）
  const sfPath = cfg.stateFilePath();
  if (sfPath && index.stateFileExists && cfg.saveAcSnapshot() && Array.isArray(index.cache) && index.cache.length) {
    const curSf = statefile.readStateFile(sfPath);
    if (curSf) {
      const merged = statefile.mergeCacheIntoState(curSf, index.cache);
      if (!statefile.sameStateData(curSf, merged)) {
        statefile.writeStateFile(sfPath, merged);
        index.acSnapshotCount = merged.acIds.length;
      }
    }
  }
  const hidePremium = cfg.config().get('hidePremium') !== false;
  const prioritizeSamples = cfg.config().get('prioritizeSamples') !== false;
  routes = data.allRoutes(index.stateMap, cfg.config().get('curriculumMaxScore'), { hidePremium, prioritizeSamples });
  scoreById = new Map();
  for (const r of routes) {
    for (const ch of r.chapters) for (const sec of ch.sections) for (const it of sec.items) {
      if (!scoreById.has(String(it.id))) scoreById.set(String(it.id), it.score);
    }
  }

  const shared = readSharedState();
  const totals = totalsOf(routes, index.stateMap);
  const route = currentRoute();
  nextInfo = route ? core.nextProblemInfo(route, index.stateMap, { skipIds: shared.skippedIds }) : null;
  if (treeProvider) treeProvider.refresh();
  if (statusBar) {
    statusBar.update(totals);
    statusBar.updateCurrent(
      nextInfo && nextInfo.item ? { ...nextInfo, state: index.stateMap.get(String(nextInfo.item.id)) } : null,
      route ? route.name : ''
    );
  }
  if (dashboardProvider) {
    const meta = data.meta();
    dashboardProvider.update(
      buildDashboardData(routes, index.stateMap, {
        recent: shared.recentIds,
        scoreOf: (id) => scoreById.get(String(id)) ?? null,
        generatedAt: meta.generatedAt,
        sourceItems: meta.stats ? meta.stats.totalItems : 0,
        cacheCount: index.cacheCount,
        acInCache: index.acCount,
        cachePath: index.cachePath,
        stateFileRel: cfg.stateFileRel(),
        stateFileExists: index.stateFileExists,
        acSnapshotCount: shared.acIds.length,
        redoCount: shared.redoIds.length,
        skippedCount: shared.skippedIds.length,
        localTotal: index.localCount,
        nextInfo,
        nextRouteName: route ? route.name : '',
        hidePremium,
      })
    );
  }
}

// 「继续下一题」看的路线：设置里指定的那条，默认新手村
function currentRoute() {
  const routeId = String(cfg.config().get('nextProblemRoute') || 'curriculum');
  return routes.find((r) => r.id === routeId) || routes[0] || null;
}

// 直接在「阶段/小节」目录里生成模板，避免先落到仓库根再搬
async function generateIntoFolder(item, title) {
  const dir = stagefolders.folderPath(cfg.repoRoot(), item.id, stageMap);
  const langId = lang.currentDefault() || 'cpp';
  return vscode.window.withProgress(
    { location: vscode.ProgressLocation.Window, title: `生成 ${item.id}. ${title} 模板…` },
    () => lang.generateFile({ id: item.id, title, lang: langId, nearDir: dir })
  );
}

function shouldPreviewOnOpen() {
  return cfg.config().get('previewOnOpen') !== false;
}

async function openProblemById(id) {
  const found = core.findItem(routes, id);
  if (!found) {
    const raw = index.stateMap.get(String(Number(id)));
    if (raw && raw.locked) {
      vscode.window.showWarningMessage(`${id}. ${raw.title || ''} 是会员题，已从灵神路线里隐藏（可在设置 lcRoute.hidePremium 关掉隐藏）。`);
    } else {
      vscode.window.showWarningMessage(`路线里没有题号 ${id}`);
    }
    return;
  }
  const key = String(id);
  const state = index.stateMap.get(key);
  const title = found.item.title || (state && state.title) || key;
  await ctx.globalState.update(ROUTE_KEY, found.route.id);
  await rememberRecent(id);

  const sampleOpts = {
    score: found.item.score,
    sample: Boolean(found.item.sample),
    sampleReason: found.item.sampleReason || '',
  };

  if (!cfg.config().get('preferLocalFile')) {
    const how = await leetcode.openProblem(found.item, state);
    if (how === 'local' && shouldPreviewOnOpen()) {
      await statementPanel.show(found.item, state, sampleOpts);
    }
    if (how !== 'local') scheduleRefresh(1200);
    return;
  }

  const local = state && state.file && fs.existsSync(state.file) ? state.file : '';
  if (local) {
    await leetcode.openLocalFile(local, undefined, { viewColumn: vscode.ViewColumn.One });
    if (shouldPreviewOnOpen()) await statementPanel.show(found.item, state, sampleOpts);
    return;
  }

  const res = await generateIntoFolder(found.item, title);
  if (res.ok) {
    await leetcode.openLocalFile(res.path, 0, { viewColumn: vscode.ViewColumn.One });
    if (shouldPreviewOnOpen()) await statementPanel.show(found.item, state, sampleOpts);
    scheduleRefresh(800);
    return;
  }
  if (res.premium) {
    vscode.window.showWarningMessage(`${id}. ${title} 是会员题，官方 CLI 拿不到题目内容（已从路线隐藏）。`);
    return;
  }
  const how = await leetcode.openProblem(found.item, state);
  if (how === 'local' && shouldPreviewOnOpen()) {
    await statementPanel.show(found.item, state, sampleOpts);
  }
  if (how !== 'local') scheduleRefresh(1200);
}

function activeFileInfo() {
  const ed = vscode.window.activeTextEditor;
  if (!ed) return null;
  const file = ed.document.uri.fsPath;
  const id = ld.idFromPath(file, ed.document.getText());
  if (!id) return null;
  const st = index.stateMap.get(String(id));
  const title = (st && st.title) || path.basename(file).split('.').slice(1, -1).join('.');
  return { id: String(id), title, file, dir: path.dirname(file) };
}

// 查看题面：优先用传进来的题目，没传就用当前打开的文件兜底
// （右侧题面面板被关掉后，编辑器标题栏的按钮走的就是这条路）
async function viewStatement(arg) {
  const picked = currentItemFromArg(arg);
  const info = picked || activeFileInfo();
  if (!info) {
    vscode.window.showWarningMessage('请先打开一道题的代码文件，或在「灵神路线」树里右键题目。');
    return;
  }
  const id = String(info.id);
  const st = index.stateMap.get(id) || {};
  const found = core.findItem(routes, id);
  const item = {
    id,
    title: info.title || st.title || id,
    slug: st.slug || info.slug || '',
  };
  await statementPanel.show(item, st, {
    score: scoreById.get(id) ?? null,
    sample: Boolean(found && found.item.sample),
    sampleReason: (found && found.item.sampleReason) || '',
  });
  await rememberRecent(id);
}

async function switchLanguage() {
  const pick = await lang.pickLanguage(null, new Map(), '设为 LeetCode 默认语言（只影响新拉取的题目）');
  if (!pick) return;
  await lang.setDefault(pick.lang);
  statusBar.updateLanguage(pick.lang);
  vscode.window.showInformationMessage(`默认语言已切换为 ${pick.label}；已有文件仍按扩展名测试/提交。`);
}

async function toggleLanguage() {
  const cur = lang.currentDefault() || 'cpp';
  const prev = ctx.globalState.get('lcRoute.lastLanguage');
  const target = prev && prev !== cur ? prev : cur === 'cpp' ? 'python3' : 'cpp';
  await lang.setDefault(target);
  await ctx.globalState.update('lcRoute.lastLanguage', cur);
  statusBar.updateLanguage(target);
  vscode.window.showInformationMessage(`默认语言：${ld.labelOf(cur)} → ${ld.labelOf(target)}`);
}

async function openInLanguage(arg) {
  const fromTree = currentItemFromArg(arg);
  let id;
  let title;
  let nearDir = '';
  if (fromTree) {
    id = String(fromTree.id);
    const st = index.stateMap.get(id);
    title = fromTree.title || (st && st.title) || id;
    await ctx.globalState.update(ROUTE_KEY, ctx.globalState.get(ROUTE_KEY) || '');
  } else {
    const info = activeFileInfo();
    if (!info) {
      vscode.window.showWarningMessage('请先打开一道题的代码文件，或在「灵神路线」树里右键题目。');
      return;
    }
    ({ id, title, dir: nearDir } = info);
  }

  const { map } = await lang.listFiles(id);
  const pick = await lang.pickLanguage(id, map, `「${id}. ${title}」用哪种语言打开`);
  if (!pick) return;

  const existing = map.get(pick.ext) || [];
  const near = ld.pickSibling(existing, id, pick.ext, nearDir);
  if (near) {
    await leetcode.openLocalFile(near);
    await ctx.globalState.update('lcRoute.lastLanguage', pick.lang);
    return;
  }

  if (!nearDir) {
    const any = [...map.values()].flat()[0];
    nearDir = any ? path.dirname(any) : stagefolders.folderPath(cfg.repoRoot(), id, stageMap);
  }
  const res = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: `生成 ${pick.label} 模板…` },
    () => lang.generateFile({ id, title, lang: pick.lang, nearDir })
  );
  if (!res.ok) {
    const act = await vscode.window.showWarningMessage(`生成 ${pick.label} 模板失败：${res.reason}`, '设为默认语言');
    if (act) {
      await lang.setDefault(pick.lang);
      statusBar.updateLanguage(pick.lang);
    }
    return;
  }
  await leetcode.openLocalFile(res.path, 0);
  await ctx.globalState.update('lcRoute.lastLanguage', pick.lang);
  scheduleRefresh(600);
}

// 严格按题单顺序：没通过就停在这道题，跳过的才越过
async function nextProblem() {
  const route = currentRoute();
  if (!route) return;
  const info = core.nextProblemInfo(route, index.stateMap, { skipIds: skippedIds() });
  if (!info.item) {
    const skippedInRoute = core
      .flattenRoute(route)
      .some(({ item }) => skippedIds().map(String).includes(String(item.id)));
    vscode.window.showInformationMessage(
      skippedInRoute
        ? `「${route.name}」剩下的题都跳过了。可以在树的右键菜单里「取消跳过」，或执行「清空跳过记录」。`
        : `「${route.name}」已经全部通过，换条路线吧。`
    );
    return;
  }
  await ctx.globalState.update(ROUTE_KEY, route.id);
  await openProblemById(info.item.id);
}

function itemFromArg(arg) {
  const item = currentItemFromArg(arg);
  if (item) return item;
  if (arg && arg.id != null) return { id: arg.id, title: arg.title || '' };
  return null;
}

// 跳过：总览里调用时 advance=true，跳完直接打开下一道
async function skipProblem(arg, opts = {}) {
  const item = itemFromArg(arg) || (nextInfo && nextInfo.item) || null;
  if (!item) {
    vscode.window.showInformationMessage('当前路线没有可跳过的题了。');
    return;
  }
  const id = Number(item.id);
  await setSkipped([...skippedIds(), id]);
  const state = index.stateMap.get(String(id));
  const title = item.title || (state && state.title) || String(id);
  if (!opts.silent) vscode.window.showInformationMessage(`已跳过 ${id}. ${title}`);
  await refresh();
  if (opts.advance) await nextProblem();
}

async function unskipProblem(arg) {
  const item = itemFromArg(arg);
  if (!item) {
    vscode.window.showInformationMessage('请在树里右键一道「已跳过」的题。');
    return;
  }
  const id = Number(item.id);
  const rest = skippedIds().filter((x) => x !== id);
  await setSkipped(rest);
  await refresh();
  vscode.window.showInformationMessage(`已取消跳过 ${id}`);
}

async function clearSkips() {
  const n = skippedIds().length;
  await setSkipped([]);
  await refresh();
  vscode.window.showInformationMessage(n ? `已清空 ${n} 条跳过记录` : '没有跳过记录');
}

async function markRedoDone(arg, opts = {}) {
  const item = itemFromArg(arg) || activeFileInfo() || (nextInfo && nextInfo.item) || null;
  if (!item) {
    vscode.window.showInformationMessage('没有可标记重刷完成的题目。');
    return;
  }
  const id = Number(item.id);
  const rest = redoIds().filter((x) => x !== id);
  await setRedoIds(rest);
  const st = index.stateMap.get(String(id));
  const title = item.title || (st && st.title) || String(id);
  await refresh();
  if (!opts.silent) vscode.window.showInformationMessage(`已完成重刷 ${id}. ${title}，已恢复通过状态`);
  if (opts.advance) await nextProblem();
}

async function markRedo(arg) {
  const item = itemFromArg(arg) || activeFileInfo();
  if (!item) {
    vscode.window.showInformationMessage('请先打开一道题的代码文件，或在「灵神路线」树里右键题目。');
    return;
  }
  const id = Number(item.id);
  await setRedoIds([...redoIds(), id]);
  const st = index.stateMap.get(String(id));
  const title = item.title || (st && st.title) || String(id);
  await refresh();
  vscode.window.showInformationMessage(`已将 ${id}. ${title} 设为「待重刷」`);
}

async function resetFromHere(arg) {
  const item = itemFromArg(arg) || activeFileInfo();
  if (!item) {
    vscode.window.showInformationMessage('请在「灵神路线」树里右键选择作为起点的题目。');
    return;
  }
  const route =
    (arg && arg.kind === 'problem' && arg.route) ||
    (core.findItem(routes, item.id) || {}).route ||
    currentRoute();
  if (!route) return;

  const flat = core.flattenRoute(route);
  const startIdx = flat.findIndex((x) => Number(x.item.id) === Number(item.id));
  if (startIdx < 0) {
    vscode.window.showWarningMessage(`当前路线「${route.name}」里找不到题号 ${item.id}`);
    return;
  }
  const targets = [];
  for (let i = startIdx; i < flat.length; i++) {
    const it = flat[i].item;
    const st = index.stateMap.get(String(it.id));
    if (st && (st.status === 'ac' || st.state === 'ac')) targets.push(Number(it.id));
  }
  if (!targets.length) {
    vscode.window.showInformationMessage('从该题起后面没有已通过的题目需要重置。');
    return;
  }
  const pick = await vscode.window.showWarningMessage(
    `确定将「${route.name}」中从 ${item.id} 起的 ${targets.length} 道已通过题目设为「待重刷」吗？（不会删除 LeetCode 账号记录）`,
    { modal: true },
    '确认重置'
  );
  if (!pick) return;

  await setRedoIds([...redoIds(), ...targets]);
  await refresh();
  vscode.window.showInformationMessage(`已将从 ${item.id} 起的 ${targets.length} 题设为「待重刷」`);
}

async function flushStateFileWithCache() {
  const sfPath = cfg.stateFilePath();
  if (!sfPath) return;
  let next = readSharedState();
  if (cfg.saveAcSnapshot()) {
    const curCache = problems.readCache(cfg.statusCachePath());
    if (curCache.length) next = statefile.mergeCacheIntoState(next, curCache);
  }
  statefile.writeStateFile(sfPath, next);
}

async function syncStatus() {
  await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: '同步 LeetCode 刷题状态…' },
    async () => {
      const res = await leetcode.syncStatus();
      await flushStateFileWithCache();
      await refresh();
      if (res.after >= 0 && res.after !== res.before) {
        vscode.window.showInformationMessage(`状态已同步：AC ${res.before} -> ${res.after}（来源：${res.via}）`);
      } else if (res.ok) {
        vscode.window.showInformationMessage(`状态已刷新，AC ${res.after} 题（来源：${res.via}）`);
      } else {
        vscode.window.showWarningMessage(
          `没有取到新的通过状态。可在 LeetCode 侧边栏点一下刷新，或确认插件已登录。${res.message ? ' ' + res.message : ''}`
        );
      }
    }
  );
}

async function syncAll() {
  await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: '一键同步：刷题状态 + GitHub…' },
    async (progress) => {
      let lcNote = '';
      try {
        if (progress && progress.report) progress.report({ message: '同步 LeetCode 缓存…' });
        const lcRes = await leetcode.syncStatus();
        if (lcRes.after >= 0 && lcRes.after !== lcRes.before) {
          lcNote = `；LeetCode AC ${lcRes.before}→${lcRes.after}`;
        }
      } catch {
        /* 离线或未装官方插件时跳过，继续 GitHub 同步 */
      }

      await flushStateFileWithCache();

      if (progress && progress.report) progress.report({ message: '同步 GitHub 仓库…' });
      const res = await commit.syncWithGitHub({
        repoRoot: cfg.repoRoot(),
        stateFile: cfg.stateFileRel(),
        includeNotes: cfg.syncIncludeNotes(),
      });

      await refresh();

      if (!res.ok) {
        const act = await vscode.window.showErrorMessage(
          `同步失败（${res.stage}）：${res.message}`,
          '打开源代码管理'
        );
        if (act) await vscode.commands.executeCommand('workbench.view.scm');
        return;
      }
      vscode.window.showInformationMessage(`${res.message}${lcNote}`);
    }
  );
}

async function pullFromGitHub() {
  const res = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: '从 GitHub 拉取刷题状态…' },
    () =>
      commit.pullOnly({
        repoRoot: cfg.repoRoot(),
        stateFile: cfg.stateFileRel(),
      })
  );
  await refresh();
  if (!res.ok) {
    const act = await vscode.window.showErrorMessage(
      `拉取失败（${res.stage}）：${res.message}`,
      '打开源代码管理'
    );
    if (act) await vscode.commands.executeCommand('workbench.view.scm');
    return;
  }
  vscode.window.showInformationMessage(res.message);
}

async function commitAndPush() {
  await flushStateFileWithCache();
  const res = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: '更新状态与 README → 提交 → 推送…' },
    () =>
      commit.commitAndPush({
        repoRoot: cfg.repoRoot(),
        stateFile: cfg.stateFileRel(),
        includeNotes: cfg.syncIncludeNotes(),
      })
  );
  if (res.skipped) {
    vscode.window.showInformationMessage(res.message);
    return;
  }
  if (!res.ok) {
    const act = await vscode.window.showErrorMessage(
      `提交失败（${res.stage}）：${res.message}`,
      '打开源代码管理'
    );
    if (act) await vscode.commands.executeCommand('workbench.view.scm');
    return;
  }
  // 若用户关闭了状态文件（退回旧设置模式），才在提交后清理配置里的 redoIds
  if (!cfg.stateFilePath() && res.paths && res.paths.length) {
    const committedIds = new Set(
      res.paths
        .filter((p) => String(p || '').replace(/\\/g, '/').startsWith(stagefolders.DONE_ROOT + '/'))
        .filter((p) => fs.existsSync(path.join(cfg.repoRoot(), p)))
        .map((p) => Number(ld.idFromPath(p, '')))
        .filter((n) => Number.isFinite(n) && n > 0)
    );
    if (committedIds.size) {
      const curRedo = redoIds();
      const nextRedo = curRedo.filter((id) => !committedIds.has(id));
      if (nextRedo.length !== curRedo.length) await setRedoIds(nextRedo);
    }
  }
  const head = res.commit ? `${res.commit} · ` : '';
  vscode.window.showInformationMessage(`已提交并推送：${head}${res.message}`);
  await refresh();
}

function relocateCtx() {
  return { repoRoot: cfg.repoRoot(), stageMap };
}

async function relocateUris(uris) {
  let moved = 0;
  for (const uri of uris || []) {
    try {
      const r = await relocate.relocateWhenReady(uri, relocateCtx());
      if (r && r.moved) moved++;
    } catch {
      /* 单个文件失败不影响其他文件 */
    }
  }
  if (moved) scheduleRefresh(300);
  return moved;
}

async function pickRoute() {
  const items = routes.map((r) => {
    const st = core.routeStats(r, index.stateMap);
    return { label: r.name, description: `${st.ac}/${st.total} · ${st.percent}%`, route: r };
  });
  const pick = await vscode.window.showQuickPick(items, { placeHolder: '选择要浏览的路线', matchOnDescription: true });
  if (!pick) return;
  await ctx.globalState.update(ROUTE_KEY, pick.route.id);
  await vscode.commands.executeCommand('lcRoute.routes.focus');
  try {
    await treeView.reveal(treeProvider.nodeForRoute(pick.route), { select: true, expand: true, focus: true });
  } catch {
    /* ignore */
  }
}

async function searchProblem() {
  const seen = new Set();
  const picks = [];
  for (const r of routes) {
    for (const ch of r.chapters) {
      for (const sec of ch.sections) {
        for (const it of sec.items) {
          const key = String(it.id);
          if (seen.has(key)) continue;
          seen.add(key);
          const st = index.stateMap.get(key);
          const status = st ? st.status : 'todo';
          const mark = status === 'ac' ? '$(pass-filled)' : status === 'local' ? '$(file-code)' : '$(circle-outline)';
          picks.push({
            label: `${mark} ${it.id}. ${it.title}`,
            description: `${r.name} · ${ch.title}`,
            detail: `${st && st.level ? core.levelCn(st.level) : ''}${it.score != null ? ' · 难度分 ' + it.score : ''}`,
            id: it.id,
          });
        }
      }
    }
  }
  const pick = await vscode.window.showQuickPick(picks, { placeHolder: '搜索题号或题名', matchOnDescription: true, matchOnDetail: true });
  if (pick) await openProblemById(pick.id);
}

function currentItemFromArg(arg) {
  if (!arg) return null;
  if (arg.id != null) return arg;
  if (arg.kind === 'problem') return arg.item;
  return null;
}

async function focusRoute(routeId) {
  const route = routes.find((r) => r.id === routeId);
  if (!route) return;
  await ctx.globalState.update(ROUTE_KEY, routeId);
  await vscode.commands.executeCommand('lcRoute.routes.focus');
  try {
    await treeView.reveal(treeProvider.nodeForRoute(route), { select: true, expand: true, focus: true });
  } catch {
    /* ignore */
  }
}

function activate(context) {
  ctx = context;
  stageMap = stagefolders.buildStageMap(data.loadRoutes());

  treeProvider = new RouteTree({ snapshot });
  treeView = vscode.window.createTreeView('lcRoute.routes', {
    treeDataProvider: treeProvider,
    showCollapseAll: true,
  });

  dashboardProvider = new Dashboard({
    onOpenProblem: (id) => openProblemById(id),
    onAction: async (type, msg) => {
      if (type === 'refresh') await refresh();
      else if (type === 'sync') await syncStatus();
      else if (type === 'syncAll') await syncAll();
      else if (type === 'pull') await pullFromGitHub();
      else if (type === 'next') await nextProblem();
      else if (type === 'skip') await skipProblem(null, { advance: true });
      else if (type === 'redoDone') await markRedoDone(null, { advance: true });
      else if (type === 'preview') await viewStatement(nextInfo && nextInfo.item ? nextInfo.item : null);
      else if (type === 'commit') await commitAndPush();
      else if (type === 'focusRoute') await focusRoute(msg.id);
    },
  });

  statusBar = new StatusBar();
  statusBar.updateLanguage(lang.currentDefault());

  statementPanel = new StatementPanel({
    onOpenNote: (st) => leetcode.openNote(st),
    onOpenOfficial: (item, st) => leetcode.previewProblem(item, st),
  });

  context.subscriptions.push(
    treeView,
    statusBar,
    statementPanel,
    vscode.window.registerWebviewViewProvider('lcRoute.dashboard', dashboardProvider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
    vscode.commands.registerCommand('lcRoute.refresh', async () => {
      await refresh();
      vscode.window.showInformationMessage('已刷新：题目、本地题解与笔记索引');
    }),
    vscode.commands.registerCommand('lcRoute.syncStatus', syncStatus),
    vscode.commands.registerCommand('lcRoute.syncAll', syncAll),
    vscode.commands.registerCommand('lcRoute.pullFromGitHub', pullFromGitHub),
    vscode.commands.registerCommand('lcRoute.commitAndPush', commitAndPush),
    vscode.commands.registerCommand('lcRoute.toggleHideDone', async () => {
      const cur = !!cfg.config().get('hideSolved');
      await cfg.config().update('hideSolved', !cur, vscode.ConfigurationTarget.Workspace);
      treeProvider.refresh();
      vscode.window.showInformationMessage(cur ? '已显示已完成的题目' : '已隐藏已通过的题目');
    }),
    vscode.commands.registerCommand('lcRoute.pickRoute', pickRoute),
    vscode.commands.registerCommand('lcRoute.nextProblem', nextProblem),
    vscode.commands.registerCommand('lcRoute.skipProblem', (arg) => skipProblem(arg, { advance: false })),
    vscode.commands.registerCommand('lcRoute.unskipProblem', unskipProblem),
    vscode.commands.registerCommand('lcRoute.clearSkips', clearSkips),
    vscode.commands.registerCommand('lcRoute.markRedoDone', (arg) => markRedoDone(arg, { advance: false })),
    vscode.commands.registerCommand('lcRoute.markRedo', markRedo),
    vscode.commands.registerCommand('lcRoute.resetFromHere', resetFromHere),
    vscode.commands.registerCommand('lcRoute.searchProblem', searchProblem),
    vscode.commands.registerCommand('lcRoute.switchLanguage', switchLanguage),
    vscode.commands.registerCommand('lcRoute.toggleLanguage', toggleLanguage),
    vscode.commands.registerCommand('lcRoute.openInLanguage', openInLanguage),
    vscode.commands.registerCommand('lcRoute.showDashboard', () => vscode.commands.executeCommand('lcRoute.dashboard.focus')),
    vscode.commands.registerCommand('lcRoute.openProblem', async (arg) => {
      const item = currentItemFromArg(arg);
      if (item) await openProblemById(item.id);
    }),
    vscode.commands.registerCommand('lcRoute.previewProblem', viewStatement),
    vscode.commands.registerCommand('lcRoute.openInLeetCode', async (arg) => {
      const item = currentItemFromArg(arg);
      if (!item) return;
      const st = index.stateMap.get(String(item.id));
      await leetcode.forceInLeetCode(item, st);
      await rememberRecent(item.id);
      scheduleRefresh(1500);
    }),
    vscode.commands.registerCommand('lcRoute.openLocal', async (arg) => {
      const item = currentItemFromArg(arg) || (arg && arg.kind === 'problem' ? arg.item : null);
      const id = item ? item.id : arg && arg.id;
      const st = id != null ? index.stateMap.get(String(id)) : null;
      if (!st || !st.file) {
        vscode.window.showInformationMessage('这道题在仓库里还没有题解文件。');
        return;
      }
      await leetcode.openLocalFile(st.file);
    }),
    vscode.commands.registerCommand('lcRoute.openNote', async (arg) => {
      const item = currentItemFromArg(arg);
      const id = item ? item.id : arg && arg.id;
      const st = id != null ? index.stateMap.get(String(id)) : null;
      if (!st || !st.note) {
        vscode.window.showInformationMessage('经验笔记里还没有这道题的卡片。');
        return;
      }
      await leetcode.openNote(st);
    }),
    vscode.commands.registerCommand('lcRoute.copyLink', async (arg) => {
      const item = currentItemFromArg(arg);
      if (!item) return;
      const st = index.stateMap.get(String(item.id));
      const slug = item.slug || (st && st.slug);
      if (!slug) return;
      await vscode.env.clipboard.writeText(leetcode.problemUrl({ slug }));
      vscode.window.showInformationMessage('题目链接已复制');
    })
  );

  // 文件变化 -> 防抖刷新
  const debounced = () => scheduleRefresh(900);
  context.subscriptions.push(
    vscode.workspace.onDidCreateFiles((e) => {
      debounced();
      relocateUris(e.files).catch(() => undefined);
    }),
    vscode.workspace.onDidDeleteFiles(debounced),
    vscode.workspace.onDidRenameFiles(debounced),
    vscode.workspace.onDidSaveTextDocument((doc) => {
      const p = doc.uri.fsPath;
      const sfPath = cfg.stateFilePath();
      if (/\.(cpp|cc|cxx|md)$/i.test(p) || (sfPath && path.resolve(p) === path.resolve(sfPath))) debounced();
      // 手工在仓库根/阶段目录里新建并保存的题解，也顺带归位
      const rel = path.relative(cfg.repoRoot(), p).replace(/\\/g, '/');
      if (stagefolders.isShallowDonePath(rel) || !rel.includes('/')) {
        relocateUris([doc.uri]).catch(() => undefined);
      }
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('lcRoute')) scheduleRefresh(200);
      if (e.affectsConfiguration('leetcode.defaultLanguage')) statusBar.updateLanguage(lang.currentDefault());
    })
  );

  // 观察 LeetCode 缓存的 mtime，状态变了就自动刷新
  const cachePath = cfg.statusCachePath();
  try {
    cacheWatcher = { path: cachePath, mtime: fs.statSync(cachePath).mtimeMs };
    fs.watchFile(cachePath, { interval: 5000 }, (cur) => {
      if (!cacheWatcher) return;
      if (cur.mtimeMs && cur.mtimeMs !== cacheWatcher.mtime) {
        cacheWatcher.mtime = cur.mtimeMs;
        scheduleRefresh(500);
      }
    });
    context.subscriptions.push({ dispose: () => fs.unwatchFile(cachePath) });
  } catch {
    /* 缓存还不存在也没关系 */
  }

  // 观察共享状态文件 .lc-route-state.json（终端手动 git pull 后自动刷新视图）
  const watchStatePath = cfg.stateFilePath();
  if (watchStatePath) {
    let initMtime = 0;
    try {
      initMtime = fs.statSync(watchStatePath).mtimeMs;
    } catch {
      initMtime = 0;
    }
    stateWatcher = { path: watchStatePath, mtime: initMtime };
    fs.watchFile(watchStatePath, { interval: 4000 }, (cur) => {
      if (!stateWatcher) return;
      if (cur.mtimeMs !== stateWatcher.mtime) {
        stateWatcher.mtime = cur.mtimeMs;
        scheduleRefresh(400);
      }
    });
    context.subscriptions.push({ dispose: () => fs.unwatchFile(watchStatePath) });
  }

  // 确保官方 LeetCode 扩展激活，编辑器才能显示 Submit | Test CodeLens
  leetcode.ensureOfficialActivated().catch(() => undefined);

  return refresh()
    .then(() => relocate.scanStrays(relocateCtx()))
    .then((rs) => {
      if (Array.isArray(rs) && rs.some((r) => r && r.moved)) scheduleRefresh(300);
    })
    .catch((e) => vscode.window.showErrorMessage('灵神路线初始化失败：' + (e && e.message)));
}

function deactivate() {
  if (refreshTimer) clearTimeout(refreshTimer);
  if (statementPanel) statementPanel.dispose();
  if (cacheWatcher) {
    try {
      fs.unwatchFile(cacheWatcher.path);
    } catch {
      /* ignore */
    }
    cacheWatcher = null;
  }
  if (stateWatcher) {
    try {
      fs.unwatchFile(stateWatcher.path);
    } catch {
      /* ignore */
    }
    stateWatcher = null;
  }
}

module.exports = { activate, deactivate };
