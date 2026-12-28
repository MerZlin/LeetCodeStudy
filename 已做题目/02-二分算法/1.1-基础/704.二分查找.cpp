/*
 * @lc app=leetcode.cn id=704 lang=cpp
 *
 * [704] 二分查找
 */

// @lc code=start
class Solution
{
public:
    int lower_bound(vector<int> &nums, int target)
    {
        int left = 0, right = nums.size();
        while (left < right)
        {
            int mid = left + (right - left) / 2;

            if (nums[mid] < target)
                left = mid + 1;
            else
                right = mid;
        }
        return left;
    }
    int search(vector<int> &nums, int target)
    {
        int start = lower_bound(nums, target);
        // 没有找到目标元素:收敛到范围内/收敛到范围外
        if (start == nums.size() || nums[start] != target)
            return -1;
        return start;
    }
};
// @lc code=end
