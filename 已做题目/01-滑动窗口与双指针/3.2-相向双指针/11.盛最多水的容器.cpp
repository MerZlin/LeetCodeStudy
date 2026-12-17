/*
 * @lc app=leetcode.cn id=11 lang=cpp
 *
 * [11] 盛最多水的容器
 */

// @lc code=start
class Solution
{
public:
    int maxArea(vector<int> &height)
    {
        int n = height.size();
        int left = 0, right = n - 1;
        int ans = 0;
        while (left < right)
        {
            int flag = min(height[left], height[right]) * (right - left);
            if (flag > ans)
                ans = flag;
            if (height[left] < height[right])
                left++;
            else
                right--;
            // 两边相等时，如果已经是最大值，则不管移动哪边都不会比这个大
            // 如果还不是最大值，说明里面还有两个比这两边都要大的两个边，因为横轴变短了，只能让两边更大。
            // 而如果只有一边大，都是让小的那边移动。
        }
        return ans;
    }
};
// @lc code=end
