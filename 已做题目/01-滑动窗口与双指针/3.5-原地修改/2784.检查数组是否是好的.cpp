/*
 * @lc app=leetcode.cn id=2784 lang=cpp
 *
 * [2784] 检查数组是否是好的
 */

// @lc code=start
class Solution
{
public:
    bool isGood(vector<int> &nums)
    {
        int n = nums.size();
        /* 常规暴力法
        (n == 1)
            return false;
        sort(nums.begin(), nums.end());
        // 把最后一位单独提出来
        if ((nums[n - 1] != n - 1))
            return false;
        for (int i = 0; i < n - 1; i++)
        {
            if ((i < n - 1) && ((i + 1) != nums[i]))
                return false;
        }
        return true;
        */
        // 新的原地修改技巧：
        // 原地哈希（也称为循环置换、归位法）
        for (int i = 0; i < n; i++)
        {
            // 因为循环内会顺带处理其他位置的元素位置问题
            // 所以其实很多时候这里不会进入，总次数依然为n
            // 直到本位置处理正常或者遇到特殊情况才结束
            while (nums[i] != i + 1)
            {
                // 排除不合法元素,超出坐标位置
                if (nums[i] < 1 || nums[i] >= n)
                    return false;

                int j = nums[i] - 1; // nums[i]应该去到的位置
                // 目标位置已经有相同的数字,要么出现异常重复，要么出现最后一位的情况
                if (nums[i] == nums[j])
                    break;

                // 经过多次交换，nums[i]过程中处理的元素都归位了
                // 最后nums[i]本身也会归位
                // 后续遇到其他nums因为已经归位则不会进入循环，总次数依然为n
                swap(nums[j], nums[i]);
            }
        }
        // 前面n-1位
        for (int i = 0; i < n - 1; i++)
        {
            if (nums[i] != i + 1)
                return false;
        }
        // 最后一位
        return nums[n - 1] == n - 1;
    }
};
// @lc code=end
