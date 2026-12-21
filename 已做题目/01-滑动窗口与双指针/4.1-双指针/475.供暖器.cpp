/*
 * @lc app=leetcode.cn id=475 lang=cpp
 *
 * [475] 供暖器
 */

// @lc code=start
class Solution
{
public:
    int findRadius(vector<int> &houses, vector<int> &heaters)
    {
        // int m = houses.size(), n = heaters.size();
        sort(houses.begin(), houses.end());
        sort(heaters.begin(), heaters.end());
        int n = heaters.size();
        int j = 0;
        int ans = 0;

        // 类似于暴力法取最小必要半径的最大值，对遍历进行优化
        for (int x : houses)
        {
            // 整个while找离当前x最近的j，遇到最近的会停下
            // 寻找距离当前房子最近的供暖器
            while (j + 1 < n &&
                   abs(x - heaters[j + 1]) <= abs(x - heaters[j]))
            {
                // 当x离j+1更近的时候，后面的x离j更远，所以j++不会影响前面的
                // 而且这样j只会移动n次
                j++;
            }

            // 所有房子的最小必要半径中取最大值
            ans = max(ans, abs(x - heaters[j]));
        }

        return ans;
        /*暴力法
        int ans = 0;
        for (int x : houses)
        {
            int minr = INT_MAX;

            for (int y : heaters)
            {
                // 求每个house的最小必要半径
                minr = min(minr, abs(x - y));
            }
            // 返回最大的最小必要半径已满足所有点
            ans = max(ans, minr);
        }
        */
        /* 自己的方法理解错意思了，把houses当区间了，实际上houses只是离散点
        int left = houses[0], right = houses[m - 1];
        // 单点时的小半径
        int ans = max(abs(left - heaters[0]), abs(right - heaters[0]));
        // 让所有区间连续的最小半径,初始为到两端的距离之间的最小者
        int minr = min(abs(heaters[0] - left), abs(heaters[n - 1] - right));
        // heaters[j] - ans <= left ; heaters[j] + ans >= houses[m-1]
        // j>0 : (heaters[j] - heaters[j-1])/2 能让区间连续

        while (j < n)
        {
            // 超出边界
            if (heaters[j] > right)
            {
                ans = min(ans, heaters[j] - left);
                break;
            }
            if (heaters[j] < left)
            {
                ans = min(ans, right - heaters[j]);
                j++;
                continue;
            }
            // 界内，多点情况
            int r = (heaters[j] - heaters[j - 1]) / 2; // 能连续
            minr = max(r, minr);                       // 确保多点的区间连上
            // 确保区间完整
            if (heaters[0] - minr <= left && heaters[n - 1] + minr >= right)
                ans = min(ans, minr);
            j++;
        }
        */
    }
};
// @lc code=end
