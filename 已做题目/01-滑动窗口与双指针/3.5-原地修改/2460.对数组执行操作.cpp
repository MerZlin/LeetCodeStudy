/*
 * @lc app=leetcode.cn id=2460 lang=cpp
 *
 * [2460] 对数组执行操作
 */

// @lc code=start
class Solution
{
public:
    vector<int> applyOperations(vector<int> &nums)
    {
        int n = nums.size();
        int slow = 0;
        for (int fast = 0; fast < n - 1; fast++)
        {
            if (nums[fast] == nums[fast + 1])
            {
                nums[fast] *= 2;
                nums[fast + 1] = 0;
            }
        }
        for (int fast = 0; fast < n; fast++)
        {
            if (nums[fast] != 0)
            {
                swap(nums[slow++], nums[fast]);
            }
        }
        return nums;
    }
};
// @lc code=end
