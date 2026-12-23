/*
 * @lc app=leetcode.cn id=3708 lang=cpp
 *
 * [3708] 最长斐波那契子数组
 */

// @lc code=start
class Solution
{
public:
    int longestSubarray(vector<int> &nums)
    {
        int n = nums.size();
        int count = 0, ans = 0;
        for (int i = 0; i < n; i++)
        {
            // 以 1 1 1 2为例，当遇到第三个时，count取1，然后加加变成2
            // 下个循环找到2，count变成3，是正常结果
            if (i > 1 && nums[i] != nums[i - 1] + nums[i - 2])
                count = 1;
            count++;
            ans = max(ans, count);
        }
        return ans;
    }
};
// @lc code=end
