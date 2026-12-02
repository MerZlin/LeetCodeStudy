/*
 * @lc app=leetcode.cn id=151 lang=cpp
 *
 * [151] 反转字符串中的单词
 */

// @lc code=start
class Solution
{
public:
    string reverseWords(string s)
    {
        // 1、整体反转使得单词顺序反转
        // 2、再对反转后的每个单词进行反转就能得到最终顺序
        // 3、关于空格，采用快慢指针，慢指针用来填单词，快指针用来找单词

        // 快慢指针
        int slow = 0, fast = 0;
        // 整体反转
        int left = 0, right = s.size() - 1;
        while (left < right)
            swap(s[left++], s[right--]);
        // 单个反转
        while (slow <= fast)
        {
            // 先找到单词,遇到非空格停下;对于&&，如果前面不满足就不会判后面的
            while (fast < s.size() && s[fast] == ' ')
                fast++;
            // 只有两种情况：1、说明后面全是空格且没有遇到非空格就出去了
            // 2、处理完了最后一个单词就出界了
            if (fast == s.size())
                break;
            // slow负责填单词
            // slow > 0说明不是第一个单词，补一个空格
            if (slow > 0)
                s[slow++] = ' ';

            // 填单词;遇到空格停下，说明填完了该单词了
            int start = slow; // 记录左边界，方便反转
            while (fast < s.size() && s[fast] != ' ')
                s[slow++] = s[fast++];
            // 到这里slow填了反转的单个单词，再进行反转得到正常单词
            right = slow - 1;
            while (start < right)
                swap(s[start++], s[right--]);
        }
        // 最后的slow在最终字符串右边界+1的位置，正好是字符串大小（坐标+1）
        s.resize(slow); // 利用重新设置大小的函数截断后面的内容
        return s;
    }
};
// @lc code=end
