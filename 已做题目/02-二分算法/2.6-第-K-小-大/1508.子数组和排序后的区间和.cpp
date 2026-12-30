/*
 * @lc app=leetcode.cn id=1508 lang=cpp
 *
 * [1508] 子数组和排序后的区间和
 */

// @lc code=start
class Solution
{
public:
    int rangeSum(vector<int> &nums, int n, int left, int right)
    {
        // 区间求和可以利用前缀和
        // 目标：求排序后第left到right小的总和
        const int MOD = 1e9 + 7;

        // 子问题3：如何统计和不超过x的子数组数量及总和？
        // 尝试滑动窗口，进行快慢指针/双指针
        auto countAndSum = [&](int x)
        {
            int slow = 0;
            // window是窗口内的子数组和，整个题目唯一对nums进行处理的地方
            // 记录前缀和
            long long cnt = 0, sum = 0;
            long long curSum = 0, window = 0;
            for (int fast = 0; fast < n; fast++)
            {
                window += nums[fast];
                // 每新加入一个元素，前缀和增加前子数组元素个数*新元素值的值
                // 1LL用于计算结合转long long
                curSum += 1LL * nums[fast] * (fast - slow + 1);
                // x 是目标子数组和，第k小的子数组和
                while (window > x)
                {
                    curSum -= window;
                    window -= nums[slow++];
                }
                // while处理完之后，window就是<=x的
                // 那么其子数组和的组合方式有cnt = fast - slow + 1种
                // 也就是在子数组和的数组中，值为x的元素前面有cnt个元素
                // 也就是统计小于等于x的元素（子数组）个数
                // 后续就拿这个cnt去看是否大于k，来进行第k小元素位置的收敛
                cnt += fast - slow + 1;
                // 统计所有满足子数组和小于等于x的前缀和，方便后面两个前缀和相减
                sum += curSum;
            }
            return make_pair(cnt, sum);
        };

        // 子问题2：如何求前k小的子数组和的总和？
        // 尝试二分答案
        auto F = [&](int k) -> long long
        {
            if (k == 0)
                return 0;

            // 二分找到第k小的值x,x是子数组和
            // accumulate是累加函数
            // 找第k小的模板，关键是count（x）
            int l = 0, r = accumulate(nums.begin(), nums.end(), 0);
            while (l < r)
            {
                // 找到目标子数组和
                int mid = l + (r - l) / 2;
                // 如果找到了小于等于子数组和mid的个数大于k的和，说明接近答案
                // 用count函数来计算小于等于mid的元素个数
                if (countAndSum(mid).first >= k)
                    r = mid;
                // 进行收敛，让left收敛到第一个个数大于等于k的位置，也就是目标元素
                else
                    l = mid + 1;
            }
            // 经验推导
            auto [cnt, sum] = countAndSum(l);

            return sum - (cnt - k) * l;
        };

        // 子问题1：区间和转化为前缀和差分
        return (F(right) - F(left - 1)) % MOD;
    }
};
// @lc code=end
