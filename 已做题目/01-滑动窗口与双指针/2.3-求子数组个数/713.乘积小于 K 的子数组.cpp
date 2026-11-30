/*
 * @lc app=leetcode.cn id=713 lang=cpp
 *
 * [713] 乘积小于 K 的子数组
 */

// @lc code=start
class Solution
{
public:
    int numSubarrayProductLessThanK(vector<int> &nums, int k)
    {
        // 因为要求严格小于，所以k=1的情况下，nums[i]最小也是1，也不是严格小于而是等于
        if (k <= 1)
            return 0;
        long ans = 0, total = 1;
        int left = 0;
        for (int right = 0; right < nums.size(); right++)
        {
            // in
            total *= nums[right];
            // update
            while (total >= k)
            {
                total /= nums[left++]; // out
            }
            // 以 right 为右端点的合法子数组有 [left..right], [left+1..right], ..., [right..right]
            // 这样把单个的情况也算上了。
            // 当 nums[right] >= k 时，left 会被推到 right + 1，此时 right - left + 1 == 0，刚好不计数
            ans += right - left + 1;
        }
        return ans;
    }
};
// @lc code=end
