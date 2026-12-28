/*
 * @lc app=leetcode.cn id=275 lang=cpp
 *
 * [275] H 指数 II
 */

// @lc code=start
class Solution
{
public:
    int lower_bound(vector<int> &nums, int target)
    {
        int left = 0, right = nums.size();
        while (left < right)
        {
            int mid = left + (right - left) / 2;
            if (nums[mid] < target)
                left = mid + 1;
            else
                right = mid;
        }
        return left;
    }
    int hIndex(vector<int> &citations)
    {
        // 二分查找并不要求比较对象是一个固定值，只要求判断结果具有单调性。
        int n = citations.size();
        int left = 0, right = citations.size();
        while (left < right)
        {
            int mid = left + (right - left) / 2;
            // 找到citations[i] >= n - i，这个n-i就是一定满足的h
            // 也就是有n-i篇论文都有至少n-i个引用
            // 所以找到第一个引用次数 >= 剩余论文数的位置
            // 由于剩余论文数递减，第一个满足条件的位置对应最大可行论文数
            // 所以这里target == n - mid
            if (citations[mid] < n - mid)
                left = mid + 1;
            else
                right = mid;
        }
        // 如果left出界了，那结果是0也刚好是结果
        return n - left;
        /* 利用题目范围
        int ans = 0;
        int n = citations.size();
        // 找到第一个大于等于target的坐标
        for (int i = 1; i <= 1000; i++)
        {
            int start = lower_bound(citations, i);
            // 剩余论文数不足i个
            if (n - start < i)
                break;
            // i是被引用次数，也是决定h的因素之一
            // 因为题意中最多被引1000次，所以直接拿来用
            // 那么现在，就是看i和剩余论文数的差异了
            // i是两者中满足条件的最小值，也就是拿来比较的关键
            ans = max(ans, i);
        }
        return ans;
        */
    }
};
// @lc code=end
