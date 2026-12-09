/*
 * @lc app=leetcode.cn id=633 lang=cpp
 *
 * [633] 平方数之和
 */

// @lc code=start
class Solution
{
public:
    bool judgeSquareSum(int c)
    {
        if (c <= 2)
            return true;
        // 最大根号C，因为根号C方+0就=c
        long long left = 0, right = sqrt(c);
        while (left <= right)
        {
            if (left * left > c)
                return false;
            if (right * right > c)
            {
                right--;
                continue;
            }
            // right*right<=c
            if (left * left + right * right < c)
                left++;
            else if (left * left + right * right > c)
                right--;
            else
                return true;
        }
        return false;
    }
};
// @lc code=end
