/*
 * @lc app=leetcode.cn id=1471 lang=cpp
 *
 * [1471] 数组中的 k 个最强值
 */

// @lc code=start
class Solution
{
public:
    vector<int> getStrongest(vector<int> &arr, int k)
    {
        int left = 0, right = arr.size() - 1;
        sort(arr.begin(), arr.end());
        int m = arr[(left + right) / 2];
        // 先选最近的，剩下的就是最远的
        while ((right - left + 1) > (arr.size() - k))
        {
            // right更接近才留下
            if (abs(arr[left] - m) <= abs(arr[right] - m))
                right--;
            else
                left++;
        }
        int i = 0;
        vector<int> ans(k);
        for (int j = 0; j < left; j++)
            ans[i++] = arr[j];
        for (int j = right + 1; j < arr.size(); j++)
            ans[i++] = arr[j];
        return ans;
    }
};
// @lc code=end
