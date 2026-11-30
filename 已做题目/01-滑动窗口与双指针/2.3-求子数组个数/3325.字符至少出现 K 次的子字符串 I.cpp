/*
 * @lc app=leetcode.cn id=3325 lang=cpp
 *
 * [3325] 字符至少出现 K 次的子字符串 I
 */

// @lc code=start
class Solution
{
public:
    int numberOfSubstrings(string s, int k)
    {
        int left = 0, ans = 0;
        int cnt[26] = {0};
        for (int right = 0; right < s.size(); right++)
        {
            // in
            cnt[s[right] - 'a']++;
            // update;
            // 越长越合法，所以要让while结束时刚好不合法
            // 这样结束时的left左边的内容加上全是合法的
            // 所以每个right满足的合法内容数量为导致其刚好不合法的左边界以左的所有字符数
            while (cnt[s[right] - 'a'] >= k)
            {
                // out
                cnt[s[left++] - 'a']--;
            }
            // 此时的left是刚好不合法的子串的左边界，他左边加上就合法了
            ans += left; // left刚好是左边个数
        }
        return ans;
    }
};
// @lc code=end
