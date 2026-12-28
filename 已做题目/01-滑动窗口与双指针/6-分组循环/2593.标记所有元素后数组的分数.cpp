/*
 * @lc app=leetcode.cn id=2593 lang=cpp
 *
 * [2593] 标记所有元素后数组的分数
 */

// @lc code=start
class Solution
{
public:
    long long findScore(vector<int> &nums)
    {
        // 分组循环的本质，是找到一段具有共同性质的连续区间，利用这个性质批量解决问题。
        long long ans = 0;
        int n = nums.size();
        // 本质上是先找到局部最小值
        // 有没有可能局部最小值会被标记？
        // 不会，因为它左右两边大的内容不会先被选到
        // 所以局部最小值不会被标记
        // 问题就转化成找出局部最小值
        // 但光找局部最小还不够，如果是严格递减，就会漏内容
        for (int i = 0; i < n; i += 2)
        {
            // 记录当前组的起点
            int start = i;

            // 1. 寻找连续严格递减区间
            while (i + 1 < n && nums[i] > nums[i + 1])
            {
                i++;
            }

            // 2. 从右向左，隔一个取一个
            for (int j = i; j >= start; j -= 2)
            {
                ans += nums[j];
            }

            // 3. 外层 i += 2，跳过被标记的右邻居
        }

        return ans;
    }
};
// @lc code=end
