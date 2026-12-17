/*
 * @lc app=leetcode.cn id=16 lang=cpp
 *
 * [16] 最接近的三数之和
 */

// @lc code=start
class Solution
{
public:
    int threeSumClosest(vector<int> &nums, int target)
    {
        sort(nums.begin(), nums.end());
        int n = nums.size();
        int ans = 0, min_diff = INT_MAX;

        for (int i = 0; i < n - 2; i++)
        {
            int x = nums[i];
            if (i > 0 && x == nums[i - 1])
                continue; // 同样可以跳过重复起点

            // 剪枝 1：最小三数和都 > target，更新一次后直接结束
            int s = x + nums[i + 1] + nums[i + 2];
            if (s > target)
            {
                if (s - target < min_diff)
                    ans = s;
                break;
            }

            // 剪枝 2：最大三数和都 < target，更新一次后直接跳过当前 i
            s = x + nums[n - 2] + nums[n - 1];
            if (s < target)
            {
                if (target - s < min_diff)
                {
                    min_diff = target - s;
                    ans = s;
                }
                continue;
            }

            // 双指针部分（和第 15 题几乎一模一样）
            int left = i + 1, right = n - 1;
            while (left < right)
            {
                s = x + nums[left] + nums[right];
                if (s == target)
                    return target; // 完美命中直接返回
                if (s > target)
                {
                    if (s - target < min_diff)
                    {
                        min_diff = s - target;
                        ans = s;
                    }
                    right--;
                }
                else
                {
                    if (target - s < min_diff)
                    {
                        min_diff = target - s;
                        ans = s;
                    }
                    left++;
                }
            }
        }
        return ans;
    }
};
// @lc code=end
