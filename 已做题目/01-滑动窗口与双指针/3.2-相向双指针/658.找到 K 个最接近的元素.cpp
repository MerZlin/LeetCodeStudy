/*
 * @lc app=leetcode.cn id=658 lang=cpp
 *
 * [658] 找到 K 个最接近的元素
 */

// @lc code=start
class Solution
{
public:
    vector<int> findClosestElements(vector<int> &arr, int k, int x)
    {
        vector<int> ans(k);
        int left = 0, right = arr.size() - 1;
        // 删两端到只剩k个
        while ((right - left + 1) > k)
        {
            // right更不满足
            if (abs(arr[left] - x) <= abs(arr[right] - x))
                right--;
            else
                left++;
        }
        int i = 0;
        for (; left <= right; left++)
            ans[i++] = arr[left];
        return ans;
    }
};
// @lc code=end
