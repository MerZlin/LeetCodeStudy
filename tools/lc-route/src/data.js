'use strict';
const fs = require('fs');
const path = require('path');
const core = require('./core');

const DATA_FILE = path.join(__dirname, '..', 'data', 'routes.json');
const SAMPLES_FILE = path.join(__dirname, '..', 'data', 'samples.json');
let cached = null;
let cachedSamples = null;

function loadRoutes() {
  if (!cached) {
    cached = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  }
  return cached;
}

function loadSamples() {
  if (!cachedSamples) {
    try {
      const parsed = JSON.parse(fs.readFileSync(SAMPLES_FILE, 'utf8'));
      cachedSamples = parsed && parsed.sections ? parsed.sections : {};
    } catch {
      cachedSamples = {};
    }
  }
  return cachedSamples;
}

// 当前可用的全部路线：新手村（虚拟）+ 12 个题单
// hidePremium 默认开：缓存里 locked 的会员题从所有路线里剔除，进度分母跟着变小
function allRoutes(stateMap, maxScore, opts = {}) {
  const hidePremium = opts.hidePremium !== false;
  const prioritizeSamples = opts.prioritizeSamples !== false;
  const samplesMap = prioritizeSamples ? loadSamples() : null;
  const data = loadRoutes();
  const curriculum = core.buildCurriculum(data, stateMap, maxScore, { hidePremium, prioritizeSamples, samplesMap });
  const routes = data.routes.map((r) => {
    const base = hidePremium ? core.filterPremium({ ...r, virtual: false }, stateMap) : { ...r, virtual: false };
    return prioritizeSamples && samplesMap ? core.applySamplesToRoute(base, samplesMap) : base;
  });
  return [curriculum, ...routes];
}

function meta() {
  const data = loadRoutes();
  return { generatedAt: data.generatedAt, stats: data.stats, curriculum: data.curriculum, sources: data.routes.map((r) => ({ id: r.id, name: r.name, url: r.url })) };
}

module.exports = { loadRoutes, loadSamples, allRoutes, meta, DATA_FILE, SAMPLES_FILE };
