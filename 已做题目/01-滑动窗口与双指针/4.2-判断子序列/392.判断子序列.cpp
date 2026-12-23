/*
 * @lc app=leetcode.cn id=392 lang=cpp
 *
 * [392] 判断子序列
 */

// @lc code=start
class Solution
{
public:
    bool isSubsequence(string s, string t)
    {
        int m = s.size(), n = t.size();
        int i = 0, j = 0;
        while (i < m && j < n)
        {
            // 看s是否为子序列
            if (s[i] == t[j])
            {
                i++;
                j++;
            }
            else
            {
                j++;
            }
        }
        if (i == m)
            return true;
        return false;
    }
};
// @lc code=end
