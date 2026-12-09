'use strict';
// 跨设备共享的刷题状态文件（默认仓库根 .lc-route-state.json）。
// 纯逻辑 + fs，不依赖 vscode，方便单测与在 git rebase 冲突时自动三路合并。
const fs = require('fs');
const path = require('path');

const STATE_VERSION = 1;
const DEFAULT_STATE_FILE = '.lc-route-state.json';
const MAX_RECENT = 20;

function normalizeIds(arr) {
  if (!Array.isArray(arr)) return [];
  const set = new Set();
  for (const x of arr) {
    const n = Number(x);
    if (Number.isFinite(n) && n > 0) set.add(Math.trunc(n));
  }
  return [...set].sort((a, b) => a - b);
}

function normalizeRecent(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  const seen = new Set();
  for (const x of arr) {
    const n = Number(x);
    if (!Number.isFinite(n) || n <= 0) continue;
    const id = Math.trunc(n);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= MAX_RECENT) break;
  }
  return out;
}

function emptyState() {
  return {
    version: STATE_VERSION,
    updatedAt: '',
    redoIds: [],
    skippedIds: [],
    recentIds: [],
    acIds: [],
    notacIds: [],
  };
}

function normalizeState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const acIds = normalizeIds(src.acIds);
  const acSet = new Set(acIds);
  const notacIds = normalizeIds(src.notacIds).filter((id) => !acSet.has(id));
  return {
    version: STATE_VERSION,
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : '',
    redoIds: normalizeIds(src.redoIds),
    skippedIds: normalizeIds(src.skippedIds),
    recentIds: normalizeRecent(src.recentIds),
    acIds,
    notacIds,
  };
}

function sameArr(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function sameStateData(a, b) {
  if (!a || !b) return false;
  const x = normalizeState(a);
  const y = normalizeState(b);
  return (
    sameArr(x.redoIds, y.redoIds) &&
    sameArr(x.skippedIds, y.skippedIds) &&
    sameArr(x.recentIds, y.recentIds) &&
    sameArr(x.acIds, y.acIds) &&
    sameArr(x.notacIds, y.notacIds)
  );
}

function parseStateJson(text) {
  if (!text || typeof text !== 'string') return null;
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return normalizeState(parsed);
  } catch {
    return null;
  }
}

function readStateFile(filePath) {
  if (!filePath) return null;
  try {
    if (!fs.existsSync(filePath)) return null;
    return parseStateJson(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function serializeState(state) {
  const s = normalizeState(state);
  return JSON.stringify(s, null, 2) + '\n';
}

function writeStateFile(filePath, state, opts = {}) {
  if (!filePath) return { changed: false, state: normalizeState(state) };
  const next = normalizeState(state);
  const existing = readStateFile(filePath);
  if (existing && sameStateData(existing, next) && !opts.force) {
    return { changed: false, state: existing };
  }
  next.updatedAt = opts.updatedAt || (opts.now ? opts.now.toISOString() : new Date().toISOString());
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, serializeState(next), 'utf8');
  return { changed: true, state: next };
}

function extractCacheStates(cache) {
  const ac = [];
  const notac = [];
  for (const p of Array.isArray(cache) ? cache : []) {
    const id = Number(p && (p.fid != null ? p.fid : p.id));
    if (!Number.isFinite(id) || id <= 0) continue;
    if (p.state === 'ac') ac.push(Math.trunc(id));
    else if (p.state === 'notac') notac.push(Math.trunc(id));
  }
  const acIds = normalizeIds(ac);
  const acSet = new Set(acIds);
  const notacIds = normalizeIds(notac).filter((id) => !acSet.has(id));
  return { acIds, notacIds };
}

function mergeCacheIntoState(state, cache) {
  const base = normalizeState(state);
  const fromCache = extractCacheStates(cache);
  if (!fromCache.acIds.length && !fromCache.notacIds.length) return base;
  const acIds = normalizeIds([...base.acIds, ...fromCache.acIds]);
  const acSet = new Set(acIds);
  const notacIds = normalizeIds([...base.notacIds, ...fromCache.notacIds]).filter((id) => !acSet.has(id));
  return {
    ...base,
    acIds,
    notacIds,
  };
}

function applySolvedIds(state, solvedIds) {
  const base = normalizeState(state);
  const solved = new Set(normalizeIds(solvedIds));
  if (!solved.size) return { state: base, clearedIds: [] };
  const clearedIds = [];
  const redoIds = [];
  for (const id of base.redoIds) {
    if (solved.has(id)) clearedIds.push(id);
    else redoIds.push(id);
  }
  return {
    state: { ...base, redoIds },
    clearedIds,
  };
}

// 三路集合合并：
// - base 里已有的元素：任一方删除即删除（不丢重刷完成 / 取消跳过操作）
// - base 里没有的元素：任一方新增即保留（不丢新加待重刷 / 新跳过操作）
function mergeSet3Way(baseArr, aArr, bArr) {
  const base = new Set(normalizeIds(baseArr));
  const a = new Set(normalizeIds(aArr));
  const b = new Set(normalizeIds(bArr));
  const all = new Set([...base, ...a, ...b]);
  const out = [];
  for (const id of all) {
    if (base.has(id)) {
      if (a.has(id) && b.has(id)) out.push(id);
    } else if (a.has(id) || b.has(id)) {
      out.push(id);
    }
  }
  return out.sort((x, y) => x - y);
}

function parseTimeMs(iso) {
  const t = Date.parse(String(iso || ''));
  return Number.isFinite(t) ? t : 0;
}

function mergeRecent(remote, local) {
  const rTime = parseTimeMs(remote && remote.updatedAt);
  const lTime = parseTimeMs(local && local.updatedAt);
  const first = lTime >= rTime ? local.recentIds : remote.recentIds;
  const second = lTime >= rTime ? remote.recentIds : local.recentIds;
  return normalizeRecent([...(first || []), ...(second || [])]);
}

function mergeStates3Way(base, remote, local, opts = {}) {
  const B = normalizeState(base || {});
  const R = normalizeState(remote || {});
  const L = normalizeState(local || {});
  const redoIds = mergeSet3Way(B.redoIds, R.redoIds, L.redoIds);
  const skippedIds = mergeSet3Way(B.skippedIds, R.skippedIds, L.skippedIds);
  const acIds = normalizeIds([...R.acIds, ...L.acIds]);
  const acSet = new Set(acIds);
  const notacIds = normalizeIds([...R.notacIds, ...L.notacIds]).filter((id) => !acSet.has(id));
  const recentIds = mergeRecent(R, L);
  const maxMs = Math.max(parseTimeMs(R.updatedAt), parseTimeMs(L.updatedAt));
  const updatedAt =
    opts.updatedAt ||
    (opts.now ? opts.now.toISOString() : maxMs ? new Date(maxMs).toISOString() : new Date().toISOString());
  return {
    version: STATE_VERSION,
    updatedAt,
    redoIds,
    skippedIds,
    recentIds,
    acIds,
    notacIds,
  };
}

module.exports = {
  STATE_VERSION,
  DEFAULT_STATE_FILE,
  MAX_RECENT,
  normalizeIds,
  normalizeRecent,
  emptyState,
  normalizeState,
  sameStateData,
  parseStateJson,
  readStateFile,
  serializeState,
  writeStateFile,
  extractCacheStates,
  mergeCacheIntoState,
  applySolvedIds,
  mergeSet3Way,
  mergeStates3Way,
};
