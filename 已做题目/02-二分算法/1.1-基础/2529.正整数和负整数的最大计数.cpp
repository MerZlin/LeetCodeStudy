/*
 * @lc app=leetcode.cn id=2529 lang=cpp
 *
 * [2529] 正整数和负整数的最大计数
 */

// @lc code=start
class Solution
{
public:
    int lower_bound(vector<int> &nums, int target)
    {
        // 找到第一个大于等于target的
        int left = 0, right = nums.size();
        while (left < right)
        {
            int mid = left + (right - left) / 2;
            if (nums[mid] < target)
                left = mid + 1;
            // 如果mid是target，只会一直移动right
            // 所以当left刚好是target的时候，left是不会再移动了
            // 因为left后面都是大于等于target的，只会移动right
            else
                right = mid;
        }
        return left;
    }
    int maximumCount(vector<int> &nums)
    {
        // 找到第一个大于等于0的，也就是负数个数
        int start = lower_bound(nums, 0);
        int neg = start;
        // 找到第一个正数
        int end = lower_bound(nums, 1);
        // 去掉0
        if (end > start)
            start = end;
        int pos = nums.size() - start;
        return max(neg, pos);
    }
};
// @lc code=end
