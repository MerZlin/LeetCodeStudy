/*
 * @lc app=leetcode.cn id=852 lang=cpp
 *
 * [852] 山脉数组的峰顶索引
 */

// @lc code=start
class Solution
{
public:
    int peakIndexInMountainArray(vector<int> &arr)
    {
        int left = 0, right = arr.size() - 1;
        while (left <= right)
        {
            int mid = left + (right - left) / 2;
            // 上坡↗，于是转身向山顶走去，最后要收敛到山顶，左半区就不管了
            if (arr[mid] < arr[mid + 1])
                left = mid + 1;
            else
                right = mid - 1;
        }
        return left;
    }
};
// @lc code=end
