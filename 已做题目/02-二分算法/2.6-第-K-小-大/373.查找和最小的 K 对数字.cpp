/*
 * @lc app=leetcode.cn id=373 lang=cpp
 *
 * [373] 查找和最小的 K 对数字
 */

// @lc code=start
class Solution
{
public:
    vector<vector<int>> kSmallestPairs(vector<int> &nums1, vector<int> &nums2, int k)
    {
        // 把nums1作为纵轴，nums2作为横轴，组成一个虚拟矩阵
        // matrix[i][j] = nums1[i] + nums2[j]
        // 两个数组都非递减，所以矩阵的每行、每列也都非递减
        // 先像378题一样二分找第k小的和，本题还要根据这个和找回具体的数对

        // 从第k+1行开始，即使选这一行最小的和，第一列也已经有k个和不大于它
        // 列同理，所以两个数组都只需要考虑前k个元素
        int n1 = min<int>(nums1.size(), k), n2 = min<int>(nums2.size(), k);

        // 从左下角开始，判断和小于等于mid的数对是否至少有k个
        auto check = [&](int mid) -> bool
        {
            int i = n1 - 1, j = 0;
            long long cnt = 0;
            while (i >= 0 && j < n2)
            {
                if (nums1[i] + nums2[j] <= mid)
                {
                    // 当前列的第0行到第i行都满足条件
                    cnt += i + 1;
                    if (cnt >= k)
                        return true;
                    j++;
                }
                else
                    i--;
            }
            return false;
        };

        int left = nums1[0] + nums2[0],
            right = nums1[n1 - 1] + nums2[n2 - 1];
        while (left < right)
        {
            // 先转成long long，避免right - left溢出
            int mid = left + ((long long)right - left) / 2;
            if (check(mid))
                right = mid;
            else
                left = mid + 1;
        }

        // left就是第k小的和，count(x)表示和小于等于x的数对个数
        // count(left - 1) < k <= count(left)
        // 所以和小于left的全部收集，等于left的按需补齐，大于left的不用选
        vector<vector<int>> ans;
        ans.reserve(k);

        // 随着nums1[i]增大，满足条件的最右边界j只会左移或不动
        // 两轮都用临时变量t收集数对，保留j给下一行继续用
        // 第一轮，收集所有和严格小于left的数对（肯定少于k个）
        // t最多移动k-1次；所以这里两个循环的时间复杂度都是On
        int j = n2 - 1;

        for (int i = 0; i < n1; i++)
        {
            // 寻找当前行满足条件的最右边界
            while (j >= 0 && nums1[i] + nums2[j] >= left)
                j--;

            // [0, j]全部满足条件
            for (int t = 0; t <= j; t++)
                ans.push_back({nums1[i], nums2[t]});
        }

        // 第二轮，收集和等于left的数对，直到凑够k个
        j = n2 - 1;

        for (int i = 0; i < n1 && (int)ans.size() < k; i++)
        {
            // 寻找小于等于left的最右边界
            while (j >= 0 && nums1[i] + nums2[j] > left)
                j--;

            // 从j向左收集和等于left的数对，重复元素也要分别统计
            for (int t = j; t >= 0 && (int)ans.size() < k; t--)
            {
                // 不等于left就一定小于left，它和左边的数对在第一轮都收集过了
                if (nums1[i] + nums2[t] != left)
                    break;

                ans.push_back({nums1[i], nums2[t]});
            }
        }

        return ans;
    }
};
// @lc code=end
