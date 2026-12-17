/*
 * @lc app=leetcode.cn id=1351 lang=cpp
 *
 * [1351] 统计有序矩阵中的负数
 */

// @lc code=start
class Solution {
public:
    int countNegatives(vector<vector<int>>& grid) {
        if(grid.empty() || grid[0].empty())
            return 0;
        int m = grid.size(), n = grid[0].size();
        // 非严格递减，所以右、下角都是小的。
        // 从右上角出发
        int raw = 0, col = n - 1;
        int ans = 0;
        while(raw < m && col >= 0)
        {
            // 如果遇到负数列下方都是；统计后往左走，看看本行还没有没有负数
            if(grid[raw][col] < 0)
            {
                ans += m - raw;
                col--;
            }
            // 遇到正数说明本行左边都是正数了，得去下一行了
            else
            {
                raw++;
            }
        }
        return ans;
    }
};
// @lc code=end
