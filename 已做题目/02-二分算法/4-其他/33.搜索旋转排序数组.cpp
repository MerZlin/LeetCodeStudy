/*
 * @lc app=leetcode.cn id=33 lang=cpp
 *
 * [33] 搜索旋转排序数组
 */

// @lc code=start
class Solution
{
public:
    int search(vector<int> &nums, int target)
    {
        int left = 0;
        int right = nums.size() - 1;

        while (left <= right)
        {
            int mid = left + (right - left) / 2;

            if (nums[mid] == target)
                return mid;
            // 以mid的哪一半有序来处理；mid要么左半有序，要么右半有序
            // 借用有序区间来确定target范围，在的话就在里面继续细分，不在的话说明就在并去另一个区间
            // 所以先找有序区间，然后在有序区间内看target在不在
            // 在的话就继续在有序区间找target
            // 不在的话，target就在另一个区间
            // 然后不断重复上述流程，要么找到在循环内就返回了，要么就不在返回-1
            // mid左半部分有序
            if (nums[left] <= nums[mid])
            {
                // target 在左半部分的有序范围内；去左边
                if (nums[left] <= target && target < nums[mid])
                    right = mid - 1;
                // 去右边
                else
                    left = mid + 1;
            }
            // mid右半部分有序
            else
            {
                // target 在右半部分的有序范围内；去右边
                if (nums[mid] < target && target <= nums[right])
                    left = mid + 1;
                // 去左边
                else
                    right = mid - 1;
            }
        }

        return -1;
    }
};
// @lc code=end