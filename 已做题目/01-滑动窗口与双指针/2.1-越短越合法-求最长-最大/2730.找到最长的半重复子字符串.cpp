/*
 * @lc app=leetcode.cn id=2730 lang=cpp
 *
 * [2730] 找到最长的半重复子字符串
 */

// @lc code=start
class Solution
{
public:
    int longestSemiRepetitiveSubstring(string s)
    {
        // cnt用来记录关键统计内容;ans=1默认最小情况，也方面后续right操作
        int left = 0, ans = 1, cnt = 0;
        // 统计连续两个同样字母的出现次数
        for (int right = 1; right < s.size(); right++)
        {
            // 统计核心内容
            if (s[right] == s[right - 1])
                cnt++;
            // while代替判断，进行超出部分的清理，直到窗口内满足条件
            while (cnt > 1)
            {
                // 对于111的情况，是算作两组两个相同字符的
                if (s[left] == s[left + 1])
                    cnt--;
                left++;
            }
            // 更新
            ans = max(ans, right - left + 1);
        }
        return ans;
    }
};
// @lc code=end
