/*
 * @lc app=leetcode.cn id=830 lang=cpp
 *
 * [830] 较大分组的位置
 */

// @lc code=start
class Solution
{
public:
    vector<vector<int>> largeGroupPositions(string s)
    {
        vector<vector<int>> ans;
        int n = s.size();
        int count = 0, i = 0;
        for (i = 0; i < n; i++)
        {
            // 遇到中断,获得一段
            if (i > 0 && s[i] != s[i - 1])
            {
                if (count >= 3)
                    ans.push_back({i - count, i - 1});
                count = 0;
            }
            count++;
        }
        // 防止最后一位结束时没有中断导致没统计到
        if (count >= 3)
            ans.push_back({i - count, i - 1});
        return ans;
    }
};
// @lc code=end
