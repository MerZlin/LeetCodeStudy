/*
 * @lc app=leetcode.cn id=2000 lang=cpp
 *
 * [2000] 反转单词前缀
 */

// @lc code=start
class Solution
{
public:
    string reversePrefix(string word, char ch)
    {
        int left = 0, right = -1;
        for (int i = 0; i < word.size(); i++)
        {
            if (word[i] == ch)
            {
                right = i;
                break;
            }
        }
        if (right == -1)
            return word;
        while (left < right)
        {
            swap(word[left++], word[right--]);
        }
        return word;
    }
};
// @lc code=end
