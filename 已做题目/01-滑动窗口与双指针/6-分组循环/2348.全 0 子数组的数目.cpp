/*
 * @lc app=leetcode.cn id=2348 lang=cpp
 *
 * [2348] 全 0 子数组的数目
 */

// @lc code=start
class Solution
{
public:
    long long zeroFilledSubarray(vector<int> &nums)
    {
        long long ans = 0;
        int n = nums.size();
        int count = 0, i = 0;
        for (i = 0; i < n; i++)
        {
            // 中断清零；遇到非零则count一直为0
            // 只有0区间count才会有计数
            if (i > 0 && nums[i] != 0)
                count = 0;
            if (nums[i] == 0)
            {
                count++;
                // 0 -- 1种，0
                // 00 -- 2种，新0，00
                // 000 -- 3种，新0，新00，000
                // 0000 -- 4种，新0，新的00，新的000，0000
                // 每新增一个0，可以看作是右边count-1个复制了一遍原左边count-1个，加上最后一个整体的，合计count个
                ans += count;
            }
        }
        return ans;
    }
};
// @lc code=end
