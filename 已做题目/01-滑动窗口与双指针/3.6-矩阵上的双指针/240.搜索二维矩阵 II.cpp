/*
 * @lc app=leetcode.cn id=240 lang=cpp
 *
 * [240] 搜索二维矩阵 II
 */

// @lc code=start
class Solution
{
public:
    bool searchMatrix(vector<vector<int>> &matrix, int target)
    {
        if (matrix.empty() || matrix[0].empty())
        {
            return false;
        }

        int m = matrix.size(), n = matrix[0].size();
        // 从右上角出发
        int row = 0, col = n - 1;

        while (row < m && col >= 0)
        {
            int current = matrix[row][col];
            if (current == target)
            {
                return true;
            }
            else if (current > target)
            {
                // 因为行列都升序，所以当前行的当前值如果比目标大
                // 那么下面的列都会比目标大，跳过列
                // 往更小的行走
                col--; // 当前值太大，排除这一列，向左走
            }
            else
            {
                // 同理，如果小了，就不能往左走，左边的行都要小
                // 可以探索下面的列
                row++; // 当前值太小，排除这一行，向下走
            }
        }

        return false;
    }
};
// @lc code=end
