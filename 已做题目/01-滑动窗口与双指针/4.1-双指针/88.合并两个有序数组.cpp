/*
 * @lc app=leetcode.cn id=88 lang=cpp
 *
 * [88] 合并两个有序数组
 */

// @lc code=start
class Solution
{
public:
    void merge(vector<int> &nums1, int m, vector<int> &nums2, int n)
    {
        // 模板套路
        /*
        int i = 0, j = 0;
        int n = nums1.size(), m = nums2.size();

        // 第一阶段：两个数组都有元素
        while (i < n && j < m)
        {
            if (nums1[i] < nums2[j])
            {
                // 处理 nums1[i]
                i++;
            }
            else if (nums1[i] > nums2[j])
            {
                // 处理 nums2[j]
                j++;
            }
            else
            {
                // 根据题意处理相等情况
                i++;
                j++;
            }
        }

        // 第二阶段：按需处理剩余元素
        while (i < n)
        {
            // 处理 nums1 剩余元素
            i++;
        }

        while (j < m)
        {
            // 处理 nums2 剩余元素
            j++;
        }
        */
        int i = m - 1, j = n - 1;
        int k = m + n - 1;

        // 两个数组都有剩余元素
        while (i >= 0 && j >= 0)
        {
            if (nums1[i] > nums2[j])
                nums1[k--] = nums1[i--];
            else
                nums1[k--] = nums2[j--];
        }

        // nums1已经有序，如果只剩nums1就可以直接返回了

        // 只需要处理 nums2 剩余的元素
        while (j >= 0)
            nums1[k--] = nums2[j--];

        return;

        /*常规思路
        // 特殊情况
        if (n == 0)
            return;
        if (m == 0)
        {
            nums1 = nums2;
            return;
        }
        // 两个都有元素
        int flag1 = m - 1, flag2 = n - 1;
        for (int i = m + n - 1; i >= 0; i--)
        {
            if (nums1[flag1] > nums2[flag2])
            {
                nums1[i] = nums1[flag1--];
                if (flag1 < 0)
                {
                    i--;
                    while (flag2 >= 0)
                    {
                        nums1[i--] = nums2[flag2--];
                    }
                    break;
                }
            }
            else
            {
                nums1[i] = nums2[flag2--];
                if (flag2 < 0)
                {
                    i--;
                    while (flag1 >= 0)
                    {
                        nums1[i--] = nums1[flag1--];
                    }
                    break;
                }
            }
        }
        return;
        */
    }
};
// @lc code=end
