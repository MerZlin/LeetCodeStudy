/*
 * @lc app=leetcode.cn id=1957 lang=cpp
 *
 * [1957] 删除字符使字符串变好
 */

// @lc code=start
class Solution
{
public:
    string makeFancyString(string s)
    {
        int n = s.size();
        // 遇到3个就删一个
        int count = 0, i = 0;
        string ans = "";
        for (i = 0; i < n; i++)
        {
            if (i > 0 && s[i] != s[i - 1])
                count = 0;
            count++;
            if (count < 3)
            {
                ans += s[i];
            }
        }
        return ans;
    }
};
// @lc code=end
