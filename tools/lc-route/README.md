# 灵神刷题路线（VSCode 扩展）

把灵茶山艾府（灵神）的题单搬进 VSCode 侧边栏：按路线刷题、看通过状态、一键打开题面和本地题解。

## 功能

- **路线总览（Webview）**：所有路线的通过进度条、「新手村」七阶段进度、最近打开的题，以及「当前题目」卡片（按题单顺序的第一道没 AC 的题，点标题直接打开）。
- **路线树**：新手村 + 12 个专题题单 → 章 → 小节 → 题目；每题显示灵神难度分、难度、选做标记，图标区分已通过 / 未通过 / 已写代码 / 未开始。
- **每节样题置顶**：每一节最值得先学的母题/样题（配置在 `data/samples.json`）自动放在第一道，带「样题」标记与学习要点（悬停提示及右侧题面卡片顶部可见）；设置 `lcRoute.prioritizeSamples` 可开关。
- **会员题隐藏**：缓存里 `locked` 的题（需要订阅）从所有路线里剔除，进度分母跟着变小；设置 `lcRoute.hidePremium` 可关掉。
- **题面两列分栏**：打开题目时自动形成两列布局——中间编辑区（第 1 组）打开代码文件，右侧分栏（第 2 组）显示题面卡片，且不抢占代码编辑器焦点；右侧面板关掉后，编辑器标题栏有 `$(preview)` 按钮（右键菜单也有「查看题面」），不带参数时用当前打开的题解文件兜底；总览也有「查看当前题面」。
- **严格按顺序**：没通过的题（包括只写了代码没提交的）不会跳过，一直停在那里；状态栏显示当前题号，点一下就打开。
- **跳过**：树里右键「跳过该题」、总览「跳过该题」（跳完直接开下一道），记录存在 `lcRoute.skipped`；树上标「已跳过」，右键可「取消跳过」，标题栏溢出菜单可「清空跳过记录」。
- **待重刷（`lcRoute.redoIds`）**：把以前散刷过、想按灵神思路重新刷的题设为「待重刷」，不删 LeetCode 账号记录即可屏蔽历史 AC 绿勾重新排队；树右键和总览提供「完成重刷」「设为待重刷」「从本题起重置已做为待重刷」，提交推送对应文件时也会自动恢复通过状态。
- **点题即开**：仓库里有题解就打开本地文件；没有就让官方 CLI 直接把模板生成到 `已做题目/<阶段>/<小节>/`（不落仓库根）；CLI 不可用时才退回调官方插件、浏览器。
- **自动归档**：官方插件自己拉到的新题（比如从它自己的侧边栏点开的）也会移进 `已做题目/<灵神阶段>/<小节>/`；创建事件里文件还是空的，会等 `@lc` 写出来再搬；同一题已有文件时优先打开原文件，模板重复则丢弃模板。
- **跨设备共享状态（`.lc-route-state.json`）**：待重刷（`redoIds`）、跳过记录（`skippedIds`）、最近打开（`recentIds`）和轻量 `acIds` 快照统一保存在仓库根目录 `.lc-route-state.json`（不含任何 Cookie/Token 或本机路径），自动监听文件变化，不与 `.vscode/settings.json` 互相冲突。
- **一键双向同步（GitHub + 刷题状态）**：标题栏 `$(sync)` 与总览「一键同步 GitHub」按钮串联「刷新 LeetCode 状态 → 落盘状态文件 → 更新 README → 提交受管变更（题解/笔记/状态）→ 拉取变基远端（状态文件与 README 冲突自动三路合并）→ 推送 GitHub → 刷新视图」；另提供「从 GitHub 拉取刷题状态」供只拉不推。
- **一键提交**：标题栏云上传按钮更新状态与根目录 `README.md` 后提交并推送，推送前若远端落后会自动拉取合并，且在提交前清理本次新增/修改题目的 `redoIds`。
- **经验笔记联动**：右键「查看经验笔记卡片」直接跳到 `经验/leetcode/*.md` 里这道题的段落。
- **状态同步**：读官方插件 CLI 的题库缓存；不行时先让插件刷新，再兜底直接跑它自带的 `vsc-leetcode-cli list`。
- **语言切换**：状态栏显示当前 LeetCode 默认语言，点一下就能换；同一道题可以用不同语言打开，缺文件时自动用官方 CLI 生成对应语言模板。
- **搜索与下一题**：`Ctrl+Shift+P` → 「灵神路线: 搜索路线里的题目」/「下一题」。

## 命令

| 命令 | 说明 |
|---|---|
| `lcRoute.nextProblem` | 打开当前题目（按题单顺序第一道没 AC 的题） |
| `lcRoute.skipProblem` | 跳过该题（树右键，或总览按钮） |
| `lcRoute.unskipProblem` | 取消跳过 |
| `lcRoute.clearSkips` | 清空跳过记录 |
| `lcRoute.markRedoDone` / `lcRoute.markRedo` / `lcRoute.resetFromHere` | 标记完成重刷 / 设为待重刷 / 从本题起批量重置为待重刷 |
| `lcRoute.syncAll` | 一键双向同步（刷新 LeetCode 缓存 + 同步 GitHub 题解/笔记/状态文件） |
| `lcRoute.pullFromGitHub` | 仅从 GitHub 拉取刷题进度并自动合并本地未提交状态 |
| `lcRoute.syncStatus` | 同步 LeetCode 通过状态 |
| `lcRoute.commitAndPush` | 更新状态与 README 后提交并推送题解（标题栏云上传按钮） |
| `lcRoute.refresh` | 重建索引（题库缓存 / 本地题解 / 笔记） |
| `lcRoute.searchProblem` | 搜索所有路线里的题目 |
| `lcRoute.pickRoute` | 选择并定位到某条路线 |
| `lcRoute.toggleHideDone` | 隐藏/显示已通过的题 |
| `lcRoute.previewProblem` | 查看题面：树里选中的题目、或当前打开的题解文件都能用（编辑器标题栏按钮走这里） |
| `lcRoute.openLocal` / `lcRoute.openNote` / `lcRoute.copyLink` | 右键题目使用 |
| `lcRoute.switchLanguage` | 切换 LeetCode 默认语言（状态栏那个 `C++` 图标也是它） |
| `lcRoute.toggleLanguage` | 在当前语言和上一次的语言之间来回切（C++ ⇄ Python） |
| `lcRoute.openInLanguage` | 同一道题换一种语言打开：已有文件直接开，没有就生成模板 |

## 安装与更新

直接安装预打包 VSIX（推荐，跨平台、不依赖 PowerShell 7 / Node）：

```bash
code --install-extension tools/lc-route/lc-route-0.7.0.vsix --force
```

或从源码重新打包并安装：

```powershell
pwsh -NoProfile -File tools/lc-route/install.ps1
```

脚本按 `package.json` 的版本打包并安装（当前 0.7.0），然后在 VSCode 里执行「开发人员: 重新加载窗口」。

## 数据

- `data/routes.json`：由 `data/raw/*.md`（灵神题单原文）解析生成。
- 重新生成：`node tools/lc-route/scripts/parse-routes.js`
- 校验（题号是否都能在 LeetCode 缓存里命中、slug 是否一致）：`node tools/lc-route/scripts/validate-routes.js`
- 更新原文：见 `data/raw/README.md`。

题号使用 leetcode.cn 的**显示题号**（缓存里的 `fid`），与官方插件 `show <题号>` 一致。

## 语言切换怎么工作

- **默认语言**只影响**新拉取**的题目，写的是用户设置 `leetcode.defaultLanguage`（`application` 作用域，工作区设置无效）。
- **已有文件**的语言由扩展名决定：官方插件测试/提交时把文件路径交给 CLI，CLI 按 `.cpp` / `.py` / `.java` 判断。所以同一题可以有多个语言的文件，互不干扰。
- `openInLanguage` 的生成逻辑：`node <插件自带 CLI> show <题号> -c -l <语言>`，把 stdout 写到 `<题号>.<题名>.<扩展名>`，目录取当前文件所在目录（没有就用 `已做题目/<阶段>/<小节>/`）。不依赖官方插件改默认语言。
- 状态栏的语言项可以用设置 `lcRoute.showLanguageStatus` 关掉。

## 已知限制

- 「点题目调官方插件」依赖 `leetcode.showProblem` 接受鸭子类型的节点对象（0.18.4 实测可用，只用 `id` 和 `name`）。插件升级后若失效，会自动退回浏览器打开，不影响本地文件与笔记的跳转。
- 新手村是**派生路线**：按灵神《如何科学刷题》的阶段顺序，取各题单里非选做、难度分 ≤ `lcRoute.curriculumMaxScore`（默认 1400）的题；难度分缺失的题只排除困难题。这是筛选口径，不是灵神原文里逐题点名的清单。
- 通过状态依赖 LeetCode 插件缓存，缓存没同步时只显示「本地有题解」。
- 会员题标记同样来自缓存（`locked` 字段）；缓存没同步到时可能残留个别会员题，同步一次就好。
- 自动归档依赖官方插件把文件创建在工作区里；如果 VSCode 没开 `lc-route`，文件会留在仓库根、`已做题目/` 根或阶段目录下，下次激活时补移进小节目录。
- 一键同步/提交只处理 `已做题目/`、`.lc-route-state.json`、`README.md` 及（默认开启的）`经验/**/*.md`；不会扫入仓库里其他无关改动（如 `旧版备份/` 或本机 `.vscode/settings.json`）。

## 开发

```
node --check extension.js                 # 语法检查
node test/harness.js                      # 纯逻辑测试（不需要 VSCode）
node test/extension.test.js               # mock VSCode 跑激活与交互
node test/commit.test.js                  # 提交流水线（假 git + 本地 bare remote）
node tools/lc-route/scripts/parse-routes.js
```
