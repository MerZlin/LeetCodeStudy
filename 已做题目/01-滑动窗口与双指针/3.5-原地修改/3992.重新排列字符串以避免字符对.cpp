/*
 * @lc app=leetcode.cn id=3992 lang=cpp
 *
 * [3992] 重新排列字符串以避免字符对
 */

// @lc code=start
class Solution {
public:
    string rearrangeString(string s, char x, char y) {
        int n = s.size();
        int slow = 0;
        for (int fast = 0; fast < n;fast++)
        {
            //把y放到最前面
            if(s[fast]==y)
            {
                swap(s[slow++], s[fast]);
            }
        }
        return s;
    }
};
// @lc code=end
