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

  console.log(`\n${passed} 通过, ${failures.length} 失败`);
  if (failures.length) process.exit(1);
})();
