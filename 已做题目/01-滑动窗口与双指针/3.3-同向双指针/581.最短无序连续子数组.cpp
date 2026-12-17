/*
 * @lc app=leetcode.cn id=581 lang=cpp
 *
 * [581] 最短无序连续子数组
 */

// @lc code=start
class Solution
{
public:
    int findUnsortedSubarray(vector<int> &nums)
    {
        int n = nums.size();
        // 左边遍历
        int maxright = INT_MIN, right = 0;
        for (int i = 0; i < n; i++)
        {
            // 维护在此之前的最大值，正常来说是越来越大的，只会走上面
            if (nums[i] > maxright)
                maxright = nums[i];
            // 不符合正常顺序的就一直往后更新直到最后一个不对的
            else if (nums[i] < maxright)
                right = i;
        }
        // 右边同理
        int minleft = INT_MAX, left = 0;
        for (int i = n - 1; i >= 0; i--)
        {
            if (nums[i] < minleft)
                minleft = nums[i];
            else if (nums[i] > minleft)
                left = i;
        }
        // 正常顺序的就是两个0
        if (right == left && right == 0)
            return 0;
        return right - left + 1;
    }
};
// @lc code=end
