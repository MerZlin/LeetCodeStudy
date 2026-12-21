/*
 * @lc app=leetcode.cn id=2540 lang=cpp
 *
 * [2540] 最小公共值
 */

// @lc code=start
class Solution
{
public:
    int getCommon(vector<int> &nums1, vector<int> &nums2)
    {
        // 简化
        int n1 = nums1.size(), n2 = nums2.size();
        int flag1 = 0, flag2 = 0;

        // 因为两个数组都是有序的，所以第一次相遇的公共元素就一定是最小公共元素。
        // 如果一边遍历完了，说明另一边都比最后要大，没有继续遍历的必要了
        while (flag1 < n1 && flag2 < n2)
        {
            if (nums1[flag1] < nums2[flag2])
                flag1++;
            else if (nums1[flag1] > nums2[flag2])
                flag2++;
            else
                return nums1[flag1];
        }

        return -1;
        /* 常规思路
        int n1 = nums1.size(), n2 = nums2.size();
        int flag1 = 0, flag2 = 0;
        int ans = -1;
        while (flag1 < n1 && flag2 < n2)
        {
            // 哪边小了就往哪边移动
            if (nums1[flag1] < nums2[flag2])
            {
                flag1++;
                if (flag1 >= n1)
                {
                    // 出界了就把另一边跑完
                    while (flag2 < n2)
                    {
                        if (nums2[flag2] == nums1[flag1 - 1])
                        {
                            if (ans < 0)
                                ans = nums2[flag2];
                            else if (ans > nums2[flag2])
                                ans = nums2[flag2];
                            break;
                        }
                        flag2++;
                    }
                    break;
                }
            }
            else if (nums1[flag1] > nums2[flag2])
            {
                flag2++;
                if (flag2 >= n2)
                {
                    while (flag1 < n1)
                    {
                        if (nums2[flag2 - 1] == nums1[flag1])
                        {
                            if (ans < 0)
                                ans = nums1[flag1];
                            else if (ans > nums1[flag1])
                                ans = nums1[flag1];
                            break;
                        }
                        flag1++;
                    }
                    break;
                }
            }
            else
            {
                ans = nums1[flag1];
                break;
            }
        }
        return ans;*/
    }
};
// @lc code=end
