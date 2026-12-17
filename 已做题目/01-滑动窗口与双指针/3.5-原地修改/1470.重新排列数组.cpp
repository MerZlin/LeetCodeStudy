/*
 * @lc app=leetcode.cn id=1470 lang=cpp
 *
 * [1470] 重新排列数组
 */

// @lc code=start
class Solution
{
public:
    vector<int> shuffle(vector<int> &nums, int n)
    {
        vector<int> ans;
        int slow = 0, fast = n;
        for (int i = 0; i < n; i++)
        {
            ans.push_back(nums[slow++]);
            ans.push_back(nums[fast++]);
        }
        return ans;
    }
}
;
// @lc code=end
