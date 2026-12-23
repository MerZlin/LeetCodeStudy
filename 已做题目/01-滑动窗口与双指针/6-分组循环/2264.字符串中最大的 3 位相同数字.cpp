/*
 * @lc app=leetcode.cn id=2264 lang=cpp
 *
 * [2264] 字符串中最大的 3 位相同数字
 */

// @lc code=start
class Solution
{
public:
    string largestGoodInteger(string num)
    {
        int n = num.size();
        string ans = "";
        int count = 0, i = 0;
        // 本质找连续子字符串
        for (i = 0; i < n; i++)
        {
            // 中断，清零
            if (i > 0 && num[i] != num[i - 1])
                count = 0;
            count++;
            if (count == 3)
            {
                // substr的第二位是长度，第一位是起始坐标
                string flag = num.substr(i - 2, 3);
                if (ans == "" || flag > ans)
                    ans = flag;
            }
        }
        return ans;
    }
};
// @lc code=end
