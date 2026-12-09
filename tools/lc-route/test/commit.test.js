#!/usr/bin/env node
'use strict';
// 提交流水线测试：注入假 git + 临时仓库 + 本地 bare remote。
// 用法: node tools/lc-route/test/commit.test.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const commit = require('../src/commit');
const readme = require('../src/readme');
const statefile = require('../src/statefile');

const REL = '已做题目/01-滑动窗口与双指针/1.1-基础/1456.定长子串中元音的最大数目.cpp';

let passed = 0;
const failures = [];
async function t(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (e) {
    failures.push({ name, e });
    console.log(`  FAIL ${name}\n       ${e.message}`);
  }
}

function setupRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-commit-'));
  const abs = path.join(dir, ...REL.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(
    abs,
    '/*\n * @lc app=leetcode.cn id=1456 lang=cpp\n */\nclass Solution {};\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(dir, 'README.md'),
    '# t\n\n<!-- lc-route:index:start -->\n<!-- lc-route:index:end -->\n\n## 刷题日志\n',
    'utf8'
  );
  return dir;
}

(async () => {
  console.log('提交流水线（假 git）：');

  await t('先更新 README，再 add / commit / push', async () => {
    const dir = setupRepo();
    const calls = [];
    const fake = async (root, args) => {
      calls.push(args);
      if (args[0] === 'status') return { ok: true, out: '?? ' + REL + '\0' };
      if (args[0] === 'commit') return { ok: true, out: '[main abc1234] x' };
      return { ok: true, out: '' };
    };
    const res = await commit.commitAndPush({ repoRoot: dir, runGit: fake, now: new Date(2026, 10, 9) });
    assert.ok(res.ok, res.message);
    const text = fs.readFileSync(path.join(dir, 'README.md'), 'utf8');
    assert.ok(text.includes('共 1 题'));
    assert.ok(text.includes('| 01-滑动窗口与双指针 | 1.1-基础 | 1456 | 定长子串中元音的最大数目 |'));
    assert.ok(text.includes('### 2026-11-09'));
    assert.deepStrictEqual(calls.map((a) => a[0]), ['status', 'add', 'commit', 'push']);
    const commitCall = calls.find((a) => a[0] === 'commit');
    assert.ok(commitCall.includes('--'));
    assert.ok(commitCall.includes('README.md'));
    fs.rmSync(dir, { recursive: true, force: true });
  });

  await t('没有变更时跳过', async () => {
    const dir = setupRepo();
    const fake = async (root, args) => {
      if (args[0] === 'status') return { ok: true, out: '' };
      return { ok: true, out: '' };
    };
    // 先让 README 变成已同步状态
    const files = commit.walkProblems(dir);
    const synced = readme.syncReadme({
      readme: '# t\n\n<!-- lc-route:index:start -->\n<!-- lc-route:index:end -->\n\n## 刷题日志\n',
      files,
      date: '2026-11-09',
      newRows: files,
    });
    fs.writeFileSync(path.join(dir, 'README.md'), synced, 'utf8');
    const res = await commit.commitAndPush({ repoRoot: dir, runGit: fake });
    assert.ok(res.skipped, JSON.stringify(res));
    fs.rmSync(dir, { recursive: true, force: true });
  });

  console.log('\n提交流水线（真实 git + 本地 bare remote）：');

  await t('commit + push 到本地 bare 仓库', async () => {
    const dir = setupRepo();
    const bare = path.join(os.tmpdir(), 'lc-bare-' + Date.now() + '.git');
    const git = (cwd, args) => execFileSync('git', args, { cwd, stdio: 'pipe' }).toString('utf8');

    git(dir, ['init']);
    git(dir, ['config', 'user.email', 'test@example.com']);
    git(dir, ['config', 'user.name', 'test']);
    fs.writeFileSync(path.join(dir, 'README.md'), '# t\n\n## 刷题日志\n', 'utf8');
    git(dir, ['add', 'README.md']);
    git(dir, ['commit', '-m', 'init']);
    execFileSync('git', ['init', '--bare', bare], { stdio: 'pipe' });
    git(dir, ['remote', 'add', 'origin', bare]);
    git(dir, ['push', '-u', 'origin', 'HEAD']);

    const res = await commit.commitAndPush({ repoRoot: dir, now: new Date(2026, 10, 9) });
    assert.ok(res.ok, res.message);
    assert.ok(res.commit, '应返回 commit 短 hash');

    const remoteLog = execFileSync('git', ['--git-dir', bare, 'log', '--oneline'], { stdio: 'pipe' }).toString('utf8');
    assert.ok(remoteLog.trim().split('\n').length >= 2, remoteLog);
    const remoteFiles = execFileSync('git', ['-c', 'core.quotepath=false', '--git-dir', bare, 'ls-tree', '-r', '--name-only', 'HEAD'], { stdio: 'pipe' }).toString('utf8');
    assert.ok(remoteFiles.includes(REL), remoteFiles);
    assert.ok(remoteFiles.includes('README.md'));
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(bare, { recursive: true, force: true });
  });

  await t('双电脑并发分叉：自动三路合并 .lc-route-state.json 与 README，提交前清理重刷且不误清已删除题', async () => {
    const bare = path.join(os.tmpdir(), 'lc-bare-sync-' + Date.now() + '.git');
    const pcA = path.join(os.tmpdir(), 'lc-pcA-' + Date.now());
    const pcB = path.join(os.tmpdir(), 'lc-pcB-' + Date.now());
    const git = (cwd, args) => execFileSync('git', ['-c', 'core.quotepath=false', ...args], { cwd, stdio: 'pipe' }).toString('utf8');
    const writeFile = (root, rel, content) => {
      const abs = path.join(root, ...rel.split('/'));
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, content, 'utf8');
    };

    try {
      execFileSync('git', ['init', '--bare', bare], { stdio: 'pipe' });
      fs.mkdirSync(pcA, { recursive: true });
      git(pcA, ['init']);
      git(pcA, ['config', 'user.email', 'a@example.com']);
      git(pcA, ['config', 'user.name', 'pcA']);
      writeFile(pcA, 'README.md', '# t\n\n<!-- lc-route:index:start -->\n<!-- lc-route:index:end -->\n\n## 刷题日志\n');
      writeFile(pcA, '已做题目/01-滑动窗口与双指针/3.2-相向双指针/15.三数之和.cpp', 'class Solution {};\n');
      statefile.writeStateFile(path.join(pcA, '.lc-route-state.json'), {
        redoIds: [15, 167],
        skippedIds: [100],
        recentIds: [15],
        acIds: [1],
      });
      git(pcA, ['add', '-A']);
      git(pcA, ['commit', '-m', 'init']);
      git(pcA, ['remote', 'add', 'origin', bare]);
      git(pcA, ['push', '-u', 'origin', 'HEAD']);

      execFileSync('git', ['clone', bare, pcB], { stdio: 'pipe' });
      git(pcB, ['config', 'user.email', 'b@example.com']);
      git(pcB, ['config', 'user.name', 'pcB']);

      // PC B：做 1456、取消跳过 100、新增跳过 200、更新 AC，并同步上远端
      writeFile(pcB, REL, '/* @lc app=leetcode.cn id=1456 lang=cpp */\nclass Solution {};\n');
      statefile.writeStateFile(path.join(pcB, '.lc-route-state.json'), {
        redoIds: [15, 167],
        skippedIds: [200],
        recentIds: [1456, 15],
        acIds: [1, 1456],
      });
      const resB = await commit.syncWithGitHub({ repoRoot: pcB, now: new Date(2026, 11, 9, 10, 0) });
      assert.ok(resB.ok, resB.message);
      assert.strictEqual(resB.pushed, true);

      // PC A（未拉取 B 的提交）：删掉 15.cpp（准备重刷，15 必须保留在 redoIds！）、重刷完成 167.cpp（167 应在提交前移出 redoIds）、写经验笔记、放一个无关备份文件（不应被提交）
      fs.rmSync(path.join(pcA, '已做题目/01-滑动窗口与双指针/3.2-相向双指针/15.三数之和.cpp'));
      writeFile(pcA, '已做题目/01-滑动窗口与双指针/3.2-相向双指针/167.两数之和 II.cpp', '/* @lc app=leetcode.cn id=167 lang=cpp */\nclass Solution {};\n');
      writeFile(pcA, '经验/leetcode/01-数组.md', '### 167. 两数之和 II\n');
      writeFile(pcA, '旧版备份/15.三数之和.cpp', 'class Old {};\n');
      statefile.writeStateFile(path.join(pcA, '.lc-route-state.json'), {
        redoIds: [15, 167],
        skippedIds: [100],
        recentIds: [167, 15],
        acIds: [1, 167],
      });

      const resA = await commit.syncWithGitHub({ repoRoot: pcA, now: new Date(2026, 11, 9, 11, 0) });
      assert.ok(resA.ok, resA.message);
      assert.strictEqual(resA.pulled, 1, '应拉取到 PC B 的 1 个提交');
      assert.strictEqual(resA.pushed, true, '合并后应成功推送');
      assert.deepStrictEqual(resA.clearedRedoIds, [167], '只清理新增的 167，不能误清被删的 15');

      const mergedA = statefile.readStateFile(path.join(pcA, '.lc-route-state.json'));
      assert.deepStrictEqual(mergedA.redoIds, [15]);
      assert.deepStrictEqual(mergedA.skippedIds, [200]);
      assert.deepStrictEqual(mergedA.acIds, [1, 167, 1456]);
      const readmeA = fs.readFileSync(path.join(pcA, 'README.md'), 'utf8');
      assert.ok(readmeA.includes('共 2 题'), readmeA);
      assert.ok(readmeA.includes('1456'));
      assert.ok(readmeA.includes('167'));

      // 确认无关文件「旧版备份/」未被提交到远端
      const remoteFiles = execFileSync('git', ['-c', 'core.quotepath=false', '--git-dir', bare, 'ls-tree', '-r', '--name-only', 'HEAD'], { stdio: 'pipe' }).toString('utf8');
      assert.ok(remoteFiles.includes('经验/leetcode/01-数组.md'), '应同步经验笔记');
      assert.ok(!remoteFiles.includes('旧版备份/'), '不应提交无关目录');

      // PC B 再次一键同步（本地无改动）：仅拉取，不推空提交，状态与 PC A 完全一致
      const resB2 = await commit.syncWithGitHub({ repoRoot: pcB, now: new Date(2026, 11, 9, 12, 0) });
      assert.ok(resB2.ok, resB2.message);
      assert.strictEqual(resB2.pulled, 1);
      assert.strictEqual(resB2.pushed, false);
      const syncedB = statefile.readStateFile(path.join(pcB, '.lc-route-state.json'));
      assert.deepStrictEqual(syncedB.redoIds, [15]);
      assert.deepStrictEqual(syncedB.skippedIds, [200]);
      assert.deepStrictEqual(syncedB.acIds, [1, 167, 1456]);
      assert.ok(fs.existsSync(path.join(pcB, '已做题目/01-滑动窗口与双指针/3.2-相向双指针/167.两数之和 II.cpp')));
    } finally {
      fs.rmSync(pcA, { recursive: true, force: true });
      fs.rmSync(pcB, { recursive: true, force: true });
      fs.rmSync(bare, { recursive: true, force: true });
    }
  });

  await t('pullOnly 在本地状态文件有未提交改动时自动三路合并，不留冲突标记', async () => {
    const bare = path.join(os.tmpdir(), 'lc-bare-pull-' + Date.now() + '.git');
    const pcA = path.join(os.tmpdir(), 'lc-pullA-' + Date.now());
    const pcB = path.join(os.tmpdir(), 'lc-pullB-' + Date.now());
    const git = (cwd, args) => execFileSync('git', ['-c', 'core.quotepath=false', ...args], { cwd, stdio: 'pipe' }).toString('utf8');
    try {
      execFileSync('git', ['init', '--bare', bare], { stdio: 'pipe' });
      fs.mkdirSync(pcA, { recursive: true });
      git(pcA, ['init']);
      git(pcA, ['config', 'user.email', 'a@example.com']);
      git(pcA, ['config', 'user.name', 'pcA']);
      statefile.writeStateFile(path.join(pcA, '.lc-route-state.json'), { redoIds: [15, 34], acIds: [1] });
      git(pcA, ['add', '-A']);
      git(pcA, ['commit', '-m', 'init']);
      git(pcA, ['remote', 'add', 'origin', bare]);
      git(pcA, ['push', '-u', 'origin', 'HEAD']);

      execFileSync('git', ['clone', bare, pcB], { stdio: 'pipe' });
      git(pcB, ['config', 'user.email', 'b@example.com']);
      git(pcB, ['config', 'user.name', 'pcB']);

      // B 远端完成 34 重刷并推上去
      statefile.writeStateFile(path.join(pcB, '.lc-route-state.json'), { redoIds: [15], acIds: [1, 34] });
      git(pcB, ['add', '.lc-route-state.json']);
      git(pcB, ['commit', '-m', 'b']);
      git(pcB, ['push']);

      // A 本地未提交：把 72 加入待重刷
      statefile.writeStateFile(path.join(pcA, '.lc-route-state.json'), { redoIds: [15, 34, 72], acIds: [1] });

      const pr = await commit.pullOnly({ repoRoot: pcA });
      assert.ok(pr.ok, pr.message);
      assert.strictEqual(pr.pulled, 1);
      const afterA = statefile.readStateFile(path.join(pcA, '.lc-route-state.json'));
      assert.deepStrictEqual(afterA.redoIds, [15, 72], '应保留 A 新增的 72 并采纳 B 移除的 34');
      assert.deepStrictEqual(afterA.acIds, [1, 34]);
    } finally {
      fs.rmSync(pcA, { recursive: true, force: true });
      fs.rmSync(pcB, { recursive: true, force: true });
      fs.rmSync(bare, { recursive: true, force: true });
    }
  });

  await t('同一道 .cpp 代码文件双端冲突时安全回滚变基，不把仓库留在卡死状态', async () => {
    const bare = path.join(os.tmpdir(), 'lc-bare-conf-' + Date.now() + '.git');
    const pcA = path.join(os.tmpdir(), 'lc-confA-' + Date.now());
    const pcB = path.join(os.tmpdir(), 'lc-confB-' + Date.now());
    const git = (cwd, args) => execFileSync('git', ['-c', 'core.quotepath=false', ...args], { cwd, stdio: 'pipe' }).toString('utf8');
    try {
      execFileSync('git', ['init', '--bare', bare], { stdio: 'pipe' });
      fs.mkdirSync(pcA, { recursive: true });
      git(pcA, ['init']);
      git(pcA, ['config', 'user.email', 'a@example.com']);
      git(pcA, ['config', 'user.name', 'pcA']);
      const absA = path.join(pcA, ...REL.split('/'));
      fs.mkdirSync(path.dirname(absA), { recursive: true });
      fs.writeFileSync(absA, 'int x = 1;\n', 'utf8');
      fs.writeFileSync(path.join(pcA, 'README.md'), '# t\n\n## 刷题日志\n', 'utf8');
      git(pcA, ['add', '-A']);
      git(pcA, ['commit', '-m', 'init']);
      git(pcA, ['remote', 'add', 'origin', bare]);
      git(pcA, ['push', '-u', 'origin', 'HEAD']);

      execFileSync('git', ['clone', bare, pcB], { stdio: 'pipe' });
      git(pcB, ['config', 'user.email', 'b@example.com']);
      git(pcB, ['config', 'user.name', 'pcB']);
      fs.writeFileSync(path.join(pcB, ...REL.split('/')), 'int x = 2;\n', 'utf8');
      const rb = await commit.syncWithGitHub({ repoRoot: pcB });
      assert.ok(rb.ok, rb.message);

      fs.writeFileSync(absA, 'int x = 3;\n', 'utf8');
      const ra = await commit.syncWithGitHub({ repoRoot: pcA });
      assert.strictEqual(ra.ok, false);
      assert.strictEqual(ra.stage, 'conflict');
      assert.ok(!fs.existsSync(path.join(pcA, '.git', 'rebase-merge')), '冲突后必须安全回滚 rebase');
    } finally {
      fs.rmSync(pcA, { recursive: true, force: true });
      fs.rmSync(pcB, { recursive: true, force: true });
      fs.rmSync(bare, { recursive: true, force: true });
    }
  });

  console.log(`\n${passed} 通过, ${failures.length} 失败`);
  if (failures.length) process.exit(1);
})();
