/*
 * @lc app=leetcode.cn id=674 lang=cpp
 *
 * [674] 最长连续递增序列
 */

// @lc code=start
class Solution {
public:
    int findLengthOfLCIS(vector<int>& nums) {
        int n = nums.size();
        int count = 0, ans = 0;
        for (int i = 0; i < n;i++)
        {
            if(i>0 && nums[i] <= nums[i-1])
                count = 0;
            count++;
            ans = max(ans, count);
        }
        return ans;
    }
};
// @lc code=end
