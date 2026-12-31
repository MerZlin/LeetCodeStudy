/*
 * @lc app=leetcode.cn id=69 lang=cpp
 *
 * [69] x 的平方根
 */

// @lc code=start
class Solution
{
public:
    int mySqrt(int x)
    {
        long long left = 0, right = x;

        while (left <= right)
        {
            long long mid = left + (right - left) / 2;
            // mid不满足，让right=mid-1
            if (mid * mid > x)
                right = mid - 1;
            // // mid 可能是答案，但还要继续找更大的合法值
            else
                left = mid + 1;
        }
        // right 最后停在最大的 mid，使得 mid * mid <= x
        // 如果最后right = mid - 1使得right==left，就是最大结果
        return right;
    }
};
// @lc code=end
