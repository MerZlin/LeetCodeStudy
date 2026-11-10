/*
 * @lc app=leetcode.cn id=643 lang=cpp
 *
 * [643] 子数组最大平均数 I
 */

// @lc code=start
class Solution
{
public:
    double findMaxAverage(vector<int> &nums, int k)
    {
        int max = INT_MIN; // 记录窗口最大和，因为有负数所以初始负无穷
        int s = 0;         // 窗口内的和
        for (int i = 0; i < nums.size(); i++)
        {
            // 入
            s += nums[i];
            if (i < k - 1)
                continue; // 窗口还没满，等满了再更新
            // 更新（窗口已满，开始进行出入)
            if (s > max)
                max = s; // 更新
            // 出
            s -= nums[i - k + 1]; // 出头，为下一次入留空
        }
        return (double)max / k;
    }
};
// @lc code=end
