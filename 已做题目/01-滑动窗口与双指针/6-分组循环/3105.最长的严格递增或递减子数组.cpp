/*
 * @lc app=leetcode.cn id=3105 lang=cpp
 *
 * [3105] 最长的严格递增或递减子数组
 */

// @lc code=start
class Solution
{
public:
    int longestMonotonicSubarray(vector<int> &nums)
    {
        int n = nums.size();
        int count = 0;
        int pre = 0, cur = 0;
        int ans = 1;
        for (int i = 0; i < n - 1; i++)
        {
            if (nums[i] > nums[i + 1])
                cur = 0;
            else if (nums[i] == nums[i + 1])
                cur = 1;
            else
                cur = 2;

            // 当前位和后面位相等，本位已经没意义了，直接截断
            // 如果i==0就走了第一个判断，那也是目标结果
            if (cur == 1)
                count = 0;
            // 对于i==0，下面两个的结果都是一样的
            // 同号相加
            else if (cur == pre)
                count++;
            // 自己开新组，长度一定是2以上
            else
                count = 1;

            pre = cur;
            // 如果i+1和i+2相等，也没有影响，这里的+1会把i+1统计上
            // 每轮循环都进行更新
            ans = max(ans, count + 1);
        }
        return ans;
    }
};
// @lc code=end
