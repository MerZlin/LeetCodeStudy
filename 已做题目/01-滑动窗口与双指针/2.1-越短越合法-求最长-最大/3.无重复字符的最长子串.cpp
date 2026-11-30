/*
 * @lc app=leetcode.cn id=3 lang=cpp
 *
 * [3] 无重复字符的最长子串
 */

// @lc code=start
class Solution
{
public:
    int lengthOfLongestSubstring(string s)
    {
        int left = 0, maxlen = 0;
        unordered_map<char, int> hashmap;
        for (int right = 0; right < s.size(); right++)
        {
            hashmap[s[right]]++;
            // 遇到右侧重复了，则左侧一直删到没有和右侧一样的
            while (hashmap[s[right]] > 1)
            {
                hashmap[s[left++]]--;
            }
            maxlen = max(maxlen, right - left + 1);
        }
        return maxlen;
    }
};
// @lc code=end
