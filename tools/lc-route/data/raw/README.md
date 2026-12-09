# 灵神题单原文

这 13 个 `.md` 是从 leetcode.cn 讨论区抓下来的题单正文（灵茶山艾府），仅作 `routes.json` 的生成来源，便于复现解析、不用每次重新联网。

| 文件 | 题单 |
|---|---|
| `sliding-window.md` | 滑动窗口与双指针 |
| `binary-search.md` | 二分算法 |
| `monotonic-stack.md` | 单调栈 |
| `grid.md` | 网格图 |
| `bit.md` | 位运算 |
| `linked-list-tree.md` | 链表、二叉树与回溯 |
| `graph.md` | 图论算法 |
| `dp.md` | 动态规划 |
| `data-structure.md` | 常用数据结构 |
| `math.md` | 数学算法 |
| `greedy.md` | 贪心与思维 |
| `string.md` | 字符串 |
| `how-to-practice.md` | 如何科学刷题（新手村顺序的依据） |

重新抓取（需要带 UA，直接 curl 会拿到前端空壳）：

```bash
curl -sL -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36" \
  -H "Accept-Language: zh-CN,zh;q=0.9" \
  "https://leetcode.cn/discuss/post/3579164/ti-dan-er-fen-suan-fa-er-fen-da-an-zui-x-3rqn/" -o page.html
```

正文在 `<script id="__NEXT_DATA__">` 里：`props.pageProps.dehydratedState.queries` 中 `queryKey[0] === 'discussPostDetail'` 的那条，取 `state.data.qaQuestion.content`（本身就是 Markdown）。抓完记得去掉 CR，否则行尾会带 `\r` 导致解析失败。
