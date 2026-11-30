/*
 * @lc app=leetcode.cn id=2062 lang=cpp
 *
 * [2062] 统计字符串中的元音子字符串
 */

// @lc code=start
class Solution
{
public:
    // 检查是不是元音
    bool isVowel(char c)
    {
        return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
    }
    int countVowelSubstrings(string word)
    {
        int start = 0, left = 0, cnt[26] = {0};
        int ans = 0, kinds = 0;
        for (int right = 0; right < word.size(); right++)
        {
            // in
            if (!isVowel(word[right]))
            {
                // 遇到辅音重置cnt数组，从新段开始计数和遍历
                memset(cnt, 0, sizeof(cnt));
                kinds = 0;
                start = left = right + 1;
                continue;
            }
            // 遇到元音了
            if (cnt[word[right] - 'a']++ == 0)
                kinds++;

            // update
            // 遇到辅音就截断，因为毫无用处。
            // 对于纯元音段，记录最左边的start，这样遍历到刚好不满足的时候
            // 就是越长越合理套路，其左边到截断边界都是满足的子串
            while (kinds == 5)
            {
                if (--cnt[word[left++] - 'a'] == 0)
                    kinds--;
            }
            ans += left - start; // 因为刚好不满足的时候left++了，所以这里不用+1
        }
        return ans;
    }
};
// @lc code=end
