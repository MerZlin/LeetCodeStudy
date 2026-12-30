/*
 * @lc app=leetcode.cn id=378 lang=cpp
 *
 * [378] 有序矩阵中第 K 小的元素
 */

// @lc code=start
class Solution
{
public:
    int kthSmallest(vector<vector<int>> &matrix, int k)
    {
        int n = matrix.size();
        // 寻找最小的 x，使得矩阵中小于等于 x 的元素个数至少为 k。
        // 定义 count(x) 表示矩阵中 小于等于 x 的元素个数。
        // 二分查找模板
        // int left = matrix[0][0];
        // int right = matrix[n - 1][n - 1];
        // while (left < right)
        // {
        //     int mid = left + (right - left) / 2;
        //     // 关键问题在于高效check
        //     if (check(mid))
        //         right = mid;
        //     else
        //         left = mid + 1;
        // }
        // return left;

        // 判断是不是至少第K小
        auto check = [&](int mid) -> bool
        {
            int i = n - 1, j = 0;
            int cnt = 0;

            // 从左下角开始
            while (i >= 0 && j < n)
            {
                // 统计所有小于等于当前mid的元素个数
                // 当前列上方都是可统计的内容
                if (matrix[i][j] <= mid)
                {
                    cnt += i + 1;
                    // 看下一列
                    j++;
                }
                else
                {
                    // 当前行后面都大，去上一行看看
                    i--;
                }
            }
            // cnt表示小于等于mid的元素个数
            // cnt >= k，说明第k小的元素一定小于等于mid
            // cnt < k，说明第k小的元素一定大于mid
            return cnt >= k;
        };

        int left = matrix[0][0], right = matrix[n - 1][n - 1];

        while (left < right)
        {
            int mid = left + (right - left) / 2;
            // 如果至少第k小，就把right移过来，最多收敛到此
            if (check(mid))
            {
                right = mid;
            }
            // 不是第k小就让left收敛
            else
            {
                left = mid + 1;
            }
        }
        // 为什么二分出来的left一定是矩阵中存在的元素？
        //
        // count(x)-count(x-1) = x在矩阵中出现的次数
        // 如果x不存在于矩阵中，那么count(x)不会增加
        // 因此第一个满足count(x) >= k的x一定存在于矩阵中
        //
        // 从二分收敛的角度理解，假设第k小的元素为ans
        // 如果mid < ans，那么cnt < k，left = mid + 1（mid缺少ans这个元素本身，无法check通过）
        // 如果mid > ans，那么cnt >= k，right = mid
        // 如果mid == ans，那么cnt >= k，right = mid，保留答案，剩下的元素只会走左边，也就回到了情况1
        //
        // 因此无论mid是否存在于矩阵中
        // 始终保证left <= ans <= right
        // 同时每次循环搜索区间都会缩小
        // 最终必然有left == right == ans
        return left;
    }
};
// @lc code=end
