/*
 * @lc app=leetcode.cn id=1343 lang=cpp
 *
 * [1343] 大小为 K 且平均值大于等于阈值的子数组数目
 */

// @lc code=start
class Solution
{
public:
    int numOfSubarrays(vector<int> &arr, int k, int threshold)
    {
        double sum = 0;
        int result = 0;
        for (int i = 0; i < arr.size(); i++)
        {
            // 入
            sum += arr[i];
            // 窗口未满跳过
            if (i < k - 1)
                continue;
            // 更新
            if (sum / k >= threshold)
                result++;
            // 出
            sum -= arr[i - k + 1];
        }
        return result;
    }
};
// @lc code=end
