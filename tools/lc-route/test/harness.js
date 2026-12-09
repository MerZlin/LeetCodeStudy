#!/usr/bin/env node
'use strict';
// 纯逻辑测试，不需要 VSCode。用法: node tools/lc-route/test/harness.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const core = require('../src/core');
const data = require('../src/data');
const stagefolders = require('../src/stagefolders');
const readme = require('../src/readme');
const commit = require('../src/commit');
const statefile = require('../src/statefile');

const repoRoot = path.resolve(__dirname, '..', '..', '..');
let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (e) {
    failures.push({ name, error: e });
    console.log(`  FAIL ${name}\n       ${e.message}`);
  }
}

function walk(dir, exts, acc = []) {
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      walk(p, exts, acc);
    } else if (exts.some((x) => p.toLowerCase().endsWith(x))) {
      acc.push({ path: p, mtime: fs.statSync(p).mtimeMs });
    }
  }
  return acc;
}

console.log('纯逻辑：');

test('indexLocal 取题号、忽略非数字文件名、同题保留最新', () => {
  const local = core.indexLocal([
    { path: 'a/72.编辑距离.cpp', mtime: 10 },
    { path: 'b/72.编辑距离.cpp', mtime: 20 },
    { path: 'c/readme.md' },
    { path: 'd/1.两数之和.cpp', mtime: 5 },
  ]);
  assert.strictEqual(local.size, 2);
  assert.strictEqual(local.get('72').path, 'b/72.编辑距离.cpp');
  assert.ok(local.has('1'));
});

test('indexNotes 解析「### 题号. 题名」并记录行号', () => {
  const notes = core.indexNotes([
    { file: 'n.md', text: '# 头\n\n### 53. 最大子数组和\n- 内容\n### 15. 三数之和\n' },
  ]);
  assert.strictEqual(notes.get('53').line, 2);
  assert.strictEqual(notes.get('53').heading, '最大子数组和');
  assert.strictEqual(notes.get('15').line, 4);
});

test('buildStateMap 状态优先级 ac > notac > 本地 > 未做', () => {
  const map = core.buildStateMap({
    cache: [
      { fid: 1, name: '两数之和', slug: 'two-sum', level: 'Easy', state: 'ac' },
      { fid: 2, name: '两数相加', level: 'Medium', state: 'notac' },
      { fid: 3, name: '无重复字符', level: 'Medium', state: null },
      { fid: 4, name: '未做过', level: 'Hard', state: null },
    ],
    local: core.indexLocal([{ path: 'x/3.无重复字符.cpp', mtime: 1 }, { path: 'x/4.未做过.cpp', mtime: 1 }]),
    notes: core.indexNotes([{ file: 'n.md', text: '### 4. 未做过\n' }]),
  });
  assert.strictEqual(map.get('1').status, 'ac');
  assert.strictEqual(map.get('2').status, 'attempted');
  assert.strictEqual(map.get('3').status, 'local');
  assert.strictEqual(map.get('4').status, 'local');
  assert.strictEqual(map.get('4').note.file, 'n.md');
  assert.strictEqual(map.get('4').level, 'Hard');
});

test('buildStateMap 支持 redoIds 屏蔽历史 AC 标记', () => {
  const map = core.buildStateMap({
    cache: [
      { fid: 167, name: '两数之和 II', level: 'Medium', state: 'ac' },
      { fid: 125, name: '验证回文串', level: 'Easy', state: 'ac' },
      { fid: 344, name: '反转字符串', level: 'Easy', state: 'ac' },
    ],
    local: core.indexLocal([{ path: 'x/125.验证回文串.cpp', mtime: 1 }]),
    redoIds: [167, 125],
  });
  assert.strictEqual(map.get('167').redo, true);
  assert.strictEqual(map.get('167').status, 'todo');
  assert.strictEqual(map.get('125').redo, true);
  assert.strictEqual(map.get('125').status, 'local');
  assert.strictEqual(map.get('344').redo, false);
  assert.strictEqual(map.get('344').status, 'ac');
});

test('buildStateMap 支持在无 LeetCode 缓存时用 acIds/notacIds 快照兜底，且仍受 redoIds 屏蔽', () => {
  const map = core.buildStateMap({
    cache: [],
    local: new Map(),
    redoIds: [15],
    acIds: [15, 344],
    notacIds: [20, 344],
  });
  assert.strictEqual(map.get('344').status, 'ac');
  assert.strictEqual(map.get('344').acFromSnapshot, true);
  assert.strictEqual(map.get('20').status, 'attempted');
  assert.strictEqual(map.get('15').redo, true);
  assert.strictEqual(map.get('15').status, 'todo');
});

test('statefile 读写幂等、AC 合并、三路集合合并保留双方增删', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-sf-'));
  const file = path.join(dir, '.lc-route-state.json');
  try {
    const w1 = statefile.writeStateFile(file, {
      redoIds: [15, 1, 15],
      skippedIds: [100],
      recentIds: [345, 167, 345],
      acIds: [1, 345],
      notacIds: [1, 20],
    });
    assert.strictEqual(w1.changed, true);
    assert.deepStrictEqual(w1.state.redoIds, [1, 15]);
    assert.deepStrictEqual(w1.state.notacIds, [20]);

    // 相同语义数据再写不产生磁盘变更
    const w2 = statefile.writeStateFile(file, {
      redoIds: [15, 1],
      skippedIds: [100],
      recentIds: [345, 167],
      acIds: [345, 1],
      notacIds: [20],
    });
    assert.strictEqual(w2.changed, false);

    // 三路合并：base=[1,15,20]，远端删 1 增 30，本地删 15 增 40 -> 保留 20/30/40
    const merged = statefile.mergeStates3Way(
      { redoIds: [1, 15, 20], skippedIds: [100], acIds: [1] },
      { updatedAt: '2026-12-09T10:00:00.000Z', redoIds: [15, 20, 30], skippedIds: [], recentIds: [704, 1], acIds: [1, 704], notacIds: [99] },
      { updatedAt: '2026-12-09T11:00:00.000Z', redoIds: [1, 20, 40], skippedIds: [100, 200], recentIds: [167, 1], acIds: [1, 167, 99], notacIds: [] }
    );
    assert.deepStrictEqual(merged.redoIds, [20, 30, 40]);
    assert.deepStrictEqual(merged.skippedIds, [200]);
    assert.deepStrictEqual(merged.acIds, [1, 99, 167, 704]);
    assert.deepStrictEqual(merged.notacIds, []);
    assert.deepStrictEqual(merged.recentIds, [167, 1, 704]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('readme.mergeReadmes 自动合并双端刷题日志并重建索引', () => {
  const remote = [
    '# 标题',
    '',
    '<!-- lc-route:index:start -->',
    'old',
    '<!-- lc-route:index:end -->',
    '',
    '## 刷题日志',
    '',
    '### 2026-12-09',
    '',
    '| 题号 | 题名 | 阶段 |',
    '|------|------|------|',
    '| 1456 | 定长子串 | 01-滑动窗口与双指针 |',
    '',
  ].join('\n');
  const local = [
    '# 标题',
    '',
    '## 刷题日志',
    '',
    '### 2026-12-09',
    '',
    '| 题号 | 题名 | 阶段 |',
    '|------|------|------|',
    '| 167 | 两数之和 II | 01-滑动窗口与双指针 |',
    '',
  ].join('\n');
  const merged = readme.mergeReadmes({
    remoteReadme: remote,
    localReadme: local,
    files: [
      '已做题目/01-滑动窗口与双指针/1.1-基础/1456.定长子串.cpp',
      '已做题目/01-滑动窗口与双指针/3.2-相向双指针/167.两数之和 II.cpp',
    ],
  });
  assert.ok(merged.includes('共 2 题'));
  assert.ok(merged.includes('| 1456 | 定长子串 | 01-滑动窗口与双指针 |'));
  assert.ok(merged.includes('| 167 | 两数之和 II | 01-滑动窗口与双指针 |'));
});

test('routeStats 对同一题号只计一次', () => {
  const route = {
    chapters: [
      { title: 'c1', sections: [{ title: 's1', items: [{ id: 1 }, { id: 2 }] }] },
      { title: 'c2', sections: [{ title: 's2', items: [{ id: 1 }], optional: true }] },
    ],
  };
  const stateMap = new Map([
    ['1', { status: 'ac' }],
    ['2', { status: 'local' }],
  ]);
  const st = core.routeStats(route, stateMap);
  assert.strictEqual(st.total, 2);
  assert.strictEqual(st.ac, 1);
  assert.strictEqual(st.local, 1);
  assert.strictEqual(st.percent, 50);
});

test('nextProblem 严格按题单顺序，写过的也留在原地', () => {
  const route = {
    chapters: [
      {
        title: 'c',
        sections: [
          {
            title: 's',
            items: [{ id: 1 }, { id: 2 }, { id: 3 }],
          },
        ],
      },
    ],
  };
  const stateMap = new Map([
    ['1', { status: 'ac' }],
    ['2', { status: 'local' }],
  ]);
  // 2 写过但没通过：不能跳到后面还没做的 3
  assert.strictEqual(core.nextProblem(route, stateMap).id, 2);
  assert.strictEqual(core.nextProblem(route, stateMap, { skipIds: [2] }).id, 3);
  const info = core.nextProblemInfo(route, stateMap);
  assert.strictEqual(info.item.id, 2);
  assert.strictEqual(info.index, 2);
  assert.strictEqual(info.total, 3);
  assert.strictEqual(info.ac, 1);
  const all = new Map([
    ['1', { status: 'ac' }],
    ['2', { status: 'ac' }],
    ['3', { status: 'ac' }],
  ]);
  assert.strictEqual(core.nextProblem(route, all), null);
});

test('findItem 能按题号定位（字符串/数字都行）', () => {
  const routes = data.allRoutes(new Map(), 1400);
  const hit = core.findItem(routes, '704');
  assert.ok(hit, '应能找到 704 二分查找');
  assert.strictEqual(String(hit.item.id), '704');
  assert.ok(hit.route.name.length > 0);
});

test('新手村：七阶段、无重复、排除选做与超分题', () => {
  const routes = data.allRoutes(new Map(), 1400);
  const curr = routes.find((r) => r.id === 'curriculum');
  assert.ok(curr, '应存在新手村路线');
  assert.strictEqual(curr.chapters.length, 7);
  const ids = new Set();
  let dup = 0;
  let over = 0;
  let optional = 0;
  for (const ch of curr.chapters) {
    for (const sec of ch.sections) {
      for (const it of sec.items) {
        if (ids.has(String(it.id))) dup++;
        ids.add(String(it.id));
        if (it.score != null && it.score > 1400) over++;
        if (it.optional) optional++;
      }
    }
  }
  assert.strictEqual(dup, 0, '新手村内不应有重复题');
  assert.strictEqual(over, 0, '不应有超过阈值且带难度分的题');
  assert.strictEqual(optional, 0, '不应包含选做题');
  assert.ok(ids.size > 100, `新手村题目太少: ${ids.size}`);
});

test('新手村第 7 阶段只含 DP 前六章', () => {
  const routes = data.allRoutes(new Map(), 1400);
  const curr = routes.find((r) => r.id === 'curriculum');
  const dpStage = curr.chapters.find((c) => c.title.startsWith('7 '));
  assert.ok(dpStage);
  const titles = dpStage.sections.map((s) => s.title);
  assert.ok(titles.every((t) => /^(一、入门 DP|二、网格图 DP|三、背包|四、经典线性 DP|五、划分型 DP|六、状态机 DP)/.test(t)), titles.slice(0, 3).join(','));
});

console.log('\n语言表：');

const ld = require('../src/langdata');

test('17 种语言，id 与扩展名唯一', () => {
  assert.strictEqual(ld.LANGUAGES.length, 17);
  assert.strictEqual(new Set(ld.LANGUAGES.map((l) => l.id)).size, 17);
  assert.strictEqual(ld.extOf('cpp'), 'cpp');
  assert.strictEqual(ld.extOf('python3'), 'py');
  assert.strictEqual(ld.extOf('c++'), 'cpp');
  assert.strictEqual(ld.extOf('nonsense'), '');
  assert.strictEqual(ld.labelOf('cpp'), 'C++');
});

test('文件名规则：题号 + 中文题名 + 扩展名，非法字符替换', () => {
  assert.strictEqual(ld.fileNameFor(191, '位1的个数', 'cpp'), '191.位1的个数.cpp');
  assert.strictEqual(ld.fileNameFor(50, 'Pow(x, n)', 'python3'), '50.Pow(x, n).py');
  assert.strictEqual(ld.fileNameFor(1, 'a/b:c', 'java'), '1.a·b·c.java');
  assert.strictEqual(ld.fileNameFor(7, '', 'cpp'), '7.7.cpp');
});

test('从文件内容/文件名反推题号', () => {
  assert.strictEqual(ld.idFromPath('x/1.两数之和.cpp', '// @lc app=leetcode.cn id=1 lang=cpp'), '1');
  assert.strictEqual(ld.idFromPath('x/72.编辑距离.cpp', ''), '72');
  assert.strictEqual(ld.idFromPath('x/solution.cpp', ''), '');
});

test('同题多语言文件挑选：优先同目录', () => {
  const files = ['/a/704.binary-search.py', '/a/b/704.binary-search.py', '/a/704.other.cpp'];
  assert.strictEqual(ld.pickSibling(files, 704, 'py', '/a/b'), '/a/b/704.binary-search.py');
  assert.strictEqual(ld.pickSibling(files, 704, 'py', '/z'), '/a/704.binary-search.py');
  assert.strictEqual(ld.pickSibling(files, 704, 'rs', '/a'), null);
});

test('阶段归档：新手村 7 阶段 + 题单回落 + 未归类', () => {
  const map = stagefolders.buildStageMap(data.loadRoutes());
  assert.strictEqual(stagefolders.folderFor(53, map), '03-常用数据结构');
  assert.strictEqual(stagefolders.folderFor(222, map), '04-链表与二叉树');
  assert.strictEqual(stagefolders.folderFor(221, map), '07-动态规划');
  assert.strictEqual(stagefolders.folderFor(49, map), '10-贪心与思维');
  assert.strictEqual(stagefolders.folderFor(36, map), '99-未归类');
  assert.strictEqual(stagefolders.folderFor(99999, map), '99-未归类');
});

test('小节目录：编号取自题单 §，无小节时回落到章', () => {
  const map = stagefolders.buildStageMap(data.loadRoutes());
  assert.strictEqual(stagefolders.relDirFor(1456, map), '01-滑动窗口与双指针/1.1-基础');
  assert.strictEqual(stagefolders.relDirFor(15, map), '01-滑动窗口与双指针/3.2-相向双指针');
  assert.strictEqual(stagefolders.relDirFor(228, map), '01-滑动窗口与双指针/6-分组循环');
  assert.strictEqual(stagefolders.relDirFor(704, map), '02-二分算法/1.1-基础');
  assert.strictEqual(stagefolders.relDirFor(46, map), '06-回溯/4.4-排列型回溯');
  assert.strictEqual(stagefolders.relDirFor(70, map), '07-动态规划/1.1-爬楼梯');
  assert.strictEqual(stagefolders.relDirFor(36, map), '99-未归类');
  assert.strictEqual(stagefolders.sectionFolderName(2, '§2.1 越短越合法/求最长/最大', 0), '2.1-越短越合法-求最长-最大');
  assert.strictEqual(stagefolders.sectionFolderName(3, 'AND/OR LogTrick', 1), '3.2-AND-OR-LogTrick');
});

test('索引块幂等且按阶段/小节/题号排序', () => {
  const files = [
    '已做题目/03-常用数据结构/1.1-基础/53.最大子数组和.cpp',
    '已做题目/01-滑动窗口与双指针/1.1-基础/1456.定长子串中元音的最大数目.cpp',
    '已做题目/01-滑动窗口与双指针/3.2-相向双指针/15.三数之和.cpp',
  ];
  const block = readme.buildIndexBlock(files);
  assert.ok(block.includes('共 3 题'));
  assert.ok(block.includes('| 01-滑动窗口与双指针 | 3.2-相向双指针 | 15 | 三数之和 |'));
  assert.ok(block.indexOf('1456.定长子串中元音的最大数目') < block.indexOf('15.三数之和'));
  assert.ok(block.indexOf('15.三数之和') < block.indexOf('53.最大子数组和'));
  const doc = '# 标题\n\n## 刷题日志\n';
  const once = readme.replaceIndexBlock(doc, block);
  const twice = readme.replaceIndexBlock(once, block);
  assert.strictEqual(once, twice);
});

test('刷题日志同日合并且不重复登记', () => {
  const base = '# x\n\n## 刷题日志\n\n### 2026-11-09\n\n| 题号 | 题名 | 阶段 |\n|---|---|---|\n| 1456 | a | 01 |\n';
  const add = readme.addLogEntries(base, '2026-11-09', [
    { id: 643, title: 'b', folder: '01' },
    { id: 1456, title: 'a', folder: '01' },
  ]);
  assert.ok(add.includes('| 643 | b | 01 |'));
  assert.strictEqual((add.match(/^\|\s*1456\s*\|/gm) || []).length, 1);
});

test('git status -z 解析（含重命名）', () => {
  const out = '?? 已做题目/01/1.a.cpp\0R  已做题目/02/2.b.cpp\0好题/2.b.cpp\0';
  const entries = commit.parseStatusZ(out);
  assert.strictEqual(entries[0].xy, '??');
  assert.strictEqual(entries[1].path, '已做题目/02/2.b.cpp');
  assert.strictEqual(entries[1].orig, '好题/2.b.cpp');
});

test('commit message 限制长度', () => {
  const rows = [
    { id: 1, title: 'a' },
    { id: 2, title: 'b' },
    { id: 3, title: 'c' },
    { id: 4, title: 'd' },
  ];
  assert.ok(commit.commitMessage(rows).includes('等 4 题'));
});

console.log('\n题面面板（纯逻辑）：');

const { makeMock, install: installMockVscode } = require('./mock-vscode');
const restoreVscode = installMockVscode(makeMock({ workspaceRoot: repoRoot }));
const statement = require('../src/statement');
restoreVscode();

test('readFromCache 读取题面缓存并校对 fid 与 desc', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-stmt-cache-'));
  try {
    fs.writeFileSync(
      path.join(dir, '2379.minimum-recolors-to-get-k-consecutive-black-blocks.algorithms.json'),
      JSON.stringify({
        id: 2463,
        fid: '2379',
        name: '得到 K 个黑块的最少涂色次数',
        slug: 'minimum-recolors-to-get-k-consecutive-black-blocks',
        link: 'https://leetcode.cn/problems/minimum-recolors-to-get-k-consecutive-black-blocks/description/',
        level: 'Easy',
        percent: 64.57,
        likes: 204,
        tags: ['string', 'sliding-window'],
        desc: '<p>给你一个长度为 <code>n</code> 的字符串。</p>',
      })
    );
    const hit = statement.readFromCache(2379, 'minimum-recolors-to-get-k-consecutive-black-blocks', dir);
    assert.ok(hit && hit.ok);
    assert.strictEqual(hit.id, '2379');
    assert.strictEqual(hit.title, '得到 K 个黑块的最少涂色次数');
    assert.strictEqual(hit.difficulty, 'Easy');
    assert.deepStrictEqual(hit.tags, ['string', 'sliding-window']);
    assert.ok(hit.bodyHtml.includes('<code>n</code>'));
    assert.strictEqual(statement.readFromCache(999999, '', dir), null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('parseCliDescription 解析 CLI show -x 输出并识别会员题错误', () => {
  const sample = [
    '[713] 乘积小于 K 的子数组  ',
    '',
    'https://leetcode.cn/problems/subarray-product-less-than-k/description/',
    '',
    'Tags:   algorithms   array   two-pointers ',
    '',
    '* algorithms',
    '* Medium (54.41%)',
    '* Likes:    937',
    '* Dislikes: -',
    '* Testcase Example:  \'[10,5,2,6]\\n100\'',
    '',
    '<p>给定一个整数数组 <code>nums</code>。</p>',
  ].join('\n');
  const parsed = statement.parseCliDescription(sample, { id: 713, title: '乘积小于 K 的子数组', slug: 'subarray-product-less-than-k' });
  assert.ok(parsed.ok);
  assert.strictEqual(parsed.difficulty, 'Medium');
  assert.strictEqual(parsed.percent, 54.41);
  assert.strictEqual(parsed.likes, '937');
  assert.deepStrictEqual(parsed.tags, ['algorithms', 'array', 'two-pointers']);
  assert.ok(parsed.bodyHtml.includes('<code>nums</code>'));

  const locked = statement.parseCliDescription('[ERROR] failed to load locked problem!\n', { id: 1176 });
  assert.strictEqual(locked.ok, false);
  assert.strictEqual(locked.premium, true);

  const nonHtml = statement.parseCliDescription('class Solution {};\n', { id: 704 });
  assert.strictEqual(nonHtml.ok, false);
});

test('renderStatementHtml 渲染元信息并剔除 script 标签', () => {
  const html = statement.renderStatementHtml(
    {
      id: '713',
      title: '乘积小于 K 的子数组',
      slug: 'subarray-product-less-than-k',
      url: 'https://leetcode.cn/problems/subarray-product-less-than-k/description/',
      difficulty: 'Medium',
      percent: 54.41,
      likes: 937,
      tags: ['array', 'two-pointers'],
      bodyHtml: '<p>正文</p><script>alert(1)</script>',
    },
    { score: 1380, hasNote: true }
  );
  assert.ok(html.includes('713. 乘积小于 K 的子数组'));
  assert.ok(html.includes('中等'));
  assert.ok(html.includes('难度分 1380'));
  assert.ok(html.includes('two-pointers'));
  assert.ok(html.includes('查看经验笔记'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
});

console.log('\n真实数据：');

const routesFile = path.join(__dirname, '..', 'data', 'routes.json');
const routesData = JSON.parse(fs.readFileSync(routesFile, 'utf8'));
const cachePath = path.join(os.homedir(), '.lc', 'leetcode.cn', 'cache', 'problems.json');
const hasCache = fs.existsSync(cachePath);
const cache = hasCache ? JSON.parse(fs.readFileSync(cachePath, 'utf8')) : [];
const byFid = new Map(cache.map((p) => [String(p.fid), p]));

const localFiles = walk(path.join(repoRoot, '已做题目'), ['.cpp']);
const noteFiles = walk(path.join(repoRoot, '经验', 'leetcode'), ['.md']).map((f) => ({
  file: path.relative(repoRoot, f.path).replace(/\\/g, '/'),
  text: fs.readFileSync(f.path, 'utf8'),
}));
const stateMap = core.buildStateMap({
  cache,
  local: core.indexLocal(localFiles),
  notes: core.indexNotes(noteFiles),
});

test(`routes.json 结构完整（${routesData.routes.length} 条路线）`, () => {
  assert.strictEqual(routesData.routes.length, 12);
  for (const r of routesData.routes) {
    assert.ok(r.chapters.length > 0, `${r.id} 没有章节`);
    for (const ch of r.chapters) assert.ok(ch.sections.length > 0, `${r.id}/${ch.title} 没有小节`);
  }
});

test(`所有题号都能在 LeetCode 缓存里命中（${routesData.stats.totalItems} 条）`, () => {
  if (!hasCache) {
    console.log('       (跳过：本机没有 LeetCode 缓存)');
    return;
  }
  const missing = [];
  const seen = new Set();
  for (const r of routesData.routes) {
    for (const ch of r.chapters) for (const sec of ch.sections) for (const it of sec.items) {
      const key = String(it.id);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!byFid.has(key)) missing.push(it.id);
    }
  }
  assert.deepStrictEqual(missing, [], `缓存里找不到: ${missing.slice(0, 5).join(',')}`);
  assert.ok(seen.size > 2000, `唯一题号偏少: ${seen.size}`);
});

test(`本地题解索引（${localFiles.length} 个文件）`, () => {
  assert.ok(localFiles.length >= 30, `扫描到的 cpp 数量异常: ${localFiles.length}`);
  const routes = data.allRoutes(stateMap, 1400);
  const ids = localFiles.map((f) => path.basename(f.path).split('.')[0]);
  const hit = ids.map((id) => core.findItem(routes, id)).find(Boolean);
  assert.ok(hit, '本地题解里应至少有一道还在路线中（会员题已隐藏）');
});

test(`经验笔记卡片索引（${noteFiles.length} 篇）`, () => {
  const withNote = [...stateMap.values()].filter((s) => s.note).length;
  assert.ok(noteFiles.length >= 10, `笔记篇数异常: ${noteFiles.length}`);
  assert.ok(withNote >= 50, `带笔记卡片的题偏少: ${withNote}`);
});

test('通过状态来自 LeetCode 缓存', () => {
  if (!hasCache) {
    console.log('       (跳过：本机没有 LeetCode 缓存)');
    return;
  }
  const ac = [...stateMap.values()].filter((s) => s.status === 'ac').length;
  const cacheAc = cache.filter((p) => p.state === 'ac').length;
  assert.strictEqual(ac, cacheAc);
  console.log(`       AC ${ac} 题；本地有题解 ${[...stateMap.values()].filter((s) => s.file).length} 题`);
});

test('会员题从路线里隐藏，进度分母跟着变小', () => {
  if (!hasCache) {
    console.log('       (跳过：本机没有 LeetCode 缓存)');
    return;
  }
  let lockedItem = null;
  for (const r of routesData.routes) {
    for (const ch of r.chapters) for (const sec of ch.sections) for (const it of sec.items) {
      if (lockedItem) break;
      const c = byFid.get(String(it.id));
      if (c && c.locked) lockedItem = it;
    }
  }
  assert.ok(lockedItem, "题单里应有会员题");
  const id = String(lockedItem.id);
  const hidden = data.allRoutes(stateMap, 1400);
  assert.strictEqual(core.findItem(hidden, id), null, `${id} 是会员题，应被隐藏`);
  const shown = data.allRoutes(stateMap, 1400, { hidePremium: false });
  assert.ok(core.findItem(shown, id), "关掉 hidePremium 后应能看到会员题");
  const hiddenTotal = core.routeStats(hidden[0], stateMap).total;
  const shownTotal = core.routeStats(shown[0], stateMap).total;
  assert.ok(hiddenTotal < shownTotal, `新手村应少掉会员题: ${hiddenTotal} < ${shownTotal}`);
});

test('所有路线都能算出进度且不超过总数', () => {
  const routes = data.allRoutes(stateMap, 1400);
  for (const r of routes) {
    const st = core.routeStats(r, stateMap);
    assert.ok(st.total > 0, `${r.id} 题目数为 0`);
    assert.ok(st.ac <= st.total, `${r.id} AC 数超过总数`);
  }
});

console.log('\n样题置顶：');

test('prioritizeSectionSamples 将样题置顶并保留其余题目相对顺序', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const out = core.prioritizeSectionSamples(items, { ids: [3, 2], reason: '核心母题' });
  assert.deepStrictEqual(out.map((x) => x.id), [3, 1, 2]);
  assert.strictEqual(out[0].sample, true);
  assert.strictEqual(out[0].sampleReason, '核心母题');
  assert.strictEqual(out[1].sample, undefined);

  const fallback = core.prioritizeSectionSamples(items, { ids: [999, 2], reason: '备选' });
  assert.deepStrictEqual(fallback.map((x) => x.id), [2, 1, 3]);
  assert.strictEqual(fallback[0].sample, true);
});

test('samples.json 键与题号全部命中 routes.json 且不含会员题', () => {
  const samples = data.loadSamples();
  const keys = Object.keys(samples);
  assert.ok(keys.length > 200, `样题配置条数偏少: ${keys.length}`);
  const secMap = new Map();
  for (const r of routesData.routes) {
    for (const ch of r.chapters) {
      for (const sec of ch.sections) {
        secMap.set(core.sectionKey(r.id, ch.title, sec.title), sec.items);
      }
    }
  }
  for (const k of keys) {
    const items = secMap.get(k);
    assert.ok(items, `samples.json 找不到对应小节: ${k}`);
    const entry = samples[k];
    assert.ok(Array.isArray(entry.ids) && entry.ids.length > 0, `${k} 缺少 ids`);
    assert.ok(entry.reason && entry.reason.length > 0, `${k} 缺少 reason`);
    const idSet = new Set(items.map((x) => Number(x.id)));
    for (const id of entry.ids) {
      assert.ok(idSet.has(Number(id)), `${k} 中不存在题号 ${id}`);
      if (hasCache) {
        const c = byFid.get(String(id));
        assert.ok(!c || !c.locked, `${k} 的样题 ${id} 是会员题`);
      }
    }
  }
});

test('每节样题在新人村与完整题单中均排第一且带样题要点', () => {
  const routes = data.allRoutes(stateMap, 1400);
  const curr = routes.find((r) => r.id === 'curriculum');
  const sw = routes.find((r) => r.id === 'sliding-window');
  const bs = routes.find((r) => r.id === 'binary-search');
  const llt = routes.find((r) => r.id === 'linked-list-tree');
  const dp = routes.find((r) => r.id === 'dp');

  const findSec = (route, secSub) => {
    for (const ch of route.chapters) {
      for (const sec of ch.sections) {
        if (sec.title.includes(secSub)) return sec;
      }
    }
    return null;
  };

  const currRev = findSec(curr, '§3.1 反转字符串');
  assert.strictEqual(currRev.items[0].id, 345);
  assert.strictEqual(currRev.items[0].sample, true);
  assert.ok(currRev.items[0].sampleReason.length > 0);

  const swRev = findSec(sw, '§3.1 反转字符串');
  assert.strictEqual(swRev.items[0].id, 345);
  assert.strictEqual(findSec(sw, '§3.2 相向双指针').items[0].id, 167);
  assert.strictEqual(findSec(sw, '§3.5 原地修改').items[0].id, 26);
  assert.strictEqual(bs.chapters.find((c) => c.title === '四、其他').sections[0].items[0].id, 153);
  assert.strictEqual(findSec(llt, '§2.9 二叉搜索树').items[0].id, 98);
  assert.strictEqual(findSec(dp, '§6.1 买卖股票').items[0].id, 122);

  const rawRoutes = data.allRoutes(stateMap, 1400, { prioritizeSamples: false });
  const rawSw = rawRoutes.find((r) => r.id === 'sliding-window');
  assert.strictEqual(findSec(rawSw, '§3.1 反转字符串').items[0].id, 344);
});

console.log(`\n${passed} 通过, ${failures.length} 失败`);
if (failures.length) process.exit(1);
