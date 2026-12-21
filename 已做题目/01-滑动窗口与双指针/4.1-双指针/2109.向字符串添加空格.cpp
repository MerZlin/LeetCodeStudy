/*
 * @lc app=leetcode.cn id=2109 lang=cpp
 *
 * [2109] 向字符串添加空格
 */

// @lc code=start
class Solution
{
public:
    string addSpaces(string s, vector<int> &spaces)
    {
        int iflag = 0, nspaces = spaces.size();
        string ans;
        for (int i = 0; i < s.size(); i++)
        {
            // 先看space数组
            if (iflag < nspaces && i == spaces[iflag])
            {
                ans += ' ';
                iflag++;
            }
            // 正常加其他字母
            ans += s[i];
        }
        return ans;
    }
};
// @lc code=end
