# C++ 转 Python 快速上手

> 给写惯了 C++、现在要快速能写 Python 的人。重点不是 Python 语法全集，而是「C++ 里这么写的事，Python 怎么写」，以及两种语言语义不同会咬人的地方。
>
> 环境：Python 3.12+（`match` 需要 3.10+，`list[int]` 注解 3.9+）。反向对照见 [Python → C++ 快速上手](https://xcn0sjvjt48t.feishu.cn/wiki/WiyHwhojMikaalkAz3RcMRCDnhg)。

## 0. 先换一个心智模型

C++ 关心「对象在哪块内存、谁负责释放、类型精确到几个字节」；Python 关心「这个名字此刻绑定到哪个对象」。

| C++ | Python | 说明 |
|---|---|---|
| 变量是装值的盒子 | 变量是贴在对象上的标签 | `a = b` 不会复制对象 |
| 编译期定类型 | 运行期才有类型 | 有类型注解，但不强制 |
| 手动/RAII 管理内存 | 引用计数 + 循环回收 | 没有 `new` / `delete` / 析构时机保证 |
| `#include` 头文件 | `import` 模块 | 没有声明与定义的分离 |
| 编译成可执行文件 | 解释执行 `.py` | 没有编译期检查 |
| `int` 32/64 位会溢出 | `int` 任意精度 | 不用再担心溢出，但浮点仍是 double |
| 指针/引用 | 没有，全是对象引用 | `is` 可比作比较指针地址 |

一句话：**C++ 里你控制一切；Python 里你描述意图，其余交给解释器和 GC。**

## 1. 变量、类型与常量

```cpp
int x = 1;
long long big = 1LL << 40;
double pi = 3.14;
const int MOD = 1e9 + 7;
std::string name = "abc";
auto v = std::vector<int>{1, 2, 3};
```

```python
x = 1
big = 1 << 40            # 任意精度，不会溢出
pi = 3.14
MOD = 1_000_000_007      # 全大写是「常量」的唯一约定，语言不强制
name = "abc"
v = [1, 2, 3]
```

- 没有 `const`、`static`、`auto`、`typedef`。要大写命名表达「不要改」。
- 类型注解可选，只给人和工具看，运行时不检查：

```python
def f(nums: list[int], k: int) -> int:
    return k
```

- 查看类型用 `type(x)` 或 `isinstance(x, int)`。
- `None` 相当于 `nullptr`；`True` / `False` 首字母大写。

## 2. 运算符与数字

```cpp
int a = 7 / 2;        // 3
int b = -7 / 2;       // -3（向零截断）
int c = 2 << 10;      // 2048
i++;                  // 自增
if (x > 0 && y < 1) {}
```

```python
a = 7 // 2            # 3，整数除法（向下取整）
b = -7 // 2           # -4（向负无穷取整，和 C++ 不同）
c = 7 / 2             # 3.5，/ 永远是真除法
d = 2 ** 10           # 1024，没有 << 的等价写法也行
i += 1                # 没有 ++ / --
if x > 0 and y < 1:   # && -> and，|| -> or，! -> not
    pass
```

必记差异：

| 运算 | C++ | Python |
|---|---|---|
| `7 / 2` | `3`（整数除法） | `3.5` |
| `7 // 2` | 无此运算符 | `3` |
| `-7 / 2` | `-3`（向零） | `-4`（向下取整） |
| `-7 % 2` | `-1`（与被除数同号） | `1`（与除数同号） |
| `1 << 40` | 溢出未定义 | 正确的大整数 |
| `2 ** 10` | 无此运算符 | `1024` |
| 自增 | `i++` | `i += 1` |

另外：Python 支持链式比较 `0 <= x < n`，C++ 里那是一个恒为真的布尔值。

## 3. 语句与流程控制

```cpp
if (x > 0) {
    /* ... */
} else if (x == 0) {
    /* ... */
} else {
    /* ... */
}

for (int i = 0; i < n; i++) { }
for (int x : v) { }
while (l < r) { }
switch (x) { case 1: /* ... */; break; }
```

```python
if x > 0:
    ...
elif x == 0:
    ...
else:
    ...

for i in range(n):            # range 左闭右开
    ...
for x in v:                    # 直接迭代元素
    ...
for i, x in enumerate(v):      # 同时要下标
    ...
for a, b in zip(xs, ys):       # 并行迭代，长度取最短
    ...
while l < r:
    ...
match x:                       # 3.10+，相当于 switch，但没有贯穿
    case 1:
        ...
    case _:
        ...
```

要点：

- **代码块靠缩进**（4 空格），行尾冒号；空块写 `pass`。
- 没有 `do-while`、没有 `goto`、没有 `switch` 贯穿。
- 循环也可以有 `else`（循环没被 `break` 跳出时执行），初学时可以先不用。
- 三元表达式：`a if cond else b`。

## 4. 函数

```cpp
int add(int a, int b = 2) { return a + b; }
std::pair<int,int> two(int a, int b) { return {a + b, a - b}; }
void modify(std::vector<int>& v) { v.push_back(0); }   // 引用
int f(const std::string& s);                            // 只读引用
```

```python
def add(a, b=2):
    return a + b

def two(a, b):
    return a + b, a - b        # 返回元组，调用方可以解包

def modify(v):                  # 传的是对象引用，原地改会生效
    v.append(0)

def f(s: str) -> int: ...       # 参数没有 const/引用之分
```

| C++ | Python |
|---|---|
| 没有返回值 `void` | 不写 `return`，返回 `None` |
| `std::pair` / `std::tuple` | 元组，多返回值就是元组 |
| 按值传参 = 复制 | 传的永远是对象引用；`int`/`str`/`tuple` 不可变，看起来像按值 |
| `std::vector<int>&` | 直接传，改了就改了 |
| `const std::vector<int>&` | 没有对应约束；约定俗成别改 |

**默认参数陷阱**（和 C++ 完全不一样）：默认值只在函数定义时求值一次。

```python
def add_item(x, bucket=[]):    # 错：所有调用共用同一个 list
    bucket.append(x)
    return bucket

def add_item(x, bucket=None):  # 对
    if bucket is None:
        bucket = []
    bucket.append(x)
    return bucket
```

**变参**：

```python
def log(fmt, *args, **kwargs):   # args 是元组，kwargs 是字典
    print(fmt, args, kwargs)

log("x=%d", 1, 2, level="info")
```

**lambda** 只有一个表达式，不能有多行语句：

```python
key = lambda p: (p[1], -p[0])
```

C++ 的 lambda 能捕获、能写多行；Python 的闭包靠函数嵌套 + `nonlocal`：

```python
def counter():
    n = 0
    def inc():
        nonlocal n
        n += 1
        return n
    return inc
```

**装饰器**相当于「包一层函数」，C++ 里可以用高阶函数模拟，Python 有语法糖：

```python
import functools

def timed(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        return fn(*args, **kwargs)
    return wrapper

@timed
def work(): ...
```

**递归深度**：默认约 1000 层。刷题深度递归要放开：

```python
import sys
sys.setrecursionlimit(1_000_000)
```

## 5. 字符串

C++ 的 `std::string` 可变、`char` 是独立类型；Python 的 `str` **不可变**，单字符就是长度 1 的 `str`。

```cpp
std::string s = "abc";
s += "d";
std::string sub = s.substr(1, 2);
if (s.find("bc") != std::string::npos) {}
char c = s[0];
printf("%d %.2f\n", 3, 1.5);
```

```python
s = "abc"
s2 = s + "d"              # 拼接产生新串，原串不变
sub = s[1:3]              # 切片：[1,3)，得到 "bc"
if "bc" in s: ...         # 子串判断，找不到返回 -1 的只有 s.find
c = s[0]                  # 得到的是长度 1 的 str，不是 char
print(f"{3} {1.5:.2f}")   # f-string，格式化逻辑在花括号里
```

常用操作：

| 目的 | C++ | Python |
|---|---|---|
| 长度 | `s.size()` | `len(s)` |
| 子串 | `s.substr(i, n)` | `s[i:i+n]` |
| 查找 | `s.find(x)` == npos | `x in s` / `s.find(x)` 返回 -1 |
| 分割 | 手写 stringstream | `s.split(",")` |
| 拼接 | 循环 `+=` | `",".join(parts)`（比循环 + 快） |
| 去空白 | 手写 | `s.strip()` / `lstrip()` / `rstrip()` |
| 替换 | `std::replace` | `s.replace("a", "b")` |
| 大小写 | `toupper` | `s.upper()` / `s.lower()` |
| 字符与码 | `(char)('0'+d)` | `ord(c)` / `chr(n)` |
| 转数字 | `stoi(s)` | `int(s)` / `float(s)` |
| 转字符串 | `std::to_string(x)` | `str(x)` / `f"{x}"` |

**切片**是 Python 独有的便利，`s[a:b:c]` 表示「从 a 到 b（不含），步长 c」，支持负数：

```python
s = "hello"
s[::-1]      # "olleh"，反转
s[-1]        # "o"，最后一个
s[1:]        # "ello"
```

`str` 不可变，所以 `s[0] = "H"` 是错的；要改就 `list(s)` 改完再 `"".join(...)`。

## 6. 容器

### 6.1 list ↔ vector

```cpp
std::vector<int> v = {1, 2, 3};
v.push_back(4);
v.pop_back();
v.size();
int x = v[0];
std::vector<std::vector<int>> mat(m, std::vector<int>(n, 0));
```

```python
v = [1, 2, 3]
v.append(4)
v.pop()                    # 返回被删的元素
len(v)
x = v[0]                   # 支持负下标：v[-1]
mat = [[0] * n for _ in range(m)]   # 二维
```

**二维初始化陷阱**：`[[0] * n] * m` 是 m 个引用同一个内层列表，改一处全变。必须用推导式。

| 目的 | C++ | Python |
|---|---|---|
| 尾部增删 | `push_back` / `pop_back` | `append` / `pop()` |
| 指定位置插入 | `insert(it, x)` | `insert(i, x)` |
| 删除元素 | `erase(it)` | `remove(x)` / `del v[i]` / `pop(i)` |
| 查找元素 | `std::find` | `v.index(x)`（找不到抛异常）/ `x in v` |
| 计数 | `std::count` | `v.count(x)` |
| 排序 | `sort(v.begin(), v.end())` | `v.sort()` / `sorted(v)` |
| 按键排序 | 传比较函数 | `sort(key=...)`，key 返回值小者在前 |
| 反转 | `reverse` | `v.reverse()` / `v[::-1]` |
| 求和/最值 | `accumulate` | `sum(v)` / `max(v)` / `min(v)` |

**推导式**取代了大量手写循环（C++ 里对应 `std::transform` 或 range 算法）：

```python
squares = [x * x for x in range(10) if x % 2 == 0]
index = {ch: i for i, ch in enumerate("abc")}
uniq = {x % 3 for x in range(10)}
```

### 6.2 tuple ↔ pair

```python
p = (1, 2)
a, b = p                     # 解包
points = [(1, 2), (3, 4)]
points.sort()                # 元组按字典序比较，和 std::pair 一样
```

元组不可变、可哈希，所以能当 `dict` 的键；`std::pair` 也可以作 `map` 的键，语义一致。

### 6.3 dict ↔ unordered_map / map

```cpp
std::unordered_map<std::string, int> cnt;
cnt["a"]++;                        // 不存在则插入 0
if (cnt.find("a") != cnt.end()) {}
for (auto& [k, v] : cnt) {}
```

```python
cnt = {}
cnt["a"] = cnt.get("a", 0) + 1     # 不存在时 get 返回 0
cnt["a"] += 1                      # KeyError：不存在不能直接 +=
if "a" in cnt: ...                 # in 判断的是键
for k, v in cnt.items(): ...
```

- `d[k]` 取不存在的键会**抛 KeyError**（不是像 C++ 那样插入默认值）；要默认值用 `d.get(k, default)` 或 `collections.defaultdict`。
- Python 3.7+ 的 `dict` 保持插入顺序；要按 key 排序遍历写 `for k in sorted(d)`。
- 计数用 `collections.Counter`，等价于 `unordered_map` + 一堆便利方法：

```python
from collections import Counter, defaultdict

c = Counter("abracadabra")
c.most_common(2)                   # [('a', 5), ('b', 2)]

g = defaultdict(list)              # 缺键自动建空 list，像 C++ 的 operator[]
g["x"].append(1)
```

### 6.4 set ↔ unordered_set

```python
seen = set()
seen.add(x)
seen.discard(x)                    # 不存在也不报错
if x in seen: ...
a & b; a | b; a - b; a ^ b         # 交并差对称差，C++ 要自己写
```

### 6.5 栈、队列、堆

| 需求 | C++ | Python |
|---|---|---|
| 栈 | `std::stack` | 直接用 `list`：`append` / `pop` / `[-1]` |
| 队列 | `std::queue` | `collections.deque`：`append` / `popleft` |
| 双端队列 | `std::deque` | `collections.deque`，两端 `appendleft/popleft` |
| 堆 | `priority_queue` | `heapq`（**只有小顶堆**） |
| 有序数组二分 | `lower_bound` | `bisect.bisect_left` |

```python
import heapq
from collections import deque

q = deque([1, 2])
q.append(3); q.popleft()

h = []
heapq.heappush(h, 5)
heapq.heappush(h, 1)
heapq.heappop(h)          # 1，小顶堆
# 大顶堆：存相反数
heapq.heappush(h, -5)

import bisect
i = bisect.bisect_left([1, 3, 5], 3)   # 1
```

### 6.6 结构体

C++ 的 `struct` 在 Python 里有三种等价物：

```python
from dataclasses import dataclass

@dataclass
class Point:                # 最像 struct：自动生成 __init__/__repr__/__eq__
    x: int
    y: int

p = Point(1, 2)
p.x                          # 1
```

简单场景直接用元组 `(x, y)` 或命名元组 `collections.namedtuple`；要方法就写普通类。

## 7. 引用、拷贝与 None

这是 C++ 人最容易踩的地方：**Python 的赋值不复制对象**。

```python
a = [1, 2, 3]
b = a              # b 和 a 是同一个 list（相当于 C++ 的引用/指针）
b.append(4)
print(a)           # [1, 2, 3, 4]

c = a.copy()       # 浅拷贝，等价于 a[:]
d = a[:]           # 同上
```

| 场景 | C++ | Python |
|---|---|---|
| `b = a` | 复制（值语义） | 绑定同一个对象 |
| 比较内容 | `a == b` | `a == b` |
| 比较身份/地址 | `&a == &b` | `a is b` |
| 空指针 | `nullptr` | `None`（单例） |
| 浅拷贝 | 默认就是深拷贝 | `copy.copy(x)` / `x[:]` |
| 深拷贝 | 自己写 | `copy.deepcopy(x)` |

要点：

- `==` 比内容，`is` 比身份。判断空用 `x is None`，不要用 `== None`。
- 可变对象（list / dict / set / 自定义对象）作为参数传进去，函数里改了外面也变——这就是 C++ 的引用传参。
- `int` / `str` / `tuple` 不可变，函数里「改」只是重新绑定，外面不受影响；要返回。
- `del x` 只是解除名字绑定，不是 `delete`；对象没人引用时由 GC 回收。
- 没有指针，也没有 `new` / `delete` / 析构函数保证调用时机。需要「离开作用域就释放」用 `with`（上下文管理器）。

## 8. 类与对象

```cpp
struct Node {
    int val;
    Node* next;
    Node(int v) : val(v), next(nullptr) {}
};
Node* n = new Node(1);
```

```python
class Node:
    def __init__(self, val, nxt=None):
        self.val = val
        self.next = nxt

n = Node(1)          # 没有 new，直接调用类
```

| C++ | Python |
|---|---|
| 构造函数 | `__init__(self, ...)`，`self` 必须显式写 |
| `this` | `self`（名字可改但别改） |
| 成员默认 private | 全部 public；约定 `_x` 表示内部使用 |
| 析构函数 | `__del__` 不可靠，别依赖 |
| `struct` 聚合初始化 | `@dataclass` |
| 重载 `operator<` | 实现 `__lt__`，`sort()` 直接用 |
| `operator<<` | `__str__` / `__repr__` |
| 拷贝构造 | 默认共享引用，要复制用 `copy` |

常写的魔术方法：

```python
@dataclass
class Item:
    w: int
    v: int

    def __lt__(self, other):        # 对应 operator<
        return self.v > other.v     # 按价值降序

items = [Item(1, 10), Item(2, 5)]
items.sort()                        # 用 __lt__
print(items[0].v)                   # 10
```

`@property` 把方法伪装成属性（C++ 里 getter/setter 的替代）：

```python
class Circle:
    def __init__(self, r):
        self.r = r

    @property
    def area(self):
        return 3.14159 * self.r ** 2

Circle(1).area      # 不加括号
```

继承：

```python
class Animal:
    def speak(self):
        return "..."

class Dog(Animal):
    def speak(self):
        return "woof"
```

Python 支持多继承（MRO），C++ 的多继承场景在 Python 里通常用组合或 mixin。

## 9. 迭代器与生成器

C++ 的迭代器是一对指针；Python 的迭代协议是 `__iter__` + `__next__`，`for` 自动调用。

```python
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        yield a                 # 生成器：惰性产出，不占内存
        a, b = b, a + b

list(fib(5))                     # [0, 1, 1, 2, 3]
sum(x * x for x in range(10))    # 生成器表达式，等价于 sum([...]) 但省内存
```

`itertools` 提供 C++ 里要手写的组合：

| 需求 | C++ | Python |
|---|---|---|
| 前缀和 | 循环 | `itertools.accumulate` |
| 笛卡尔积 | 双层循环 | `itertools.product` |
| 组合/排列 | 手写回溯 | `itertools.combinations` / `permutations` |
| 分组 | 手写 | `itertools.groupby`（需先排序） |
| 无限计数 | 手写 | `itertools.count` |

刷题时注意：`itertools` 的排列组合是生成器，`list(...)` 才会全部算出来。

## 10. 异常处理

```cpp
try { /* ... */ } catch (const std::exception& e) { /* ... */ }
```

```python
try:
    x = int(s)
except ValueError as e:
    print("bad input", e)
except (TypeError, KeyError):
    ...
else:
    ...          # 没抛异常才执行
finally:
    ...          # 总会执行，对应 RAII 的收尾
```

- `raise ValueError("msg")` 抛异常；自定义异常继承 `Exception`。
- 风格差异：C++ 常用「先检查再操作」，Python 更常用「先做，出错再捕获」（EAFP）。
- `assert cond, "msg"` 用于调试；`python -O` 会移除 assert，别用它做业务校验。

## 11. 模块、包与运行方式

```python
import math
from collections import Counter
import numpy as np              # 第三方包

if __name__ == "__main__":      # 只在直接运行时执行，相当于 main()
    main()
```

| C++ | Python |
|---|---|
| `#include <vector>` | `import math` |
| 头文件 + 源文件分离 | 一个 `.py` 就是一个模块 |
| `namespace` | 模块名 / 包名 |
| 链接库、CMake | `pip install` + `import` |
| `g++ main.cpp -o a` | `python main.py` |
| `main()` 入口 | `if __name__ == "__main__":` |

常用标准库（刷题/脚本够用）：

`math`（`gcd`、`isqrt`、`inf`）、`collections`（`Counter`、`deque`、`defaultdict`）、`heapq`、`bisect`、`itertools`、`functools`（`lru_cache`、`cmp_to_key`）、`random`、`re`、`sys`、`os`、`pathlib`、`json`、`datetime`。

环境：`python -m venv .venv` 建虚拟环境，`pip install` 装包；不像 C++ 需要编译器和构建系统。

## 12. 用 Python 刷题时的写法

```python
from typing import List

class Solution:
    def search(self, nums: List[int], target: int) -> int:
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[mid] < target:
                lo = mid + 1
            else:
                hi = mid - 1
        return -1
```

对照 C++ 的习惯：

| 场景 | C++ | Python |
|---|---|---|
| 栈 | `stack<int>` | `st = []`，`st.append(x)` / `st.pop()` / `st[-1]` |
| 队列 | `queue<int>` | `q = deque()`，`q.append(x)` / `q.popleft()` |
| 小顶堆 | `priority_queue<..., greater<>>` | `heapq.heappush/heappop` |
| 大顶堆 | 默认 | 存 `-x` |
| 哈希计数 | `unordered_map<int,int>` | `Counter(nums)` 或 `defaultdict(int)` |
| 二分查找 | `lower_bound` | `bisect_left` |
| 无穷大 | `INT_MAX` | `float("inf")` |
| 取模 | `%` | `%`（负数结果不同，见第 2 节） |
| 数组拷贝 | `vector<int> b = a` | `b = a[:]` 或 `a.copy()` |
| 交换 | `swap(a, b)` | `a, b = b, a` |
| 最大最小值 | `max({a,b,c})` | `max(a, b, c)` / `max([...])` |
| 遍历字典 | `for (auto& [k,v] : m)` | `for k, v in m.items()` |

需要注意：

- Python 慢一个数量级，能用的内置函数（`sum`、`sorted`、`Counter`）比自己写循环快得多。
- 递归超过约 1000 层会 `RecursionError`，深度搜索前先 `sys.setrecursionlimit`。
- 没有 `int` 溢出，但浮点仍是 double；大整数运算比 C++ 慢。
- 列表切片是复制，循环里大量切片会拖慢。

## 13. C++ 习惯 → Python 结果

| 你可能会写 | 结果 | 正确做法 |
|---|---|---|
| `b = a` 想复制 vector | 两个名字指向同一个 list | `b = a[:]` / `a.copy()` |
| `[[0]*n]*m` 初始化二维 | m 行共用同一行 | `[[0]*n for _ in range(m)]` |
| `int x = 7/2` 想得 3 | 得到 3.5 | `7 // 2` |
| `for (int i=0;i<n;i++)` | 语法错误 | `for i in range(n)` |
| `i++` | 语法错误 | `i += 1` |
| `&&` / `||` / `!` | 语法错误 | `and` / `or` / `not` |
| `d[k]` 当 C++ 的 `operator[]` | 键不存在时 KeyError | `d.get(k, 0)` / `defaultdict` |
| `s[0] = 'H'` 改字符串 | 报错，str 不可变 | `lst = list(s); lst[0]='H'; "".join(lst)` |
| `v.size()` | 语法错误 | `len(v)` |
| `max(a, b)` 比大小 | 正常（但 `max(v, 0)` 是比 list 和 int，报错） | `max(max(v), 0)` |
| `return` 写在模块层 | `SyntaxError` | 包进函数 |
| 函数里改 `int` 参数指望外面变 | 外面不变 | 返回新值 |
| `if p:` 判断指针非空 | 空 list/dict/0/""/None 都是假 | 判空用 `if p is not None` |
| 深拷贝 `b = copy(a)` | 没有这个函数 | `copy.copy` / `copy.deepcopy` |
| 用 `assert` 做输入校验 | `python -O` 下失效 | 抛异常 |
| 在循环里 `s += x` 拼长字符串 | O(n²) | `"".join(parts)` |
| 认为 `for` 循环有作用域 | 变量会泄漏到外层 | 正常，但注意别重名 |
| `switch` | 3.10 以下没有 | `if/elif` 或 `match` |

## 14. 自测清单

能把下面几件事写出来，日常 Python 就够用了：

1. 读一个文件，按行处理，统计词频输出前 10（`Counter` + `with open`）。
2. 写一个函数，接收列表返回「去重且保持顺序」的新列表（`dict.fromkeys` 或 `set` + 循环）。
3. 用列表推导式把 `[[1,2],[3,4]]` 展平成一维。
4. 用 `heapq` 实现「合并 k 个有序链表」的核心循环。
5. 用 `dataclass` 定义一个点，支持按 x 排序、按坐标去重。
6. 写一个生成器 `fib()` 并用 `itertools.islice` 取前 10 个。
7. 把一段 C++ 的二分/DFS 翻译成 Python，并解释为什么不用管溢出和内存。
