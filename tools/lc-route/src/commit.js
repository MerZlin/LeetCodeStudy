'use strict';
// 一键提交：更新 README -> git add -> commit -> push。
// git 调用通过 runGit 注入，方便单测不碰真实仓库。
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const readme = require('./readme');
const stagefolders = require('./stagefolders');
const ld = require('./langdata');

const EXT_SET = new Set(ld.LANGUAGES.map((l) => '.' + l.ext.toLowerCase()));
const README = 'README.md';
const LOG_WINDOW_DAYS = 7;

function gitRun(repoRoot, args, timeoutMs = 120000) {
  return new Promise((resolve) => {
    let done = false;
    const child = spawn('git', ['-c', 'core.quotepath=false', ...args], {
      cwd: repoRoot,
      windowsHide: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d.toString('utf8')));
    child.stderr.on('data', (d) => (err += d.toString('utf8')));
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      try {
        child.kill();
      } catch {
        /* ignore */
      }
      resolve({ ok: false, code: -1, out, err: err + '\n(timeout)' });
    }, timeoutMs);
    child.on('error', (e) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ ok: false, code: -1, out, err: String((e && e.message) || e) });
    });
    child.on('close', (code) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ ok: code === 0, code, out, err });
    });
  });
}

function walkProblems(repoRoot) {
  const root = path.join(repoRoot, stagefolders.DONE_ROOT);
  const out = [];
  const walk = (dir) => {
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const abs = path.join(dir, e.name);
      if (e.isDirectory()) walk(abs);
      else if (EXT_SET.has(path.extname(e.name).toLowerCase())) {
        const rel = readme.relPathOf(repoRoot, abs);
        const parsed = readme.parseProblemRelPath(rel);
        if (parsed) {
          try {
            parsed.mtime = fs.statSync(abs).mtimeMs;
          } catch {
            parsed.mtime = 0;
          }
          out.push(parsed);
        }
      }
    }
  };
  walk(root);
  return out;
}

// git status --porcelain=v1 -z
function parseStatusZ(out) {
  const parts = String(out || '').split('\0');
  const entries = [];
  for (let i = 0; i < parts.length; i++) {
    const s = parts[i];
    if (!s || s.length < 4) continue;
    const xy = s.slice(0, 2);
    const p = s.slice(3);
    const item = { xy, path: p, orig: null };
    entries.push(item);
    if (xy.includes('R') || xy.includes('C')) {
      const old = parts[++i];
      if (old) item.orig = old;
    }
  }
  return entries;
}

function isProblemPath(relPath) {
  const p = String(relPath || '').replace(/\\/g, '/');
  return p.startsWith(stagefolders.DONE_ROOT + '/') && EXT_SET.has(path.extname(p).toLowerCase());
}

function isProblemDeletion(e) {
  return e.xy.includes('D') && EXT_SET.has(path.extname(e.path).toLowerCase());
}

function today(now) {
  const d = now || new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function commitMessage(rows) {
  if (!rows.length) return '题解：更新 README 与目录';
  const head = rows
    .slice(0, 3)
    .map((r) => `${r.id} ${r.title}`)
    .join('、');
  return rows.length > 3 ? `刷题：${head} 等 ${rows.length} 题` : `刷题：${head}`;
}

async function commitAndPush(options = {}) {
  const repoRoot = options.repoRoot || process.cwd();
  const runGit = options.runGit || gitRun;
  const readmePath = path.join(repoRoot, README);
  const oldReadme = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '';

  const status = await runGit(repoRoot, ['status', '--porcelain=v1', '-z', '--untracked-files=all']);
  if (!status.ok) return { ok: false, stage: 'status', message: status.err || 'git status 失败' };
  const entries = parseStatusZ(status.out);

  const files = walkProblems(repoRoot);
  const known = readme.logIds(oldReadme);
  const cutoff = Date.now() - LOG_WINDOW_DAYS * 24 * 3600 * 1000;
  const fresh = files.filter((f) => !known.has(String(Number(f.id))) && (f.mtime || 0) >= cutoff);
  const nextReadme = readme.syncReadme({
    readme: oldReadme,
    files,
    date: today(options.now),
    newRows: fresh,
  });

  if (nextReadme !== oldReadme) fs.writeFileSync(readmePath, nextReadme, 'utf8');

  const changed = new Set();
  for (const e of entries) {
    if (isProblemPath(e.path)) changed.add(e.path);
    if (isProblemDeletion(e)) {
      changed.add(e.path);
      if (e.orig) changed.add(e.orig);
    }
  }
  if (nextReadme !== oldReadme || entries.some((e) => e.path === README)) changed.add(README);
  // 题目目录配置随第一次提交一起带上，避免新克隆仍扫旧目录
  for (const p of ['.vscode/settings.json']) {
    if (entries.some((e) => e.path === p)) changed.add(p);
  }

  if (!changed.size) {
    return { ok: true, skipped: true, message: '没有新的题目文件需要提交', rows: [] };
  }

  const paths = [...changed];
  // 只对还在磁盘上的路径 git add；已删除/已暂存的交给 path-limited commit 记录
  const existing = paths.filter((p) => fs.existsSync(path.join(repoRoot, p)));
  if (existing.length) {
    const add = await runGit(repoRoot, ['add', '-A', '--', ...existing]);
    if (!add.ok) return { ok: false, stage: 'add', message: add.err || 'git add 失败', paths };
  }

  const msg =
    fresh.length && paths.length <= fresh.length + 3
      ? commitMessage(fresh)
      : '题解：整理题解目录并更新 README';
  const commit = await runGit(repoRoot, ['commit', '-m', msg, '--', ...paths]);
  if (!commit.ok) {
    const text = (commit.out + '\n' + commit.err).trim();
    if (/nothing to commit|no changes added/i.test(text)) {
      return { ok: true, skipped: true, message: '没有新的题目文件需要提交', rows: fresh };
    }
    return { ok: false, stage: 'commit', message: text || 'git commit 失败', paths };
  }

  let push = await runGit(repoRoot, ['push']);
  let via = 'push';
  if (!push.ok && /no upstream branch|has no upstream|set-upstream/i.test(push.out + push.err)) {
    push = await runGit(repoRoot, ['push', '-u', 'origin', 'HEAD']);
    via = 'push -u origin HEAD';
  }
  if (!push.ok) {
    return {
      ok: false,
      stage: 'push',
      message: (push.err || push.out || 'git push 失败').trim(),
      commit: shortHash(commit.out),
      via,
      rows: fresh,
      paths,
    };
  }

  return {
    ok: true,
    skipped: false,
    commit: shortHash(commit.out),
    via,
    rows: fresh,
    paths,
    message: `已提交 ${paths.length} 个文件并推送到远程（${msg}）`,
  };
}

function shortHash(out) {
  const m = /\[[^\]]+\s+([0-9a-f]{7,})]/.exec(String(out || ''));
  return m ? m[1] : '';
}

module.exports = {
  gitRun,
  commitAndPush,
  parseStatusZ,
  walkProblems,
  isProblemPath,
  isProblemDeletion,
  commitMessage,
  today,
  shortHash,
};
