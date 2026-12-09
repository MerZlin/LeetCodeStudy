#!/usr/bin/env node
'use strict';
// 把总览 Webview 渲染成静态 HTML，方便在浏览器里检查排版（不参与插件运行）
// 用法: node tools/lc-route/scripts/preview-dashboard.js [输出路径]
const fs = require('fs');
const path = require('path');
const { makeMock, install } = require('../test/mock-vscode');

const extRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(extRoot, '..', '..');
const outFile = process.argv[2] || path.join(repoRoot, '.build', 'dashboard-preview.html');

(async () => {
  const mock = makeMock({ workspaceRoot: repoRoot });
  const restore = install(mock);
  const extension = require(path.join(extRoot, 'extension.js'));
  const context = {
    subscriptions: [],
    extensionUri: mock.vscode.Uri.file(extRoot),
    globalState: { _v: new Map(), get(k) { return this._v.get(k); }, async update(k, v) { this._v.set(k, v); } },
  };
  await extension.activate(context);

  const view = { webview: { options: {}, onDidReceiveMessage: () => ({}), html: '' } };
  mock.state.webviewProvider.provider.resolveWebviewView(view);
  extension.deactivate();
  restore();

  // 浏览器里没有 VSCode 的 CSS 变量，补一套等价的暗色变量，只为看排版
  const fallback = `:root{
    --vscode-foreground:#cccccc; --vscode-descriptionForeground:#9d9d9d;
    --vscode-editorWidget-background:#252526; --vscode-editorWidget-border:#3c3c3c;
    --vscode-button-background:#0e639c; --vscode-button-foreground:#ffffff;
    --vscode-button-secondaryBackground:#3a3d41; --vscode-button-secondaryForeground:#cccccc;
    --vscode-progressBar-background:#4d4d4d; --vscode-charts-green:#3fb950; --vscode-charts-blue:#3794ff;
    --vscode-testing-iconPassed:#3fb950; --vscode-editorWarning-foreground:#d29922; --vscode-disabledForeground:#6e6e6e;
    --vscode-font-family:-apple-system,"Segoe UI","Microsoft YaHei",sans-serif; --vscode-font-size:13px;
    background:#1e1e1e;
  }`;
  const html = view.webview.html.replace('<style>', `<style>${fallback}`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');
  console.log(outFile, (fs.statSync(outFile).size / 1024).toFixed(0) + ' KB');
})();
