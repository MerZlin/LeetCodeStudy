/*
 * @lc app=leetcode.cn id=3090 lang=cpp
 *
 * [3090] 每个字符最多出现两次的最长子字符串
 */

// @lc code=start
class Solution
{
public:
    int maximumLengthSubstring(string s)
    {
        int left = 0, maxlen = 0;
        unordered_map<char, int> hashmap;
        for (int right = 0; right < s.size(); right++)
        {
            // 入
            hashmap[s[right]]++;
            // 每次进入一个就会进行一次判断，如果超了就会及时进行处理
            // 更新（判断+纠正）
            while (hashmap[s[right]] > 2)
            {
                hashmap[s[left++]]--;
            }
            maxlen = max(maxlen, right - left + 1);
        }
        return maxlen;
    }
};
// @lc code=end
