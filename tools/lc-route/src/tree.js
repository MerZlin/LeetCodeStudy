'use strict';
const vscode = require('vscode');
const core = require('./core');

const STATUS_UI = {
  ac: { icon: 'pass-filled', color: 'testing.iconPassed', label: '已通过' },
  attempted: { icon: 'circle-filled', color: 'editorWarning.foreground', label: '未通过' },
  local: { icon: 'file-code', color: 'charts.blue', label: '已写代码' },
  todo: { icon: 'circle-outline', color: 'disabledForeground', label: '未开始' },
};

class RouteTree {
  constructor(provider) {
    this.provider = provider;
    this.emitter = new vscode.EventEmitter();
    this.onDidChangeTreeData = this.emitter.event;
    this.nodes = new Map();
  }

  refresh() {
    this.nodes.clear();
    this.emitter.fire();
  }

  // 节点对象要稳定，TreeView.reveal 依赖对象身份
  memo(key, make) {
    if (!this.nodes.has(key)) this.nodes.set(key, make());
    return this.nodes.get(key);
  }

  // 由 TreeView.reveal 使用
  nodeForRoute(route) {
    return this.memo(`r:${route.id}`, () => ({ kind: 'route', route }));
  }

  getParent(el) {
    if (!el || el.kind === 'route') return undefined;
    if (el.kind === 'chapter') return this.nodeForRoute(el.route);
    if (el.kind === 'section') return { kind: 'chapter', route: el.route, chapter: el.chapter };
    if (el.kind === 'problem') return { kind: 'section', route: el.route, chapter: el.chapter, section: el.section };
    return undefined;
  }

  visibleItems(section) {
    const { stateMap, hideSolved, showOptional } = this.provider.snapshot();
    const out = [];
    for (const it of section.items) {
      if (!showOptional && it.optional) continue;
      const st = stateMap.get(String(it.id));
      if (hideSolved && st && st.status === 'ac') continue;
      out.push(it);
    }
    return out;
  }

  getChildren(el) {
    const { routes, stateMap, showOptional } = this.provider.snapshot();
    if (!el) return routes.map((r) => this.nodeForRoute(r));

    if (el.kind === 'route') {
      return el.route.chapters
        .map((ch) => this.memo(`c:${el.route.id}:${ch.title}`, () => ({ kind: 'chapter', route: el.route, chapter: ch })))
        .filter((c) => this.chapterVisible(c));
    }
    if (el.kind === 'chapter') {
      return el.chapter.sections
        .filter((sec) => {
          if (!showOptional && sec.optional) return false;
          return this.visibleItems(sec).length > 0;
        })
        .map((sec) =>
          this.memo(`s:${el.route.id}:${el.chapter.title}:${sec.title}`, () => ({
            kind: 'section',
            route: el.route,
            chapter: el.chapter,
            section: sec,
          }))
        );
    }
    if (el.kind === 'section') {
      return this.visibleItems(el.section).map((it) =>
        this.memo(`p:${el.route.id}:${it.id}`, () => ({
          kind: 'problem',
          route: el.route,
          chapter: el.chapter,
          section: el.section,
          item: it,
          state: stateMap.get(String(it.id)),
        }))
      );
    }
    return [];
  }

  chapterVisible(el) {
    const { showOptional } = this.provider.snapshot();
    return el.chapter.sections.some((sec) => {
      if (!showOptional && sec.optional) return false;
      return this.visibleItems(sec).length > 0;
    });
  }

  getTreeItem(el) {
    const { stateMap } = this.provider.snapshot();

    if (el.kind === 'route') {
      const st = core.routeStats(el.route, stateMap);
      const item = new vscode.TreeItem(
        el.route.name,
        vscode.TreeItemCollapsibleState.Collapsed
      );
      item.id = `route:${el.route.id}`;
      item.description = `${st.ac}/${st.total} · ${st.percent}%`;
      item.iconPath = new vscode.ThemeIcon(el.route.id === 'curriculum' ? 'home' : 'map');
      item.contextValue = 'lcRoute';
      const md = new vscode.MarkdownString();
      md.appendMarkdown(`**${el.route.name}**\n\n`);
      md.appendMarkdown(`已通过 **${st.ac}** / ${st.total}　已写代码 **${st.local + st.ac}**\n\n`);
      if (el.route.url) md.appendMarkdown(`[题单原文](${el.route.url})`);
      if (el.route.note) md.appendMarkdown(`\n\n${el.route.note}`);
      item.tooltip = md;
      return item;
    }

    if (el.kind === 'chapter') {
      const item = new vscode.TreeItem(el.chapter.title, vscode.TreeItemCollapsibleState.Collapsed);
      item.id = `chapter:${el.route.id}:${el.chapter.title}`;
      let total = 0;
      let ac = 0;
      const seen = new Set();
      for (const sec of el.chapter.sections) {
        for (const it of sec.items) {
          const key = String(it.id);
          if (seen.has(key)) continue;
          seen.add(key);
          total++;
          const st = stateMap.get(key);
          if (st && st.status === 'ac') ac++;
        }
      }
      item.description = `${ac}/${total}`;
      item.iconPath = new vscode.ThemeIcon('folder');
      item.contextValue = 'lcChapter';
      return item;
    }

    if (el.kind === 'section') {
      const stats = core.sectionStats(el.section, stateMap);
      const label = el.section.title || el.chapter.title;
      const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.Collapsed);
      item.id = `section:${el.route.id}:${el.chapter.title}:${el.section.title}`;
      item.description = `${stats.ac}/${stats.total}${el.section.optional ? ' · 选做' : ''}`;
      item.iconPath = new vscode.ThemeIcon('list-unordered');
      item.contextValue = 'lcSection';
      return item;
    }

    // problem
    const it = el.item;
    const st = el.state;
    const status = st ? st.status : 'todo';
    const ui = STATUS_UI[status] || STATUS_UI.todo;
    const skipped = !!(this.provider.snapshot().skipped || new Set()).has(String(it.id)) && status !== 'ac';
    const node = new vscode.TreeItem(`${it.id}. ${it.title}`, vscode.TreeItemCollapsibleState.None);
    node.id = `problem:${el.route.id}:${it.id}`;

    const bits = [];
    if (it.sample) bits.push('样题');
    if (it.score != null) bits.push(String(it.score));
    const lvl = st && st.level ? core.levelCn(st.level) : '';
    if (lvl) bits.push(lvl);
    if (it.optional) bits.push('选做');
    if (status === 'attempted') bits.push('未通过');
    if (st && st.redo) bits.push('待重刷');
    if (skipped) bits.push('已跳过');
    node.description = bits.join(' · ');
    node.iconPath = skipped
      ? new vscode.ThemeIcon('debug-step-over', new vscode.ThemeColor('charts.orange'))
      : new vscode.ThemeIcon(ui.icon, new vscode.ThemeColor(ui.color));
    node.contextValue = `lcProblem${st && st.file ? ' lcHasLocal' : ''}${st && st.note ? ' lcHasNote' : ''}${skipped ? ' lcSkipped' : ''}${st && st.redo ? ' lcRedo' : ''}${status === 'ac' ? ' lcAc' : ''}`;
    node.command = {
      command: 'lcRoute.openProblem',
      title: '打开题目',
      arguments: [{ id: it.id, title: it.title, slug: it.slug }],
    };

    const md = new vscode.MarkdownString();
    md.supportThemeIcons = true;
    md.appendMarkdown(`**${it.id}. ${it.title}**\n\n`);
    const facts = [];
    if (it.score != null) facts.push(`灵神难度分 ${it.score}`);
    if (lvl) facts.push(lvl);
    if (st && typeof st.percent === 'number') facts.push(`通过率 ${st.percent.toFixed(1)}%`);
    if (facts.length) md.appendMarkdown(facts.join('　|　') + '\n\n');
    if (it.sample) md.appendMarkdown(`$(star-full) **本节样题**${it.sampleReason ? '：' + it.sampleReason : ''}\n\n`);
    if (st && st.redo) md.appendMarkdown(`$(history) **待重刷**（忽略历史 AC，重刷完成后点「完成重刷」恢复绿勾）\n\n`);
    md.appendMarkdown(`$(circle-filled) ${ui.label}\n\n`);
    if (it.note) md.appendMarkdown(`题单备注：${it.note.replace(/[`*_[\]<>]/g, '')}\n\n`);
    if (st && st.file) md.appendMarkdown(`本地：\`${vscode.workspace.asRelativePath(st.file)}\`\n\n`);
    if (st && st.note) md.appendMarkdown(`笔记：\`${st.note.file}\` 第 ${st.note.line + 1} 行\n\n`);
    md.appendMarkdown(`[在浏览器打开](${require('./leetcode').problemUrl(it)})`);
    node.tooltip = md;
    return node;
  }
}

module.exports = { RouteTree, STATUS_UI };
