/*
 * @lc app=leetcode.cn id=917 lang=cpp
 *
 * [917] 仅仅反转字母
 */

// @lc code=start
class Solution
{
public:
    bool isword(char ch)
    {
        ch = tolower(ch);
        return (ch >= 'a') && (ch <= 'z');
    }
    string reverseOnlyLetters(string s)
    {
        int left = 0, right = s.size() - 1;
        while (left < right)
        {
            // 不是字母就跳过，遇到字母停下
            while (left < right && !isword(s[left]))
                left++;
            while (left < right && !isword(s[right]))
                right--;
            if (left < right) // 对于重叠情况就不处理了
                swap(s[left++], s[right--]);
        }
        return s;
    }
};
// @lc code=end
