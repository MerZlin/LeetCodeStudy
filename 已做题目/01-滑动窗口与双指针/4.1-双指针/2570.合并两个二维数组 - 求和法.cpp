/*
 * @lc app=leetcode.cn id=2570 lang=cpp
 *
 * [2570] 合并两个二维数组 - 求和法
 */

// @lc code=start
class Solution
{
public:
    vector<vector<int>> mergeArrays(vector<vector<int>> &nums1, vector<vector<int>> &nums2)
    {
        int n = nums1.size(), m = nums2.size();
        int i = 0, j = 0;
        vector<vector<int>> ans;
        // 第一阶段
        while (i < n && j < m)
        {
            // 每个id在一个数组中只会出现一次，所以直接在一次比较内直接出结果
            if (nums1[i][0] < nums2[j][0])
            {
                ans.push_back(nums1[i++]);
            }
            else if (nums1[i][0] > nums2[j][0])
            {
                ans.push_back(nums2[j++]);
            }
            else
            {
                ans.push_back({nums1[i][0], nums1[i][1] + nums2[j][1]});
                i++;
                j++;
            }
        }
        // 第二阶段 收尾
        while(i<n)
        {
            ans.push_back(nums1[i++]);
        }
        while(j<m)
        {
            ans.push_back(nums2[j++]);
        }
        return ans;
    }
};
// @lc code=end
