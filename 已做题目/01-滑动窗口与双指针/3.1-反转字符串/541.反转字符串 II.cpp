/*
 * @lc app=leetcode.cn id=541 lang=cpp
 *
 * [541] 反转字符串 II
 */

// @lc code=start
class Solution
{
public:
    string reverseStr(string s, int k)
    {
        int n = s.size();
        int legaltimes = n / (2 * k), illegalnums = n % (2 * k);
        // 直接按2k划分，获得正常情况的组数。交换范围0~k-1，k~2k-1
        for (int i = 0; i < legaltimes; i++)
        {
            // 只对前k个处理
            // 2k一组，所以left是0、2k、4k开始；right就是left+k-1
            int left = i * 2 * k, right = left + k - 1;
            while (left < right)
                swap(s[left++], s[right--]);
        }
        // 有剩余不满足2k的组
        if (illegalnums != 0)
        {
            int left = legaltimes * 2 * k;
            int right = 0;
            // 最后一组的左边界已经固定，主要是按情况分右边界
            if (illegalnums < k)
                right = n - 1;
            else
                right = left + k - 1;
            while (left < right)
                swap(s[left++], s[right--]);
        }
        return s;
    }
};
// @lc code=end
