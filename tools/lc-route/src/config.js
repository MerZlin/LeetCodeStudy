'use strict';
const os = require('os');
const path = require('path');
const fs = require('fs');
const vscode = require('vscode');

function config() {
  return vscode.workspace.getConfiguration('lcRoute');
}

function repoRoot() {
  const folders = vscode.workspace.workspaceFolders;
  return folders && folders.length ? folders[0].uri.fsPath : process.cwd();
}

// LeetCode 插件的题库缓存：leetcode-cn 与 leetcode 两个 endpoint 各一份
function statusCachePath() {
  const custom = String(config().get('statusCachePath') || '').trim();
  if (custom) return custom.replace(/^~/, os.homedir());
  const home = os.homedir();
  const cn = path.join(home, '.lc', 'leetcode.cn', 'cache', 'problems.json');
  const intl = path.join(home, '.lc', 'leetcode', 'cache', 'problems.json');
  if (fs.existsSync(cn)) return cn;
  if (fs.existsSync(intl)) return intl;
  return cn;
}

function endpoint() {
  return statusCachePath().includes('leetcode.cn') ? 'leetcode.cn' : 'leetcode';
}

function repoGlobs() {
  const globs = config().get('repoGlobs');
  return Array.isArray(globs) && globs.length ? globs : ['已做题目/**/*.cpp'];
}

function notesGlob() {
  return String(config().get('notesGlob') || '经验/leetcode/*.md');
}

function stateFileRel() {
  const raw = config().get('stateFile');
  if (raw === '') return '';
  return String(raw == null ? '.lc-route-state.json' : raw).trim();
}

function stateFilePath() {
  const rel = stateFileRel();
  if (!rel) return '';
  return path.isAbsolute(rel) ? rel : path.join(repoRoot(), rel);
}

function syncIncludeNotes() {
  return config().get('syncIncludeNotes') !== false;
}

function saveAcSnapshot() {
  return config().get('saveAcSnapshot') !== false;
}

// 官方 LeetCode 插件自带的 CLI，用来同步通过状态
function findLeetCodeCli() {
  const base = path.join(os.homedir(), '.vscode', 'extensions');
  let dirs = [];
  try {
    dirs = fs.readdirSync(base).filter((d) => /^leetcode\.vscode-leetcode-/.test(d));
  } catch {
    return null;
  }
  dirs.sort().reverse();
  for (const d of dirs) {
    const cli = path.join(base, d, 'node_modules', 'vsc-leetcode-cli', 'bin', 'leetcode');
    if (fs.existsSync(cli)) return cli;
  }
  return null;
}

module.exports = {
  config,
  repoRoot,
  statusCachePath,
  endpoint,
  repoGlobs,
  notesGlob,
  stateFileRel,
  stateFilePath,
  syncIncludeNotes,
  saveAcSnapshot,
  findLeetCodeCli,
};
