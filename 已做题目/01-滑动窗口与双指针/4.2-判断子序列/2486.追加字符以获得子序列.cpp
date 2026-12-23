/*
 * @lc app=leetcode.cn id=2486 lang=cpp
 *
 * [2486] 追加字符以获得子序列
 */

// @lc code=start
class Solution
{
public:
    int appendCharacters(string s, string t)
    {
        int m = s.size(), n = t.size();
        int i = 0, j = 0;
        // t是子序列，算追加字符数
        // 就看结束的时候还有几个t没找到，剩下的字符数就是答案
        while (i < m && j < n)
        {
            if (s[i] == t[j])
            {
                i++;
                j++;
            }
            else
            {
                // i是主序列，一直要找到下一个t[j]
                i++;
            }
        }
        return n - j;
    }
};
// @lc code=end
