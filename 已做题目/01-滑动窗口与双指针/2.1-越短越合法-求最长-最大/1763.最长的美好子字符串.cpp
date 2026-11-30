/*
 * @lc app=leetcode.cn id=1763 lang=cpp
 *
 * [1763] 最长的美好子字符串
 */

// @lc code=start
class Solution
{
public:
    string longestNiceSubstring(string s)
    {
        /*暴力法
        int n = s.size();
        int maxPos = 0;
        int maxLen = 0;
        //因为最大只有100个字符，可以暴力法，从每一位开始进行检测
        for (int i = 0; i < n; ++i) {
            int lower = 0;
            int upper = 0;
            //按位来记录26种字符的存在情况
            for (int j = i; j < n; ++j) {
                if (islower(s[j])) {
                    lower |= 1 << (s[j] - 'a');
                } else {
                    upper |= 1 << (s[j] - 'A');
                }
                if (lower == upper && j - i + 1 > maxLen) {
                    maxPos = i;
                    maxLen = j - i + 1;
                }
            }
        }
        return s.substr(maxPos, maxLen);
        */
        // 滑动窗口法
        int maxPos = 0, maxLen = 0;

        // 对目标字符种类数的一次探索。
        auto check = [&](int typeNum)
        {
            vector<int> lowerCnt(26);
            vector<int> upperCnt(26);
            int cnt = 0;
            for (int l = 0, r = 0, total = 0; r < s.size(); ++r)
            {
                // 统计右边
                // 统一转小写获得序号
                int idx = tolower(s[r]) - 'a';
                // 记录该字母的大小写计数
                if (islower(s[r])) // 小写情况
                {
                    ++lowerCnt[idx];
                    // 如果刚满足要求情况，记录满足要求的字符种类数量
                    if (lowerCnt[idx] == 1 && upperCnt[idx] > 0)
                        ++cnt;
                }
                else // 大写情况
                {
                    ++upperCnt[idx];
                    if (upperCnt[idx] == 1 && lowerCnt[idx] > 0)
                        ++cnt;
                }
                // 记录窗口内所有见过字符种类数，已满足要求的就不重复记录
                total += (lowerCnt[idx] + upperCnt[idx]) == 1 ? 1 : 0;

                // 收缩左边；类至少K个重复字符题目的思路，按目标字符串字符类别数进行挑选，一轮遍历为N，26次也就是26N
                while (total > typeNum)
                {
                    // 获得最左侧要删除的字符的序号
                    idx = tolower(s[l]) - 'a';
                    // 去掉只剩1个的字母
                    total -= (lowerCnt[idx] + upperCnt[idx]) == 1 ? 1 : 0;
                    if (islower(s[l]))
                    {
                        --lowerCnt[idx];
                        // 刚好去掉满足要求的字母就减少统计记录
                        if (lowerCnt[idx] == 0 && upperCnt[idx] > 0)
                            --cnt;
                    }
                    else
                    {
                        --upperCnt[idx];
                        if (upperCnt[idx] == 0 && lowerCnt[idx] > 0)
                            --cnt;
                    }
                    ++l;
                }
                // 满足本次要求的情况，就进行更新
                if (cnt == typeNum && r - l + 1 > maxLen)
                {
                    maxPos = l;
                    maxLen = r - l + 1;
                }
            }
        };

        int mask = 0;
        // 利用二进制来获取有几种字母
        for (char &ch : s)
            mask |= 1 << (tolower(ch) - 'a');
        int types = __builtin_popcount(mask); // 二进制1的个数转int
        // 最多就types种，所以从0~types，减少遍历次数
        for (int i = 1; i <= types; ++i)
        {
            check(i);
        }
        return s.substr(maxPos, maxLen);
    }
};
// @lc code=end
