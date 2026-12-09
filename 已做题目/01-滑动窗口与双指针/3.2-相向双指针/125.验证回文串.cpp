/*
 * @lc app=leetcode.cn id=125 lang=cpp
 *
 * [125] 验证回文串
 */

// @lc code=start
class Solution
{
public:
    bool isword(char ch)
    {
        ch = tolower(ch);
        return ((ch <= 'z') && (ch >= 'a')) || ((ch >= '0') && (ch <= '9'));
    }
    bool isPalindrome(string s)
    {
        int left = 0, right = s.size() - 1;
        while (left < right)
        {
            if (!isword(s[left]))
            {
                left++;
                continue;
            }
            if (!isword(s[right]))
            {
                right--;
                continue;
            }
            if (tolower(s[left]) != tolower(s[right]))
                return false;
            left++;
            right--;
        }
        return true;
    }
};
// @lc code=end
