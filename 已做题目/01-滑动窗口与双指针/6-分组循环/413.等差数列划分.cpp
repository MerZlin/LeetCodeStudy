/*
 * @lc app=leetcode.cn id=413 lang=cpp
 *
 * [413] 等差数列划分
 */

// @lc code=start
class Solution
{
public:
    int numberOfArithmeticSlices(vector<int> &nums)
    {
        int n = nums.size();
        int pre = 0, cur = 0;
        int count = 0, ans = 0;
        for (int i = 1; i < n; i++)
        {
            // count统计差值个数，长度=count+1
            cur = nums[i] - nums[i - 1];
            if (i > 1 && cur != pre)
            {
                count = 0;
            }
            count++;
            pre = cur;
            // 1 2 3 ==》 count=2，ans += 1
            // 1 2 3 4 ==》 count=3，ans+= 2
            // 和之前一样，每多一个，增强之前总数-1个
            // 因为这里是三个起算，所以对称要少一个
            if (count >= 2)
                ans += count - 1;
        }
        return ans;
    }
};
// @lc code=end
