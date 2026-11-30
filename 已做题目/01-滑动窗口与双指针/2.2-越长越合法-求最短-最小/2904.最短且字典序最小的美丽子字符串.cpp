/*
 * @lc app=leetcode.cn id=2904 lang=cpp
 *
 * [2904] 最短且字典序最小的美丽子字符串
 */

// @lc code=start
class Solution
{
public:
    string shortestBeautifulSubstring(string s, int k)
    {
        // 个数不够就返回空串
        if (ranges::count(s, '1') < k)
            return "";

        int left = 0, cnt1 = 0; // 统计1的个数
        string ans = s;         // 初始等于初串s，后面取min会被淘汰
        // 滑动窗口
        for (int right = 0; right < s.size(); right++)
        {
            // in
            cnt1 += s[right] - '0';
            // update；窗口变化常用while
            // 越短越好，首先判断有没有超过k个，在保持k个的前提下逐渐去掉左边的0
            while (cnt1 > k || s[left] == '0')
            {
                cnt1 -= s[left++] - '0'; // out
            }
            // 串更新完，开始查看有没有符合条件的结果
            if (cnt1 == k)
            {
                string t = s.substr(left, right - left + 1);
                // 串更短，或者等长下字符更小（string可以直接比较）
                if (t.length() < ans.length() || (t.length() == ans.length() && t < ans))
                    ans = t;
            }
        }
        return ans;
    }
};
// @lc code=end
