/*
 * @lc app=leetcode.cn id=1901 lang=cpp
 *
 * [1901] 寻找峰值 II
 */

// @lc code=start
class Solution
{
public:
    vector<int> findPeakGrid(vector<vector<int>> &mat)
    {
        // 每一行的二分只能找到一个“横向峰值”，但这个峰值不一定是二维峰值，而同一行可能还有其他横向峰值。
        // 先找某一列的最大值，然后对他四周进行判断，如果有比他大的，就往那个方向移动
        // 也就是先以一列的最大值开始，往其他更大的局部最大值移动，最终总能找到一个局部最大值
        int m = mat.size();
        int n = mat[0].size();

        int left = 0;
        int right = n - 1;

        while (left <= right)
        {
            // mid是列号
            int mid = left + (right - left) / 2;

            // 找到第 mid 列的最大元素
            int maxRow = 0;
            for (int i = 1; i < m; i++)
            {
                if (mat[i][mid] > mat[maxRow][mid])
                    maxRow = i;
            }

            int current = mat[maxRow][mid];

            // 两个边界会各自进入另外一个边界的判断
            // 比左右，往更大的地方去
            // 左边更大（注意边界）
            bool leftIsBigger =
                mid > 0 && mat[maxRow][mid - 1] > current;

            // 右边更大（注意边界）
            bool rightIsBigger =
                mid + 1 < n && mat[maxRow][mid + 1] > current;

            // 列中的最大，其左右也都不大，说明就是结果
            if (!leftIsBigger && !rightIsBigger)
                return {maxRow, mid};

            // 左边大就找左半区，往局部最小跑
            if (leftIsBigger)
                right = mid - 1;
            else
                left = mid + 1;
        }

        return {-1, -1};
    }
};
// @lc code=end
