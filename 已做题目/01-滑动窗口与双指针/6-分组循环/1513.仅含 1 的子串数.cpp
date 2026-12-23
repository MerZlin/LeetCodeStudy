/*
 * @lc app=leetcode.cn id=1513 lang=cpp
 *
 * [1513] 仅含 1 的子串数
 */

// @lc code=start
class Solution
{
public:
    int numSub(string s)
    {
        int n = s.size();
        // 对 10^9 + 7 取模
        const long long MOD = 1e9 + 7;
        // 或者直接写1000000007
        long long ans = 0;
        long long count = 0;
        for (int i = 0; i < n; i++)
        {
            // 中断;只需要统计1的连续，所以对不等于1的都截断
            if (i > 0 && s[i] != '1')
                count = 0;
            if (s[i] == '1')
            {
                // 见2348分析
                // 每新增一个1，可以看作是右边count-1个复制了一遍原左边count-1个，加上最后一个整体的，合计count个
                count++;
                ans = (ans + count) % MOD;
            }
        }
        return ans;
    }
};
// @lc code=end
