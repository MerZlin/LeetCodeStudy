/*
 * @lc app=leetcode.cn id=3643 lang=cpp
 *
 * [3643] 垂直翻转子矩阵
 */

// @lc code=start
class Solution
{
public:
    vector<vector<int>> reverseSubmatrix(vector<vector<int>> &grid, int x, int y, int k)
    {
        // x2 - x1 + 1 = k; x2 = x1 - 1 + k
        // y2 = y1 - 1 + k; x2、y2是边界
        // 上下边界
        for (int top = x, bottom = x - 1 + k; top < bottom; top++, bottom--)
        {
            for (int yi = y; yi < y + k; yi++)
                swap(grid[top][yi], grid[bottom][yi]);
        }
        return grid;
    }
};
// @lc code=end
