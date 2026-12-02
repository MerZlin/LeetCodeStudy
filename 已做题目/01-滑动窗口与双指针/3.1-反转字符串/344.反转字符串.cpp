/*
 * @lc app=leetcode.cn id=344 lang=cpp
 *
 * [344] 反转字符串
 */

// @lc code=start
class Solution
{
public:
    void reverseString(vector<char> &s)
    {
        int left = 0, right = s.size() - 1;
        while (left < right)
        {
            swap(s[left++], s[right--]);
            // char flag = s[left];
            // s[left] = s[right];
            // s[right] = flag;
            // left++;
            // right--;
        }
        return;
    }
};
// @lc code=end
