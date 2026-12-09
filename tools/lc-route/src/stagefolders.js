'use strict';
// 题号 -> 「已做题目/<阶段>/<小节>」的判定。纯逻辑，不依赖 vscode。
// 规则：先看灵神新手村 7 阶段（兜底章节「其他」降权），再看其余题单，最后 99-未归类。
const path = require('path');

const DONE_ROOT = '已做题目';
const FALLBACK_FOLDER = '99-未归类';

const STAGE_FOLDERS = {
  1: '01-滑动窗口与双指针',
  2: '02-二分算法',
  3: '03-常用数据结构',
  4: '04-链表与二叉树',
  5: '05-网格图',
  6: '06-回溯',
  7: '07-动态规划',
};

// 题单 id -> 文件夹。顺序即回落优先级：同一个题出现在多个题单时取靠前的。
const ROUTE_FOLDERS = [
  ['dp', '07-动态规划'],
  ['data-structure', '03-常用数据结构'],
  ['linked-list-tree', '04-链表与二叉树'],
  ['grid', '05-网格图'],
  ['sliding-window', '01-滑动窗口与双指针'],
  ['binary-search', '02-二分算法'],
  ['monotonic-stack', '03-常用数据结构'],
  ['bit', '08-位运算'],
  ['math', '09-数学算法'],
  ['greedy', '10-贪心与思维'],
  ['string', '11-字符串'],
  ['graph', '12-图论算法'],
];

const FOLDER_ORDER = [
  STAGE_FOLDERS[1],
  STAGE_FOLDERS[2],
  STAGE_FOLDERS[3],
  STAGE_FOLDERS[4],
  STAGE_FOLDERS[5],
  STAGE_FOLDERS[6],
  STAGE_FOLDERS[7],
  '08-位运算',
  '09-数学算法',
  '10-贪心与思维',
  '11-字符串',
  '12-图论算法',
  FALLBACK_FOLDER,
];

const FOLDER_RANK = new Map(FOLDER_ORDER.map((name, i) => [name, i]));

function rankOfFolder(folder) {
  return FOLDER_RANK.has(folder) ? FOLDER_RANK.get(folder) : FOLDER_ORDER.length;
}

function keyOf(id) {
  return String(Number(id));
}

function isCatchAll(title) {
  return /其他|杂项/.test(String(title || ''));
}

const CN_DIGIT = { 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

function cnNumber(text) {
  let total = 0;
  let cur = 0;
  for (const ch of String(text || '')) {
    if (CN_DIGIT[ch] != null) cur = CN_DIGIT[ch];
    else if (ch === '十') {
      total += (cur || 1) * 10;
      cur = 0;
    } else if (ch === '百') {
      total += (cur || 1) * 100;
      cur = 0;
    }
  }
  return total + cur;
}

// 「三、单序列双指针」-> 3；「专题：xxx」这类没有序号的按位置排
function chapterNumberOf(title, index) {
  const m = /^([零一二三四五六七八九十百]+)、/.exec(String(title || ''));
  return m ? cnNumber(m[1]) : index + 1;
}

// Windows 文件名不能含 \ / : * ? " < > |，空格也换成短横线，便于命令行使用
function sanitize(text) {
  return String(text == null ? '' : text)
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.\s]+|[-.\s]+$/g, '');
}

function chapterFolderName(chapterNum, chapterTitle) {
  const label = sanitize(String(chapterTitle || '').replace(/^[零一二三四五六七八九十百]+、\s*/, ''));
  return label ? `${chapterNum}-${label}` : String(chapterNum);
}

// 「§2.1 越短越合法/求最长/最大」-> 「2.1-越短越合法-求最长-最大」
// 没有 § 序号的小节按章内顺序编号
function sectionFolderName(chapterNum, sectionTitle, sectionIndex) {
  const title = String(sectionTitle || '').trim();
  if (!title) return '';
  const m = /^§\s*(\d+(?:\.\d+)?)\s*/.exec(title);
  if (m) {
    const rest = sanitize(title.slice(m[0].length));
    return rest ? `${m[1]}-${rest}` : m[1];
  }
  const rest = sanitize(title);
  const num = `${chapterNum}.${sectionIndex + 1}`;
  return rest ? `${num}-${rest}` : num;
}

// 小节标题为空时（题目直接挂在章下）用章文件夹
function dirOf(chapterNum, chapterTitle, sectionTitle, sectionIndex) {
  return (
    sectionFolderName(chapterNum, sectionTitle, sectionIndex) ||
    chapterFolderName(chapterNum, chapterTitle)
  );
}

function candidateRank(c) {
  return (c.chapterCatchAll ? 200 : 0) + (c.sectionCatchAll ? 100 : 0) + c.stage;
}

function addRoute(map, route, folder, stage) {
  route.chapters.forEach((ch, ci) => {
    const chapterNum = chapterNumberOf(ch.title, ci);
    const chapterCatchAll = isCatchAll(ch.title);
    (ch.sections || []).forEach((sec, si) => {
      const dir = dirOf(chapterNum, ch.title, sec.title, si);
      const sectionCatchAll = isCatchAll(sec.title) || isCatchAll(ch.title);
      for (const it of sec.items || []) {
        const key = keyOf(it.id);
        const cand = { folder, dir, rel: folder + '/' + dir, stage, chapterCatchAll, sectionCatchAll };
        const prev = map.get(key);
        if (!prev || candidateRank(cand) < candidateRank(prev)) map.set(key, cand);
      }
    });
  });
}

// 返回 Map<题号, { folder, dir, rel, stage, chapterCatchAll, sectionCatchAll }>
function buildStageMap(routesData) {
  const map = new Map();
  const stages = (routesData && routesData.curriculum && routesData.curriculum.stages) || [];
  const routes = (routesData && routesData.routes) || [];

  stages.forEach((stage, si) => {
    const route = routes.find((r) => r.id === stage.route);
    if (!route) return;
    const folder = STAGE_FOLDERS[si + 1];
    if (!folder) return;
    const picked = {
      ...route,
      chapters: (route.chapters || []).filter((ch) => {
        if (stage.includeChapters && !stage.includeChapters.some((p) => ch.title.startsWith(p))) return false;
        if (stage.excludeChapters && stage.excludeChapters.some((p) => ch.title.startsWith(p))) return false;
        return true;
      }),
    };
    addRoute(map, picked, folder, si + 1);
  });

  for (const [routeId, folder] of ROUTE_FOLDERS) {
    const route = routes.find((r) => r.id === routeId);
    if (!route) continue;
    for (const ch of route.chapters || []) {
      const ci = (route.chapters || []).indexOf(ch);
      const chapterNum = chapterNumberOf(ch.title, ci);
      for (const [si, sec] of (ch.sections || []).entries()) {
        const dir = dirOf(chapterNum, ch.title, sec.title, si);
        for (const it of sec.items || []) {
          const key = keyOf(it.id);
          if (!map.has(key)) {
            map.set(key, { folder, dir, rel: folder + '/' + dir, stage: 0, chapterCatchAll: true, sectionCatchAll: true });
          }
        }
      }
    }
  }
  return map;
}

function folderFor(id, stageMap) {
  const hit = stageMap && stageMap.get(keyOf(id));
  return hit ? hit.folder : FALLBACK_FOLDER;
}

function dirFor(id, stageMap) {
  const hit = stageMap && stageMap.get(keyOf(id));
  return hit ? hit.dir : '';
}

// 「01-滑动窗口与双指针/2.1-越短越合法-求最长-最大」
function relDirFor(id, stageMap) {
  const hit = stageMap && stageMap.get(keyOf(id));
  return hit ? hit.rel : FALLBACK_FOLDER;
}

function folderPath(repoRoot, id, stageMap) {
  return path.join(repoRoot, DONE_ROOT, ...relDirFor(id, stageMap).split('/'));
}

function isDonePath(relPath) {
  const p = String(relPath || '').replace(/\\/g, '/');
  return p === DONE_ROOT || p.startsWith(DONE_ROOT + '/');
}

// 仓库根下的题解，或「已做题目/xxx.cpp」「已做题目/<阶段>/xxx.cpp」这种还没进小节目录的
function isShallowDonePath(relPath) {
  const p = String(relPath || '').replace(/\\/g, '/');
  if (!p.startsWith(DONE_ROOT + '/')) return false;
  return p.split('/').length <= 3;
}

module.exports = {
  DONE_ROOT,
  FALLBACK_FOLDER,
  FOLDER_ORDER,
  STAGE_FOLDERS,
  buildStageMap,
  folderFor,
  dirFor,
  relDirFor,
  folderPath,
  rankOfFolder,
  isDonePath,
  isShallowDonePath,
  isCatchAll,
  sanitize,
  chapterNumberOf,
  sectionFolderName,
};
