/*
 * @lc app=leetcode.cn id=978 lang=cpp
 *
 * [978] 最长湍流子数组
 */

// @lc code=start
class Solution
{
public:
    int maxTurbulenceSize(vector<int> &arr)
    {
        int n = arr.size();
        // 0--＞，1--=，2--＜
        int pre = 1, cur = 0;
        int count = 0, ans = 1;
        for (int i = 0; i < n - 1; i++)
        {
            if (arr[i] > arr[i + 1])
                cur = 0;
            else if (arr[i] == arr[i + 1])
                cur = 1;
            else
                cur = 2;

            // 核心逻辑：对于特殊情况的中断，需要完全清空count
            // 因为count是对每次i进行统计的，所以=右边的内容留着后续i处理
            // 其他两个，一个是正常处理，一个是以新i为头重开组
            if (cur == 1) // 相等，彻底中断
                count = 0;
            else if (abs(pre - cur) == 2) // 交替，延续上一组
                count++;
            else // 同方向或首次有效比较，重新开组
                count = 1;

            // 符号关系需要随着循环一直推进
            pre = cur;
            // count+1的意思是，已经遍历了count个，加一个i+1
            ans = max(ans, count + 1);
        }
        return ans;
    }
};
// @lc code=end
