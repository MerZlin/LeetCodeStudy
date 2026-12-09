'use strict';
const vscode = require('vscode');
const cfg = require('./config');
const core = require('./core');
const ld = require('./langdata');

class StatusBar {
  constructor() {
    this.progress = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 90);
    this.progress.command = 'lcRoute.showDashboard';
    this.current = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 89);
    this.current.command = 'lcRoute.nextProblem';
    this.language = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 88);
    this.language.command = 'lcRoute.switchLanguage';
  }

  update(totals) {
    if (!totals) {
      this.progress.hide();
      return;
    }
    this.progress.text = `$(map) 灵神 ${totals.ac}/${totals.problems}`;
    this.progress.tooltip = `已通过 ${totals.ac} / ${totals.problems}，本地题解 ${totals.local} 题\n点击打开总览`;
    this.progress.show();
  }

  // 当前题目：点一下就是「继续下一题」
  updateCurrent(info, routeName) {
    if (cfg.config().get('showCurrentStatus') === false || !info || !info.item) {
      this.current.hide();
      return;
    }
    const it = info.item;
    const s = info.state || {};
    const level = s.level ? (core.levelCn(s.level) || s.level) : '';
    const bits = [level, it.score != null ? `难度分 ${it.score}` : '', `第 ${info.index}/${info.total} 题`, `已过 ${info.ac}`].filter(Boolean);
    this.current.text = `$(arrow-right) ${it.id}`;
    this.current.tooltip = `当前题目：${it.id}. ${it.title || s.title || ''}${routeName ? `\n${routeName}` : ''}\n${bits.join(' · ')}\n点击打开`;
    this.current.show();
  }

  updateLanguage(langId) {
    if (cfg.config().get('showLanguageStatus') === false) {
      this.language.hide();
      return;
    }
    const id = langId || '';
    this.language.text = id ? `$(code) ${ld.labelOf(id)}` : '$(code) 未设置语言';
    this.language.tooltip = `LeetCode 默认语言：${id || '未设置'}\n点击切换（影响新拉取的题目；已有文件按扩展名提交）`;
    this.language.show();
  }

  dispose() {
    this.progress.dispose();
    this.current.dispose();
    this.language.dispose();
  }
}

module.exports = { StatusBar };
