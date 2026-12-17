/*
 * @lc app=leetcode.cn id=18 lang=cpp
 *
 * [18] 四数之和
 */

// @lc code=start
class Solution
{
public:
    vector<vector<int>> fourSum(vector<int> &nums, int target)
    {
        int n = nums.size();
        sort(nums.begin(), nums.end());
        vector<vector<int>> ans;
        if (n < 4)
            return ans;
        for (int i = 0; i < n - 3; i++)
        {
            // skip repeat
            if (i > 0 && nums[i] == nums[i - 1])
                continue;
            // jian 1: max < target
            if (0LL + nums[i] + nums[n - 3] + nums[n - 1] + nums[n - 2] < (long)target)
                continue;
            // jian 2: min > target
            // 0LL是long long，加上就可以和就转换为long long
            if (0LL + nums[i] + nums[i + 1] + nums[i + 2] + nums[i + 3] > (long)target)
                break;
            for (int j = i + 1; j < n - 2; j++)
            {
                // skip repeat
                if (j > i + 1 && nums[j] == nums[j - 1])
                    continue;
                long x = nums[i] + nums[j];
                // jian 1: max < target；这个情况的i、j就不考虑了
                if (0LL + x + nums[n - 1] + nums[n - 2] < (long)target)
                    continue;
                // jian 2: min > target
                if (0LL + x + nums[j + 1] + nums[j + 2] > (long)target)
                    break;
                int left = j + 1, right = n - 1;
                while (left < right)
                {
                    if (0LL + x + nums[left] + nums[right] > (long)target)
                        right--;
                    else if (0LL + x + nums[left] + nums[right] < (long)target)
                        left++;
                    else
                    {
                        ans.push_back({nums[i], nums[j], nums[left], nums[right]});
                        // 都要先++和--；然后跳过所有相等的
                        for (left++; left < right && nums[left] == nums[left - 1]; left++)
                            ;
                        for (right--; left < right && nums[right] == nums[right + 1]; right--)
                            ;
                    }
                }
            }
        }
        return ans;
    }
};
// @lc code=end
