'use strict';
// 一键同步与提交：更新状态/README -> git add/commit -> fetch/rebase（状态与 README 自动合并）-> push。
// git 调用通过 runGit 注入，方便单测不碰真实仓库。
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const readme = require('./readme');
const stagefolders = require('./stagefolders');
const ld = require('./langdata');
const statefile = require('./statefile');

const EXT_SET = new Set(ld.LANGUAGES.map((l) => '.' + l.ext.toLowerCase()));
const README = 'README.md';
const NOTES_ROOT = '经验';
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

function normalizeRel(relPath) {
  return String(relPath || '').replace(/\\/g, '/').replace(/^\.\//, '');
}

function isProblemPath(relPath) {
  const p = normalizeRel(relPath);
  return p.startsWith(stagefolders.DONE_ROOT + '/') && EXT_SET.has(path.extname(p).toLowerCase());
}

function isProblemDeletion(e) {
  return e.xy.includes('D') && EXT_SET.has(path.extname(e.path).toLowerCase());
}

function isNotePath(relPath) {
  const p = normalizeRel(relPath);
  return p.startsWith(NOTES_ROOT + '/') && /\.md$/i.test(p);
}

function resolveStateFileRel(repoRoot, optStateFile) {
  const raw = optStateFile === undefined ? statefile.DEFAULT_STATE_FILE : optStateFile;
  if (!raw) return '';
  if (path.isAbsolute(raw)) {
    const rel = path.relative(repoRoot, raw).replace(/\\/g, '/');
    return rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel : '';
  }
  return normalizeRel(raw);
}

function today(now) {
  const d = now || new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function commitMessage(rows, opts = {}) {
  if (rows && rows.length) {
    const head = rows
      .slice(0, 3)
      .map((r) => `${r.id} ${r.title}`)
      .join('、');
    return rows.length > 3 ? `刷题：${head} 等 ${rows.length} 题` : `刷题：${head}`;
  }
  if (opts.hasProblemChanges) return '题解：整理题解目录并更新 README';
  if (opts.hasNoteChanges && opts.hasStateChange) return '同步：更新经验笔记与刷题状态';
  if (opts.hasNoteChanges) return '笔记：更新经验笔记';
  if (opts.hasStateChange) return '同步：更新刷题状态';
  return '题解：更新 README 与目录';
}

function resolveGitDir(repoRoot) {
  const dotGit = path.join(repoRoot, '.git');
  try {
    const st = fs.statSync(dotGit);
    if (st.isDirectory()) return dotGit;
    if (st.isFile()) {
      const m = /^gitdir:\s*(.+)\s*$/m.exec(fs.readFileSync(dotGit, 'utf8'));
      if (m) return path.resolve(repoRoot, m[1].trim());
    }
  } catch {
    /* ignore */
  }
  return null;
}

function hasInProgressRebase(repoRoot) {
  const gitDir = resolveGitDir(repoRoot);
  if (!gitDir) return false;
  return fs.existsSync(path.join(gitDir, 'rebase-merge')) || fs.existsSync(path.join(gitDir, 'rebase-apply'));
}

function hasInProgressMergeOrRebase(repoRoot) {
  const gitDir = resolveGitDir(repoRoot);
  if (!gitDir) return false;
  return (
    fs.existsSync(path.join(gitDir, 'rebase-merge')) ||
    fs.existsSync(path.join(gitDir, 'rebase-apply')) ||
    fs.existsSync(path.join(gitDir, 'MERGE_HEAD'))
  );
}

async function gitShowStage(repoRoot, runGit, stage, relPath) {
  const res = await runGit(repoRoot, ['show', `:${stage}:${normalizeRel(relPath)}`]);
  return res.ok ? res.out : null;
}

async function resolveRemoteTarget(repoRoot, runGit) {
  const up = await runGit(repoRoot, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']);
  if (up.ok && up.out.trim()) {
    const ref = up.out.trim();
    const slash = ref.indexOf('/');
    const remote = slash > 0 ? ref.slice(0, slash) : 'origin';
    const branch = slash > 0 ? ref.slice(slash + 1) : ref;
    return { ok: true, hasUpstream: true, remote, branch, ref };
  }
  const br = await runGit(repoRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const branch = br.ok && br.out.trim() && br.out.trim() !== 'HEAD' ? br.out.trim() : 'main';
  const remotesRes = await runGit(repoRoot, ['remote']);
  if (!remotesRes.ok) {
    return { ok: false, stage: 'remote', message: (remotesRes.err || '无法读取 Git 远程仓库').trim() };
  }
  const remotes = remotesRes.out
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!remotes.length) {
    return { ok: false, stage: 'remote', message: '当前仓库未配置 Git 远程仓库（origin）' };
  }
  const remote = remotes.includes('origin') ? 'origin' : remotes[0];
  return { ok: true, hasUpstream: false, remote, branch, ref: `${remote}/${branch}` };
}

async function getAheadBehind(repoRoot, runGit, targetRef) {
  const verify = await runGit(repoRoot, ['rev-parse', '--verify', targetRef]);
  if (!verify.ok) return { exists: false, ahead: 1, behind: 0 };
  const lr = await runGit(repoRoot, ['rev-list', '--left-right', '--count', `HEAD...${targetRef}`]);
  if (!lr.ok) return { exists: true, ahead: 0, behind: 0 };
  const parts = lr.out.trim().split(/\s+/).map(Number);
  return {
    exists: true,
    ahead: Number.isFinite(parts[0]) ? parts[0] : 0,
    behind: Number.isFinite(parts[1]) ? parts[1] : 0,
  };
}

// 变基到远端分支；若仅 .lc-route-state.json / README.md 发生冲突，自动按三路规则合并后继续。
async function pullRebaseWithAutoMerge(repoRoot, runGit, { targetRef, stateFileRel, now } = {}) {
  const autoSet = new Set([README]);
  if (stateFileRel) autoSet.add(stateFileRel);

  const resolvedSet = new Set();
  const initial = await runGit(repoRoot, ['-c', 'rebase.autoStash=true', 'rebase', targetRef]);
  if (initial.ok) return { ok: true, resolvedConflicts: [] };

  let lastErr = (initial.err || initial.out || 'git rebase 失败').trim();
  for (let step = 0; step < 12; step++) {
    const diffRes = await runGit(repoRoot, ['diff', '--name-only', '--diff-filter=U']);
    const unmerged = diffRes.ok
      ? diffRes.out
          .split(/\r?\n/)
          .map((s) => normalizeRel(s.trim()))
          .filter(Boolean)
      : [];

    if (!unmerged.length) {
      if (!hasInProgressRebase(repoRoot)) {
        return { ok: false, stage: 'rebase', message: lastErr };
      }
      if (/empty|nothing to commit|rebase --skip/i.test(lastErr)) {
        const skipRes = await runGit(repoRoot, ['rebase', '--skip']);
        if (skipRes.ok) return { ok: true, resolvedConflicts: [...resolvedSet] };
        lastErr = (skipRes.err || skipRes.out || lastErr).trim();
        continue;
      }
      await runGit(repoRoot, ['rebase', '--abort']);
      return { ok: false, stage: 'rebase', message: lastErr };
    }

    const nonAuto = unmerged.filter((f) => !autoSet.has(f));
    if (nonAuto.length) {
      await runGit(repoRoot, ['rebase', '--abort']);
      return {
        ok: false,
        stage: 'conflict',
        conflicts: nonAuto,
        message: `存在代码冲突（已安全回滚变基，本地提交未丢失）：${nonAuto.join('、')}`,
      };
    }

    for (const f of unmerged) {
      if (stateFileRel && f === stateFileRel) {
        const [s1, s2, s3] = await Promise.all([
          gitShowStage(repoRoot, runGit, 1, f),
          gitShowStage(repoRoot, runGit, 2, f),
          gitShowStage(repoRoot, runGit, 3, f),
        ]);
        const merged = statefile.mergeStates3Way(
          statefile.parseStateJson(s1),
          statefile.parseStateJson(s2),
          statefile.parseStateJson(s3),
          { now }
        );
        fs.writeFileSync(path.join(repoRoot, f), statefile.serializeState(merged), 'utf8');
        const addRes = await runGit(repoRoot, ['add', '--', f]);
        if (!addRes.ok) {
          await runGit(repoRoot, ['rebase', '--abort']);
          return { ok: false, stage: 'rebase', message: (addRes.err || '暂存合并后的状态文件失败').trim() };
        }
        resolvedSet.add(f);
      } else if (f === README) {
        const [rRemote, rLocal] = await Promise.all([
          gitShowStage(repoRoot, runGit, 2, f),
          gitShowStage(repoRoot, runGit, 3, f),
        ]);
        const files = walkProblems(repoRoot);
        const merged = readme.mergeReadmes({
          remoteReadme: rRemote || '',
          localReadme: rLocal || '',
          files,
        });
        fs.writeFileSync(path.join(repoRoot, README), merged, 'utf8');
        const addRes = await runGit(repoRoot, ['add', '--', README]);
        if (!addRes.ok) {
          await runGit(repoRoot, ['rebase', '--abort']);
          return { ok: false, stage: 'rebase', message: (addRes.err || '暂存合并后的 README 失败').trim() };
        }
        resolvedSet.add(README);
      }
    }

    const cont = await runGit(repoRoot, ['-c', 'core.editor=true', 'rebase', '--continue']);
    if (cont.ok) return { ok: true, resolvedConflicts: [...resolvedSet] };
    lastErr = (cont.err || cont.out || 'git rebase --continue 失败').trim();
    if (/nothing to commit|previous cherry-pick is now empty|rebase --skip/i.test(lastErr)) {
      const skipRes = await runGit(repoRoot, ['rebase', '--skip']);
      if (skipRes.ok) return { ok: true, resolvedConflicts: [...resolvedSet] };
      lastErr = (skipRes.err || skipRes.out || lastErr).trim();
    }
  }

  await runGit(repoRoot, ['rebase', '--abort']);
  return { ok: false, stage: 'rebase', message: `自动合并变基超过重试上限（已安全回滚）：${lastErr}` };
}

// 准备并提交本地受管变更（已做题目 / README / .lc-route-state.json / 可选 经验笔记）。
// 在 commit 之前自动把本次新增/修改的题号从 redoIds 中移除（不误删已删除的旧代码题号）。
async function commitLocalManaged(options = {}) {
  const repoRoot = options.repoRoot || process.cwd();
  const runGit = options.runGit || gitRun;
  const includeNotes = options.includeNotes !== false;
  const stateFileRel = resolveStateFileRel(repoRoot, options.stateFile);
  const stateFileAbs = stateFileRel ? path.join(repoRoot, stateFileRel) : '';
  const readmePath = path.join(repoRoot, README);
  const oldReadme = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '';

  const status = await runGit(repoRoot, ['status', '--porcelain=v1', '-z', '--untracked-files=all']);
  if (!status.ok) return { ok: false, stage: 'status', message: status.err || 'git status 失败' };
  const entries = parseStatusZ(status.out);

  // 1) 找出本次实际新增/修改（仍在磁盘上）的题目文件，提交前先清理对应 redoIds
  const solvedIds = [];
  for (const e of entries) {
    const p = normalizeRel(e.path);
    if (!isProblemPath(p) || e.xy.includes('D')) continue;
    const abs = path.join(repoRoot, p);
    if (!fs.existsSync(abs)) continue;
    const id = Number(ld.idFromPath(p, ''));
    if (Number.isFinite(id) && id > 0) solvedIds.push(Math.trunc(id));
  }

  let clearedRedoIds = [];
  let stateUpdatedByCommit = false;
  if (stateFileAbs && solvedIds.length && fs.existsSync(stateFileAbs)) {
    const curState = statefile.readStateFile(stateFileAbs);
    if (curState) {
      const applied = statefile.applySolvedIds(curState, solvedIds);
      if (applied.clearedIds.length) {
        const wr = statefile.writeStateFile(stateFileAbs, applied.state, { now: options.now });
        clearedRedoIds = applied.clearedIds;
        stateUpdatedByCommit = wr.changed;
      }
    }
  }

  // 2) 更新 README 索引与日志
  const files = walkProblems(repoRoot);
  const known = readme.logIds(oldReadme);
  const cutoff = (options.now ? options.now.getTime() : Date.now()) - LOG_WINDOW_DAYS * 24 * 3600 * 1000;
  const fresh = files.filter((f) => !known.has(String(Number(f.id))) && (f.mtime || 0) >= cutoff);
  const nextReadme = readme.syncReadme({
    readme: oldReadme,
    files,
    date: today(options.now),
    newRows: fresh,
  });

  if (nextReadme !== oldReadme) fs.writeFileSync(readmePath, nextReadme, 'utf8');

  // 3) 收集本次受管变更路径
  const changed = new Set();
  let hasProblemChanges = false;
  let hasProblemDeletions = false;
  let hasNoteChanges = false;
  let hasStateChange = stateUpdatedByCommit;

  for (const e of entries) {
    const p = normalizeRel(e.path);
    if (isProblemPath(p)) {
      changed.add(p);
      hasProblemChanges = true;
    }
    if (isProblemDeletion(e)) {
      changed.add(p);
      hasProblemChanges = true;
      hasProblemDeletions = true;
      if (e.orig) changed.add(normalizeRel(e.orig));
    }
    if (includeNotes && isNotePath(p)) {
      changed.add(p);
      hasNoteChanges = true;
      if (e.orig && isNotePath(e.orig)) changed.add(normalizeRel(e.orig));
    }
    if (stateFileRel && p === stateFileRel) {
      changed.add(stateFileRel);
      hasStateChange = true;
    }
  }
  if (stateUpdatedByCommit && stateFileRel) changed.add(stateFileRel);
  if (nextReadme !== oldReadme || entries.some((e) => normalizeRel(e.path) === README)) changed.add(README);

  if (!changed.size) {
    return { ok: true, committed: false, skipped: true, paths: [], rows: [], clearedRedoIds, message: '没有新的题目或状态变更需要提交' };
  }

  const paths = [...changed];
  const existing = paths.filter((p) => fs.existsSync(path.join(repoRoot, p)));
  if (existing.length) {
    const add = await runGit(repoRoot, ['add', '-A', '--', ...existing]);
    if (!add.ok) return { ok: false, stage: 'add', message: add.err || 'git add 失败', paths };
  }

  const useFreshTitle = fresh.length && !hasProblemDeletions && paths.length <= fresh.length + 5;
  const msg = commitMessage(useFreshTitle ? fresh : [], {
    hasProblemChanges,
    hasNoteChanges,
    hasStateChange,
  });
  const commitRes = await runGit(repoRoot, ['commit', '-m', msg, '--', ...paths]);
  if (!commitRes.ok) {
    const text = (commitRes.out + '\n' + commitRes.err).trim();
    if (/nothing to commit|no changes added/i.test(text)) {
      return { ok: true, committed: false, skipped: true, paths: [], rows: fresh, clearedRedoIds, message: '没有新的题目或状态变更需要提交' };
    }
    return { ok: false, stage: 'commit', message: text || 'git commit 失败', paths };
  }

  return {
    ok: true,
    committed: true,
    skipped: false,
    commit: shortHash(commitRes.out),
    commitMsg: msg,
    paths,
    rows: fresh,
    clearedRedoIds,
  };
}

async function pushWithFallback(repoRoot, runGit, target) {
  let push = await runGit(repoRoot, ['push']);
  let via = 'push';
  if (!push.ok && /no upstream branch|has no upstream|set-upstream/i.test(push.out + push.err)) {
    const remote = (target && target.remote) || 'origin';
    push = await runGit(repoRoot, ['push', '-u', remote, 'HEAD']);
    via = `push -u ${remote} HEAD`;
  }
  return { ...push, via };
}

async function commitAndPush(options = {}) {
  const repoRoot = options.repoRoot || process.cwd();
  const runGit = options.runGit || gitRun;
  const stateFileRel = resolveStateFileRel(repoRoot, options.stateFile);

  if (hasInProgressMergeOrRebase(repoRoot)) {
    return { ok: false, stage: 'rebase', message: '仓库存在未完成的 rebase/merge，请先在源代码管理中处理' };
  }

  const local = await commitLocalManaged(options);
  if (!local.ok || local.skipped) return local;

  let push = await pushWithFallback(repoRoot, runGit);
  let resolvedConflicts = [];
  let pulled = 0;

  // 若远端已有新提交导致 push 被拒，自动 fetch + rebase（自动合并状态/README）后再推一次
  if (
    !push.ok &&
    options.autoRebase !== false &&
    /non-fast-forward|fetch first|rejected/i.test(push.out + push.err)
  ) {
    const target = await resolveRemoteTarget(repoRoot, runGit);
    if (target.ok) {
      const ft = await runGit(repoRoot, ['fetch', target.remote]);
      if (ft.ok) {
        const ab = await getAheadBehind(repoRoot, runGit, target.ref);
        if (ab.behind > 0) {
          pulled = ab.behind;
          const rb = await pullRebaseWithAutoMerge(repoRoot, runGit, {
            targetRef: target.ref,
            stateFileRel,
            now: options.now,
          });
          if (!rb.ok) return { ...rb, commit: local.commit, paths: local.paths, rows: local.rows, clearedRedoIds: local.clearedRedoIds };
          resolvedConflicts = rb.resolvedConflicts || [];
          push = await pushWithFallback(repoRoot, runGit, target);
        }
      }
    }
  }

  if (!push.ok) {
    return {
      ok: false,
      stage: 'push',
      message: (push.err || push.out || 'git push 失败').trim(),
      commit: local.commit,
      via: push.via,
      rows: local.rows,
      paths: local.paths,
      clearedRedoIds: local.clearedRedoIds,
    };
  }

  const extra = pulled ? `（已先自动拉取合并远端 ${pulled} 个提交）` : '';
  return {
    ok: true,
    skipped: false,
    committed: true,
    commit: local.commit,
    via: push.via,
    rows: local.rows,
    paths: local.paths,
    pulled,
    resolvedConflicts,
    clearedRedoIds: local.clearedRedoIds,
    message: `已提交 ${local.paths.length} 个文件并推送到远程（${local.commitMsg}）${extra}`,
  };
}

// 仅从 GitHub 拉取并变基（不提交/推送本地改动）。
// 若本机 .lc-route-state.json 有尚未提交的本地状态改动，拉取后自动做三路合并，避免 autostash 产生冲突标记。
async function pullOnly(options = {}) {
  const repoRoot = options.repoRoot || process.cwd();
  const runGit = options.runGit || gitRun;
  const stateFileRel = resolveStateFileRel(repoRoot, options.stateFile);
  const stateFileAbs = stateFileRel ? path.join(repoRoot, stateFileRel) : '';

  if (hasInProgressMergeOrRebase(repoRoot)) {
    return { ok: false, stage: 'rebase', message: '仓库存在未完成的 rebase/merge，请先在源代码管理中处理' };
  }

  const target = await resolveRemoteTarget(repoRoot, runGit);
  if (!target.ok) return target;

  const ft = await runGit(repoRoot, ['fetch', target.remote]);
  if (!ft.ok) {
    return { ok: false, stage: 'fetch', message: (ft.err || ft.out || 'git fetch 失败').trim() };
  }

  const ab = await getAheadBehind(repoRoot, runGit, target.ref);
  if (!ab.exists || ab.behind === 0) {
    return {
      ok: true,
      pulled: 0,
      ahead: ab.ahead,
      resolvedConflicts: [],
      message: ab.ahead > 0 ? `远端没有新提交（本地尚有 ${ab.ahead} 个提交未推送）` : '已与 GitHub 保持最新',
    };
  }

  // 检测 .lc-route-state.json 是否有未提交本地改动
  let stashedLocalState = null;
  let baseStateBeforePull = null;
  let wasUntrackedState = false;
  if (stateFileRel && stateFileAbs && fs.existsSync(stateFileAbs)) {
    const st = await runGit(repoRoot, ['status', '--porcelain=v1', '-z', '--', stateFileRel]);
    const stEntries = st.ok ? parseStatusZ(st.out) : [];
    const hit = stEntries.find((e) => normalizeRel(e.path) === stateFileRel);
    if (hit) {
      stashedLocalState = statefile.readStateFile(stateFileAbs);
      wasUntrackedState = hit.xy === '??';
      if (wasUntrackedState) {
        fs.rmSync(stateFileAbs, { force: true });
      } else {
        const headRaw = await runGit(repoRoot, ['show', `HEAD:${stateFileRel}`]);
        baseStateBeforePull = headRaw.ok ? statefile.parseStateJson(headRaw.out) : null;
        await runGit(repoRoot, ['checkout', '--', stateFileRel]);
      }
    }
  }

  const rb = await pullRebaseWithAutoMerge(repoRoot, runGit, {
    targetRef: target.ref,
    stateFileRel,
    now: options.now,
  });

  if (!rb.ok) {
    if (stashedLocalState && stateFileAbs) {
      fs.writeFileSync(stateFileAbs, statefile.serializeState(stashedLocalState), 'utf8');
    }
    return rb;
  }

  const resolvedConflicts = [...(rb.resolvedConflicts || [])];
  if (stashedLocalState && stateFileAbs) {
    const remoteState = statefile.readStateFile(stateFileAbs);
    const merged = remoteState
      ? statefile.mergeStates3Way(baseStateBeforePull, remoteState, stashedLocalState, { now: options.now })
      : stashedLocalState;
    statefile.writeStateFile(stateFileAbs, merged, { now: options.now });
    if (remoteState && !resolvedConflicts.includes(stateFileRel)) resolvedConflicts.push(stateFileRel);
  }

  const mergedNote = resolvedConflicts.length ? `，自动合并 ${resolvedConflicts.join('、')}` : '';
  return {
    ok: true,
    pulled: ab.behind,
    ahead: ab.ahead,
    resolvedConflicts,
    message: `已从 GitHub 拉取 ${ab.behind} 个提交${mergedNote}`,
  };
}

// 一键双向同步：提交本地受管改动 -> fetch -> rebase（自动合并状态/README）-> push
async function syncWithGitHub(options = {}) {
  const repoRoot = options.repoRoot || process.cwd();
  const runGit = options.runGit || gitRun;
  const stateFileRel = resolveStateFileRel(repoRoot, options.stateFile);

  if (hasInProgressMergeOrRebase(repoRoot)) {
    return { ok: false, stage: 'rebase', message: '仓库存在未完成的 rebase/merge，请先在源代码管理中处理' };
  }

  const local = await commitLocalManaged(options);
  if (!local.ok) return local;

  const target = await resolveRemoteTarget(repoRoot, runGit);
  if (!target.ok) return { ...target, committed: local.committed, commit: local.commit };

  const ft = await runGit(repoRoot, ['fetch', target.remote]);
  if (!ft.ok) {
    const prefix = local.committed ? `本地已提交（${local.commit}），但连接 GitHub 失败：` : '连接 GitHub 失败：';
    return {
      ok: false,
      stage: 'fetch',
      committed: local.committed,
      commit: local.commit,
      paths: local.paths,
      clearedRedoIds: local.clearedRedoIds,
      message: prefix + (ft.err || ft.out || 'git fetch 失败').trim(),
    };
  }

  let ab = await getAheadBehind(repoRoot, runGit, target.ref);
  let pulled = 0;
  let resolvedConflicts = [];

  if (ab.exists && ab.behind > 0) {
    pulled = ab.behind;
    const rb = await pullRebaseWithAutoMerge(repoRoot, runGit, {
      targetRef: target.ref,
      stateFileRel,
      now: options.now,
    });
    if (!rb.ok) {
      return {
        ...rb,
        committed: local.committed,
        commit: local.commit,
        paths: local.paths,
        clearedRedoIds: local.clearedRedoIds,
      };
    }
    resolvedConflicts = rb.resolvedConflicts || [];
    ab = await getAheadBehind(repoRoot, runGit, target.ref);
  }

  let pushed = false;
  let pushVia = '';
  if (!ab.exists || ab.ahead > 0) {
    const push = await pushWithFallback(repoRoot, runGit, target);
    if (!push.ok) {
      return {
        ok: false,
        stage: 'push',
        committed: local.committed,
        commit: local.commit,
        pulled,
        resolvedConflicts,
        paths: local.paths,
        clearedRedoIds: local.clearedRedoIds,
        message: (push.err || push.out || 'git push 失败').trim(),
      };
    }
    pushed = true;
    pushVia = push.via;
  }

  // 若发生过 rebase，获取新的 HEAD 短 hash
  let headHash = local.commit || '';
  if (pushed && (pulled > 0 || !headHash)) {
    const h = await runGit(repoRoot, ['rev-parse', '--short', 'HEAD']);
    if (h.ok && h.out.trim()) headHash = h.out.trim();
  }

  const parts = [];
  if (pulled > 0) {
    const mergedNote = resolvedConflicts.length ? `（自动合并 ${resolvedConflicts.join('、')}）` : '';
    parts.push(`拉取 ${pulled} 个提交${mergedNote}`);
  }
  if (local.committed) parts.push(`提交 ${local.paths.length} 个文件`);
  if (pushed) parts.push(`已推送${headHash ? ' ' + headHash : ''}`);

  const upToDate = parts.length === 0;
  return {
    ok: true,
    upToDate,
    committed: local.committed,
    commit: headHash,
    commitMsg: local.commitMsg || '',
    pulled,
    pushed,
    via: pushVia,
    paths: local.paths,
    rows: local.rows,
    resolvedConflicts,
    clearedRedoIds: local.clearedRedoIds,
    message: upToDate ? '已与 GitHub 保持最新，无新增或待拉取变更' : `同步完成：${parts.join('，')}`,
  };
}

function shortHash(out) {
  const m = /\[[^\]]+\s+([0-9a-f]{7,})]/.exec(String(out || ''));
  return m ? m[1] : '';
}

module.exports = {
  gitRun,
  commitLocalManaged,
  commitAndPush,
  pullOnly,
  syncWithGitHub,
  parseStatusZ,
  walkProblems,
  isProblemPath,
  isProblemDeletion,
  isNotePath,
  commitMessage,
  today,
  shortHash,
};
