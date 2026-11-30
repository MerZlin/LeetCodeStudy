/*
 * @lc app=leetcode.cn id=2379 lang=cpp
 *
 * [2379] 得到 K 个黑块的最少涂色次数
 */

// @lc code=start
class Solution
{
public:
    int minimumRecolors(string blocks, int k)
    {
        // 遇到白色记一次操作，本质统计窗口内白色最少的计数
        int sum = 0, minsum = INT_MAX; // 记录窗口内的白块总数
        for (int i = 0; i < blocks.size(); i++)
        {
            // 入
            if (blocks[i] == 'W')
                sum++;
            if (i < k - 1)
                continue; // 窗口未满继续统计
            // 更新;窗口已满
            if (sum < minsum)
                minsum = sum;
            // 出
            if (blocks[i - k + 1] == 'W')
                sum--;
        }
        return minsum;
    }
};
// @lc code=end
