'use strict';
const fs = require('fs');
const path = require('path');
const vscode = require('vscode');
const cfg = require('./config');
const ld = require('./langdata');
const { runCli } = require('./leetcode');

const EXT_SET = [...new Set(ld.LANGUAGES.map((l) => l.ext))];

function leetcodeConfig() {
  return vscode.workspace.getConfiguration('leetcode');
}

function currentDefault() {
  return String(leetcodeConfig().get('defaultLanguage') || '');
}

async function setDefault(langId) {
  await leetcodeConfig().update('defaultLanguage', langId, vscode.ConfigurationTarget.Global);
  return langId;
}

// 找出这道题在本地已经存在的所有语言文件：Map<ext, path[]>
async function findProblemFiles(id) {
  const map = new Map();
  const patterns = EXT_SET.map((ext) => `**/${id}.*.${ext}`);
  for (const p of patterns) {
    let uris = [];
    try {
      uris = await vscode.workspace.findFiles(p, '**/{node_modules,.build,.git,旧版备份}/**', 50);
    } catch {
      continue;
    }
    for (const u of uris) {
      const base = u.fsPath.replace(/\\/g, '/').split('/').pop();
      if (!base.startsWith(String(id) + '.')) continue;
      const ext = base.split('.').pop().toLowerCase();
      if (!map.has(ext)) map.set(ext, []);
      map.get(ext).push(u.fsPath);
    }
  }
  return map;
}

async function listFiles(id) {
  const map = await findProblemFiles(id);
  const all = [];
  for (const arr of map.values()) all.push(...arr);
  return { map, all };
}

function languagesFor(id, filesByExt) {
  const current = currentDefault();
  return ld.LANGUAGES.map((l) => {
    const files = filesByExt.get(l.ext) || [];
    const bits = [];
    if (l.id === current) bits.push('当前默认');
    if (files.length) bits.push('已有文件');
    return {
      label: l.label,
      description: '.' + l.ext + (bits.length ? ' · ' + bits.join(' · ') : ''),
      lang: l.id,
      ext: l.ext,
      exists: files.length > 0,
    };
  });
}

// 用官方 CLI 生成指定语言的代码模板，落到 nearDir 下
async function generateFile({ id, title, lang, nearDir }) {
  const cli = cfg.findLeetCodeCli();
  if (!cli) return { ok: false, reason: '找不到 LeetCode 插件自带的 CLI（.lc 目录）' };
  const dir = nearDir || cfg.repoRoot();
  const target = path.join(dir, ld.fileNameFor(id, title, lang));
  if (fs.existsSync(target)) return { ok: true, path: target, existed: true };

  const res = await runCli(cli, ['show', String(id), '-c', '-l', lang]);
  const code = (res.out || '').trim();
  if (!res.ok || !code) {
    const reason = (res.err || '').split('\n').filter(Boolean).slice(-2).join(' ') || 'CLI 没有返回代码模板';
    return { ok: false, reason };
  }
  // 会员题：CLI 退出码 0，但 stdout 是一行 [ERROR] failed to load locked problem!
  if (!/@lc\s+(app=|code=start)/.test(code) && /\[ERROR\]|locked problem/i.test(code)) {
    const locked = /locked/i.test(code);
    return {
      ok: false,
      premium: locked,
      reason: locked ? '会员题（需要订阅，官方 CLI 拿不到题目内容）' : code.split('\n')[0].trim(),
    };
  }
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(target, code + '\n', 'utf8');
  } catch (e) {
    return { ok: false, reason: '写入失败：' + e.message };
  }
  return { ok: true, path: target, created: true };
}

async function pickLanguage(id, filesByExt, placeHolder) {
  const picks = languagesFor(id, filesByExt || new Map());
  const chosen = await vscode.window.showQuickPick(picks, {
    placeHolder: placeHolder || '选择语言',
    matchOnDescription: true,
  });
  return chosen || null;
}

module.exports = {
  currentDefault,
  setDefault,
  findProblemFiles,
  listFiles,
  languagesFor,
  generateFile,
  pickLanguage,
};
