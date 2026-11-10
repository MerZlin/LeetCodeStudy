/*
 * @lc app=leetcode.cn id=1456 lang=cpp
 *
 * [1456] 定长子串中元音的最大数目
 */

// @lc code=start
class Solution
{
public:
    int maxVowels(string s, int k)
    {
        int max = 0, length = 0;
        // 只考虑所有元音在左的情况，如果都没有，最后也只是0.
        for (int i = 0; i < s.size() - k + 1; i++)
        {
            // if内直接进行了该元音在左的一组情况
            if (s[i] == 'a' || s[i] == 'e' || s[i] == 'i' || s[i] == 'o' || s[i] == 'u')
            {
                for (int j = 0; j < k; j++)
                {
                    if (s[i + j] == 'a' || s[i + j] == 'e' || s[i + j] == 'i' || s[i + j] == 'o' || s[i + j] == 'u')
                        length++;
                    if (length > max)
                        max = length;
                }
                length = 0; // 归零交给下一组
            }
            // 剪枝，避免全元音浪费时间
            if (max == k)
                return max;
        }
        // 对于最后一个元音在左可能不满k个的情况，直接遍历
        length = 0;
        for (int i = s.size() - k; i < s.size(); i++)
        {
            if (s[i] == 'a' || s[i] == 'e' || s[i] == 'i' || s[i] == 'o' || s[i] == 'u')
            {
                length++;
            }
        }
        if (length > max)
            max = length;
        return max;
    }
};
// @lc code=end
