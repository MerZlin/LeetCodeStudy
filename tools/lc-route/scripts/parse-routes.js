#!/usr/bin/env node
// 把 data/raw 下的灵神题单原文解析成 data/routes.json
// 用法: node tools/lc-route/scripts/parse-routes.js
//
// 题单页结构: `## 一、章` → `### §1.1 小节` → `- [1456. 题目](url) 1263`
// 题号用 leetcode.cn 的显示题号（= 缓存里的 fid），官方 CLI `show <题号>` 认这一套。
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, 'data', 'raw');
const OUT = path.join(ROOT, 'data', 'routes.json');

const ROUTES = [
  { id: 'sliding-window', name: '滑动窗口与双指针', file: 'sliding-window.md', url: 'https://leetcode.cn/discuss/post/3578981/ti-dan-hua-dong-chuang-kou-ding-chang-bu-rzz7/' },
  { id: 'binary-search', name: '二分算法', file: 'binary-search.md', url: 'https://leetcode.cn/discuss/post/3579164/ti-dan-er-fen-suan-fa-er-fen-da-an-zui-x-3rqn/' },
  { id: 'monotonic-stack', name: '单调栈', file: 'monotonic-stack.md', url: 'https://leetcode.cn/discuss/post/3579480/ti-dan-dan-diao-zhan-ju-xing-xi-lie-zi-d-u4hk/' },
  { id: 'grid', name: '网格图', file: 'grid.md', url: 'https://leetcode.cn/discuss/post/3580195/fen-xiang-gun-ti-dan-wang-ge-tu-dfsbfszo-l3pa/' },
  { id: 'bit', name: '位运算', file: 'bit.md', url: 'https://leetcode.cn/discuss/post/3580371/fen-xiang-gun-ti-dan-wei-yun-suan-ji-chu-nth4/' },
  { id: 'linked-list-tree', name: '链表、二叉树与回溯', file: 'linked-list-tree.md', url: 'https://leetcode.cn/discuss/post/3142882/fen-xiang-gun-ti-dan-lian-biao-er-cha-sh-6srp/' },
  { id: 'graph', name: '图论算法', file: 'graph.md', url: 'https://leetcode.cn/discuss/post/3581143/fen-xiang-gun-ti-dan-tu-lun-suan-fa-dfsb-qyux/' },
  { id: 'dp', name: '动态规划', file: 'dp.md', url: 'https://leetcode.cn/discuss/post/3581838/fen-xiang-gun-ti-dan-dong-tai-gui-hua-ru-007o/' },
  { id: 'data-structure', name: '常用数据结构', file: 'data-structure.md', url: 'https://leetcode.cn/discuss/post/3583665/fen-xiang-gun-ti-dan-chang-yong-shu-ju-j-bvmv/' },
  { id: 'math', name: '数学算法', file: 'math.md', url: 'https://leetcode.cn/discuss/post/3584388/fen-xiang-gun-ti-dan-shu-xue-suan-fa-shu-gcai/' },
  { id: 'greedy', name: '贪心与思维', file: 'greedy.md', url: 'https://leetcode.cn/discuss/post/3091107/fen-xiang-gun-ti-dan-tan-xin-ji-ben-tan-k58yb/' },
  { id: 'string', name: '字符串', file: 'string.md', url: 'https://leetcode.cn/discuss/post/3144832/fen-xiang-gun-ti-dan-zi-fu-chuan-kmpzhan-ugt4/' },
];

const ITEM_RE = /^-\s*\[(\d+)\.\s*([^\]]+)\]\(https:\/\/leetcode\.cn\/problems\/([^/)\s]+)(?:\/[^)]*)?\)(.*)$/;
const NON_NUMERIC_RE = /^-\s*\[[^\]]*\]\(https:\/\/leetcode\.cn\/problems\//;
const SKIP_CHAPTERS = new Set(['前言', '思考', '关联题单', '算法题单', '总结', '思考题']);

const isOptional = (text) => /选做|思维扩展|进阶/.test(text || '');

function parseFile(route) {
  const text = fs.readFileSync(path.join(RAW, route.file), 'utf8').replace(/\r/g, '');
  const lines = text.split('\n');
  const chapters = [];
  let chapter = null;
  let section = null;
  const skipped = [];
  let removedDup = 0;
  const seen = new Set();

  const sectionOf = (title) => {
    if (!chapter) {
      chapter = { title: '未分组', optional: false, sections: [] };
      chapters.push(chapter);
    }
    let sec = chapter.sections.find((s) => s.title === title);
    if (!sec) {
      sec = { title, optional: isOptional(title) || chapter.optional, items: [] };
      chapter.sections.push(sec);
    }
    return sec;
  };

  for (const line of lines) {
    const h2 = /^##\s+(.+?)\s*$/.exec(line);
    if (h2 && !/^#/.test(h2[1])) {
      const title = h2[1];
      if (SKIP_CHAPTERS.has(title)) {
        chapter = null;
        section = null;
      } else {
        chapter = { title, optional: isOptional(title), sections: [] };
        chapters.push(chapter);
        section = null;
      }
      continue;
    }
    const h3 = /^###\s+(.+?)\s*$/.exec(line);
    if (h3) {
      section = sectionOf(h3[1]);
      continue;
    }
    const m = ITEM_RE.exec(line);
    if (!m) {
      if (NON_NUMERIC_RE.test(line)) skipped.push(line.trim().slice(0, 100));
      continue;
    }
    const id = Number(m[1]);
    if (seen.has(id)) {
      removedDup++;
      continue;
    }
    seen.add(id);
    const note = m[4].trim();
    const target = /^做到\s*(\d{3,4})/.exec(note);
    const score = target ? null : (/(?:^|\s)(\d{3,4})(?:\s|$)/.exec(note) || [])[1];
    const sec = section || sectionOf('');
    sec.items.push({
      id,
      title: m[2].trim(),
      slug: m[3],
      score: score ? Number(score) : null,
      target: target ? Number(target[1]) : null,
      optional: sec.optional || isOptional(note),
      note,
    });
  }

  const cleaned = chapters
    .map((c) => ({
      ...c,
      sections: c.sections.filter((s) => s.items.length > 0),
    }))
    .filter((c) => c.sections.length > 0);

  return { chapters: cleaned, skipped, removedDup };
}

const out = {
  generatedAt: new Date().toISOString().slice(0, 10),
  generator: 'tools/lc-route/scripts/parse-routes.js',
  idKind: 'leetcode.cn display id (fid)',
  curriculum: {
    name: '新手村（按灵神《如何科学刷题》的顺序）',
    maxScore: 1400,
    note: '难度分缺失的经典题也保留；阈值可在设置 lcRoute.curriculumMaxScore 里调。',
    stages: [
      { name: '1 滑动窗口与双指针', route: 'sliding-window' },
      { name: '2 二分算法', route: 'binary-search' },
      { name: '3 常用数据结构', route: 'data-structure' },
      { name: '4 链表与二叉树', route: 'linked-list-tree', excludeChapters: ['四、回溯'] },
      { name: '5 网格图', route: 'grid' },
      { name: '6 回溯', route: 'linked-list-tree', includeChapters: ['四、回溯'] },
      {
        name: '7 动态规划（前六章）',
        route: 'dp',
        includeChapters: ['一、入门 DP', '二、网格图 DP', '三、背包', '四、经典线性 DP', '五、划分型 DP', '六、状态机 DP'],
      },
    ],
  },
  routes: [],
  stats: {},
};

let total = 0;
const report = [];
for (const r of ROUTES) {
  const { chapters, skipped, removedDup } = parseFile(r);
  const items = chapters.reduce((n, c) => n + c.sections.reduce((m, s) => m + s.items.length, 0), 0);
  total += items;
  out.routes.push({ id: r.id, name: r.name, url: r.url, file: `data/raw/${r.file}`, chapters });
  out.stats[r.id] = { chapters: chapters.length, items, skipped: skipped.length, dupRemoved: removedDup };
  report.push(
    `${r.name.padEnd(12, ' ')} 章=${String(chapters.length).padStart(2)} 题=${String(items).padStart(4)} 去重=${String(removedDup).padStart(2)} 非数字题=${skipped.length}`
  );
}
out.stats.totalItems = total;

fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n', 'utf8');
console.log(report.join('\n'));
console.log(`\n总题数: ${total}`);
console.log(`写出: ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB)`);
