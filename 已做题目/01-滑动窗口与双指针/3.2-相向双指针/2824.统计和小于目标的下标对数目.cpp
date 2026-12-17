/*
 * @lc app=leetcode.cn id=2824 lang=cpp
 *
 * [2824] 统计和小于目标的下标对数目
 */

// @lc code=start
class Solution {
public:
    int countPairs(vector<int>& nums, int target) {
        int n = nums.size(), left = 0, right = n-1;
        // 利用快排的时间复杂度来降低暴力法的On方
        sort(nums.begin(), nums.end());
        int ans = 0;
        while(left<right)
        {
            if(nums[left]+nums[right]>=target)
                right--;
            else
            {
                ans += right - left;
                left++;
            }
        }
        return ans;
    }
};
// @lc code=end
