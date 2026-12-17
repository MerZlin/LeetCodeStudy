/*
 * @lc app=leetcode.cn id=75 lang=cpp
 *
 * [75] 颜色分类
 */

// @lc code=start
class Solution
{
public:
    void sortColors(vector<int> &nums)
    {
        // [ 全是0 ][ 全是1 ][ 尚未处理的元素 ][ 全是2 ]
        // 0      slow    fast              right    n
        // 快慢指针和相向双指针的结合,交换分区
        // 交换之后，当前指针是否需要前进，取决于交换回来的元素是否已经处理过，而不是取决于是否发生了交换。
        int n = nums.size();
        int slow = 0, fast = 0, right = n - 1;
        // right那一位也是待处理的项，需要fast去遍历所有情况
        // 比如2 0 1，交换后 1 0 2的right=1，循环没法继续了
        while (fast <= right)
        {
            // case1:0,放左区
            if (nums[fast] == 0)
            {
                // 2都被放到右边去了，0丢到最左边，这里fast肯定是1
                swap(nums[slow++], nums[fast++]);
            }
            // case2:1
            else if (nums[fast] == 1)
            {
                fast++; // fast区都是1，正常扩展
            }
            // case3:2
            else
            {
                // 这里right都是未知的，所以交换后的fast需要进入下一轮比较
                swap(nums[fast], nums[right--]);
            }
        }
        return;
    }
};
// @lc code=end
