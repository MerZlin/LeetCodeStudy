#!/usr/bin/env node
'use strict';
// 用 mock 的 vscode 真正加载 extension.js，跑激活 + 交互流程。
// 用法: node tools/lc-route/test/extension.test.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { makeMock, install } = require('./mock-vscode');
const statefile = require('../src/statefile');

const extRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(extRoot, '..', '..');
const pkg = JSON.parse(fs.readFileSync(path.join(extRoot, 'package.json'), 'utf8'));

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

(async () => {
  const tmpStateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-ext-state-'));
  const tmpStateFile = path.join(tmpStateDir, '.lc-route-state.json');
  const mock = makeMock({ workspaceRoot: repoRoot });
  mock.state.stateFile = tmpStateFile;
  const restore = install(mock);
  const extension = require(path.join(extRoot, 'extension.js'));

  const context = {
    subscriptions: [],
    extensionUri: mock.vscode.Uri.file(extRoot),
    globalState: {
      _v: new Map(),
      get(k) {
        return this._v.get(k);
      },
      async update(k, v) {
        this._v.set(k, v);
      },
    },
  };

  console.log('扩展加载：');
  await t('activate 不抛异常', async () => {
    await extension.activate(context);
  });

  await t('activate 时自动激活官方 LeetCode 插件以显示 Submit/Test CodeLens', async () => {
    assert.strictEqual(mock.state.officialExtension.isActive, true);
    assert.strictEqual(mock.state.officialExtension.activateCount, 1);
  });

  await t('package.json 里声明的命令全部注册了', async () => {
    const declared = pkg.contributes.commands.map((c) => c.command);
    const missing = declared.filter((id) => !mock.state.commands.has(id));
    assert.deepStrictEqual(missing, []);
  });

  await t('注册了总览 Webview 与路线树', async () => {
    assert.strictEqual(mock.state.treeView.id, 'lcRoute.routes');
    assert.strictEqual(mock.state.webviewProvider.id, 'lcRoute.dashboard');
  });

  await t('状态栏显示通过进度', async () => {
    assert.match(mock.state.statusBar.text, /灵神 \d+\/\d+/);
  });

  await t('状态栏显示当前题目', async () => {
    const cur = mock.state.statusBars.find((b) => b.command === 'lcRoute.nextProblem');
    assert.ok(cur, '应有「当前题目」状态栏项');
    assert.match(cur.text, /\$\(arrow-right\) \d+/);
    assert.match(cur.tooltip, /当前题目/);
  });

  console.log('\n路线树：');

  const tree = mock.state.treeView.provider;
  await t('根节点：新手村 + 12 条题单', async () => {
    const roots = tree.getChildren();
    assert.strictEqual(roots.length, 13);
    assert.strictEqual(roots[0].route.id, 'curriculum');
  });

  await t('新手村展开出 7 个阶段', async () => {
    const roots = tree.getChildren();
    const stages = tree.getChildren(roots[0]);
    assert.strictEqual(stages.length, 7);
  });

  await t('题目节点带图标、进度描述与点击命令', async () => {
    const roots = tree.getChildren();
    const stage = tree.getChildren(roots[0])[0];
    const section = tree.getChildren(stage)[0];
    const items = tree.getChildren(section);
    assert.ok(items.length > 0);
    const node = tree.getTreeItem(items[0]);
    assert.match(String(node.label), /^\d+\. /);
    assert.ok(node.iconPath && node.iconPath.id);
    assert.strictEqual(node.command.command, 'lcRoute.openProblem');
    assert.ok(String(node.description).length > 0);
  });

  await t('节点对象身份稳定（TreeView.reveal 依赖它）', async () => {
    const roots = tree.getChildren();
    assert.strictEqual(roots[0], tree.getChildren()[0]);
    assert.strictEqual(tree.nodeForRoute(roots[1].route), tree.nodeForRoute(roots[1].route));
    const stage = tree.getChildren(roots[0])[0];
    assert.strictEqual(stage, tree.getChildren(roots[0])[0]);
    const section = tree.getChildren(stage)[0];
    assert.strictEqual(section, tree.getChildren(stage)[0]);
    const problem = tree.getChildren(section)[0];
    assert.strictEqual(problem, tree.getChildren(section)[0]);
  });

  await t('路线树每节首题为精选样题并带「样题」标记与学习要点', async () => {
    const roots = tree.getChildren();
    const stage1 = tree.getChildren(roots[0])[0];
    const revSec = tree.getChildren(stage1).find((s) => s.section.title.includes('§3.1 反转字符串'));
    assert.ok(revSec, '应找到 §3.1 反转字符串');
    const items = tree.getChildren(revSec);
    assert.strictEqual(Number(items[0].item.id), 345);
    const node = tree.getTreeItem(items[0]);
    assert.match(String(node.description), /^样题/);
    assert.match(String(node.tooltip.value), /本节样题/);
  });

  await t('隐藏已完成时不再出现 AC 题目', async () => {
    mock.state.hideSolved = true;
    tree.refresh();
    const roots = tree.getChildren();
    const stages = tree.getChildren(roots[0]);
    let acSeen = 0;
    for (const st of stages) {
      for (const sec of tree.getChildren(st)) {
        for (const it of tree.getChildren(sec)) {
          const stt = it.state;
          if (stt && stt.status === 'ac') acSeen++;
        }
      }
    }
    mock.state.hideSolved = false;
    tree.refresh();
    assert.strictEqual(acSeen, 0);
  });

  console.log('\n总览 Webview：');

  await t('渲染出进度条与路线名', async () => {
    const view = {
      webview: { options: {}, onDidReceiveMessage: () => ({}), html: '' },
      onDidDispose: () => ({}),
    };
    mock.state.webviewProvider.provider.resolveWebviewView(view);
    const html = view.webview.html;
    assert.ok(html.includes('新手村'));
    assert.ok(html.includes('滑动窗口与双指针'));
    assert.ok(html.includes('当前题目'));
    assert.ok(/data-next-id="\d+"/.test(html));
    assert.ok(html.includes('跳过该题'));
    assert.ok(html.includes('查看当前题面'));
    assert.ok(html.includes('class="bar'));
    assert.ok(html.includes('一键同步 GitHub'));
    assert.ok(html.includes('提交并推送'));
    assert.ok(html.includes('Content-Security-Policy'));
    mock.state.lastHtml = html;
  });

  await t('Webview 数据里的 AC 数与缓存一致', async () => {
    const cachePath = path.join(require('os').homedir(), '.lc', 'leetcode.cn', 'cache', 'problems.json');
    const cacheAc = JSON.parse(fs.readFileSync(cachePath, 'utf8')).filter((p) => p.state === 'ac').length;
    const m = /AC (\d+)）/.exec(mock.state.lastHtml);
    assert.ok(m, '页面上应写出缓存里的 AC 数');
    assert.strictEqual(Number(m[1]), cacheAc);
  });

  console.log('\n交互：');

  await t('点有本地文件的题目 -> 直接打开本地文件（中间列）并右侧显示题面', async () => {
    const os = require('os');
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const cliDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-cli-stmt-'));
    const cli = path.join(cliDir, 'leetcode.js');
    fs.writeFileSync(
      cli,
      "const id = process.argv[3];\nprocess.stdout.write('[' + id + '] 定长子串中元音的最大数目\\n\\nhttps://leetcode.cn/problems/maximum-number-of-vowels-in-a-substring-of-given-length/description/\\n\\n* algorithms\\n* Medium (62.0%)\\n* Testcase Example: \"\"\\n<p>定长子串题面</p>\\n');\n"
    );
    const realFind = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => cli;
    const before = mock.state.openedDocs.length;
    try {
      await mock.state.commands.get('lcRoute.openProblem')({ id: 1456, title: '定长子串中元音的最大数目', slug: 'maximum-number-of-vowels-in-a-substring-of-given-length' });
      assert.strictEqual(mock.state.openedDocs.length, before + 1);
      const opened = mock.state.openedDocs.at(-1);
      assert.match(opened.file, /1456\.定长子串中元音的最大数目\.cpp$/);
      assert.strictEqual(opened.opts.viewColumn, mock.vscode.ViewColumn.One);
      assert.strictEqual(mock.state.webviewPanels.length, 1);
      const panel = mock.state.webviewPanels[0];
      assert.strictEqual(panel.viewType, 'lcRoute.statement');
      assert.strictEqual(panel.viewColumn, mock.vscode.ViewColumn.Two);
      assert.strictEqual(panel.preserveFocus, true);
      assert.ok(panel.webview.html.includes('1456. 定长子串中元音的最大数目'));
    } finally {
      cfg.findLeetCodeCli = realFind;
      fs.rmSync(cliDir, { recursive: true, force: true });
    }
  });

  await t('连续打开第二道题复用右侧题面面板；关闭 previewOnOpen 时不打开右侧面板', async () => {
    const os = require('os');
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const cliDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-cli-reuse-'));
    const cli = path.join(cliDir, 'leetcode.js');
    fs.writeFileSync(
      cli,
      "const id = process.argv[3];\nprocess.stdout.write('[' + id + '] 题目' + id + '\\n\\nhttps://leetcode.cn/problems/p/description/\\n\\n* algorithms\\n* Easy (50.0%)\\n* Testcase Example: \"\"\\n<p>题面 ' + id + '</p>\\n');\n"
    );
    const realFind = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => cli;
    try {
      const panelCountBefore = mock.state.webviewPanels.length;
      const panel = mock.state.webviewPanels.at(-1);
      const revealsBefore = panel.revealCalls.length;
      await mock.state.commands.get('lcRoute.openProblem')({ id: 643, title: '子数组最大平均数 I', slug: 'maximum-average-subarray-i' });
      assert.strictEqual(mock.state.webviewPanels.length, panelCountBefore, '应复用同一个右侧面板');
      assert.strictEqual(panel.revealCalls.length, revealsBefore + 1);
      assert.deepStrictEqual(panel.revealCalls.at(-1), { viewColumn: mock.vscode.ViewColumn.Two, preserveFocus: true });
      assert.strictEqual(panel.title, '643. 子数组最大平均数 I');
      assert.ok(panel.webview.html.includes('643. 子数组最大平均数 I') || panel.webview.html.includes('643. 题目643'));

      mock.state.previewOnOpen = false;
      const revealsWhenOff = panel.revealCalls.length;
      await mock.state.commands.get('lcRoute.openProblem')({ id: 1456, title: '定长子串中元音的最大数目', slug: 'maximum-number-of-vowels-in-a-substring-of-given-length' });
      assert.strictEqual(panel.revealCalls.length, revealsWhenOff, 'previewOnOpen 为 false 时不应自动刷新/打开右侧面板');
    } finally {
      mock.state.previewOnOpen = undefined;
      cfg.findLeetCodeCli = realFind;
      fs.rmSync(cliDir, { recursive: true, force: true });
    }
  });

  await t('点没有本地文件、CLI 也不可用 -> 退回官方 leetcode.showProblem', async () => {
    const id = 704;
    const created = path.join(repoRoot, '.build', `tmp-${id}`, `${id}.test-problem.cpp`);
    fs.mkdirSync(path.dirname(created), { recursive: true });
    fs.writeFileSync(created, 'class Solution {};\n');
    mock.state.onCreateProblemFile = (node) => {
      mock.state.extraFiles.push(created);
      assert.strictEqual(node.id, String(id));
    };
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const realFind = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => null;
    const before = mock.state.executed.filter((e) => e.id === 'leetcode.showProblem').length;
    try {
      await mock.state.commands.get('lcRoute.openProblem')({ id, title: '临时题', slug: 'test-problem' });
    } finally {
      cfg.findLeetCodeCli = realFind;
      mock.state.onCreateProblemFile = null;
      fs.rmSync(path.dirname(created), { recursive: true, force: true });
    }
    const after = mock.state.executed.filter((e) => e.id === 'leetcode.showProblem').length;
    assert.strictEqual(after, before + 1, '应调用一次官方插件命令');
  });

  await t('点没有本地文件的题目 -> 直接生成到阶段/小节目录', async () => {
    const os = require('os');
    const id = 704;
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const { buildStageMap, folderPath } = require(path.join(extRoot, 'src', 'stagefolders'));
    const routesData = require(path.join(extRoot, 'data', 'routes.json'));
    const dir = folderPath(repoRoot, id, buildStageMap(routesData));
    assert.match(dir.replace(/\\/g, '/'), /已做题目\/02-二分算法\/1\.1-基础$/);

    const cliDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-cli-'));
    const cli = path.join(cliDir, 'leetcode.js');
    fs.writeFileSync(
      cli,
      "const id = process.argv[3];\nprocess.stdout.write('/*\\n * @lc app=leetcode.cn id=' + id + ' lang=cpp\\n */\\n\\n// @lc code=start\\nclass Solution {};\\n// @lc code=end\\n');\n"
    );
    const realFind = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => cli;
    const beforeShow = mock.state.executed.filter((e) => e.id === 'leetcode.showProblem').length;
    let file = '';
    try {
      await mock.state.commands.get('lcRoute.openProblem')({ id, title: '二分查找', slug: 'binary-search' });
      const made = fs.readdirSync(dir).filter((f) => /^704\./.test(f));
      assert.strictEqual(made.length, 1, '应在小节目录里生成一个文件：' + made.join(','));
      file = path.join(dir, made[0]);
      assert.match(fs.readFileSync(file, 'utf8'), /@lc\s+app=leetcode\.cn\s+id=704/);
      assert.match(mock.state.openedDocs.at(-1).file, /704\./);
    } finally {
      cfg.findLeetCodeCli = realFind;
      if (file) fs.rmSync(file, { force: true });
      fs.rmSync(cliDir, { recursive: true, force: true });
    }
    const afterShow = mock.state.executed.filter((e) => e.id === 'leetcode.showProblem').length;
    assert.strictEqual(afterShow, beforeShow, '不该再让官方插件落到仓库根');
  });

  await t('打开题目会记入最近打开', async () => {
    const recent = context.globalState.get('lcRoute.recent');
    assert.ok(Array.isArray(recent) && recent.length > 0);
    assert.strictEqual(String(recent[0]), '704');
  });

  await t('打开 Markdown 笔记卡片定位到对应行', async () => {
    const before = mock.state.openedDocs.length;
    await mock.state.commands.get('lcRoute.openNote')({ id: 72 });
    assert.strictEqual(mock.state.openedDocs.length, before + 1);
    const doc = mock.state.openedDocs.at(-1);
    assert.match(doc.file, /经验[\\/]leetcode[\\/]07-动态规划\.md$/);
    assert.ok(doc.opts.selection.start.line >= 0);
  });

  await t('刷新命令不报错并且能重建树', async () => {
    await mock.state.commands.get('lcRoute.refresh')();
    assert.ok(mock.state.shownMessages.some(([, m]) => /已刷新/.test(m)));
  });

  await t('复制链接写出 leetcode.cn 地址', async () => {
    await mock.state.commands.get('lcRoute.copyLink')({ id: 72, title: '编辑距离', slug: 'edit-distance' });
    const clip = mock.state.executed.filter((e) => e.id === 'clipboard').at(-1);
    assert.strictEqual(clip.args[0], 'https://leetcode.cn/problems/edit-distance/');
  });

  await t('传给官方插件的节点带齐 tags/companies（Webview 会 .map）', async () => {
    const { duckNode } = require(path.join(extRoot, 'src', 'leetcode.js'));
    const node = duckNode({ id: 1456, title: '定长子串中元音的最大数目', slug: 'maximum-number-of-vowels-in-a-substring-of-given-length' }, { level: 'Medium', percent: 62.1 });
    assert.ok(Array.isArray(node.tags), 'tags 必须是数组');
    assert.ok(Array.isArray(node.companies), 'companies 必须是数组');
    assert.strictEqual(node.id, '1456');
    assert.strictEqual(node.name, '定长子串中元音的最大数目');
    assert.strictEqual(node.difficulty, 'Medium');
    assert.strictEqual(node.passRate, '62.10%');
  });

  await t('按官方源码核对字段契约（升级后自动暴露缺字段）', async () => {
    const os = require('os');
    const extBase = path.join(os.homedir(), '.vscode', 'extensions');
    let dir = null;
    try {
      dir = fs.readdirSync(extBase).filter((d) => /^leetcode\.vscode-leetcode-/.test(d)).sort().reverse()[0];
    } catch {
      /* 没装官方插件就跳过 */
    }
    if (!dir) {
      console.log('       (跳过：没装 LeetCode 官方插件)');
      return;
    }
    const src = fs.readFileSync(path.join(extBase, dir, 'out', 'src', 'webview', 'leetCodePreviewProvider.js'), 'utf8');
    const fields = new Set([...src.matchAll(/problem\.(\w+)/g)].map((m) => m[1]));
    assert.ok(fields.size >= 3, '没解析到 parseDescription 用到的字段：' + [...fields]);
    const { duckNode } = require(path.join(extRoot, 'src', 'leetcode.js'));
    const node = duckNode({ id: 1, title: 't', slug: 's' }, {});
    const missing = [...fields].filter((f) => node[f] === undefined);
    assert.deepStrictEqual(missing, [], '节点缺字段：' + missing.join(','));
    const mapped = [...src.matchAll(/this\.description\.(\w+)\.map\(/g)].map((m) => m[1]);
    for (const f of mapped) assert.ok(Array.isArray(node[f]), f + ' 必须是数组');
  });

  await t('「查看题面」在右侧分栏打开题面面板', async () => {
    const os = require('os');
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const cliDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-cli-preview-'));
    const cli = path.join(cliDir, 'leetcode.js');
    fs.writeFileSync(
      cli,
      "process.stdout.write('[1] 两数之和\\n\\nhttps://leetcode.cn/problems/two-sum/description/\\n\\n* algorithms\\n* Easy (52.0%)\\n* Testcase Example: \"\"\\n<p>两数之和题面</p>\\n');\n"
    );
    const realFind = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => cli;
    try {
      await mock.state.commands.get('lcRoute.previewProblem')({ id: 1, title: '两数之和', slug: 'two-sum' });
      const panel = mock.state.webviewPanels.at(-1);
      assert.ok(panel, '应创建或复用右侧题面面板');
      assert.strictEqual(panel.viewType, 'lcRoute.statement');
      assert.strictEqual(panel.viewColumn, mock.vscode.ViewColumn.Two);
      assert.ok(panel.webview.html.includes('1. 两数之和'));
      assert.ok(panel.webview.html.includes('本节样题'));
      assert.ok(panel.webview.html.includes('样题要点'));
    } finally {
      cfg.findLeetCodeCli = realFind;
      fs.rmSync(cliDir, { recursive: true, force: true });
    }
  });

  console.log('\n语言切换：');

  await t('状态栏显示当前默认语言', async () => {
    const langBar = mock.state.statusBars.find((b) => b.command === 'lcRoute.switchLanguage');
    assert.ok(langBar, '应有第二个状态栏项');
    assert.match(langBar.text, /C\+\+/);
    assert.strictEqual(langBar.command, 'lcRoute.switchLanguage');
  });

  await t('切换默认语言写入 leetcode.defaultLanguage', async () => {
    mock.state.nextQuickPick = (items) => items.find((i) => i.lang === 'python3');
    await mock.state.commands.get('lcRoute.switchLanguage')();
    assert.strictEqual(mock.state.leetcodeSettings.defaultLanguage, 'python3');
    const upd = mock.state.configUpdates.at(-1);
    assert.deepStrictEqual(upd.slice(0, 2), ['defaultLanguage', 'python3']);
    assert.match(mock.state.statusBars.find((b) => b.command === 'lcRoute.switchLanguage').text, /Python 3/);
  });

  await t('两种语言之间来回切换', async () => {
    await mock.state.commands.get('lcRoute.toggleLanguage')(); // python3 -> cpp
    assert.strictEqual(mock.state.leetcodeSettings.defaultLanguage, 'cpp');
    await mock.state.commands.get('lcRoute.toggleLanguage')(); // cpp -> python3
    assert.strictEqual(mock.state.leetcodeSettings.defaultLanguage, 'python3');
  });

  await t('用已有语言文件打开本题', async () => {
    const os = require('os');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-route-lang-'));
    const py = path.join(dir, '704.binary-search.py');
    fs.writeFileSync(py, 'class Solution:\n    pass\n');
    mock.state.extraFiles.push(py);
    mock.state.leetcodeSettings.defaultLanguage = 'python3';
    mock.state.nextQuickPick = (items) => items.find((i) => i.lang === 'python3');
    const before = mock.state.openedDocs.length;
    await mock.state.commands.get('lcRoute.openInLanguage')({ id: 704, title: '二分查找', slug: 'binary-search' });
    assert.strictEqual(mock.state.openedDocs.length, before + 1);
    assert.strictEqual(mock.state.openedDocs.at(-1).file, py);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  await t('新题文件自动移进阶段文件夹', async () => {
    const os = require('os');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-relocate-'));
    const src = path.join(dir, '1456.test.cpp');
    fs.writeFileSync(src, '/* @lc app=leetcode.cn id=1456 lang=cpp */\nclass Solution {};\n');
    const relocate = require(path.join(extRoot, 'src', 'relocate'));
    const { buildStageMap } = require(path.join(extRoot, 'src', 'stagefolders'));
    const routesData = require(path.join(extRoot, 'data', 'routes.json'));
    const res = await relocate.relocateOne(mock.vscode.Uri.file(src), {
      repoRoot: dir,
      stageMap: buildStageMap(routesData),
    });
    assert.ok(res.moved, JSON.stringify(res));
    const rel = path.relative(dir, res.to).replace(/\\/g, '/');
    assert.strictEqual(rel, '已做题目/01-滑动窗口与双指针/1.1-基础/1456.test.cpp');
    assert.ok(fs.existsSync(res.to));
    fs.rmSync(dir, { recursive: true, force: true });
  });

  await t('只移动题解文件，不动普通源文件', async () => {
    const relocate = require(path.join(extRoot, 'src', 'relocate'));
    assert.strictEqual(relocate.shouldRelocate('1456.foo.cpp'), true);
    assert.strictEqual(relocate.shouldRelocate('已做题目/1456.foo.cpp'), true);
    assert.strictEqual(relocate.shouldRelocate('已做题目/01-滑动窗口与双指针/1456.foo.cpp'), true);
    assert.strictEqual(relocate.shouldRelocate('已做题目/01-滑动窗口与双指针/1.1-基础/1456.foo.cpp'), false);
    assert.strictEqual(relocate.shouldRelocate('tools/1456.foo.cpp'), false);
  });

  await t('跳过该题 -> 树里标记、当前题目前进，取消后复原', async () => {
    const curBar = () => mock.state.statusBars.find((b) => b.command === 'lcRoute.nextProblem');
    const idOf = (bar) => Number(/(\d+)/.exec(bar.text)[1]);
    const beforeId = idOf(curBar());

    // 树上的跳过按钮走的是「只标记、不前进」这条命令
    await mock.state.commands.get('lcRoute.skipProblem')({ id: beforeId });
    const afterBar = curBar();
    assert.notStrictEqual(idOf(afterBar), beforeId, '跳过后当前题目应换成下一道');
    assert.ok((context.globalState.get('lcRoute.skipped') || []).map(Number).includes(beforeId));

    // 树节点应带「已跳过」
    const roots = tree.getChildren();
    let marked = null;
    for (const stage of tree.getChildren(roots[0])) {
      for (const sec of tree.getChildren(stage)) {
        for (const pro of tree.getChildren(sec)) {
          if (Number(pro.item.id) === beforeId) marked = tree.getTreeItem(pro);
        }
      }
    }
    assert.ok(marked, '应在新手村里找到这道题');
    assert.match(String(marked.description), /已跳过/);
    assert.match(String(marked.contextValue), /lcSkipped/);

    await mock.state.commands.get('lcRoute.unskipProblem')({ id: beforeId });
    assert.strictEqual(idOf(curBar()), beforeId, '取消跳过后应回到这道题');
    assert.deepStrictEqual(context.globalState.get("lcRoute.skipped") || [], []);
  });

  await t('总览「跳过该题」会跳过并打开下一道', async () => {
    const os = require('os');
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const cliDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-cli-skip-'));
    const cli = path.join(cliDir, 'leetcode.js');
    fs.writeFileSync(
      cli,
      "const id = process.argv[3];\nprocess.stdout.write('/*\\n * @lc app=leetcode.cn id=' + id + ' lang=cpp\\n */\\n\\n// @lc code=start\\nclass Solution {};\\n// @lc code=end\\n');\n"
    );
    const real = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => cli;
    const snapshot = new Set();
    const seen = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, e.name);
        if (e.isDirectory()) seen(abs);
        else if (e.name.endsWith('.cpp')) snapshot.add(abs);
      }
    };
    seen(path.join(repoRoot, '已做题目'));

    let view;
    const opened = [];
    try {
      view = {
        webview: { options: {}, onDidReceiveMessage: (cb) => { view.handler = cb; return { dispose() {} }; }, html: '' },
        onDidDispose: () => ({}),
      };
      mock.state.webviewProvider.provider.resolveWebviewView(view);
      const curBar = () => mock.state.statusBars.find((b) => b.command === 'lcRoute.nextProblem');
      const idOf = (bar) => Number(/(\d+)/.exec(bar.text)[1]);
      const beforeId = idOf(curBar());
      const docsBefore = mock.state.openedDocs.length;
      await view.handler({ type: 'skip' });
      assert.ok(mock.state.openedDocs.length > docsBefore, '跳过后应直接打开下一道');
      assert.notStrictEqual(idOf(curBar()), beforeId);
      assert.ok((context.globalState.get('lcRoute.skipped') || []).map(Number).includes(beforeId));
      for (const d of mock.state.openedDocs.slice(docsBefore)) opened.push(d.file);
    } finally {
      cfg.findLeetCodeCli = real;
      await mock.state.commands.get('lcRoute.clearSkips')();
      for (const f of opened) {
        if (!f || snapshot.has(f) || !fs.existsSync(f)) continue;
        fs.rmSync(f, { force: true });
        try {
          if (fs.readdirSync(path.dirname(f)).length === 0) fs.rmdirSync(path.dirname(f));
        } catch {
          /* 目录不是空的就算了 */
        }
      }
      fs.rmSync(cliDir, { recursive: true, force: true });
    }
  });

  await t('假 CLI 返回 [ERROR] locked problem 时不落盘', async () => {
    const os = require('os');
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const lang = require(path.join(extRoot, 'src', 'lang'));
    const { folderPath, buildStageMap } = require(path.join(extRoot, 'src', 'stagefolders'));
    const routesData = require(path.join(extRoot, 'data', 'routes.json'));
    const cliDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-cli-locked-'));
    const cli = path.join(cliDir, 'leetcode.js');
    fs.writeFileSync(cli, "process.stdout.write('[ERROR] failed to load locked problem!\\n');");
    const real = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => cli;
    const dir = folderPath(repoRoot, 1176, buildStageMap(routesData));
    const before = fs.existsSync(dir) ? fs.readdirSync(dir).length : 0;
    try {
      const res = await lang.generateFile({ id: 1176, title: '健身计划评估', lang: 'cpp', nearDir: dir });
      assert.strictEqual(res.ok, false, JSON.stringify(res));
      assert.strictEqual(res.premium, true);
      assert.strictEqual(fs.existsSync(dir) ? fs.readdirSync(dir).length : 0, before, '不应写出文件');
    } finally {
      cfg.findLeetCodeCli = real;
      fs.rmSync(cliDir, { recursive: true, force: true });
    }
  });

  await t('总览「查看当前题面」用当前题目兜底并在右侧显示', async () => {
    const os = require('os');
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const cliDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-cli-next-preview-'));
    const cli = path.join(cliDir, 'leetcode.js');
    fs.writeFileSync(
      cli,
      "const id = process.argv[3];\nprocess.stdout.write('[' + id + '] 题目' + id + '\\n\\nhttps://leetcode.cn/problems/p/description/\\n\\n* algorithms\\n* Easy (50.0%)\\n* Testcase Example: \"\"\\n<p>题面 ' + id + '</p>\\n');\n"
    );
    const realFind = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => cli;
    try {
      let view;
      view = {
        webview: { options: {}, onDidReceiveMessage: (cb) => { view.handler = cb; return { dispose() {} }; }, html: '' },
        onDidDispose: () => ({}),
      };
      mock.state.webviewProvider.provider.resolveWebviewView(view);
      const m = /data-next-id="([0-9]+)"/.exec(view.webview.html);
      assert.ok(m, '页面上应有当前题目');
      const expected = m[1];
      await view.handler({ type: 'preview' });
      const panel = mock.state.webviewPanels.at(-1);
      assert.ok(panel && !panel.disposed);
      assert.strictEqual(panel.viewColumn, mock.vscode.ViewColumn.Two);
      assert.ok(panel.webview.html.includes(`${expected}. `));
    } finally {
      cfg.findLeetCodeCli = realFind;
      fs.rmSync(cliDir, { recursive: true, force: true });
    }
  });

  await t('查看题面不带参数时用当前打开的文件并在右侧显示', async () => {
    const os = require('os');
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const cliDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-cli-active-preview-'));
    const cli = path.join(cliDir, 'leetcode.js');
    fs.writeFileSync(
      cli,
      "process.stdout.write('[1456] 定长子串中元音的最大数目\\n\\nhttps://leetcode.cn/problems/maximum-number-of-vowels-in-a-substring-of-given-length/description/\\n\\n* algorithms\\n* Medium (62.0%)\\n* Testcase Example: \"\"\\n<p>定长子串题面</p>\\n');\n"
    );
    const realFind = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => cli;
    const file = path.join(repoRoot, '已做题目', '01-滑动窗口与双指针', '1.1-基础', '1456.定长子串中元音的最大数目.cpp');
    mock.state.activeTextEditor = { document: { uri: mock.vscode.Uri.file(file), getText: () => '' } };
    try {
      await mock.state.commands.get('lcRoute.previewProblem')();
      const panel = mock.state.webviewPanels.at(-1);
      assert.ok(panel && !panel.disposed);
      assert.strictEqual(panel.viewColumn, mock.vscode.ViewColumn.Two);
      assert.ok(panel.webview.html.includes('1456. 定长子串中元音的最大数目'));
    } finally {
      cfg.findLeetCodeCli = realFind;
      fs.rmSync(cliDir, { recursive: true, force: true });
      mock.state.activeTextEditor = null;
    }
  });

  await t('nextProblem 打开当前题目时形成中间代码 + 右侧题面两列布局', async () => {
    const os = require('os');
    const cfg = require(path.join(extRoot, 'src', 'config'));
    const cliDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-cli-next-two-col-'));
    const cli = path.join(cliDir, 'leetcode.js');
    fs.writeFileSync(
      cli,
      "const id = process.argv[3];\nconst mode = process.argv[4];\nif (mode === '-x') { process.stdout.write('[' + id + '] 题目' + id + '\\n\\nhttps://leetcode.cn/problems/p/description/\\n\\n* algorithms\\n* Easy (50.0%)\\n* Testcase Example: \"\"\\n<p>题面 ' + id + '</p>\\n'); } else { process.stdout.write('/*\\n * @lc app=leetcode.cn id=' + id + ' lang=cpp\\n */\\n\\n// @lc code=start\\nclass Solution {};\\n// @lc code=end\\n'); }\n"
    );
    const realFind = cfg.findLeetCodeCli;
    cfg.findLeetCodeCli = () => cli;
    const snapshot = new Set();
    const seen = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, e.name);
        if (e.isDirectory()) seen(abs);
        else if (e.name.endsWith('.cpp')) snapshot.add(abs);
      }
    };
    seen(path.join(repoRoot, '已做题目'));
    const docsBefore = mock.state.openedDocs.length;
    try {
      await mock.state.commands.get('lcRoute.nextProblem')();
      assert.ok(mock.state.openedDocs.length > docsBefore, 'nextProblem 应打开代码文件');
      const opened = mock.state.openedDocs.at(-1);
      assert.strictEqual(opened.opts.viewColumn, mock.vscode.ViewColumn.One);
      const panel = mock.state.webviewPanels.at(-1);
      assert.ok(panel && !panel.disposed, 'nextProblem 应同时在右侧打开题面');
      assert.strictEqual(panel.viewColumn, mock.vscode.ViewColumn.Two);
      assert.strictEqual(panel.preserveFocus, true);
    } finally {
      cfg.findLeetCodeCli = realFind;
      for (const d of mock.state.openedDocs.slice(docsBefore)) {
        if (!d.file || snapshot.has(d.file) || !fs.existsSync(d.file)) continue;
        fs.rmSync(d.file, { force: true });
        try {
          if (fs.readdirSync(path.dirname(d.file)).length === 0) fs.rmdirSync(path.dirname(d.file));
        } catch {
          /* ignore */
        }
      }
      fs.rmSync(cliDir, { recursive: true, force: true });
    }
  });

  await t('设为待重刷 -> 写入状态文件、树上标「待重刷」且总览出现「完成重刷」；完成后恢复 AC', async () => {
    const curBar = () => mock.state.statusBars.find((b) => b.command === 'lcRoute.nextProblem');
    const beforeText = curBar().text;
    // 1456 是新手村第一题（历史 AC），设为待重刷后应成为当前题目
    await mock.state.commands.get('lcRoute.markRedo')({ id: 1456, title: '定长子串中元音的最大数目' });
    assert.ok((statefile.readStateFile(tmpStateFile).redoIds || []).includes(1456));
    assert.strictEqual(curBar().text, '$(arrow-right) 1456');

    const roots = tree.getChildren();
    const stage1 = tree.getChildren(roots[0])[0];
    const sec1 = tree.getChildren(stage1)[0];
    const p1456 = tree.getChildren(sec1).find((p) => Number(p.item.id) === 1456);
    assert.ok(p1456);
    const node = tree.getTreeItem(p1456);
    assert.match(String(node.description), /待重刷/);
    assert.match(String(node.contextValue), /lcRedo/);

    let view = {
      webview: { options: {}, onDidReceiveMessage: (cb) => { view.handler = cb; return { dispose() {} }; }, html: '' },
      onDidDispose: () => ({}),
    };
    mock.state.webviewProvider.provider.resolveWebviewView(view);
    assert.ok(view.webview.html.includes('完成重刷'));

    await mock.state.commands.get('lcRoute.markRedoDone')({ id: 1456 });
    assert.ok(!(statefile.readStateFile(tmpStateFile).redoIds || []).includes(1456));
    assert.strictEqual(curBar().text, beforeText);
    mock.state.redoIds = undefined;
  });

  await t('外部更新状态文件后，刷新可立即加载另一台电脑的待重刷与跳过状态', async () => {
    const curBar = () => mock.state.statusBars.find((b) => b.command === 'lcRoute.nextProblem');
    const beforeText = curBar().text;
    statefile.writeStateFile(tmpStateFile, {
      redoIds: [643],
      skippedIds: [1456],
      recentIds: [643],
      acIds: [643, 1456],
    });
    await mock.state.commands.get('lcRoute.refresh')();
    assert.strictEqual(curBar().text, '$(arrow-right) 643');
    // 清理临时状态
    statefile.writeStateFile(tmpStateFile, { redoIds: [], skippedIds: [], recentIds: [], acIds: [] });
    await mock.state.commands.get('lcRoute.refresh')();
    assert.strictEqual(curBar().text, beforeText);
  });

  await t('deactivate 不报错', async () => {
    extension.deactivate();
  });

  restore();
  fs.rmSync(tmpStateDir, { recursive: true, force: true });
  console.log(`\n${passed} 通过, ${failures.length} 失败`);
  if (failures.length) process.exit(1);
})();
