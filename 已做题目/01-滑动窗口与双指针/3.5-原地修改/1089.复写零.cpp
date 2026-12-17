/*
 * @lc app=leetcode.cn id=1089 lang=cpp
 *
 * [1089] 复写零
 */

// @lc code=start
class Solution
{
public:
    void duplicateZeros(vector<int> &arr)
    {
        int n = arr.size();
        int read = n - 1, sum = 0;
        for (int fast = 0; fast < n; fast++)
        {
            if (arr[fast] == 0)
                sum++;
        }
        // 复习 · 反向扩展：若正着写，[1, 0, 2] 的第二个 0 会覆盖还没读的 2。
        // 每轮开始：write = read + 原数组 [0, read] 中 0 的个数，所以从右往左写安全。
        // 错例：[8,4,5,0,0,0,0,7]，n = 8，sum = 4，竖线右边只计位置，不写入。
        // 展开：[8,4,5,0,0,0,0,0 | 0,0,0,7]。最后一个 7 必须被覆盖。
        int write = n + sum - 1; // 完整扩展数组的虚拟地址
        for (read = n - 1; read >= 0; read--)
        {
            if (arr[read] == 0)
            {
                // 合法写入区间
                if (write < n)
                {
                    arr[write] = 0;
                }
                write--;
                // 上例 read = 5 时，两个 0 分别落在下标 8 和 7。第一个越界，第二个合法。
                // 两次写入要分别判界；若共用一个 if，末尾的 7 就会残留。
                if (write < n)
                {
                    arr[write] = 0;
                }
                write--;
            }
            else
            {
                if (write < n)
                {
                    arr[write] = arr[read];
                }
                write--;
            }
        }
        return;
    }
};
// @lc code=end
