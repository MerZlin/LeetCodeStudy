/*
 * @lc app=leetcode.cn id=524 lang=cpp
 *
 * [524] 通过删除字母匹配到字典里最长单词
 */

// @lc code=start
class Solution
{
public:
    string findLongestWord(string s, vector<string> &dictionary)
    {
        int m = s.size(), dsize = dictionary.size();
        // dictionary是子串
        string ans = "";
        for (int d = 0; d < dsize; d++)
        {
            int i = 0, j = 0;
            int n = dictionary[d].size();
            while (i < m && j < n)
            {
                if (s[i] == dictionary[d][j])
                {
                    i++;
                    j++;
                }
                else
                {
                    i++;
                }
            }
            // 子串找完了，说明是满足要求的
            if (j == n)
            {
                if (ans == "" || ans.size() < dictionary[d].size() || (ans.size() == dictionary[d].size() && (ans > dictionary[d])))
                    ans = dictionary[d];
            }
        }
        return ans;
    }
};
// @lc code=end
