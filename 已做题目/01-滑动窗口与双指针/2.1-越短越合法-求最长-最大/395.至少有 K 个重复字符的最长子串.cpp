/*
 * @lc app=leetcode.cn id=395 lang=cpp
 *
 * [395] 至少有 K 个重复字符的最长子串
 */

// @lc code=start
class Solution
{
public:
    int longestSubstring(string s, int k)
    {
        int n = s.size();
        int ans = 0;
        // 最多26种合法，对每种可能的类型都进行一次判断，总共26*N次。根据窗口内应该有的字母数量进行遍历
        for (int count = 1; count <= 26; count++)
        {
            int valid = 0, left = 0;
            int count_cur = 0;
            int cnt[26] = {0};
            // right总共n次，left总共n次，所以是O（n）
            for (int right = 0; right < n; right++)
            {
                // 每个遇到过的加一下统计
                if (cnt[s[right] - 'a']++ == 0)
                    count_cur++; // 对没遇到的单独统计一下总共遇到了几种不同的
                // 遇到过而且满足条件的就记录一下合法个数
                if (cnt[s[right] - 'a'] == k)
                    valid++;
                // 如果不同类型的总数要比本次测试的多，就进行窗口整理
                while (count_cur > count)
                {
                    // 不断删除最左边，刚好删掉合法的就同步一下合法变量
                    if (cnt[s[left] - 'a']-- == k)
                        valid--;
                    // 删完了就同步一下总数直到满足要求
                    if (cnt[s[left] - 'a'] == 0)
                        count_cur--;
                    left++;
                }
                // 窗口内为目标测试种类字母数的情况下，判断是否合法，合法就比较，不合法就继续
                if (valid == count)
                    ans = max(ans, right - left + 1);
            }
        }
        return ans;
    }
};
// @lc code=end
