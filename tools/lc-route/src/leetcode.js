'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vscode = require('vscode');
const cfg = require('./config');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OFFICIAL_EXT_ID = 'LeetCode.vscode-leetcode';
let officialActivationPromise = null;

function ensureOfficialActivated() {
  if (!vscode.extensions || typeof vscode.extensions.getExtension !== 'function') {
    return Promise.resolve(false);
  }
  const ext = vscode.extensions.getExtension(OFFICIAL_EXT_ID);
  if (!ext) return Promise.resolve(false);
  if (ext.isActive) return Promise.resolve(true);
  if (!officialActivationPromise) {
    officialActivationPromise = Promise.resolve(ext.activate())
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        officialActivationPromise = null;
      });
  }
  return officialActivationPromise;
}

function problemUrl(item) {
  return `https://leetcode.cn/problems/${item.slug}/`;
}

// 官方插件 showProblem 只用 node.id（CLI show <id>）和 node.name（${kebab-case-name}）；
// 但题面 Webview 会对 node.tags / node.companies 直接 .map()，
// 少一个就抛 "Cannot read properties of undefined (reading 'map')"（0.18.4 实测）。
function duckNode(item, state) {
  const percent = state && typeof state.percent === 'number' ? state.percent : null;
  return {
    id: String(item.id),
    name: item.title || (state && state.title) || String(item.id),
    slug: item.slug || (state && state.slug) || '',
    difficulty: (state && state.level) || 'Medium',
    passRate: percent == null ? '' : `${percent.toFixed(2)}%`,
    tags: [],
    companies: [],
    locked: false,
    starred: false,
    state: null,
    isFavorite: false,
    isProblem: true,
  };
}

// 只看题面（走官方 Webview）
async function previewProblem(item, state) {
  try {
    await vscode.commands.executeCommand('leetcode.previewProblem', duckNode(item, state));
    return true;
  } catch (e) {
    vscode.window.showWarningMessage('打开题面失败：' + (e && e.message));
    return false;
  }
}

async function openLocalFile(file, line, opts = {}) {
  ensureOfficialActivated().catch(() => undefined);
  const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
  const pos = new vscode.Position(Math.max(0, line || 0), 0);
  const viewColumn = opts.viewColumn !== undefined ? opts.viewColumn : vscode.ViewColumn.One;
  await vscode.window.showTextDocument(doc, {
    preview: false,
    viewColumn,
    preserveFocus: Boolean(opts.preserveFocus),
    selection: new vscode.Range(pos, pos),
  });
}

// 调官方插件拉题面模板；8 秒内没出现新文件就算失败
async function showInOfficial(item, state) {
  const before = await listCppFiles();
  try {
    await vscode.commands.executeCommand('leetcode.showProblem', duckNode(item, state));
  } catch (e) {
    return false;
  }
  const prefix = new RegExp(`^${item.id}\\.[^/\\\\]*\\.(cpp|cc|cxx)$`, 'i');
  for (let i = 0; i < 16; i++) {
    await sleep(500);
    const now = await listCppFiles();
    for (const p of now) {
      if (!before.has(p) && prefix.test(p.replace(/\\/g, '/').split('/').pop())) return true;
    }
    // 文件本来就在，官方插件可能只是打开它
    const existing = [...now].find((p) => prefix.test(p.replace(/\\/g, '/').split('/').pop()));
    if (existing && before.has(existing)) {
      const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(existing));
      await vscode.window.showTextDocument(doc, { preview: false, viewColumn: vscode.ViewColumn.One });
      return true;
    }
  }
  return false;
}

async function listCppFiles() {
  const set = new Set();
  try {
    const uris = await vscode.workspace.findFiles('**/*.{cpp,cc,cxx}', '**/node_modules/**', 5000);
    for (const u of uris) set.add(u.fsPath);
  } catch {
    /* ignore */
  }
  return set;
}

async function openInBrowser(item) {
  await vscode.env.openExternal(vscode.Uri.parse(problemUrl(item)));
}

// 打开题目的三级降级：本地文件 -> 官方插件 -> 浏览器
async function openProblem(item, state) {
  const preferLocal = cfg.config().get('preferLocalFile');
  if (preferLocal && state && state.file && fs.existsSync(state.file)) {
    await openLocalFile(state.file);
    return 'local';
  }
  const ok = await showInOfficial(item, state);
  if (ok) return 'leetcode';
  await openInBrowser(item);
  vscode.window.showWarningMessage('LeetCode 插件没有返回题目文件（可能未登录或网络问题），已在浏览器打开题面。');
  return 'browser';
}

async function forceInLeetCode(item, state) {
  const ok = await showInOfficial(item, state);
  if (!ok) await openInBrowser(item);
  return ok;
}

async function openNote(state) {
  if (!state || !state.note) return false;
  const file = state.note.abs || path.join(cfg.repoRoot(), state.note.file);
  await openLocalFile(file, state.note.line);
  return true;
}

function runCli(cliPath, args, timeoutMs = 90000) {
  return new Promise((resolve) => {
    let done = false;
    const child = spawn(process.platform === 'win32' ? 'node.exe' : 'node', [cliPath, ...args], {
      cwd: os.tmpdir(),
      windowsHide: true,
    });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d.toString()));
    child.stderr.on('data', (d) => (err += d.toString()));
    const timer = setTimeout(() => {
      if (!done) {
        done = true;
        try {
          child.kill();
        } catch {
          /* ignore */
        }
        resolve({ ok: false, out, err: err + '\n(timeout)' });
      }
    }, timeoutMs);
    child.on('error', (e) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ ok: false, out, err: String(e && e.message) });
    });
    child.on('close', (code) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ ok: code === 0, out, err });
    });
  });
}

function countAc(cachePath) {
  try {
    const list = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    return list.filter((p) => p.state === 'ac').length;
  } catch {
    return -1;
  }
}

// 同步通过状态：先让官方插件刷新，再兜底直接跑它自带的 CLI
async function syncStatus() {
  const cachePath = cfg.statusCachePath();
  const before = countAc(cachePath);

  try {
    await vscode.commands.executeCommand('leetcode.refreshExplorer');
    await sleep(3000);
  } catch {
    /* 插件没装或未激活，继续走 CLI */
  }
  let after = countAc(cachePath);
  if (after > before) return { ok: true, via: 'extension', before, after };

  const cli = cfg.findLeetCodeCli();
  if (!cli) return { ok: false, via: 'none', before, after, message: '找不到 LeetCode 插件自带的 CLI' };
  const res = await runCli(cli, ['list', '-T']);
  after = countAc(cachePath);
  return {
    ok: res.ok || after >= 0,
    via: 'cli',
    before,
    after,
    message: res.ok ? '' : res.err.split('\n').filter(Boolean).slice(-2).join(' '),
  };
}

module.exports = {
  runCli,
  problemUrl,
  duckNode,
  previewProblem,
  openProblem,
  forceInLeetCode,
  openLocalFile,
  openNote,
  openInBrowser,
  syncStatus,
  countAc,
  ensureOfficialActivated,
};
