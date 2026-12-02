/*
 * @lc app=leetcode.cn id=832 lang=cpp
 *
 * [832] 翻转图像
 */

// @lc code=start
class Solution
{
public:
    vector<vector<int>> flipAndInvertImage(vector<vector<int>> &image)
    {
        int n = image.size();
        for (int row = 0; row < n; row++)
        {
            int left = 0, right = n - 1;
            while (left < right)
            {
                swap(image[row][left++], image[row][right--]);
            }
            for (int i = 0; i < n; i++)
                image[row][i] = image[row][i] == 0 ? 1 : 0;
        }
        return image;
    }
};
// @lc code=end
