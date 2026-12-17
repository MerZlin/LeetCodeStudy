/*
 * @lc app=leetcode.cn id=905 lang=cpp
 *
 * [905] 按奇偶排序数组
 */

// @lc code=start
class Solution
{
public:
    vector<int> sortArrayByParity(vector<int> &nums)
    {
        // 快慢指针的本质并不是删除元素，而是通过维护不同区域的性质，将已经处理的数据和未处理的数据划分开来。
        //[ 已经处理好的偶数 ][ 已经处理好的奇数 ][ 尚未处理的元素 ]
        // 0               slow               fast             n
        int n = nums.size();
        int slow = 0;
        for (int fast = 0; fast < n; fast++)
        {
            // 复习 · 交换分区：读到 2 时，[ | 3, 1 | 2, 4] -> [2 | 1, 3 | 4]。
            // 直接覆盖会丢掉 3。交换后为什么 fast 能前进？换回的 3 已知是奇数。
            // 若 slow == fast，偶数本就在目标位置，自己和自己交换也成立。
            // slow只维护偶数
            if (nums[fast] % 2 == 0)
            {
                swap(nums[slow], nums[fast]);
                slow++;
            }
        }
        return nums;
    }
};
// @lc code=end
