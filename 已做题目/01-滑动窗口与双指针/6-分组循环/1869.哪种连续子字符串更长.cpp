/*
 * @lc app=leetcode.cn id=1869 lang=cpp
 *
 * [1869] 哪种连续子字符串更长
 */

// @lc code=start
class Solution
{
public:
    bool checkZeroOnes(string s)
    {
        int n = s.size();
        int len[2] = {0};
        int i = 0;
        // 减少最后越界检测
        int count = 0;
        // 减少越界风险
        for (int i = 0; i < n; i++)
        {
            if (i > 0 && s[i] != s[i - 1])
                count = 0; // 被打断就清零
            count++;       // 如果没打断就正常统计；打断了就从本位开始重新算
            int flag = s[i] - '0';
            len[flag] = max(len[flag], count); // 每进一个字符更新一次
        }
        return len[0] < len[1];
    }
};
// @lc code=end
