/*
 * @lc app=leetcode.cn id=80 lang=cpp
 *
 * [80] 删除有序数组中的重复项 II
 */

// @lc code=start
class Solution
{
public:
    int removeDuplicates(vector<int> &nums)
    {
        int n = nums.size();
        int slow = 0;
        //[ 已经处理好的有效答案 ][ 可覆盖区域 ][ 尚未处理的元素 ]
        // 0                   slow          fast              n

        // 复习 · 最多留两次。读完 [1,1,1,2] 后，再读最后一个 2：
        // [1, 1, 2 | 2 | 2]，slow = 3，fast = 4。下标 2 已被写成 2。
        // 看 slow-2 得到 1，应保留；看 fast-2 却得到 2，会错删。
        // 下面的思路 2 用答案末尾代替了思路 1 的计数器 sum。
        for (int fast = 0; fast < n; fast++)
        {
            // 有序：若当前值等于答案倒数第二个数，夹在中间的最后一个数也必然相等。
            if (slow < 2 || nums[fast] != nums[slow - 2])
                nums[slow++] = nums[fast];
        }
        return slow;
        /*思路1，利用sum统计
        int sum = 1;
        for (int fast = 0; fast < n; fast++)
        {
            // 首次填入
            if (slow == 0 || nums[fast] != nums[slow - 1])
            {
                nums[slow++] = nums[fast];
                sum = 1;
            }
            // 填入重复值
            else if (nums[fast] == nums[slow - 1])
            {
                if (sum >= 2)
                    continue;
                // 到这里都是sum=1，因为初次遇到已经填过
                nums[slow++] = nums[fast];
                sum++; // sum=2，不能再填了，所以上面要等于2就跳过
            }
        }
        return slow;*/
    }
};
// @lc code=end
