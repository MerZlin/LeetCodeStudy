/*
 * @lc app=leetcode.cn id=228 lang=cpp
 *
 * [228] 汇总区间
 */

// @lc code=start
class Solution
{
public:
    vector<string> summaryRanges(vector<int> &nums)
    {
        int n = nums.size();
        int count = 0;
        vector<string> ans;
        for (int i = 0; i < n; i++)
        {
            if (i > 0 && nums[i] != nums[i - 1] + 1)
            {
                if (count == 1)
                    ans.push_back(to_string(nums[i - count]));
                else
                    ans.push_back(to_string(nums[i - count]) + "->" + to_string(nums[i - 1]));
                count = 0;
            }
            count++;
            if (i == n - 1)
            {
                if (count == 1)
                    ans.push_back(to_string(nums[i]));
                else
                    ans.push_back(to_string(nums[i - count + 1]) + "->" + to_string(nums[i]));
            }
        }
        return ans;
    }
};
// @lc code=end
