/*
 * @lc app=leetcode.cn id=35 lang=cpp
 *
 * [35] 搜索插入位置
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

            // mid及其左边都是不满足的
            if (nums[mid] < target)
                left = mid + 1;
            else
                right = mid;
        }
        return left;
    }
    int searchInsert(vector<int> &nums, int target)
    {
        int start = lower_bound(nums, target);
        // start是第一个大于等于target的位置，如果不是target就是要插入的位置
        // if(start == nums.size() || nums[start]!=target)
        return start;
        // int end = lower_bound(nums, target + 1);
    }
};
// @lc code=end
