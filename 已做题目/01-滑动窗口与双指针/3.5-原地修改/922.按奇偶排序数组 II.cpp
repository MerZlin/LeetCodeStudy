/*
 * @lc app=leetcode.cn id=922 lang=cpp
 *
 * [922] 按奇偶排序数组 II
 */

// @lc code=start
class Solution
{
public:
    vector<int> sortArrayByParityII(vector<int> &nums)
    {
        int n = nums.size();
        int slow = 0;
        //[ 已经确认正确的区域 ][ 暂时搁置的区域 ][ 尚未检查的区域 ]
        // 0                 slow             fast              n
        for (int fast = 0; fast < n; fast++)
        {
            // 同号即为满足条件的情况，进行保存
            if ((nums[fast] % 2) == (slow % 2))
            {
                swap(nums[slow], nums[fast]);
                slow++;
                // 复习 · 第 905 题只分两组，这里每个下标都有自己的奇偶要求。
                // [1, 2, 4, 6, 3, 5] -> [2, 1, 4, 6, 3, 5]，此时 slow == fast == 1。
                // [0, slow) 已确认 | [slow, fast] 待检查 | (fast, n) 未读。
                // 换回来的 1 恰好符合下标 1，所以 slow 应前进到 2。用 < 就漏检了。
                // 若换回来的值不符合要求，停在这里，等后面的 fast 找到合适的值。
                while (slow <= fast)
                {
                    if ((nums[slow] % 2) == (slow % 2))
                        slow++;
                    else
                        break;
                }
            }
        }
        return nums;
    }
};
// @lc code=end
