/*
 * @lc app=leetcode.cn id=485 lang=cpp
 *
 * [485] 最大连续 1 的个数
 */

// @lc code=start
class Solution
{
public:
    int findMaxConsecutiveOnes(vector<int> &nums)
    {
        int n = nums.size();
        int start = 0, i = 0;
        int ans = 0;
        while (i < n)
        {
            if (nums[i] == 1)
                i++;
            // i对应0，需要一直跳过
            else
            {
                ans = max(ans, i - start);
                i++;       // 跳过0
                start = i; // 始终让start指向1而不是0
            }
        }
        // 防止越界i导致的统计更新漏掉了
        ans = max(ans, i - start);
        return ans;
    }
};
// @lc code=end
