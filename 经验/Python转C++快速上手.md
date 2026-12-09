# Python → C++ 快速上手（刷题向）

> 给写惯了 Python、要改用 C++ 刷 LeetCode 的人。重点不是 C++ 语法全集，而是「Python 里一行搞定的事，C++ 怎么写」，以及两门语言语义不一样会咬人的地方。
>
> 约定：C++23（LeetCode 的 GCC 支持；本机是 GCC 16）。示例默认已经 `#include <bits/stdc++.h>` 且 `using namespace std;`，LeetCode 会自动带这两句，本地用 `.vscode/lc_prelude.h`。

## 0. 先建立三个直觉

| 维度 | Python | C++ |
|---|---|---|
| 类型 | 运行时决定，变量只是名字 | 编译期固定，变量是「一块有类型的内存」 |
| 内存 | 全是引用，赋值不复制数据 | 默认是**值语义**，赋值会复制；引用要显式写 `&` |
| 数字 | `int` 无限精度 | `int` 32 位、`long long` 64 位，会溢出 |
| 容器 | list/dict/set 内置 | `vector` / `unordered_map` / `unordered_set`，要写类型 |
| 运行 | 解释执行，有 REPL | 先编译再运行；LeetCode 帮你编译 |
| 字符串 | str，不可变，能切片 | `std::string` 可变，**不能切片**，用 `substr` |
| 报错时机 | 跑到才报 | 类型错误编译期就报，越界运行期不报（不检查） |

一句话：**Python 里「对象」到处飞，C++ 里「值」到处飞，想要共享就显式用引用或指针。**

## 1. 变量、常量与类型

```python
x = 1
name = "abc"
flag = True
nums = [1, 2, 3]
INF = float("inf")
```

```cpp
int x = 1;
string name = "abc";
bool flag = true;          // 小写 true/false
vector<int> nums{1, 2, 3};
const int INF = 1e9;       // C++ 没有 inf 整数，用足够大的数
auto y = 2LL;              // 自动推导；2LL 表示 long long
```

- `const` 是 Python 没有的「只读」标注，编译期检查。
- `auto` 只是省写类型，类型仍然是静态的，不改变语义。
- 常用整型：`int`（约 ±2.1e9）、`long long`（约 ±9.2e18）。累加、乘积、坐标平方一律先想溢出。

## 2. 运算：和 Python 不一样的地方

```python
print(7 // 2)      # 3
print(-7 // 2)     # -4  （向下取整）
print(-7 % 2)      # 1   （结果与除数同号）
print(1 / 2)       # 0.5
print(2 ** 10)     # 1024
```

```cpp
cout << 7 / 2;        // 3
cout << -7 / 2;       // -3  （向零截断！不是 -4）
cout << -7 % 2;       // -1  （结果与被除数同号）
cout << 1 / 2;        // 0   （整数除法，不是 0.5）
cout << (1.0 / 2);    // 0.5
long long p = 1; for (int i = 0; i < 10; i++) p *= 2;  // 2^10，没有 ** 运算符
```

**三个必背差异**：

1. 负数整除：Python 向下取整，C++ 向零截断。要 Python 语义就用 `floor_div = (int)floor((double)a / b)`，或者自己写 `(a - ((a % b) + b) % b) / b`。
2. 负数取模：要非负余数写 `((a % b) + b) % b`。
3. `1 / 2` 是 0。要么写 `1.0 / 2`，要么用 `double`。

## 3. 分支与循环

```python
if x > 0:
    ...
elif x == 0:
    ...
else:
    ...

for i in range(n): ...
for i in range(start, end, step): ...
for x in nums: ...
for i, x in enumerate(nums): ...

while left < right: ...

ans = a if cond else b
```

```cpp
if (x > 0) {
    /* ... */
} else if (x == 0) {
    /* ... */
} else {
    /* ... */
}

for (int i = 0; i < n; i++) { }             // range(n)
for (int i = start; i < stop; i += step) { } // 自己控制步长；方向决定用 < 还是 >
for (int x : nums) { }                      // 只读遍历（会复制，见下）
for (int& x : nums) { x *= 2; }             // 要改原容器必须加 &
for (const auto& x : nums) { }              // 只读但不想复制，刷题里最常用
for (int i = 0; i < (int)nums.size(); i++) { int x = nums[i]; } // enumerate

while (lo < hi) { }

int ans = cond ? a : b;;
```

- `break` / `continue` 用法一致；C++ 没有 `for ... else`。
- 全局/命名空间作用域别把变量取名 `end`、`left`、`right`：`using namespace std` 下会和 `std::end`、`std::left` 撞名（本次校验时踩过）。函数内的局部变量不受影响。
- `size()` 返回无符号 `size_t`，和 `int` 比较会有警告，甚至写出 `s.size() - 1` 在空串时下溢成巨大正数。习惯性写 `(int)s.size()`。

## 4. 函数

```python
def add(a, b=2):
    return a + b

def modify(nums):        # 传的是引用，改了就改了
    nums.append(0)

def two_sum(a, b):
    return a + b, a - b
```

```cpp
int add(int a, int b = 2) {   // 默认参数写在声明里
    return a + b;
}

void modify(vector<int>& nums) {   // & 才是引用；不加 & 就是复制
    nums.push_back(0);
}

pair<int,int> two_sum(int a, int b) {  // 多返回值用 pair/tuple/struct
    return {a + b, a - b};
}

// 调用
auto [su, df] = two_sum(5, 3);   // 结构化绑定，C++17
```

**参数传递三选一**：

| 写法 | 语义 | 什么时候用 |
|---|---|---|
| `void f(vector<int> a)` | 复制一份 | 要在函数里大改又不想影响外面 |
| `void f(vector<int>& a)` | 引用，能改外面 | 回溯的 path、并查集的 parent |
| `void f(const vector<int>& a)` | 只读引用，不复制 | 只读大对象，默认选这个 |

**lambda**（Python 的 `lambda` 加强版，可以多行、带捕获）：

```python
key = lambda x: -x
nums.sort(key=key, reverse=True)
```

```cpp
auto key = [](int x) { return -x; };
sort(nums.begin(), nums.end(), [](int a, int b) { return a > b; });

int base = 10;
auto add_base = [&](int x) { return x + base; };  // [&] 按引用捕获，[=] 按值捕获
```

**递归 lambda**（LeetCode 常用，C++23 的 deducing this）：

```cpp
auto dfs = [&](this auto&& dfs, int u, int parent) -> void {
    for (int v : g[u]) {
        if (v == parent) continue;
        dfs(v, u);
    }
};
dfs(0, -1);
```

老编译器或不想用 C++23 时：

```cpp
function<void(int,int)> dfs = [&](int u, int parent) {
    for (int v : g[u]) {
        if (v == parent) continue;
        dfs(v, u);
    }
};
```

C++ 还有 Python 没有的**函数重载**（同名不同参数）和**模板**，刷题里不用刻意写，容器 `vector<int>` 本身就是模板。

## 5. 字符串

```python
s = "abc"
s2 = s + "d"
sub = s[1:3]
idx = s.find("bc")
n = len(s)
c = s[0]
num = int("123")
text = str(123)
s = "x" + s          # 前插
```

```cpp
string s = "abc";
string s2 = s + "d";        // 可以 +，但 += 更省
string sub = s.substr(1, 2); // 从下标 1 取 2 个；没有切片语法
size_t idx = s.find("bc");   // 找不到返回 string::npos
if (idx != string::npos) { }
int n = (int)s.size();
char c = s[0];
int num = stoi("123");       // stoll 转 long long
string text = to_string(123);
s = "x" + s;                 // 每次前插都是 O(n)，循环里别这么干
s.insert(s.begin(), 'x');    // 同上，O(n)
```

- 遍历时**不要**边遍历边改长度。
- `char` 是单字节字符，本质是小整数：`char('0' + d)` 把数字变字符，`c - '0'` 变回数字。
- 构造重复字符：`string(5, 'a')` 得到 `"aaaaa"`。
- 没有 `strip()`，要自己写或用 `find_first_not_of`。

## 6. 顺序容器：list → vector

```python
nums = []
nums.append(3)
nums.pop()
nums[0] = 1
len(nums)
nums.sort()
nums.reverse()
mat = [[0] * n for _ in range(m)]
```

```cpp
vector<int> nums;              // 空
nums.push_back(3);             // append
nums.pop_back();               // pop（没有返回值）
nums[0] = 1;                   // 不检查越界
nums.at(0) = 1;                // 检查越界，抛异常（刷题少用）
int n = (int)nums.size();
sort(nums.begin(), nums.end());
reverse(nums.begin(), nums.end());
vector<vector<int>> mat(m, vector<int>(n, 0));   // m 行 n 列全 0

vector<int> a(5, 0);           // 长度 5，全 0
vector<int> b{1, 2, 3};        // 三个元素
a.resize(10);                  // 扩到 10，新增补 0
a.assign(4, 7);                // 变成 4 个 7
```

**易错**：`vector<int> a(n)` 是 n 个 0，不是「容量为 n 的空表」；`vector<int> a{5}` 是「一个元素 5」。空容器 `nums[0]` 是未定义行为，Python 会抛 IndexError，C++ 不会。

定长小数组（计数、方向数组）用 `array` 或裸数组，比 vector 快：

```cpp
array<int, 26> cnt{};          // 全 0
int dir[4][2] = {{0,1},{1,0},{0,-1},{-1,0}};
```

## 7. 字典与集合：dict/set → unordered_map/unordered_set

```python
cnt = {}
cnt[x] = cnt.get(x, 0) + 1
cnt[x] += 1                  # defaultdict / Counter 的写法
if k in cnt: ...
for k, v in cnt.items(): ...
del cnt[k]
seen = set()
seen.add(x)
if x in seen: ...
```

```cpp
unordered_map<int,int> cnt;
cnt[x] = cnt.count(x) ? cnt[x] + 1 : 1;   // 显式判存在
cnt[x]++;                                  // 不存在会自动插入 0 再 +1
if (cnt.find(k) != cnt.end()) { }          // 判存在，别用 cnt[k]（会插入）
for (auto& [k, v] : cnt) { }               // 结构化绑定
cnt.erase(k);

unordered_set<int> seen;
seen.insert(x);
if (seen.count(x)) { }                     // 或 seen.find(x) != seen.end()
```

要点：

- `unordered_map` 是哈希表，平均 O(1)，**遍历顺序不定**；`map` 是红黑树，O(log n)，按 key 有序。需要按 key 顺序遍历就用 `map`。
- `cnt[k]` 会**插入**默认值 0，所以「只查询」要用 `find` / `count`。这一点和你笔记里 36/219/290 的坑是同一个。
- key 必须是可哈希的；`vector<int>` 不能直接当 key，要么排序后拼成字符串，要么自定义哈希（49 题就是这么处理的）。
- `set` 有序、`unordered_set` 无序；`set` 取最小是 `*st.begin()`。

## 8. 栈、队列、堆

```python
stack = []
stack.append(x); stack.pop(); stack[-1]
from collections import deque
q = deque(); q.append(x); q.popleft()
import heapq
h = []; heapq.heappush(h, x); heapq.heappop(h); h[0]
```

```cpp
stack<int> st;
st.push(x); st.pop(); st.top();   // top 前先判空

queue<int> q;
q.push(x); q.pop(); q.front();

deque<int> dq;                    // 两头都能进出
dq.push_back(x); dq.push_front(x);
dq.pop_back(); dq.pop_front();

priority_queue<int> maxHeap;                                   // 默认大顶堆
priority_queue<int, vector<int>, greater<int>> minHeap;        // 小顶堆
maxHeap.push(x); maxHeap.top(); maxHeap.pop();
```

- `stack` / `queue` 的 `pop()` **不返回值**，要先用 `top()` / `front()`。
- 堆里放 `pair<int,int>` 默认按字典序比较，和 Python `heapq` 放元组的行为一致。
- 需要「按自定义规则」的堆就写结构体 + 重载 `operator<`，刷题里偶尔用。

## 9. pair / tuple / struct

```python
p = (1, 2)
a, b = p
points = [(1, 2), (3, 4)]
```

```cpp
pair<int,int> p = {1, 2};
int a = p.first, b = p.second;
auto [a2, b2] = p;                    // 结构化绑定
vector<pair<int,int>> points{{1,2}, {3,4}};
sort(points.begin(), points.end());   // 先比 first 再比 second

tuple<int,int,int> t{1, 2, 3};
int x = get<0>(t);

struct Point { int x, y; };
vector<Point> ps{{1,2}, {3,4}};
```

`pair` 自带字典序比较，排序、堆、`map` 的 key 都能直接用。自定义结构体要排序就得自己写 `operator<` 或传比较函数。

## 10. 指针与引用（Python 没有，但必须会）

### 10.1 概念对照

Python 里「变量都是贴在对象上的标签」；C++ 里变量本身就是对象。想让两个名字指向同一块数据，得显式用**引用** `&` 或**指针** `*`。

```cpp
int x = 1;
int& r = x;      // 引用：r 是 x 的别名，必须初始化，不能改指向
r = 5;           // x 也变成 5

int* p = &x;     // 指针：p 存的是 x 的地址
*p = 7;          // 解引用，x 变成 7
p = nullptr;     // 指针可以不指向任何东西（≈ Python 的 None）
```

| 概念 | 写法 | Python 里的近似 |
|---|---|---|
| 取地址 | `&x` | `id(x)`（但只能看不能改） |
| 指针 | `int* p` | 无法直接对应 |
| 解引用 | `*p` | 无 |
| 引用 | `int& r` | 给同一个对象起别名 |
| 空 | `nullptr` | `None` |
| 成员访问 | `p->val` | `obj.val` |

### 10.2 引用：函数里改调用方的数据

```python
def swap(a, b):
    return b, a          # Python 里靠返回值

def fill(nums):
    nums[0] = 9          # list 是可变对象，直接改生效
```

```cpp
void swap2(int& a, int& b) { int t = a; a = b; b = t; }   // 直接改调用方
// 也可以直接用 std::swap(a, b)

void fill(vector<int>& nums) { nums[0] = 9; }
void show(const vector<int>& nums) { /* 只读，不复制 */ }
```

### 10.3 指针：链表题的核心

```python
class ListNode:
    def __init__(self, val=0, nxt=None):
        self.val = val
        self.next = nxt

def build():
    dummy = ListNode(0)
    cur = dummy
    cur.next = ListNode(1)
    cur = cur.next
    return dummy.next
```

```cpp
// LeetCode 会提供这个结构体；本地由 .vscode/lc_prelude.h 提供
struct ListNode {
    int val;
    ListNode* next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode* n) : val(x), next(n) {}
};
```

```cpp
ListNode* build() {
    ListNode dummy(0);        // 栈上对象，别 new，自动回收
    ListNode* cur = &dummy;   // 取地址得到指针
    cur->next = new ListNode(1);
    cur = cur->next;
    return dummy.next;        // dummy 在栈上，返回它的 next 是安全的
}
```

**指针三件套**：

- `p->val` 等价于 `(*p).val`，`->` 只是语法糖。
- `p = nullptr` 只是让**这个指针**不指向任何东西，原节点还在，别的指针还能访问到它。
- 要「断开」链表，必须改**节点的 next**：`p->next = nullptr;`（61 题踩过的就是这个）。
- 访问 `p->val` 前要保证 `p != nullptr`，否则是未定义行为，Python 会抛 `AttributeError`，C++ 直接崩或读到垃圾。

### 10.4 new / delete，以及 LeetCode 里要不要管

Python 有 GC，C++ 没有。`new` 出来的节点要 `delete` 才释放：

```cpp
ListNode* p = new ListNode(1);
delete p;                 // 刷题时通常不写：进程结束自动回收
```

- LeetCode：「你返回的链表节点不能 delete」，其余随便；内存泄漏不影响判题。
- 本地长期运行的程序才需要关心；刷题阶段用栈对象（`ListNode dummy(0);`）更省心。

### 10.5 什么时候用指针、什么时候用引用

- 函数参数：**引用**（`vector<int>&`），不涉及空值。
- 树、链表节点：**指针**（`TreeNode*`），因为天然可以为空。
- 「可选参数」：指针 + `nullptr`，或者 `optional<T>`。
- 不要在刷题里滥用 `int*` 指向局部变量——函数返回后它就是悬空指针。

## 11. 常用 STL 算法对照

| Python | C++ |
|---|---|
| `sorted(a)` / `a.sort()` | `sort(a.begin(), a.end())` |
| `a.sort(reverse=True)` | `sort(a.begin(), a.end(), [](int x,int y){return x>y;})` |
| `a.sort(key=lambda x: x[1])` | `sort(a.begin(), a.end(), [](auto& p, auto& q){return p.second < q.second;})` |
| `sorted` 保持稳定 | `stable_sort`（`sort` 不保证稳定） |
| `bisect_left(a, x)` | `lower_bound(a.begin(), a.end(), x) - a.begin()` |
| `bisect_right(a, x)` | `upper_bound(a.begin(), a.end(), x) - a.begin()` |
| `sum(a)` | `accumulate(a.begin(), a.end(), 0)`（注意初始值类型） |
| `max(a)` / `min(a)` | `*max_element(a.begin(), a.end())` |
| `max(a, b, c)` | `max({a, b, c})` |
| `math.gcd(a, b)` | `gcd(a, b)`（`<numeric>`） |
| `itertools.permutations` | `next_permutation` 逐个生成，或手写回溯 |
| `list(reversed(a))` | `reverse(a.begin(), a.end())`；遍历用 `rbegin/rend` |
| `a in b`（字符串） | `b.find(a) != string::npos` |
| `a.count(x)` | `count(a.begin(), a.end(), x)` |
| `abs(-1)` | `abs(-1)`；浮点用 `fabs` |

`lower_bound` 要求区间**已排序**，返回第一个「不小于 x」的位置；找不到时返回 `end()`，所以取下标前要判 `it != a.end()`。

## 12. LeetCode 骨架

```cpp
class Solution {
public:
    int solve(vector<int>& nums, int k) {
        unordered_map<int,int> cnt;
        for (int x : nums) cnt[x]++;
        return 0;
    }
};
```

本地想自己跑，就用 prelude + main 联调（不改题目文件）：

```bash
g++ -std=c++23 -include .vscode/lc_prelude.h 题目.cpp -o .build/a.exe && .build/a.exe
```

```cpp
// 临时测试文件，编译时 -include .vscode/lc_prelude.h 就已经带了 bits/stdc++.h 和 ListNode/TreeNode
int main() {
    Solution s;
    vector<int> a{1, 2, 3};
    cout << s.solve(a, 2) << endl;   // Python 的 print
    return 0;
}
```

读入（本地用，LeetCode 不用写）：

```cpp
int n; cin >> n;
vector<int> a(n);
for (int& x : a) cin >> x;

ios::sync_with_stdio(false);   // 大数据量时加速
cin.tie(nullptr);
```

## 13. Python 习惯 → C++ 坑点对照

| 你可能会写 | 结果 | 正确做法 |
|---|---|---|
| `1/2` 期待 0.5 | 得到 0 | `1.0/2` 或 `(double)a/b` |
| `-7//2` 期待 -4 | 得到 -3 | 需要向下取整就显式 `floor` |
| `a[len(a)-1]` | 空表时未定义行为 | 先判 `a.empty()` |
| `s.size() - 1`，s 为空 | 无符号下溢成巨大数 | `(int)s.size() - 1` 或先判空 |
| `if (m[k])` 判断 key 是否存在 | 顺手插入了 0 | `m.count(k)` / `m.find(k) != m.end()` |
| `for (int x : v) x = 0;` 想改容器 | 改的是副本 | `for (int& x : v)` |
| `sort` 比较函数写 `<=` | 触发未定义行为，可能崩 | 严格弱序，写 `<` 或 `>` |
| 递归 lambda 忘了末尾分号 | 编译错误 | `};` |
| `int` 累加乘积 | 溢出成负数 | `long long`，或 `1LL * a * b` |
| `pow(a, b)` 求整数幂 | 返回 double，精度不可靠 | 手写快速幂或循环 |
| `None` | 没有这个值 | `nullptr`（指针）/ `optional` |
| 字符串切片 `s[1:3]` | 编译不过 | `s.substr(1, 2)` |
| 修改字符串大小写 | 没有内置 | `toupper/tolower` 逐字符 |
| `a.append(x)` | 编译不过 | `a.push_back(x)` |
| `a.pop(0)` | 没有这个操作 | `deque` 的 `pop_front()`，vector 是 O(n) |
| 用 `==` 比较两个 vector | 可以，逐元素比较 | 但 `==` 比较指针是比地址 |

## 14. 自测清单

做完下面这些就够刷题了：

1. 写一个函数，把 `vector<int>` 原地排序并去重（`sort` + `unique` + `erase`）。
2. 用 `unordered_map` 统计数组里每个数出现次数，并按 key 从小到大输出（再换成 `map`）。
3. 用 `lower_bound` 实现 `bisect_left`，并处理「找不到」。
4. 用 `priority_queue` 写一个「维护前 k 大」的小顶堆。
5. 写一个带 `dummy` 节点的链表删除函数，并解释为什么 `p = nullptr` 不能断链。
6. 用递归 lambda 写二叉树的前序遍历，并解释为什么要写 `this auto&&`。
7. 把一段 Python 的二维网格 BFS 翻译成 C++，注意 `queue<pair<int,int>>` 和方向数组。

## 15. 附：常见类型与位宽

| 类型 | 字节 | 范围/用途 |
|---|---|---|
| `bool` | 1 | true / false |
| `char` | 1 | -128~127，本质是小整数 |
| `int` | 4 | ±2.1e9，默认选它 |
| `long long` | 8 | ±9.2e18，和溢出相关就选它 |
| `size_t` | 8 | 无符号，`size()` 的返回类型 |
| `double` | 8 | 15~17 位有效数字 |
| `float` | 4 | 别用来算答案 |
| `string` | — | 可变的字节序列 |

常量：`INT_MAX`、`INT_MIN`、`LLONG_MAX`、`LLONG_MIN`（`<climits>`，`bits/stdc++.h` 已包含）。做「求最小值」的 DP 时，`INT_MAX` 参与加法会溢出，习惯用 `INT_MAX / 2` 当无穷大。
