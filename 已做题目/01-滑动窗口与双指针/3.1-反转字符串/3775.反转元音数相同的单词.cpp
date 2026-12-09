/*
 * @lc app=leetcode.cn id=3775 lang=cpp
 *
 * [3775] 反转元音数相同的单词
 */

// @lc code=start
class Solution
{
public:
    bool isyuanyin(char ch)
    {
        return (ch == 'a') || (ch == 'e') || (ch == 'i') || (ch == 'o') || (ch == 'u');
    }
    string reverseWords(string s)
    {
        int left = 0, sum = -1, flag = 0;
        for (int i = 0; i < s.size(); i++)
        {
            if (isyuanyin(s[i]))
                flag++;
            // 单词结束的两种情况
            if (s[i] == ' ' || i == s.size() - 1)
            {
                // 第一次进就是统计个数
                if (sum == -1)
                {
                    sum = flag;
                    flag = 0;
                    left = i + 1;
                    continue;
                }
                // 对后续单词。只对满足的反转
                if (flag == sum)
                {
                    // 后面的在最后一位时为0，其余时候为1
                    int right = i - (int)(i != s.size() - 1);
                    while (left < right)
                        swap(s[left++], s[right--]);
                }
                flag = 0; // 每组单词处理完就清零，并把left放到下一个单词开头
                left = i + 1;
            }
        }
        return s;
    }
};
// @lc code=end
