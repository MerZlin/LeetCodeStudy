/*
 * @lc app=leetcode.cn id=153 lang=cpp
 *
 * [153] 寻找旋转排序数组中的最小值
 */

// @lc code=start
class Solution
{
public:
    int findMin(vector<int> &nums)
    {
        int left = 0;
        int right = static_cast<int>(nums.size()) - 1;

        while (left < right)
        {
            int mid = left + (right - left) / 2;

            // nums[mid] > nums[right]，最小值一定在 mid 的右侧。
            // 说明右侧是小区间，左侧是大区间
            if (nums[mid] > nums[right])
            {
                left = mid + 1;
            }
            // 正常顺序
            else
            {
                // nums[mid] <= nums[right]，mid 可能就是最小值，保留 mid。
                right = mid;
            }
        }

        return nums[left];
    }
};
// @lc code=end