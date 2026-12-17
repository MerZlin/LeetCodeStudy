/*
 * @lc app=leetcode.cn id=283 lang=cpp
 *
 * [283] 移动零
 */

// @lc code=start
class Solution
{
public:
    void moveZeroes(vector<int> &nums)
    {
        //[ 已经处理好的有效答案 ][ 可覆盖区域 ][ 尚未处理的元素 ]
        // 0                   slow          fast              n
        int n = nums.size();
        int slow = 0;
        // 复习 · 先压缩，再补齐。被挤掉的都是 0，可以统一重建，不必逐个交换。
        // [0, 1, 0, 3] -> [1, 3 | 0, 3] -> [1, 3 | 0, 0]，竖线是 slow。
        // 按读取顺序写入，1 仍在 3 前面；与第 27 题不同，尾部也属于答案。
        // 把非零的统计好，slow就是所有非零元素的个数
        for (int fast = 0; fast < n; fast++)
        {
            if (nums[fast] != 0)
                nums[slow++] = nums[fast];
        }
        // [slow, n) 里可能还有旧值，必须主动补零。
        for (int i = slow; i < n; i++)
            nums[i] = 0;
        return;
    }
};
// @lc code=end
