/*
 * @lc app=leetcode.cn id=3684 lang=cpp
 *
 * [3684] 至多 K 个不同元素的最大和
 */

// @lc code=start
class Solution
{
public:
    vector<int> maxKDistinct(vector<int> &nums, int k)
    {
        //[ 已经处理好的有效答案 ][ 可覆盖区域 ][ 尚未处理的元素 ]
        // 0                   slow          fast              n
        int n = nums.size();
        int slow = 0;
        // 升序（默认）
        // sort(nums.begin(), nums.end());

        // 升序
        // sort(nums.begin(), nums.end(), less<int>());

        // 降序
        // sort(nums.begin(), nums.end(), greater<int>());
        // 复习 · 先降序，再按第 26 题去重。这里 k 限制总个数，不是每个数的出现次数。
        // k = 2：[9, 9, 6, 4] -> [9 | 9 | 6, 4] -> [9, 6 | 6 | 4]。
        // 两条边界为 slow、fast。收满后剩余值不可能更大；不满 k 时按 slow 截断。
        sort(nums.begin(), nums.end(), greater<int>());
        for (int fast = 0; fast < n; fast++)
        {
            // 本质把不重复的最大几个元素提取出来
            if (slow == 0 || nums[fast] != nums[slow - 1])
            {
                nums[slow++] = nums[fast];
            }
            if (slow == k)
                break;
        }
        nums.resize(slow);
        return nums;
    }
};
// @lc code=end
