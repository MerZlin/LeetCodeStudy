'use strict';
// 语言表与命名规则：不依赖 vscode，方便单测。
// id 必须与 leetcode 插件 / vsc-leetcode-cli 的取值一致。

const LANGUAGES = [
  { id: 'cpp', label: 'C++', ext: 'cpp' },
  { id: 'python3', label: 'Python 3', ext: 'py' },
  { id: 'python', label: 'Python', ext: 'py' },
  { id: 'c', label: 'C', ext: 'c' },
  { id: 'java', label: 'Java', ext: 'java' },
  { id: 'golang', label: 'Go', ext: 'go' },
  { id: 'rust', label: 'Rust', ext: 'rs' },
  { id: 'javascript', label: 'JavaScript', ext: 'js' },
  { id: 'typescript', label: 'TypeScript', ext: 'ts' },
  { id: 'csharp', label: 'C#', ext: 'cs' },
  { id: 'kotlin', label: 'Kotlin', ext: 'kt' },
  { id: 'swift', label: 'Swift', ext: 'swift' },
  { id: 'scala', label: 'Scala', ext: 'scala' },
  { id: 'ruby', label: 'Ruby', ext: 'rb' },
  { id: 'php', label: 'PHP', ext: 'php' },
  { id: 'bash', label: 'Bash', ext: 'sh' },
  { id: 'mysql', label: 'MySQL', ext: 'sql' },
];

const BY_ID = new Map(LANGUAGES.map((l) => [l.id, l]));

function langById(id) {
  return BY_ID.get(String(id || '').toLowerCase()) || null;
}

function extOf(id) {
  const l = langById(id);
  if (l) return l.ext;
  // 兜底：cpp/c++、py 这类常见写法
  const guess = { cpp: 'cpp', 'c++': 'cpp', py: 'py', python: 'py', js: 'js', ts: 'ts', go: 'go', rs: 'rs', cs: 'cs' };
  return guess[String(id || '').toLowerCase()] || '';
}

function labelOf(id) {
  const l = langById(id);
  return l ? l.label : String(id || '');
}

// 语言 id -> 用于文件名后缀的扩展名；失败返回空串
function extFor(id) {
  return extOf(id);
}

// Windows 下文件名非法字符换成中点
function sanitizeName(name) {
  return String(name || '')
    .replace(/[\\/:*?"<>|]/g, '·')
    .replace(/\s+/g, ' ')
    .trim();
}

function fileNameFor(id, title, lang) {
  const ext = extOf(lang);
  const safe = sanitizeName(title) || String(id);
  return `${id}.${safe}.${ext}`;
}

// 从文件路径反推题号：优先 @lc 注释，其次文件名前缀
function idFromPath(filePath, content) {
  if (content) {
    const m = /@lc[^\n]*\bid=(\d+)/.exec(content);
    if (m) return m[1];
  }
  const base = String(filePath || '').replace(/\\/g, '/').split('/').pop() || '';
  const m = /^(\d+)\./.exec(base);
  return m ? m[1] : '';
}

// files: 绝对路径数组；nearDir: 优先返回这个目录下的
function pickSibling(files, id, ext, nearDir) {
  const want = String(id);
  const suffix = '.' + ext;
  const hits = (files || []).filter((p) => {
    const base = String(p).replace(/\\/g, '/').split('/').pop() || '';
    return base.startsWith(want + '.') && base.toLowerCase().endsWith(suffix.toLowerCase());
  });
  if (!hits.length) return null;
  if (nearDir) {
    const dir = String(nearDir).replace(/\\/g, '/').replace(/\/$/, '');
    const near = hits.find((p) => String(p).replace(/\\/g, '/').startsWith(dir + '/'));
    if (near) return near;
  }
  return hits[0];
}

module.exports = { LANGUAGES, langById, extOf, extFor, labelOf, sanitizeName, fileNameFor, idFromPath, pickSibling };
