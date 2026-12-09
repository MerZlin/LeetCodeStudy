# LeetCode 刷题方法论总览

> 本地代码 + 灵茶山艾府（灵神）题单框架的对照总结。按题目写的 10 篇分类笔记见 `经验/leetcode/`；按灵神阶段写的套路与模板见 `经验/灵神路线/`。飞书 `Coding` 知识库的「LeetCode 刷题方法论总览」下分两条线：「灵神路线 · 模板与套路（按阶段）」和「按题目分类 · 已做题目（53 题）」。

## 一、这份笔记怎么用

- **先看「判断信号」，不要从题号开始翻**。每篇分类笔记的第一节写了「题面出现什么特征就用这个套路」，做题卡住时先回这里对信号，再去翻对应卡片。
- **每张卡片五个字段**：核心思路 / 我踩过的坑 / 灵神视角或更优写法 / 复杂度 / 一句话记住。复习只看最后一行，写不出再往上翻。
- **目录已经统一**：所有题解都在 `已做题目/` 下，两级分文件夹——一级是灵神阶段（`01-滑动窗口与双指针` … `07-动态规划`；题单外的进 `08-位运算`、`09-数学算法`、`10-贪心与思维`、`99-未归类`），二级是题单小节，编号与灵神题单一致（如 `01-滑动窗口与双指针/1.1-基础/`、`01-滑动窗口与双指针/3.2-相向双指针/`）。

## 二、数据总览

代码共 55 个文件、55 道题（含后来补的 1456、643），统一放在 `已做题目/` 下；`1.两数之和` 原先在 `mycode/哈希表/` 和 `好题/哈希表/` 各有一份，已合并到 `已做题目/03-常用数据结构/0.1-枚举右，维护左/1.两数之和.cpp`。

| 分类 | 题数 | 已覆盖的子题型 | 对应灵神题单 | 笔记 |
|---|---|---|---|---|
| 数组 | 12 | 二分 4、双指针 1、前缀和 1、区间 2、矩阵 2、模拟 2 | 二分算法 / 滑动窗口与双指针 / 常用数据结构 | `01-数组.md` |
| 链表 | 5 | 哑结点、快慢指针、成环断环、模拟加法 | 链表、树与回溯 | `02-链表.md` |
| 树 | 9 | 后序 DFS、自顶向下 DFS、BFS 层序、BST 中序 | 链表、树与回溯 | `03-树.md` |
| 哈希表 | 9 | 枚举右维护左、定长计数数组、双向映射、判环 | 常用数据结构 | `04-哈希表.md` |
| 字符串 | 2 | 中心扩展、Manacher、竖式加法 | 字符串 | `05-字符串.md` |
| 栈与队列 | 2 | 配对判定、路径切分回退 | 常用数据结构 | `06-栈与队列.md` |
| 动态规划 | 5 | 递推入门、网格图、双序列、子矩形 | 动态规划 | `07-动态规划.md` |
| 回溯 | 4 | 选或不选、枚举选哪个、剪枝、去重 | 链表、树与回溯 | `08-回溯.md` |
| 位运算 | 3 | popcount、异或抵消、位级分治 | 位运算 | `09-位运算.md` |
| 数学 | 2 | 快速幂、整数反转 | 数学算法 | `10-数学.md` |

分类依据是仓库现有目录，不是灵神的分类。两者不一致的地方已在卡片里交叉标注（例如 `228.汇总区间` 灵神归在「分组循环」，`53.最大子数组和` 灵神归在 DP 的「最大子数组和」）。

## 三、六步解题流程

这套流程是从 53 道题的踩坑里倒推出来的，顺序不要跳：

1. **先量化**：看数据范围定复杂度上限。n 到 1e5 就别想 O(n²)，n 到 20 就该想状压或回溯。灵神的对照表是每秒约 1e8 次运算。
2. **写暴力**：把暴力写清楚，重点是写清「它在重复算什么」。重复的部分就是优化的入口。
3. **找结构**：有序或可排序 → 二分、双指针；有重复子问题 → DP 或记忆化；要「曾经出现过吗」→ 哈希；要「所有方案」→ 回溯。
4. **定框架再写细节**：先写下模板骨架（循环条件、边界哨兵），再填判断逻辑。我的错误绝大多数来自「边想边写」，而不是想不出来。
5. **边界四件套**：空输入、单元素、全相同元素、极值（`INT_MIN`、`INT_MAX`、0）。50、64、70、530 的坑全在这四类里。
6. **写完对一遍不变量**：闭区间还是左闭右开？`mid` 归左还是归右？返回下标还是长度？这三问每答错一次就是一小时的调试。

## 四、跨类高频坑点 Top 10

从 10 篇笔记的「易错点汇总」里按出现频次和杀伤力挑出来的，几乎每一条都在两道以上题目里复现过：

| 坑点 | 典型题号 | 正确做法 |
|---|---|---|
| 区间约定不统一（闭区间和左闭右开混用） | 34、35、69、108 | 一个函数里只用一种约定；二分用左右哨兵从 -1 和 n 起 |
| 空容器、n 等于 0 没特判 | 70、9、222 | 入口先判掉 0 和 1 两个规模，再进循环 |
| 极值溢出：`INT_MIN` 取负、`INT_MAX` 加权重、int 乘积 | 50、64、530、228、69 | 指数和中间量用 `long long`；无穷大用 `INT_MAX / 2`；`pre` 初值用 `INT_MIN / 2` |
| 空间压缩时没暂存被覆盖的旧值 | 72、221 | 覆盖前 `int tmp = f[j]`，整轮算完再 `pre = tmp` |
| 回溯 push 忘 pop、递归 lambda 漏结尾分号 | 39、46、17、22、530 | `push` 后紧跟 `pop`；lambda 收尾写 `};` |
| 去重条件写错（`j > 0` 而不是 `j > start`） | 39、46、15 | 同层去重必须 `j > start`；有重复元素时先排序 |
| 用 `operator[]` 判存在，默认值 0 和合法值 0 撞车 | 36、219、290 | 用 `find` 或 `count`；哨兵不要选 0 |
| 把指针变量置空当成断链 | 61 | 要断环得把某个节点的 `next` 置 `nullptr` |
| 有符号右移补符号位，脏位污染答案 | 190、191 | 全用 `uint32_t`，或入口先 `& 0xFFFFFFFFu` |
| 循环里边走边取 `size()`、收尾漏最后一段 | 637、20、71、228 | 进循环前存 `size`；收尾逻辑与循环内保持同一套 |

## 五、和灵神路线对照：我的位置

灵神「如何科学刷题」给的新手村顺序是：编程入门 → 滑动窗口 → 二分 → 常用数据结构 → 链表 / 树 / 回溯 → 网格图 → 回溯 → 动态规划前六章。对照我的实际进度：

| 阶段 | 状态 | 说明 |
|---|---|---|
| 编程入门 | 已过 | 语法、STL 容器都够用了 |
| 滑动窗口 | **空白** | 只读过「入-更新-出」笔记，一道没落地 |
| 二分 | 达标 | 33/34/35/69 四题，边界问题已经踩透 |
| 常用数据结构 | 半程 | 前缀和、栈、哈希枚举有了；堆、单调栈、差分空白 |
| 链表 / 树 / 回溯 | 达标 | 5 + 9 + 4 题，递归和 BFS 骨架稳定 |
| 网格图 DFS | **空白** | 岛屿类一题没做，而这是回溯和 DP 之间的桥 |
| 动态规划 | 入门 | 网格、双序列、子矩形各一题；背包、划分、状态机、子序列全空白 |
| 字符串 | 入门 | 只有中心扩展和 Manacher 的认识，KMP 空白 |
| 位运算 / 数学 | 达标 | 基础技巧够用 |

**下一步建议（按性价比排序）**：

1. **先补 `221.最大正方形` 的实现**——`已做题目/07-动态规划/7.5-子矩形-DP/221.最大正方形.cpp` 目前只有函数签名，卡片里我如实记了「空壳」。空壳留着会让人误以为这题过了。
2. **滑动窗口 4 题**：1456 定长（把「入-更新-出」真正落地）、3 不定长求最长、209 不定长求最短、713 求子数组个数。四题覆盖三类，比刷十题同类更有用。
3. **网格图 DFS 3 题**：200、695、130。做完再回来看 63/64，会发现网格 DP 就是「网格 DFS 加记忆化」。 
4. **DP 补两块**：子序列（300）和 01 背包（416）。DP 的坎不在递推，在状态定义，背包是状态定义最好的训练场。
5. **单调栈 / 堆各 1 题**：739 和 215。这两个结构我的笔记里完全是空缺。

## 六、分类笔记索引

**按阶段学套路**（飞书 `Coding` 知识库 → LeetCode 刷题方法论总览 → 灵神路线 · 模板与套路（按阶段））：

- [总览与刷题节奏](https://xcn0sjvjt48t.feishu.cn/wiki/Q3eYwRP2liFJkkkAlm7ct3Z5nAg)
- [01 滑动窗口与双指针](https://xcn0sjvjt48t.feishu.cn/wiki/XkPVwK5NAii6kXkwP5DcgUZpnKh)
- [02 二分算法](https://xcn0sjvjt48t.feishu.cn/wiki/SCDdw6lSIiKpnskOJIicElx4nte)
- [03 常用数据结构](https://xcn0sjvjt48t.feishu.cn/wiki/TFiwwU1goiViudkJi54cvmF8nnX)
- [04 链表与二叉树](https://xcn0sjvjt48t.feishu.cn/wiki/M08kwKNXNigrqQkaecNcX0o5nQQ)
- [05 网格图](https://xcn0sjvjt48t.feishu.cn/wiki/WEZow8rcwi8lu8kOi5gcDJk3nEb)
- [06 回溯](https://xcn0sjvjt48t.feishu.cn/wiki/TOvgwZBm7iIiwhk93nucW72onqg)
- [07 动态规划（前六章）](https://xcn0sjvjt48t.feishu.cn/wiki/CqzSwMK8RijqiikNrRdcziAnnne)

本地同内容：`经验/灵神路线/00-总览.md` 至 `07-动态规划.md`。

**按题目查笔记**（飞书 → 按题目分类 · 已做题目（53 题））：

- [01 数组（12 题）](https://xcn0sjvjt48t.feishu.cn/wiki/UEVmwiDtwicd6kkheaacjor6nue)
- [02 链表（5 题）](https://xcn0sjvjt48t.feishu.cn/wiki/UfZBwMSZ4i86Rvk3Y82c5POznue)
- [03 树（9 题）](https://xcn0sjvjt48t.feishu.cn/wiki/XIy2wubb6iFDdFkR9qnc1FFknbd)
- [04 哈希表（9 题）](https://xcn0sjvjt48t.feishu.cn/wiki/LjZ6wOK5LiYkw5khhmFcYfXInMb)
- [05 字符串（2 题）](https://xcn0sjvjt48t.feishu.cn/wiki/LUSGwsSa7iF5Cskd7Htccf3Hnqg)
- [06 栈与队列（2 题）](https://xcn0sjvjt48t.feishu.cn/wiki/EzCewW8ShiiGWDkNoh0c27Z4nkf)
- [07 动态规划（5 题）](https://xcn0sjvjt48t.feishu.cn/wiki/UNMxwHfDDieiKTkCYrPcOnWvnvd)
- [08 回溯（4 题）](https://xcn0sjvjt48t.feishu.cn/wiki/RtmEww05YiRpDskgOTTcUCe6nMe)
- [09 位运算（3 题）](https://xcn0sjvjt48t.feishu.cn/wiki/BH0Ow563xipF2wk2UZ0cA1qsnue)
- [10 数学（2 题）](https://xcn0sjvjt48t.feishu.cn/wiki/WktkwMguLixtJakVK3AcaWNLnKb)

本地同内容：`经验/leetcode/01-数组.md` 至 `10-数学.md`。

## 七、复盘机制

- **当天**：只写一行坑点，不抄题解。抄题解得到的「懂了」通常是假的。
- **3 天后**：看题号，手写通用模板（二分、BFS、回溯骨架），不看卡片。
- **2 周后**：不做分类提示，直接裸做；做得出来才叫会。
- **持续维护**：新题优先并进已有的「易错点汇总」表，而不是无限加卡片。目标是把那张表越改越短，而不是笔记越写越长。

## 参考

- [如何科学刷题（灵茶山艾府）](https://leetcode.cn/discuss/post/3141566/ru-he-ke-xue-shua-ti-by-endlesscheng-q3yd/)
- [二分算法题单](https://leetcode.cn/discuss/post/3579164/ti-dan-er-fen-suan-fa-er-fen-da-an-zui-x-3rqn/)
- [滑动窗口与双指针题单](https://leetcode.cn/discuss/post/3578981/ti-dan-hua-dong-chuang-kou-ding-chang-bu-rzz7/)
- [链表、树与回溯题单](https://leetcode.cn/discuss/post/3142882/fen-xiang-gun-ti-dan-lian-biao-er-cha-sh-6srp/)
- [字符串题单](https://leetcode.cn/discuss/post/3144832/fen-xiang-gun-ti-dan-zi-fu-chuan-kmpzhan-ugt4/)
- [位运算题单](https://leetcode.cn/discuss/post/3580371/fen-xiang-gun-ti-dan-wei-yun-suan-ji-chu-nth4/)
- [动态规划题单](https://leetcode.cn/discuss/post/3581838/fen-xiang-gun-ti-dan-dong-tai-gui-hua-ru-007o/)
- [常用数据结构题单](https://leetcode.cn/discuss/post/3583665/fen-xiang-gun-ti-dan-chang-yong-shu-ju-j-bvmv/)
- [数学算法题单](https://leetcode.cn/discuss/post/3584388/fen-xiang-gun-ti-dan-shu-xue-suan-fa-shu-gcai/)
