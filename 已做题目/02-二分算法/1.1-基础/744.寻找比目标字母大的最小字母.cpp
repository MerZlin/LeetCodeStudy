/*
 * @lc app=leetcode.cn id=744 lang=cpp
 *
 * [744] 寻找比目标字母大的最小字母
 */

// @lc code=start
class Solution
{
public:
    int lower_bound(vector<char> &letters, char target)
    {
        int left = 0, right = letters.size();
        while (left < right)
        {
            int mid = left + (right - left) / 2;
            // 因为这里是问的大于target的字符，所以等于的要被跳过
            if (letters[mid] <= target)
                left = mid + 1;
            else
                right = mid;
        }
        return left;
    }
    char nextGreatestLetter(vector<char> &letters, char target)
    {
        int start = lower_bound(letters, target);
        if (start == letters.size())
            return letters[0];
        return letters[start];
    }
};
// @lc code=end
