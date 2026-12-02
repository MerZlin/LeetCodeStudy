/*
 * @lc app=leetcode.cn id=557 lang=cpp
 *
 * [557] 反转字符串中的单词 III
 */

// @lc code=start
class Solution
{
public:
    string reverseWords(string s)
    {
        int left = 0;
        for (int right = 0; right < s.size(); right++)
        {
            if (s[right] == ' ' || right == s.size() - 1)
            {
                // 如果是最后一位,后面就为false，对应0；其余时刻为1
                int flag = right - (int)(right != s.size() - 1);
                while (left < flag)
                    swap(s[left++], s[flag--]);
                left = right + 1;
            }
        }
        return s;
    }
};
// @lc code=end
