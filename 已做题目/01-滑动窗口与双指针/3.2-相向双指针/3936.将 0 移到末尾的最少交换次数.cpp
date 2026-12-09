/*
 * @lc app=leetcode.cn id=3936 lang=cpp
 *
 * [3936] 将 0 移到末尾的最少交换次数
 */

// @lc code=start
class Solution
{
public:
    int minimumSwaps(vector<int> &nums)
    {
        // left放0，right找
        int left = 0, right = nums.size() - 1;
        int ans = 0;
        while (left < right)
        {
            if (nums[right] == 0)
            {
                right--;
                continue;
            }
            if (nums[left] != 0)
            {
                left++;
                continue;
            }
            // left是0，而且right不是0
            swap(nums[left++], nums[right--]);
            ans++;
        }
        return ans;
    }
};
// @lc code=end
