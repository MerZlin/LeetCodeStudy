'use strict';
// 纯逻辑层：不依赖 vscode，方便在 test/harness.js 里直接跑。
// 题号一律用 leetcode.cn 的显示题号（= 缓存里的 fid，CLI `show <题号>` 认这一套）。

const LEVEL_CN = { Easy: '简单', Medium: '中等', Hard: '困难' };

function levelCn(level) {
  return LEVEL_CN[level] || '';
}

// files: [{ path, mtime }] -> Map<id, { path, mtime }>
function indexLocal(files) {
  const map = new Map();
  for (const f of files) {
    const base = f.path.replace(/\\/g, '/').split('/').pop();
    const m = /^(\d+)\./.exec(base);
    if (!m) continue;
    const id = String(Number(m[1]));
    const prev = map.get(id);
    if (!prev || (f.mtime || 0) > (prev.mtime || 0)) map.set(id, { path: f.path, mtime: f.mtime || 0 });
  }
  return map;
}

// notes: [{ file, text }] -> Map<id, { file, line, heading }>
function indexNotes(notes) {
  const map = new Map();
  for (const n of notes) {
    const lines = String(n.text).split(/\r?\n/);
    lines.forEach((line, i) => {
      const m = /^###\s+(\d+)\.\s*(.+?)\s*$/.exec(line);
      if (!m) return;
      const id = String(Number(m[1]));
      if (!map.has(id)) map.set(id, { file: n.file, line: i, heading: m[2] });
    });
  }
  return map;
}

// 合并成一份「题号 -> 状态」的索引
// acIds / notacIds 来自仓库状态文件快照：当本机尚未登录 LeetCode 或缓存落后时作为兜底。
function buildStateMap({ cache = [], local = new Map(), notes = new Map(), redoIds = [], acIds = [], notacIds = [] } = {}) {
  const redoSet = new Set((redoIds || []).map((x) => String(Number(x))));
  const snapAcSet = new Set((acIds || []).map((x) => String(Number(x))));
  const snapNotacSet = new Set((notacIds || []).map((x) => String(Number(x))));
  const map = new Map();
  const ensure = (id) => {
    let s = map.get(id);
    if (!s) {
      s = { id, title: '', slug: '', level: '', percent: null, state: null, status: 'todo', file: null, note: null, locked: false, redo: false };
      map.set(id, s);
    }
    return s;
  };

  for (const p of cache) {
    const id = String(Number(p.fid != null ? p.fid : p.id));
    const s = ensure(id);
    s.title = p.name || s.title;
    s.slug = p.slug || s.slug;
    s.level = p.level || s.level;
    s.percent = typeof p.percent === 'number' ? p.percent : s.percent;
    s.state = p.state || null;
    s.locked = p.locked === true;
  }

  for (const id of snapAcSet) {
    if (!id || id === 'NaN') continue;
    const s = ensure(id);
    if (s.state !== 'ac') {
      s.state = 'ac';
      s.acFromSnapshot = true;
    }
  }
  for (const id of snapNotacSet) {
    if (!id || id === 'NaN') continue;
    const s = ensure(id);
    if (!s.state) s.state = 'notac';
  }

  for (const [id, f] of local) {
    const s = ensure(id);
    s.file = f.path;
    s.mtime = f.mtime;
  }
  for (const [id, n] of notes) {
    const s = ensure(id);
    s.note = n;
  }

  for (const s of map.values()) {
    s.redo = redoSet.has(s.id);
    if (s.redo) {
      s.status = s.file ? 'local' : s.state === 'notac' ? 'attempted' : 'todo';
    } else if (s.state === 'ac') s.status = 'ac';
    else if (s.state === 'notac') s.status = 'attempted';
    else if (s.file) s.status = 'local';
    else s.status = 'todo';
  }
  return map;
}

function routeItemCount(route) {
  let n = 0;
  for (const ch of route.chapters) for (const sec of ch.sections) n += sec.items.length;
  return n;
}

// 一题的难度分；没有分就退回 LeetCode 难度
function itemLevel(item, stateMap) {
  const s = stateMap.get(String(item.id));
  return s ? s.level : '';
}

// 会员题（缓存里的 locked）。缓存没同步到就当普通题。
function isPremium(item, stateMap) {
  const s = stateMap && stateMap.get(String(item.id));
  return !!(s && s.locked);
}

// 把一条路线里的会员题剔掉，空小节/空章一起丢掉
function filterPremium(route, stateMap) {
  const chapters = [];
  for (const ch of route.chapters) {
    const sections = [];
    for (const sec of ch.sections) {
      const items = sec.items.filter((it) => !isPremium(it, stateMap));
      if (items.length) sections.push({ ...sec, items });
    }
    if (sections.length) chapters.push({ ...ch, sections });
  }
  return { ...route, chapters };
}

function sectionKey(routeId, chapterTitle, sectionTitle) {
  return `${routeId}/${chapterTitle}/${sectionTitle || ''}`;
}

function prioritizeSectionSamples(items, sampleEntry) {
  if (!Array.isArray(items) || !items.length) return items;
  const candIds = Array.isArray(sampleEntry && sampleEntry.ids)
    ? sampleEntry.ids
    : sampleEntry && sampleEntry.id != null
      ? [sampleEntry.id]
      : [];
  const reason = (sampleEntry && sampleEntry.reason) || '';

  let idx = -1;
  for (const candId of candIds) {
    idx = items.findIndex((it) => Number(it.id) === Number(candId));
    if (idx >= 0) break;
  }

  if (idx >= 0) {
    const chosen = { ...items[idx], sample: true, sampleReason: reason };
    return [chosen, ...items.slice(0, idx), ...items.slice(idx + 1)];
  }
  if (items.length >= 2) {
    return [{ ...items[0], sample: true, sampleReason: '' }, ...items.slice(1)];
  }
  return items.slice();
}

function applySamplesToRoute(route, samplesMap) {
  if (!route || !samplesMap) return route;
  return {
    ...route,
    chapters: route.chapters.map((ch) => ({
      ...ch,
      sections: ch.sections.map((sec) => ({
        ...sec,
        items: prioritizeSectionSamples(sec.items, samplesMap[sectionKey(route.id, ch.title, sec.title)]),
      })),
    })),
  };
}

// 新手村：按阶段把各题单的基础题串起来
function buildCurriculum(routesData, stateMap, maxScore, opts = {}) {
  const hidePremium = opts.hidePremium !== false;
  const prioritizeSamples = opts.prioritizeSamples !== false;
  const samplesMap = opts.samplesMap || null;
  const cfg = routesData.curriculum || { stages: [] };
  const limit = typeof maxScore === 'number' ? maxScore : cfg.maxScore || 1400;
  const chapters = [];
  const seen = new Set();

  for (const stage of cfg.stages) {
    const route = routesData.routes.find((r) => r.id === stage.route);
    if (!route) continue;
    const picked = [];
    let count = 0;
    for (const ch of route.chapters) {
      if (stage.includeChapters && !stage.includeChapters.some((p) => ch.title.startsWith(p))) continue;
      if (stage.excludeChapters && stage.excludeChapters.some((p) => ch.title.startsWith(p))) continue;
      for (const sec of ch.sections) {
        if (sec.optional) continue;
        let items = [];
        for (const it of sec.items) {
          if (it.optional) continue;
          if (hidePremium && isPremium(it, stateMap)) continue;
          const lvl = itemLevel(it, stateMap);
          if (it.score != null ? it.score > limit : lvl === 'Hard') continue;
          const key = String(it.id);
          if (seen.has(key)) continue;
          seen.add(key);
          items.push(it);
          count++;
        }
        if (items.length) {
          if (prioritizeSamples && samplesMap) {
            items = prioritizeSectionSamples(items, samplesMap[sectionKey(route.id, ch.title, sec.title)]);
          }
          picked.push({ title: `${ch.title} · ${sec.title}`, items });
        }
      }
    }
    if (picked.length) {
      chapters.push({
        title: stage.name,
        optional: false,
        sections: picked,
        itemCount: count,
        routeId: route.id,
      });
    }
  }

  return {
    id: 'curriculum',
    name: cfg.name || '新手村',
    url: '',
    virtual: true,
    chapters,
    note: cfg.note,
    maxScore: limit,
  };
}

function routeStats(route, stateMap) {
  const stats = { total: 0, ac: 0, local: 0, files: 0, attempted: 0, todo: 0, optionalTotal: 0, optionalAc: 0 };
  const seen = new Set();
  for (const ch of route.chapters) {
    for (const sec of ch.sections) {
      for (const it of sec.items) {
        const key = String(it.id);
        if (seen.has(key)) continue;
        seen.add(key);
        const s = stateMap.get(key);
        const status = s ? s.status : 'todo';
        stats.total++;
        if (s && s.file) stats.files++;
        if (it.optional) {
          stats.optionalTotal++;
          if (status === 'ac') stats.optionalAc++;
        }
        if (status === 'ac') stats.ac++;
        else if (status === 'attempted') stats.attempted++;
        else if (status === 'local') stats.local++;
        else stats.todo++;
      }
    }
  }
  stats.percent = stats.total ? Math.round((stats.ac / stats.total) * 100) : 0;
  stats.donePercent = stats.total ? Math.round(((stats.ac + stats.local) / stats.total) * 100) : 0;
  return stats;
}

function sectionStats(section, stateMap) {
  const stats = { total: 0, ac: 0, local: 0 };
  for (const it of section.items) {
    const s = stateMap.get(String(it.id));
    const status = s ? s.status : 'todo';
    stats.total++;
    if (status === 'ac') stats.ac++;
    else if (status === 'local') stats.local++;
  }
  return stats;
}

function flattenRoute(route) {
  const out = [];
  for (const ch of route.chapters) {
    for (const sec of ch.sections) {
      for (const it of sec.items) out.push({ chapter: ch, section: sec, item: it });
    }
  }
  return out;
}

// 下一题：严格按题单顺序，遇到第一道没 AC 的就停下（写过的也留在原地）
function nextProblemInfo(route, stateMap, opts = {}) {
  const skip = new Set((opts.skipIds || []).map(String));
  const items = flattenRoute(route);
  let ac = 0;
  let index = 0;
  let hit = null;
  items.forEach(({ item }, i) => {
    const key = String(item.id);
    const s = stateMap.get(key);
    const status = s ? s.status : 'todo';
    if (status === 'ac') ac++;
    if (!hit && !skip.has(key) && status !== 'ac') {
      hit = item;
      index = i + 1;
    }
  });
  if (!hit) return { item: null, index: 0, total: items.length, ac };
  return { item: hit, index, total: items.length, ac };
}

function nextProblem(route, stateMap, opts = {}) {
  return nextProblemInfo(route, stateMap, opts).item;
}

function findItem(routes, id) {
  const key = String(Number(id));
  for (const route of routes) {
    for (const ch of route.chapters) {
      for (const sec of ch.sections) {
        for (const it of sec.items) {
          if (String(it.id) === key) return { route, chapter: ch, section: sec, item: it };
        }
      }
    }
  }
  return null;
}

// 进度行（给 TreeView 的 description 和 Webview 共用）
function routeSummaryLines(routes, stateMap) {
  return routes.map((r) => {
    const st = routeStats(r, stateMap);
    return { id: r.id, name: r.name, ...st };
  });
}

module.exports = {
  LEVEL_CN,
  levelCn,
  indexLocal,
  indexNotes,
  buildStateMap,
  routeItemCount,
  isPremium,
  filterPremium,
  sectionKey,
  prioritizeSectionSamples,
  applySamplesToRoute,
  buildCurriculum,
  routeStats,
  sectionStats,
  flattenRoute,
  nextProblem,
  nextProblemInfo,
  findItem,
  routeSummaryLines,
};
