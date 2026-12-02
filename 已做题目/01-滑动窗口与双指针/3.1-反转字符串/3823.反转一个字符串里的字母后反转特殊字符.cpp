/*
 * @lc app=leetcode.cn id=3823 lang=cpp
 *
 * [3823] 反转一个字符串里的字母后反转特殊字符
 */

// @lc code=start
class Solution
{
public:
    bool isword(char ch)
    {
        if (ch >= 'a' && ch <= 'z')
            return true;
        return false;
    }
    string reverseByType(string s)
    {
        int left = 0, right = s.size() - 1;
        // 先解决字母
        while (left < right)
        {
            while (left < right && !isword(s[left]))
                left++;
            while (left < right && !isword(s[right]))
                right--;
            swap(s[left++], s[right--]);
        }
        left = 0, right = s.size() - 1;
        // 再解决特殊符号
        while (left < right)
        {
            while (left < right && isword(s[left]))
                left++;
            while (left < right && isword(s[right]))
                right--;
            swap(s[left++], s[right--]);
        }
        return s;
    }
};
// @lc code=end
