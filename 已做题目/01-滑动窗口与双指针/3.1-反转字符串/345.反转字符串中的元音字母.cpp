/*
 * @lc app=leetcode.cn id=345 lang=cpp
 *
 * [345] 反转字符串中的元音字母
 */

// @lc code=start
class Solution
{
public:
    bool isyuanyin(char ch)
    {
        ch = tolower(ch);
        return (ch == 'a') || (ch == 'e') || (ch == 'i') || (ch == 'o') || (ch == 'u');
    }
    string reverseVowels(string s)
    {
        int left = 0, right = s.size() - 1;
        while (left < right)
        {
            // 左边一直到第一个元音，右边一直到第一个元音
            while (left < right && !isyuanyin(s[left]))
                left++;
            while (left < right && !isyuanyin(s[right]))
                right--;
            // 都遇到了就交换；这里最多是left==right，和自己交换
            swap(s[left++], s[right--]); // 元音交换完进入下一个，避免后续循环卡死不动（上面两个while已经到达了）
        }
        return s;
    }
};
// @lc code=end
