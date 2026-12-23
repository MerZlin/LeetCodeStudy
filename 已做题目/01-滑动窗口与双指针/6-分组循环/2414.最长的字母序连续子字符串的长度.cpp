/*
 * @lc app=leetcode.cn id=2414 lang=cpp
 *
 * [2414] 最长的字母序连续子字符串的长度
 */

// @lc code=start
class Solution
{
public:
    int longestContinuousSubstring(string s)
    {
        int n = s.size();
        int ans = 0;
        int count = 0;
        for (int i = 0; i < n; i++)
        {
            // 只需要不断统计连续序列的长度就行
            if (i > 0 && ((int)s[i] != (int)s[i - 1] + 1))
            {
                // 遇到终端就清零
                count = 0;
            }
            // 对于清零的，此位为重新开始计算的地方
            // 对于第一位，为开始计算的地方
            // 对于正常遍历，就正常加1
            count++;
            ans = max(ans, count);
        }
        return ans;
    }
};
// @lc code=end
