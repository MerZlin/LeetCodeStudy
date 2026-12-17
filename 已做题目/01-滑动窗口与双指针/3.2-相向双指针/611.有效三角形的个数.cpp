/*
 * @lc app=leetcode.cn id=611 lang=cpp
 *
 * [611] 有效三角形的个数
 */

// @lc code=start
class Solution
{
public:
    int triangleNumber(vector<int> &nums)
    {
        int n = nums.size();
        int ans = 0, nzero = 0;
        if (n < 3)
            return ans;
        sort(nums.begin(), nums.end());
        for (; nzero < n && nums[nzero] == 0; nzero++)
            ;
        // 固定最大边，找小边
        for (int i = n - 1; i > 1; i--)
        {
            int left = nzero, right = i - 1;
            if (nums[right] == 0)
                continue;
            while (left < right)
            {
                // 两边和需要大于第三边
                if (nums[right] + nums[left] <= nums[i])
                    left++;
                else
                {
                    // right处的边都统计了，往前走，统计下一个right边
                    ans += right - left;
                    right--;
                }
            }
        }
        return ans;
    }
};
// @lc code=end
