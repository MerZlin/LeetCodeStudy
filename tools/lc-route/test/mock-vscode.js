'use strict';
// 极简 vscode API mock：足够让 extension.js 在 Node 里跑起来
const fs = require('fs');
const path = require('path');

function makeMock({ workspaceRoot, extraFiles = [] }) {
  const disposables = [];
  const state = {
    commands: new Map(),
    executed: [],
    openedDocs: [],
    shownMessages: [],
    treeView: null,
    webviewProvider: null,
    webviewPanels: [],
    statusBar: null,
    statusBars: [],
    workspaceRoot,
    extraFiles,
    leetcodeSettings: { defaultLanguage: 'cpp' },
    configUpdates: [],
    nextQuickPick: null,
    nextWarningPick: null,
    renames: [],
    hideSolved: undefined,
    previewOnOpen: undefined,
    prioritizeSamples: undefined,
    stateFile: undefined,
    syncIncludeNotes: undefined,
    saveAcSnapshot: undefined,
    officialExtension: {
      id: 'LeetCode.vscode-leetcode',
      isActive: false,
      activateCount: 0,
      async activate() {
        this.activateCount++;
        this.isActive = true;
      },
    },
  };

  class EventEmitter {
    constructor() {
      this.listeners = [];
      this.event = (fn) => {
        this.listeners.push(fn);
        return { dispose: () => {} };
      };
    }
    fire(v) {
      for (const l of this.listeners) l(v);
    }
    dispose() {}
  }

  class TreeItem {
    constructor(label, collapsibleState) {
      this.label = label;
      this.collapsibleState = collapsibleState;
    }
  }

  class ThemeIcon {
    constructor(id, color) {
      this.id = id;
      this.color = color;
    }
  }

  class ThemeColor {
    constructor(id) {
      this.id = id;
    }
  }

  class MarkdownString {
    constructor(value = '') {
      this.value = value;
      this.supportThemeIcons = false;
    }
    appendMarkdown(s) {
      this.value += s;
      return this;
    }
    appendText(s) {
      this.value += s;
      return this;
    }
  }

  class Position {
    constructor(line, character) {
      this.line = line;
      this.character = character;
    }
  }

  class Range {
    constructor(start, end) {
      this.start = start;
      this.end = end;
    }
  }

  class WorkspaceEdit {
    constructor() {
      this.renames = [];
    }
    renameFile(from, to) {
      this.renames.push([from.fsPath, to.fsPath]);
      return true;
    }
  }

  const Uri = {
    file: (p) => ({ fsPath: p, scheme: 'file', path: p.replace(/\\/g, '/') }),
    parse: (s) => ({ toString: () => s, scheme: s.split(':')[0] }),
  };

  function walk(dir, acc = []) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return acc;
    }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === '.git' || e.name === 'node_modules' || e.name === '.build') continue;
        walk(p, acc);
      } else acc.push(p);
    }
    return acc;
  }

  const globToRe = (g) => {
    const esc = g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '§§').replace(/\*/g, '[^/]*').replace(/§§/g, '.*');
    return new RegExp('^' + esc.replace(/\\\{([^}]*)\\\}/g, (m, alts) => '(?:' + alts.split(',').join('|') + ')') + '$', 'i');
  };

  const allFiles = () => [...walk(workspaceRoot), ...state.extraFiles];

  const workspace = {
    workspaceFolders: [{ uri: Uri.file(workspaceRoot), name: path.basename(workspaceRoot), index: 0 }],
    getConfiguration: (section) => {
      if (section === 'leetcode') {
        return {
          get: (key, def) => (key in state.leetcodeSettings ? state.leetcodeSettings[key] : def),
          update: async (key, value, target) => {
            state.leetcodeSettings[key] = value;
            state.configUpdates.push([key, value, target]);
          },
        };
      }
      return {
      get: (key, def) => {
        const defaults = {
          hideSolved: false,
          showOptional: true,
          repoGlobs: ['已做题目/**/*.cpp'],
          notesGlob: '经验/leetcode/*.md',
          statusCachePath: '',
          preferLocalFile: true,
          previewOnOpen: true,
          prioritizeSamples: true,
          redoIds: [],
          stateFile: '.lc-route-state.json',
          syncIncludeNotes: true,
          saveAcSnapshot: true,
          curriculumMaxScore: 1400,
          nextProblemRoute: 'curriculum',
        };
        if (key === 'hideSolved' && state.hideSolved !== undefined) return state.hideSolved;
        if (key === 'previewOnOpen' && state.previewOnOpen !== undefined) return state.previewOnOpen;
        if (key === 'prioritizeSamples' && state.prioritizeSamples !== undefined) return state.prioritizeSamples;
        if (key === 'redoIds' && state.redoIds !== undefined) return state.redoIds;
        if (key === 'stateFile' && state.stateFile !== undefined) return state.stateFile;
        if (key === 'syncIncludeNotes' && state.syncIncludeNotes !== undefined) return state.syncIncludeNotes;
        if (key === 'saveAcSnapshot' && state.saveAcSnapshot !== undefined) return state.saveAcSnapshot;
        return key in defaults ? defaults[key] : def;
      },
      update: async (key, value) => {
        if (key === 'redoIds') state.redoIds = value;
        if (key === 'hideSolved') state.hideSolved = value;
      },
      };
    },
    findFiles: async (pattern, exclude, max) => {
      const re = globToRe(String(pattern));
      return allFiles()
        .filter((f) => {
          const abs = f.replace(/\\/g, '/');
          const rel = path.relative(workspaceRoot, f).replace(/\\/g, '/');
          return re.test(abs) || re.test(rel);
        })
        .slice(0, max || 5000)
        .map((f) => Uri.file(f));
    },
    fs: {
      stat: async (uri) => ({ mtime: fs.statSync(uri.fsPath).mtimeMs }),
      readFile: async (uri) => fs.readFileSync(uri.fsPath),
    },
    asRelativePath: (p) => path.relative(workspaceRoot, String(p)).replace(/\\/g, '/'),
    applyEdit: async (edit) => {
      for (const [from, to] of edit.renames || []) {
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.renameSync(from, to);
        state.renames.push([from, to]);
      }
      return true;
    },
    openTextDocument: async (uri) => ({ uri, getText: () => '' }),
    onDidCreateFiles: () => ({ dispose() {} }),
    onDidDeleteFiles: () => ({ dispose() {} }),
    onDidRenameFiles: () => ({ dispose() {} }),
    onDidSaveTextDocument: () => ({ dispose() {} }),
    onDidChangeConfiguration: () => ({ dispose() {} }),
  };

  const commands = {
    registerCommand: (id, fn) => {
      state.commands.set(id, fn);
      return { dispose() {} };
    },
    executeCommand: async (id, ...args) => {
      state.executed.push({ id, args });
      if (id === 'leetcode.showProblem' && state.onCreateProblemFile) {
        state.onCreateProblemFile(args[0]);
      }
      return undefined;
    },
    getCommands: async () => [...state.commands.keys()],
  };

  const window = {
    get activeTextEditor() {
      return state.activeTextEditor;
    },
    createTreeView: (id, opts) => {
      state.treeView = { id, provider: opts.treeDataProvider, reveal: async () => undefined, dispose() {} };
      return state.treeView;
    },
    registerWebviewViewProvider: (id, provider) => {
      state.webviewProvider = { id, provider };
      return { dispose() {} };
    },
    createWebviewPanel: (viewType, title, showOptions, options) => {
      const viewColumn = showOptions && typeof showOptions === 'object' ? showOptions.viewColumn : showOptions;
      const preserveFocus = Boolean(showOptions && typeof showOptions === 'object' && showOptions.preserveFocus);
      const disposeListeners = [];
      const msgListeners = [];
      const panel = {
        viewType,
        title,
        viewColumn,
        preserveFocus,
        options,
        revealCalls: [],
        disposed: false,
        webview: {
          html: '',
          onDidReceiveMessage: (cb) => {
            msgListeners.push(cb);
            return { dispose() {} };
          },
          _fireMessage: async (msg) => {
            for (const cb of msgListeners) await cb(msg);
          },
        },
        onDidDispose: (cb) => {
          disposeListeners.push(cb);
          return { dispose() {} };
        },
        reveal: (col, pf) => {
          panel.viewColumn = col !== undefined ? col : panel.viewColumn;
          panel.revealCalls.push({ viewColumn: col, preserveFocus: Boolean(pf) });
        },
        dispose: () => {
          if (panel.disposed) return;
          panel.disposed = true;
          for (const cb of disposeListeners) cb();
        },
      };
      state.webviewPanels.push(panel);
      return panel;
    },
    createStatusBarItem: () => {
      const item = {
        text: '',
        tooltip: '',
        command: '',
        visible: true,
        show() {
          this.visible = true;
        },
        hide() {
          this.visible = false;
        },
        dispose() {},
      };
      state.statusBars.push(item);
      if (!state.statusBar) state.statusBar = item;
      return item;
    },
    showInformationMessage: (m) => state.shownMessages.push(['info', m]),
    showWarningMessage: (m) => {
      state.shownMessages.push(['warn', m]);
      const next = state.nextWarningPick;
      state.nextWarningPick = null;
      return next;
    },
    showErrorMessage: (m) => state.shownMessages.push(['error', m]),
    showQuickPick: async (items) => {
      const next = state.nextQuickPick;
      state.nextQuickPick = null;
      if (typeof next === 'function') return next(items);
      return next === undefined ? undefined : next;
    },
    showTextDocument: async (doc, opts) => {
      state.openedDocs.push({ file: doc.uri.fsPath, opts });
      return doc;
    },
    withProgress: async (opts, fn) => fn({ report() {} }),
  };

  const env = {
    openExternal: async (uri) => state.executed.push({ id: 'openExternal', args: [uri.toString()] }),
    clipboard: { writeText: async (t) => state.executed.push({ id: 'clipboard', args: [t] }) },
  };

  const vscode = {
    EventEmitter,
    TreeItem,
    ThemeIcon,
    ThemeColor,
    MarkdownString,
    Position,
    Range,
    WorkspaceEdit,
    Uri,
    workspace,
    commands,
    window,
    env,
    extensions: {
      getExtension: (id) => (String(id || '').toLowerCase() === 'leetcode.vscode-leetcode' ? state.officialExtension : undefined),
    },
    TreeItemCollapsibleState: { None: 0, Collapsed: 1, Expanded: 2 },
    StatusBarAlignment: { Left: 1, Right: 2 },
    ProgressLocation: { Notification: 15 },
    ConfigurationTarget: { Global: 1, Workspace: 2 },
    ViewColumn: { One: 1, Two: 2, Beside: -2 },
    version: '1.90.0',
  };

  state.disposables = disposables;
  return { vscode, state };
}

function install(mock) {
  const Module = require('module');
  const orig = Module._load;
  Module._load = function (request, ...rest) {
    if (request === 'vscode') return mock.vscode;
    return orig.call(this, request, ...rest);
  };
  return () => {
    Module._load = orig;
  };
}

module.exports = { makeMock, install };
