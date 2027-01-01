/*
 * @lc app=leetcode.cn id=374 lang=cpp
 *
 * [374] 猜数字大小
 */

// @lc code=start
/**
 * Forward declaration of guess API.
 * @param  num   your guess
 * @return 	     -1 if num is higher than the picked number
 *			      1 if num is lower than the picked number
 *               otherwise return 0
 * int guess(int num);
 */

class Solution
{
public:
    int guessNumber(int n)
    {
        int left = 0, right = n;
        // mid都会+-1，所以需要判断相等，
        while (left <= right)
        {
            // 直接相加会出界
            int mid = left + (right - left) / 2;
            // mid > ans，不满足，找mid-1
            if (guess(mid) < 0)
                right = mid - 1;
            // mid < ans，不满足，找mid+1
            else if (guess(mid) > 0)
                left = mid + 1;
            else
                return mid;
        }
        return left;
    }
};
// @lc code=end
