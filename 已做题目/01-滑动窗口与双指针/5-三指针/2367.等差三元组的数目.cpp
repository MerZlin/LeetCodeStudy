/*
 * @lc app=leetcode.cn id=2367 lang=cpp
 *
 * [2367] 等差三元组的数目
 */

// @lc code=start
class Solution
{
public:
    int arithmeticTriplets(vector<int> &nums, int diff)
    {
        int n = nums.size();
        int i = 0, j = 1, k = 2;
        int ans = 0;
        // 三指针解法的本质其实就是固定一个指针，让另外两个指针根据大小关系同向滑动。
        // 条件关系转化：
        // nums[i] + diff == nums[j] 且 nums[j] + diff == nums[k]
        // 也就是说我们固定i，每次先找j，再去推k就行了
        // 因为严格递增，所以i、j、k不会回头，每个指针只遍历n遍
        for (int i = 0; i < n - 2; i++)
        {
            // 要注意k的边界问题;先找j，直到找到==nums[i]+diff的j，否则遍历完
            while (k < n && nums[j] < nums[i] + diff)
            {
                j++;
                // j追上k了，就让k往后
                if (j == k)
                    k++;
            }
            while (k < n && nums[k] < nums[j] + diff)
            {
                // 同理，让k和j之间的距离也刚好为diff，否则遍历完
                k++;
            }
            // 在不出界的情况下判断条件，满足则记录
            if (k < n && nums[j] == nums[i] + diff && nums[k] == nums[j] + diff)
                ans++;
        }
        return ans;
    }
};
// @lc code=end
