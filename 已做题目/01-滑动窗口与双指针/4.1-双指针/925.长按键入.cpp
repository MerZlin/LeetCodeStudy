/*
 * @lc app=leetcode.cn id=925 lang=cpp
 *
 * [925] 长按键入
 */

// @lc code=start
class Solution
{
public:
    bool isLongPressedName(string name, string typed)
    {
        int n = name.size(), m = typed.size();
        int i = 1, j = 1;
        // 因为用到“上一个”，所以对第一个进行判断
        if (name[0] != typed[0])
            return false;
        // 正常遍历完肯定是i遍历完
        // 如果遇到缺的，i肯定会卡在那里
        while (i < n && j < m)
        {
            char x = name[i];
            char y = typed[j];
            if (x == y)
                i++;
            else if (y != name[i - 1]) // 连打的上一个肯定是i的上一个
                return false;
            j++;
        }
        // j只可能比i多，所以对剩下的j判断是否等于最后一个i就行
        while (j < m)
        {
            if (typed[j++] != name[i - 1])
                return false;
        }
        return i == n;
    }
};
// @lc code=end
