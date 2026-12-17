/*
 * @lc app=leetcode.cn id=2273 lang=cpp
 *
 * [2273] 移除字母异位词后的结果数组
 */

// @lc code=start
class Solution
{
public:
    bool isYiwei(string a, string b)
    {
        if (a == b)
            return true;
        sort(a.begin(), a.end());
        sort(b.begin(), b.end());
        return a == b;
    }
    vector<string> removeAnagrams(vector<string> &words)
    {
        int n = words.size();
        int slow = 0;
        // 复习 · 把第 26 题的“相等”换成“互为异位词”，只合并相邻的一组。
        // ["ab" | "ba" | "c", "ab"] -> ["ab", "c", "ab"]，两条边界为 slow、fast。
        // 跳过 "ba" 后，"c" 写入下标 1；最后的 "ab" 和 "c" 不同，依然要留。
        // isYiwei 排序的是副本，保留的单词拼写不变。相同单词也算异位词。
        for (int fast = 0; fast < n; fast++)
        {
            // 不是异位说明没重复,可以填入
            // 前slow个只填入最终结果，最后resize就行
            // 类似于26题只保留一个重复元素
            if (slow == 0 || !isYiwei(words[fast], words[slow - 1]))
            {
                words[slow++] = words[fast];
            }
        }
        words.resize(slow);
        return words;
    }
};
// @lc code=end
