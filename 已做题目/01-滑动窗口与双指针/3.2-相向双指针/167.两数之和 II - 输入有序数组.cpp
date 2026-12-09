/*
 * @lc app=leetcode.cn id=167 lang=cpp
 *
 * [167] 两数之和 II - 输入有序数组
 */

// @lc code=start
class Solution
{
public:
    vector<int> twoSum(vector<int> &numbers, int target)
    {
        int left = 0, right = (int)numbers.size() - 1;
        while (left < right)
        { // 不能 <=，同一个元素不能用两次
            int s = numbers[left] + numbers[right];
            if (s == target)
            {
                return {left + 1, right + 1}; // 题目是 1-indexed
            }
            else if (s < target)
            {
                left++; // 和太小，左指针右移增大和
            }
            else
            {
                right--; // 和太大，右指针左移减小和
            }
        }
        return {};
    }
};
// @lc code=end
