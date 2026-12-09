'use strict';
const fs = require('fs');
const path = require('path');
const vscode = require('vscode');
const cfg = require('./config');
const core = require('./core');

function readCache(cachePath) {
  try {
    const raw = fs.readFileSync(cachePath, 'utf8');
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

async function collectLocalFiles(globs) {
  const seen = new Map();
  for (const g of globs) {
    let uris = [];
    try {
      uris = await vscode.workspace.findFiles(g, '**/node_modules/**', 5000);
    } catch {
      continue;
    }
    for (const uri of uris) {
      if (seen.has(uri.fsPath)) continue;
      let mtime = 0;
      try {
        mtime = (await vscode.workspace.fs.stat(uri)).mtime;
      } catch {
        /* ignore */
      }
      seen.set(uri.fsPath, { path: uri.fsPath, mtime });
    }
  }
  return [...seen.values()];
}

async function collectNotes(glob) {
  let uris = [];
  try {
    uris = await vscode.workspace.findFiles(glob, '**/node_modules/**', 200);
  } catch {
    return [];
  }
  const out = [];
  for (const uri of uris) {
    try {
      const buf = await vscode.workspace.fs.readFile(uri);
      out.push({ file: uri.fsPath, text: Buffer.from(buf).toString('utf8') });
    } catch {
      /* ignore */
    }
  }
  return out;
}

// 刷新索引：题库缓存 + 本地题解 + 经验笔记
async function buildIndex() {
  const cachePath = cfg.statusCachePath();
  const cache = readCache(cachePath);
  const files = await collectLocalFiles(cfg.repoGlobs());
  const notes = await collectNotes(cfg.notesGlob());
  const local = core.indexLocal(files);
  const noteIndex = core.indexNotes(notes.map((n) => ({ file: path.relative(cfg.repoRoot(), n.file).replace(/\\/g, '/'), text: n.text })));
  const noteFiles = new Map(notes.map((n) => [path.relative(cfg.repoRoot(), n.file).replace(/\\/g, '/'), n.file]));
  for (const n of noteIndex.values()) {
    const abs = noteFiles.get(n.file);
    if (abs) n.abs = abs;
  }
  const rawRedo = cfg.config().get('redoIds');
  const redoIds = Array.isArray(rawRedo) ? rawRedo.map(Number).filter((n) => Number.isFinite(n)) : [];
  const stateMap = core.buildStateMap({ cache, local, notes: noteIndex, redoIds });
  const acCount = cache.filter((p) => p.state === 'ac').length;
  return {
    stateMap,
    cachePath,
    cacheCount: cache.length,
    acCount,
    localCount: local.size,
    noteCount: noteIndex.size,
    updatedAt: Date.now(),
  };
}

module.exports = { buildIndex, readCache };
