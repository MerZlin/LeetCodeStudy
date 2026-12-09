#!/usr/bin/env node
// 校验 routes.json 与本地 LeetCode 缓存是否对得上
// 用法: node tools/lc-route/scripts/validate-routes.js [problems.json 路径]
//
// 注意：题单里的题号是 leetcode.cn 的显示题号，对应缓存里的 fid，不是内部 id。
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'routes.json'), 'utf8'));
const cachePath = process.argv[2] || path.join(os.homedir(), '.lc', 'leetcode.cn', 'cache', 'problems.json');

let cache = [];
try {
  cache = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
} catch (e) {
  console.error('读不到 LeetCode 缓存:', cachePath, e.message);
  process.exit(2);
}
const byFid = new Map(cache.map((p) => [String(p.fid), p]));

const seen = new Map();
const missing = [];
const slugMismatch = [];
const dupInRoute = [];
let total = 0;
const levels = { Easy: 0, Medium: 0, Hard: 0, unknown: 0 };

for (const route of data.routes) {
  const ids = new Set();
  for (const ch of route.chapters) {
    for (const sec of ch.sections) {
      for (const it of sec.items) {
        total++;
        const key = String(it.id);
        if (ids.has(key)) dupInRoute.push(`${route.id}#${it.id}`);
        ids.add(key);
        seen.set(key, (seen.get(key) || 0) + 1);
        const p = byFid.get(key);
        if (!p) {
          missing.push(`${route.id} ${it.id} ${it.title}`);
          levels.unknown++;
          continue;
        }
        levels[p.level] = (levels[p.level] || 0) + 1;
        if (p.slug && it.slug && p.slug !== it.slug) slugMismatch.push(`${it.id}: route=${it.slug} cache=${p.slug}`);
      }
    }
  }
}

const dupAcross = [...seen.entries()].filter(([, n]) => n > 1);
const stageCounts = (data.curriculum.stages || []).map((s) => {
  const r = data.routes.find((x) => x.id === s.route);
  if (!r) return `${s.name}: ROUTE MISSING`;
  const chapters = r.chapters.filter((c) => {
    if (s.includeChapters && !s.includeChapters.some((p) => c.title.startsWith(p))) return false;
    if (s.excludeChapters && s.excludeChapters.some((p) => c.title.startsWith(p))) return false;
    return true;
  });
  let n = 0;
  const ids = new Set();
  for (const c of chapters) {
    for (const sec of c.sections) {
      if (sec.optional) continue;
      for (const it of sec.items) {
        if (it.optional) continue;
        if (it.score != null && it.score > data.curriculum.maxScore) continue;
        if (ids.has(it.id)) continue;
        ids.add(it.id);
        n++;
      }
    }
  }
  return `${s.name}: ${n} 题 / ${chapters.length} 章`;
});

console.log(`路线数: ${data.routes.length}`);
console.log(`题目条目总数: ${total}`);
console.log(`唯一题号: ${seen.size}`);
console.log(`难度分布(按条目): Easy=${levels.Easy} Medium=${levels.Medium} Hard=${levels.Hard} 未知=${levels.unknown}`);
console.log(`缓存里找不到的题: ${missing.length}`);
if (missing.length) console.log(missing.slice(0, 15).map((x) => '  - ' + x).join('\n'));
console.log(`slug 不一致: ${slugMismatch.length}`);
if (slugMismatch.length) console.log(slugMismatch.slice(0, 10).map((x) => '  - ' + x).join('\n'));
console.log(`同路线内重复: ${dupInRoute.length}`);
console.log('\n新手村各阶段(排除选做、按难度分阈值):');
console.log(stageCounts.map((x) => '  ' + x).join('\n'));

process.exit(missing.length > 0 || dupInRoute.length > 0 ? 1 : 0);
