/*
 * @lc app=leetcode.cn id=1385 lang=cpp
 *
 * [1385] 两个数组间的距离值
 */

// @lc code=start
class Solution
{
public:
    int findTheDistanceValue(vector<int> &arr1, vector<int> &arr2, int d)
    {
        int n = arr1.size(), m = arr2.size();
        int i = 0, j = 0;
        sort(arr1.begin(), arr1.end());
        sort(arr2.begin(), arr2.end());
        int ans = 0;
        // abs(arr1[i] - arr2[j]) <= d 等价于↓
        // arr1[i] - d <= arr2[j] <= arr1[i] + d
        // 所以对每个i，在区间左侧的都是目前满足的元素
        // 对于最小的i，j及其左侧都会在区间外，这些对后面不会有影响了，进行跳过
        // 但还需要继续往后判断有没有还会在区间内的元素
        // 1：如果有，当前i不满足，直接i++
        // 2：如果遇到一个j直接大于当前i的右边界，就可以直接ans++
        // 然后进入下一个i看这个j是不是还比新i的右边界大
        // 因为i递增，所以相当于是判断区间不断右移

        /* 模板1：双指针
        while(i<n && j<m)
        {
            int x = arr1[i], y = arr2[j];
            if(y < x-d)
                j++;
            else if(y>x+d)
            {
                ans++;
                i++;
            }
            else
                i++;
        }
        // j到头了，说明最大的arr2都在剩下的arr1的左边界外
        // 不会再有其他arr2影响判断了，所以剩下的arr1都是远离的
        // 如果是i到头了，那n-i==0，也不会统计其他元素了。
        return ans + (n-i);
        */
        // 模板2：主数组遍历 + 辅助指针单调移动
        // 只用统计arr1的数组元素，所以作为主序列
        for (int x : arr1)
        {
            // 把在左侧的元素进行遍历跳过,直接开始找不满足左边界的元素
            while (j < m && arr2[j] < x - d)
                j++;
            // 要么到头了，要么右边界也满足条件
            if (j >= m || arr2[j] > x + d)
                ans++;
            // 如果最新的j是在区间内，说明当前i不满足，看下一个i
        }
        return ans;
    }
};
// @lc code=end
