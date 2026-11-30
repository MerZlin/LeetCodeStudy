/*
 * @lc app=leetcode.cn id=2090 lang=cpp
 *
 * [2090] 半径为 k 的子数组平均值
 */

// @lc code=start
class Solution
{
public:
    vector<int> getAverages(vector<int> &nums, int k)
    {
        vector<int> avgs = nums;
        if (k > (nums.size() / 2))
        {
            for (int i = 0; i < avgs.size(); i++)
                avgs[i] = -1;
            return avgs;
        }
        long sum = 0; // 防溢出
        for (int i = 0; i < nums.size(); i++)
        {
            // 入
            sum += nums[i];
            if (i < k || nums.size() - 1 - i < k)
            {
                avgs[i] = -1;
            }
            // 更新条件：窗口满
            if (i < (2 * k))
                continue;
            // 更新
            avgs[i - k] = (sum / (2 * k + 1));
            // 出
            sum -= nums[i - 2 * k];
        }
        return avgs;
    }
};
// @lc code=end
