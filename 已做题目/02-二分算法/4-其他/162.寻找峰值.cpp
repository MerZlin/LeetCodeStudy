/*
 * @lc app=leetcode.cn id=162 lang=cpp
 *
 * [162] 寻找峰值
 */

// @lc code=start
class Solution
{
public:
    int findPeakElement(vector<int> &nums)
    {
        int left = 0, right = nums.size() - 1;
        while (left < right)
        {
            int mid = left + (right - left) / 2;
            // 向上↗，是上坡，让left往坡顶走
            if (nums[mid] < nums[mid + 1])
                left = mid + 1;
            // 向下↘，是下坡，让right往坡顶走，最后收敛
            else
                right = mid;
        }
        // 题目有说，相邻两个不可能相等
        return left;
    }
};
// @lc code=end
