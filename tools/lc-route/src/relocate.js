'use strict';
// 把官方 LeetCode 插件拉到根目录 / 已做题目根下的题目文件，搬进对应阶段文件夹。
const fs = require('fs');
const path = require('path');
const vscode = require('vscode');
const cfg = require('./config');
const ld = require('./langdata');
const stagefolders = require('./stagefolders');
const leetcode = require('./leetcode');

const EXT_SET = new Set(ld.LANGUAGES.map((l) => '.' + l.ext.toLowerCase()));

function parseSolutionName(base) {
  const m = /^(\d+)\.(.+)\.([^.]+)$/.exec(String(base || ''));
  if (!m) return null;
  return { id: Number(m[1]), title: m[2], ext: m[3].toLowerCase() };
}

function isLeetCodeContent(text) {
  return /@lc\s+(app=|code=start|code=end)/.test(String(text || ''));
}

function shouldRelocate(relPath) {
  const p = String(relPath || '').replace(/\\/g, '/');
  if (!p || p.startsWith('../')) return false;
  const base = p.split('/').pop();
  const parsed = parseSolutionName(base);
  if (!parsed || !EXT_SET.has('.' + parsed.ext)) return false;
  if (!p.includes('/')) return true; // 仓库根目录
  return stagefolders.isShallowDonePath(p);
}

function normalize(text) {
  return String(text || '').replace(/\r\n/g, '\n').trim();
}

async function templateText(id, lang) {
  const cli = cfg.findLeetCodeCli();
  if (!cli) return '';
  const res = await leetcode.runCli(cli, ['show', String(id), '-c', '-l', lang]);
  return res.ok ? normalize(res.out) : '';
}

async function relocateOne(uri, ctx) {
  const abs = uri.fsPath;
  const rel = path.relative(ctx.repoRoot, abs).replace(/\\/g, '/');
  if (!shouldRelocate(rel)) return { moved: false };
  const parsed = parseSolutionName(path.basename(abs));
  if (!parsed) return { moved: false };

  let text = '';
  try {
    text = fs.readFileSync(abs, 'utf8');
  } catch {
    return { moved: false };
  }
  // 官方插件先建空文件再写内容，创建事件里读不到 @lc，交给 relocateWhenReady 重试
  if (!isLeetCodeContent(text)) return { moved: false, pending: true };

  const doc = (vscode.workspace.textDocuments || []).find((d) => d.uri && d.uri.fsPath === abs);
  if (doc && doc.isDirty) return { moved: false, dirty: true };

  const targetDir = path.join(
    ctx.repoRoot,
    stagefolders.DONE_ROOT,
    ...stagefolders.relDirFor(parsed.id, ctx.stageMap).split('/')
  );
  const target = path.join(targetDir, path.basename(abs));
  if (path.resolve(target) === path.resolve(abs)) return { moved: false };

  if (fs.existsSync(target)) {
    const lang = (ld.LANGUAGES.find((l) => l.ext === parsed.ext) || {}).id;
    const tpl = lang && parsed.ext === ld.extOf(lang) ? await templateText(parsed.id, lang) : '';
    if (tpl && normalize(text) === tpl) {
      try {
        fs.unlinkSync(abs);
      } catch {
        /* ignore */
      }
      await leetcode.openLocalFile(target);
      return { moved: false, duplicate: true, opened: target };
    }
    const pick = await vscode.window.showWarningMessage(
      `「${parsed.id}. ${parsed.title}」已有题解：${vscode.workspace.asRelativePath(target)}。新文件没有自动覆盖。`,
      '打开已有题解'
    );
    if (pick) await leetcode.openLocalFile(target);
    return { moved: false, duplicate: true, conflict: true, opened: target };
  }

  try {
    fs.mkdirSync(targetDir, { recursive: true });
    const edit = new vscode.WorkspaceEdit();
    edit.renameFile(uri, vscode.Uri.file(target));
    const ok = await vscode.workspace.applyEdit(edit);
    if (!ok) {
      fs.renameSync(abs, target);
      await leetcode.openLocalFile(target);
    }
  } catch (e) {
    return { moved: false, error: String((e && e.message) || e) };
  }
  return { moved: true, from: abs, to: target, id: parsed.id };
}

// 创建事件触发时文件可能还是空的（官方插件先建空文件再写模板），等 @lc 出现再搬
async function relocateWhenReady(uri, ctx, options = {}) {
  const tries = options.tries || 12;
  const delay = options.delay || 400;
  let last = { moved: false };
  for (let i = 0; i < tries; i++) {
    last = await relocateOne(uri, ctx);
    if (last.moved || last.duplicate || last.error || last.dirty) return last;
    if (!last.pending) return last;
    await new Promise((r) => setTimeout(r, delay));
  }
  return last;
}

// 激活时补移上次遗留的：仓库根目录 + 已做题目根下的题解
async function scanStrays(ctx) {
  const patterns = [stagefolders.DONE_ROOT + '/*', stagefolders.DONE_ROOT + '/*/*'];
  for (const ext of EXT_SET) patterns.push('*' + ext);
  const seen = new Set();
  const results = [];
  for (const pattern of patterns) {
    let uris = [];
    try {
      uris = await vscode.workspace.findFiles(pattern, '**/{node_modules,.build,.git}/**', 200);
    } catch {
      continue;
    }
    for (const uri of uris) {
      if (seen.has(uri.fsPath)) continue;
      seen.add(uri.fsPath);
      const rel = path.relative(ctx.repoRoot, uri.fsPath).replace(/\\/g, '/');
      if (!shouldRelocate(rel)) continue;
      results.push(await relocateOne(uri, ctx));
    }
  }
  return results;
}

module.exports = {
  parseSolutionName,
  isLeetCodeContent,
  shouldRelocate,
  relocateOne,
  relocateWhenReady,
  scanStrays,
  templateText,
};
