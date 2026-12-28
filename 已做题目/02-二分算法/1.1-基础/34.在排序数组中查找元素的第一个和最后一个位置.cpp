/*
 * @lc app=leetcode.cn id=34 lang=cpp
 *
 * [34] 在排序数组中查找元素的第一个和最后一个位置
 */

// @lc code=start
class Solution
{
public:
    int lower_bound(vector<int> &nums, int target)
    {
        // 对于nums[mid] < target，mid及其左边都不是答案
        // 所以可以让left=mid+1
        // 而nums[mid]>=target时，就让right=mid
        // 我们采用两个左开右闭区间来合成目标区间，right 本身不参与下一轮搜索。找到left即可
        // 此时 mid 已经是一个满足条件的候选答案，我们只需要检查它左边是否还有更早满足条件的位置。即使没有，最终 left 也会收敛到这个 mid。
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
    vector<int> searchRange(vector<int> &nums, int target)
    {
        // 边界查找问题
        // left是第一个大于等于target的下标
        // right是第一个大于target的下标-1
        // 所以找左边界是找第一个大于等于target的
        // 有边界找第一个大于等于target+1的，然后把下标减1就行了
        // 这是找[left,right)的运用，把区间转为两次查找left
        int start = lower_bound(nums, target);
        // 没有找到目标元素:收敛到范围内/收敛到范围外
        if (start == nums.size() || nums[start] != target)
            return {-1, -1};
        int end = lower_bound(nums, target + 1);
        return {start, end - 1};
    }
};
// @lc code=end
