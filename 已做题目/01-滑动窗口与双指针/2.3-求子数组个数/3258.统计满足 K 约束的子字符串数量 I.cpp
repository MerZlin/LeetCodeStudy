/*
 * @lc app=leetcode.cn id=3258 lang=cpp
 *
 * [3258] 统计满足 K 约束的子字符串数量 I
 */

// @lc code=start
class Solution
{
public:
    int countKConstraintSubstrings(string s, int k)
    {
        int cnt0 = 0, cnt1 = 0;
        int left = 0, ans = 0;
        for (int right = 0; right < s.size(); right++)
        {
            // in
            cnt1 += s[right] - '0' ? 1 : 0;
            cnt0 += s[right] - '0' ? 0 : 1;
            // update; 两个有一个满足就不会更新
            while (cnt1 > k && cnt0 > k)
            {
                // out
                cnt1 -= s[left] - '0' ? 1 : 0;
                cnt0 -= s[left] - '0' ? 0 : 1;
                left++;
            }
            // 如果left跑到right后面了也只会+0
            ans += right - left + 1;
        }
        return ans;
    }
};
// @lc code=end
