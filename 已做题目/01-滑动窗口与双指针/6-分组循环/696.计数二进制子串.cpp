/*
 * @lc app=leetcode.cn id=696 lang=cpp
 *
 * [696] 计数二进制子串
 */

// @lc code=start
class Solution
{
public:
    int countBinarySubstrings(string s)
    {
        // 不会处理最后一位的方式
        int n = s.size();
        int pre = 0, cur = 0;
        int ans = 0;

        for (int i = 0; i < n; i++)
        {
            cur++;

            // 到达字符串末尾，或者下一个字符发生变化
            // 对最后一位/折断处进行统计，进入最后一位就直接结算了
            if (i == n - 1 || s[i] != s[i + 1])
            {
                // 以变化边界为中心，往两边看，每加一位就是多一次统计
                // 比如000 111就是加3个子串，长度为2、4、6三种
                ans += min(pre, cur);
                pre = cur;
                cur = 0;
            }
        }

        return ans;
        /* 会对最后结算进行处理的方式
        int n = s.size();
        // 记录相邻两组的count
        int count[2] = {0};
        int flag = 0;
        int ans = 0;
        for (int i = 0; i < n; i++)
        {
            // 在s[i]处发生了变化
            if (i > 0 && s[i] != s[i - 1])
            {
                // 上一个元素统计完了，和上上个元素进行一次结算
                // 不能连续出现两次隔断，两次隔断就不是合法结果
                ans += min(count[0], count[1]);
                // 进行下标转换
                flag = (flag + 1) % 2;
                // 新变化到的元素从零统计
                // 保留上一个元素的计数
                count[flag] = 0;
            }
            // 统计当前相同的元素的计数
            count[flag]++;
        }
        // 对结束循环的i进行一次统计
        ans += min(count[0], count[1]);
        return ans;
        */
    }
};
// @lc code=end
