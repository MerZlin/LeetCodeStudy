/*
 * @lc app=leetcode.cn id=27 lang=cpp
 *
 * [27] 移除元素
 */

// @lc code=start
class Solution
{
public:
    int removeElement(vector<int> &nums, int val)
    {
        int n = nums.size();
        int slow = 0;
        // 复习 · 正向压缩：能丢掉的是 val，不是它后面的数。
        // [已保留 | 可覆盖 | 未读]，两条边界依次是 slow、fast。
        // val = 3：[3, 2, 2, 3] -> [2 | 2 | 2, 3] -> [2, 2 | 2, 3 |]。
        // 只看前 slow 个数。返回 2 即可，尾部不必清空或逐个 erase。
        for (int fast = 0; fast < n; fast++)
        {
            // 遇到不等的就是符合的结果
            if (nums[fast] != val)
                nums[slow++] = nums[fast];
        }
        return slow;
    }
};
// @lc code=end
