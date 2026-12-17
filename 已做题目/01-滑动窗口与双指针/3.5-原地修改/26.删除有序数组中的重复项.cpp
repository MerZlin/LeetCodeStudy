/*
 * @lc app=leetcode.cn id=26 lang=cpp
 *
 * [26] 删除有序数组中的重复项
 */

// @lc code=start
class Solution
{
public:
    int removeDuplicates(vector<int> &nums)
    {
        int slow = 0;
        int n = nums.size();
        //[ 已经处理好的有效答案 ][ 可覆盖区域 ][ 尚未处理的元素 ]
        //0                   slow          fast              n
        // 复习 · 正向压缩：slow 是已保留的个数，也是下一次写入的下标。
        // [1 | 1 | 2, 3] -> [1, 2 | 2 | 3]，竖线依次是 slow、fast。
        // 读到 2 时只和答案末尾的 1 比。每读一个数最多写一次，slow 不会越过 fast。
        for (int fast = 0; fast < n; fast++)
        {
            // 有序保证相同的值连续出现。slow 为 0 时先保留首项，不访问 nums[-1]。
            if (slow == 0 || nums[fast] != nums[slow - 1])
                nums[slow++] = nums[fast];
        }
        return slow;
    }
};
// @lc code=end
