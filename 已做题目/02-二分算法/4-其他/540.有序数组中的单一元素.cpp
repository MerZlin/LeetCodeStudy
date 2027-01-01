/*
 * @lc app=leetcode.cn id=540 lang=cpp
 *
 * [540] 有序数组中的单一元素
 */

// @lc code=start
class Solution
{
public:
    int singleNonDuplicate(vector<int> &nums)
    {
        // 有序性
        // 利用数组下标的性质构造单调性
        // 利用前后元素nums[i]==nums[i+1]来进行判断
        // 不用担心最后一位，如果真是最后一位，那会被left<right结束循环
        // 正常情况下，偶数坐标的元素，这个值为true
        // 奇数坐标的元素，这个值为false
        // 对于那个独立的，他的对应关系会出错,它后面的也会出错
        // i%2==0 && == || i%2==1 && ！=
        // 所以找到第一个奇偶性相同的坐标，他前面那个就是唯一元素
        int left = 0, right = nums.size() - 1;
        // true是当前坐标元素正常
        auto check = [&](int mid) -> bool
        {
            // 正常情况
            // 偶数下标时，应该与后面相等
            // 奇数下标时，应该与后面不等
            bool jiou = (mid % 2 == 0);
            bool qianhou = (nums[mid] == nums[mid + 1]);
            return (jiou && qianhou) || (!jiou && !qianhou);
        };
        while (left < right)
        {
            int mid = left + (right - left) / 2;
            // 收敛到第一个异常位置
            if (check(mid))
                left = mid + 1;
            else
                right = mid;
        }
        return nums[left];
    }
};
// @lc code=end
