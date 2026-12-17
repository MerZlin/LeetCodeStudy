/*
 * @lc app=leetcode.cn id=3940 lang=cpp
 *
 * [3940] 限制有序数组中的元素出现次数
 */

// @lc code=start
class Solution
{
public:
    vector<int> limitOccurrences(vector<int> &nums, int k)
    {
        int n = nums.size();
        int slow = 0;
        vector<int> ans;
        // 复习 · 第 80 题的 k 次版本。这里写入新数组 ans，slow 始终等于 ans.size()。
        // k = 2：ans = [1, 1, 2 |]，再读 2，看倒数第 2 个数 1，保留。
        //        ans = [1, 1, 2, 2 |]，再读 2，倒数第 2 个数是 2，跳过。
        // 原地版本只需改为比较 nums[slow-k]、写入 nums[slow]，最后 resize(slow)。
        for (int fast = 0; fast < n; fast++)
        {
            // 填入
            if (slow < k || nums[fast] != ans[slow - k])
            {
                ans.push_back(nums[fast]);
                slow++;
            }
        }
        return ans;
    }
};
// @lc code=end
