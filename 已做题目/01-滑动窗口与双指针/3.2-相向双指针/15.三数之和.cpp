/*
 * @lc app=leetcode.cn id=15 lang=cpp
 *
 * [15] 三数之和
 */

// @lc code=start
class Solution
{
public:
    vector<vector<int>> threeSum(vector<int> &nums)
    {
        int n = nums.size();
        sort(nums.begin(), nums.end());
        vector<vector<int>> ans;
        for (int i = 0; i < n - 2; i++)
        {
            int x = nums[i];
            if (i > 0 && x == nums[i - 1])
                continue; // 外层去重；上一轮统计过了，这轮重复的x会重复统计
            if (x + nums[i + 1] + nums[i + 2] > 0)
                break; // 剪枝1：最小都超了
            if (x + nums[n - 2] + nums[n - 1] < 0)
                continue; // 剪枝2：最大都不够

            // 两数之和
            int left = i + 1, right = n - 1;
            while (left < right)
            {
                int s = x + nums[left] + nums[right];
                if (s > 0)
                {
                    right--;
                }
                else if (s < 0)
                {
                    left++;
                }
                else
                {
                    ans.push_back({x, nums[left], nums[right]});
                    // 把相同元素去重，跳过已经统计过的nums[left]
                    for (left++; left < right && nums[left] == nums[left - 1]; left++)
                        ;
                    // 同理，跳过已经统计过的right
                    for (right--; left < right && nums[right] == nums[right + 1]; right--)
                        ;
                }
            }
        }
        return ans;
    }
};
// @lc code=end
