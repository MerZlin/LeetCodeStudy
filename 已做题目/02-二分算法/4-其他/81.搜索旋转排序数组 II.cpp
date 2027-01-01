/*
 * @lc app=leetcode.cn id=81 lang=cpp
 *
 * [81] 搜索旋转排序数组 II
 */

// @lc code=start
class Solution
{
public:
    bool search(vector<int> &nums, int target)
    {
        int left = 0, right = nums.size() - 1;
        while (left <= right)
        {
            int mid = left + (right - left) / 2;
            if (target == nums[mid])
                return true;
            // 关键变化：如果走到这里，说明nums[mid]!=target
            // 那么如果nums[left]==nums[mid]，说明left也不是满足的元素
            // 对于绝大部分情况，都可以正常执行后续的有序区间问题
            // 但有序区间没法判断mid和端点相同的情况，所以跳过他们
            // 把所有端点相等的情况用遍历跳过来，剩下的就是有序区间问题了
            if (nums[left] == nums[mid])
            {
                left++;
                continue;
            }
            // 有序区间问题
            // 左半区有序
            if (nums[left] < nums[mid])
            {
                // target在左半区
                if (nums[left] <= target && target < nums[mid])
                    right = mid - 1;
                else
                    left = mid + 1;
            }
            else
            {
                if (nums[mid] < target && target <= nums[right])
                    left = mid + 1;
                else
                    right = mid - 1;
            }
        }
        return false;
    }
};
// @lc code=end
