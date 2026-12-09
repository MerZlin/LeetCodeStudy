'use strict';
// README 的「题目索引」与「刷题日志」维护。纯逻辑，不依赖 vscode。
const path = require('path');
const stagefolders = require('./stagefolders');

const INDEX_START = '<!-- lc-route:index:start -->';
const INDEX_END = '<!-- lc-route:index:end -->';

function eolOf(text) {
  return String(text).includes('\r\n') ? '\r\n' : '\n';
}

function withEol(text, eol) {
  return String(text).replace(/\r?\n/g, eol);
}

function parseProblemRelPath(relPath) {
  const p = String(relPath || '').replace(/\\/g, '/');
  const parts = p.split('/');
  if (parts.length < 3 || parts.length > 4 || parts[0] !== stagefolders.DONE_ROOT) return null;
  const m = /^(\d+)\.(.+)\.([^.]+)$/.exec(parts[parts.length - 1]);
  if (!m) return null;
  return {
    id: Number(m[1]),
    title: m[2],
    ext: m[3],
    folder: parts[1],
    section: parts.length === 4 ? parts[2] : '',
    file: p,
  };
}

function buildIndexBlock(files) {
  const rows = (files || [])
    .map((f) => (typeof f === 'string' ? parseProblemRelPath(f) : f))
    .filter(Boolean)
    .sort(
      (a, b) =>
        stagefolders.rankOfFolder(a.folder) - stagefolders.rankOfFolder(b.folder) ||
        String(a.section || '').localeCompare(String(b.section || ''), 'zh') ||
        a.id - b.id ||
        a.file.localeCompare(b.file)
    );

  const lines = [
    INDEX_START,
    `## 题目索引（按阶段，共 ${rows.length} 题）`,
    '',
    '| 阶段 | 小节 | 题号 | 题名 | 文件 |',
    '|---|---|---|---|---|',
  ];
  for (const r of rows) {
    lines.push(`| ${r.folder} | ${escapeCell(r.section || '-')} | ${r.id} | ${escapeCell(r.title)} | \`${r.file}\` |`);
  }
  lines.push(INDEX_END);
  return lines.join('\n');
}

function replaceIndexBlock(readme, block) {
  const text = String(readme == null ? '' : readme);
  const eol = eolOf(text);
  const normalized = withEol(block, eol);
  const start = text.indexOf(INDEX_START);
  const end = text.indexOf(INDEX_END);
  if (start >= 0 && end > start) {
    return text.slice(0, start) + normalized + text.slice(end + INDEX_END.length);
  }
  const log = text.search(/^##\s+刷题日志\s*$/m);
  if (log >= 0) return text.slice(0, log) + normalized + eol + eol + text.slice(log);
  return text.replace(/\s*$/, '') + eol + eol + normalized + eol;
}

function logIds(readme) {
  const ids = new Set();
  for (const m of String(readme || '').matchAll(/^\|\s*(\d+)\s*\|/gm)) ids.add(String(Number(m[1])));
  return ids;
}

function addLogEntries(readme, date, rows) {
  const text = String(readme == null ? '' : readme);
  const eol = eolOf(text);
  const seen = logIds(text);
  const fresh = (rows || []).filter((r) => !seen.has(String(Number(r.id))));
  if (!fresh.length) return text;

  const lines = text.split(/\r?\n/);
  const logIdx = lines.findIndex((l) => /^##\s+刷题日志\s*$/.test(l));
  if (logIdx < 0) {
    return (
      text.replace(/\s*$/, '') +
      eol +
      eol +
      '## 刷题日志' +
      eol +
      eol +
      withEol(makeSection(date, fresh), eol) +
      eol
    );
  }

  const dateRe = new RegExp('^###\\s+' + escapeRe(String(date)) + '\\s*$');
  let dateIdx = -1;
  for (let i = logIdx + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i])) break;
    if (dateRe.test(lines[i])) {
      dateIdx = i;
      break;
    }
  }

  if (dateIdx < 0) {
    lines.splice(logIdx + 1, 0, '', ...makeSection(date, fresh).split('\n'), '');
    return lines.join(eol);
  }

  let end = lines.length;
  for (let i = dateIdx + 1; i < lines.length; i++) {
    if (/^###\s+/.test(lines[i]) || /^##\s+/.test(lines[i]) || /^---\s*$/.test(lines[i])) {
      end = i;
      break;
    }
  }
  let lastTable = -1;
  for (let i = dateIdx + 1; i < end; i++) if (/^\|/.test(lines[i])) lastTable = i;

  if (lastTable >= 0) {
    lines.splice(lastTable + 1, 0, ...fresh.map(formatRow));
  } else {
    lines.splice(
      dateIdx + 1,
      0,
      '',
      '| 题号 | 题名 | 阶段 |',
      '|------|------|------|',
      ...fresh.map(formatRow),
      ''
    );
  }
  return lines.join(eol);
}

function syncReadme({ readme, files, date, newRows }) {
  const withIndex = replaceIndexBlock(readme, buildIndexBlock(files));
  return addLogEntries(withIndex, date, newRows || []);
}

// 解析「## 刷题日志」下按日期分组的记录，用于多设备冲突时自动合并日志。
function parseLogSections(readme) {
  const lines = String(readme || '').split(/\r?\n/);
  const logIdx = lines.findIndex((l) => /^##\s+刷题日志\s*$/.test(l));
  if (logIdx < 0) return [];
  const sections = [];
  let cur = null;
  for (let i = logIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^##\s+/.test(line)) break;
    const hm = /^###\s+(.+?)\s*$/.exec(line);
    if (hm) {
      cur = { date: hm[1].trim(), rows: [] };
      sections.push(cur);
      continue;
    }
    if (!cur) continue;
    const rm = /^\|\s*(\d+)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|/.exec(line);
    if (rm) {
      cur.rows.push({ id: Number(rm[1]), title: rm[2].replace(/\\\|/g, '|').trim(), folder: rm[3].trim() });
    }
  }
  return sections.filter((s) => s.rows.length > 0);
}

// 合并两台电脑分叉修改的 README：保留远端说明文字 + 合并双方刷题日志 + 按磁盘题解重建索引块。
function mergeReadmes({ remoteReadme, localReadme, files }) {
  let merged = String(remoteReadme || localReadme || '');
  const localSections = parseLogSections(localReadme);
  // 从旧到新插入，确保新日期段依然排在「## 刷题日志」最上面
  for (let i = localSections.length - 1; i >= 0; i--) {
    const sec = localSections[i];
    merged = addLogEntries(merged, sec.date, sec.rows);
  }
  return replaceIndexBlock(merged, buildIndexBlock(files || []));
}

function makeSection(date, rows) {
  return [`### ${date}`, '', '| 题号 | 题名 | 阶段 |', '|------|------|------|', ...rows.map(formatRow)].join('\n');
}

function formatRow(r) {
  return `| ${r.id} | ${escapeCell(r.title)} | ${r.folder} |`;
}

function escapeCell(s) {
  return String(s == null ? '' : s).replace(/\|/g, '\\|').trim();
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function relPathOf(repoRoot, absPath) {
  return path.relative(repoRoot, absPath).replace(/\\/g, '/');
}

module.exports = {
  INDEX_START,
  INDEX_END,
  parseProblemRelPath,
  buildIndexBlock,
  replaceIndexBlock,
  addLogEntries,
  syncReadme,
  parseLogSections,
  mergeReadmes,
  logIds,
  relPathOf,
};
