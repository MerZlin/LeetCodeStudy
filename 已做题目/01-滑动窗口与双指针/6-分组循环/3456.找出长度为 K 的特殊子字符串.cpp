/*
 * @lc app=leetcode.cn id=3456 lang=cpp
 *
 * [3456] 找出长度为 K 的特殊子字符串
 */

// @lc code=start
class Solution
{
public:
    bool hasSpecialSubstring(string s, int k)
    {
        int n = s.size();
        int count = 0;
        for (int i = 0; i < n; i++)
        {
            // 中断，进行长度判断
            if (i > 0 && s[i] != s[i - 1])
            {
                if (count == k)
                    return true;
                count = 0;
            }
            // 因为每次中断都重新从开头开始算，并在有变化的结尾结束
            // 所以中断的地方刚好是统计了满足题意的一段组合
            // i==0/中断重算/正常统计
            count++;
        }
        // 最后一位可能没有进行判断，最后进行一次判断
        return count == k;
    }
};
// @lc code=end
