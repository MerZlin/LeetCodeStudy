/*
 * @lc app=leetcode.cn id=977 lang=cpp
 *
 * [977] 有序数组的平方
 */

// @lc code=start
class Solution
{
public:
    vector<int> sortedSquares(vector<int> &nums)
    {
        // 对于负数情况，可能会出现平方后两头大的情况
        int left = 0, right = nums.size() - 1;
        vector<int> ans(nums.size());
        // 没有负数干扰：相比就是左小右大，从后往前存就是结果
        // 有负数干扰：可能出现两端大，左右相比，取大的从后往前存
        // 相向移动总会居中，情况一就是正常到最小，情况2就是居中
        for (int i = nums.size() - 1; i >= 0; i--)
        {
            int x = nums[right] * nums[right];
            int y = nums[left] * nums[left];
            if (x > y)
            {
                ans[i] = x;
                right--;
            }
            else
            {
                ans[i] = y;
                left++;
            }
        }
        return ans;
    }
};
// @lc code=end
