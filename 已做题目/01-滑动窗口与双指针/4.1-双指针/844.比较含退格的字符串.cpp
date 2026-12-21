/*
 * @lc app=leetcode.cn id=844 lang=cpp
 *
 * [844] 比较含退格的字符串
 */

// @lc code=start
class Solution
{
public:
    bool backspaceCompare(string s, string t)
    {
        // 标准思想：逆向双指针的思路是从后向前遍历，遇到 # 就累计需要跳过的字符数量，找到有效字符后直接进行比较

        // 自己的解法：类栈思维
        int m = s.size(), n = t.size();
        int slow = 0, fast = 0;
        // slow 是下一个待填位置，也是当前模拟栈的大小
        // [0, slow) 是当前有效字符串，后续可能被退格撤销
        // [slow, fast) 是无效区域，可以直接覆盖
        // [fast, n) 是尚未处理的区域
        while (fast < m)
        {
            if (s[fast] == '#')
            {
                slow = max(0, slow - 1);
            }
            else
            {
                s[slow++] = s[fast];
            }
            fast++;
        }
        s.resize(slow);
        slow = 0, fast = 0;
        while (fast < n)
        {
            if (t[fast] == '#')
            {
                slow = max(0, slow - 1);
            }
            else
            {
                t[slow++] = t[fast];
            }
            fast++;
        }
        t.resize(slow);
        return t == s;
    }
};
// @lc code=end
