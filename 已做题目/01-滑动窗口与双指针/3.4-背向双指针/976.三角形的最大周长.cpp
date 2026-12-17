/*
 * @lc app=leetcode.cn id=976 lang=cpp
 *
 * [976] 三角形的最大周长
 */

// @lc code=start
class Solution
{
public:
    int largestPerimeter(vector<int> &nums)
    {
        sort(nums.begin(), nums.end());
        int n = nums.size();
        int ans = 0;
        for (int i = n - 1; i >= 2; i--)
        {
            // 无法组成三角形
            if (nums[i] >= nums[i - 1] + nums[i - 2])
                continue;
            int sum = nums[i] + nums[i - 1] + nums[i - 2];
            if (sum > ans)
                ans = sum;
        }
        return ans;
    }
};
// @lc code=end
