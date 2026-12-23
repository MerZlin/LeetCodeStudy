/*
 * @lc app=leetcode.cn id=1446 lang=cpp
 *
 * [1446] 连续字符
 */

// @lc code=start
class Solution
{
public:
    int maxPower(string s)
    {
        int n = s.size();
        int start = 0, i = 0;
        int ans = 1;
        // 分组长度因为连续，可以用i-start统计
        while (i < n)
        {
            if (s[start] == s[i])
            {
                // 从每个组的第一个字符开始统计，可以包含首字母情况，防止越界
                i++;
            }
            // 遇到不同字符了，start所在组结束，i在start后面
            // 而且此时i刚好指着新字符，直接把start移过去
            else
            {
                ans = max(ans, i - start);
                start = i;
            }
        }
        // 防止最后一个i越界没统计到
        ans = max(ans, i - start);
        return ans;
    }
};
// @lc code=end
