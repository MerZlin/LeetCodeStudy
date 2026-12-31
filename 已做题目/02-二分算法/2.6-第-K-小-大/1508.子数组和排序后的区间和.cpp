/*
 * @lc app=leetcode.cn id=1508 lang=cpp
 *
 * [1508] 子数组和排序后的区间和
 */

/*
 * 从区间和一步步推到滑动窗口
 *
 * 1. 要求的是哪个数组的区间和？
 *    把nums的所有连续子数组的和从小到大排列，记作arr。只在脑中构造它即可。
 *    例：nums = [1,2,3]，arr = [1,2,3,3,5,6]，两个3分别来自[1,2]和[3]。
 *    令F(k)表示arr前k个元素的总和，F(0) = 0。
 *    排名从1开始，所以答案是F(right) - F(left - 1)。接下来只需研究F(k)。
 *
 * 2. 求总和，为什么要找第k小的值？
 *    知道第k小的值x，就知道哪些元素该选：小于x的全选，等于x的补足k个。
 *    二分只负责确定这个分界值，不用逐个找出前k个元素。
 *    试一个mid，记arr中 <= mid的元素个数为cnt。mid越大，cnt只会增加或不变。
 *    cnt < k说明第k小的值 > mid，cnt >= k说明第k小的值 <= mid。
 *    因此第一个使cnt >= k的值就是x。
 *
 * 3. 没有真的生成arr，怎么数出cnt？
 *    arr中的每个元素都对应nums的一个连续子数组，window就是其中一个子数组的和。
 *    因此可以直接在nums上比较window和mid。固定右端点fast，收缩左端直到window <= mid。
 *    因为nums全是正数，起点再往右移只会让和更小，所以从slow到fast都能作为起点。
 *    这样一次就数出了fast - slow + 1个合法子数组，累加各个右端点的贡献就得到cnt。
 *
 * 4. 既然已经知道哪些子数组合法，能不能在计数的同时把它们的和也算出来？
 *    这就是countAndSum(mid)的两个返回值。每个右端点贡献的个数累加到cnt，
 *    以它结尾的所有合法子数组的和curSum累加到sum。二分用cnt判断方向，F(k)复用sum。
 *    如果cnt == k，sum恰好就是F(k)，可以提前返回。
 *    否则等二分收敛到x再统计。严格小于x的不足k个，所以多算的cnt - k个一定都等于x。
 *    例：求F(3)时，countAndSum(3)统计了[1,2,3,3]，得到cnt = 4，sum = 9。
 *    F(3) = 9 - (4 - 3) * 3 = 6。若求第2到第3小的总和，答案就是F(3) - F(1) = 5。
 *
 * 推导时从rangeSum拆到F，再拆到countAndSum。下面的代码按相反的顺序实现。
 */

// @lc code=start
class Solution
{
public:
    int rangeSum(vector<int> &nums, int n, int left, int right)
    {
        const int MOD = 1'000'000'007;

        // 例：nums = [1,2,3]，所有连续子数组的和排序后为[1,2,3,3,5,6]
        // 排名从1开始，两个3分别来自[1,2]和[3]，都要保留
        // 1. 求第left到第right小的总和，只需要两个前缀和F(right) - F(left - 1)
        // 2. F(k)求前k小的总和，先二分找到第k小的子数组和，再减去多算的部分
        // 3. 二分需要知道有多少个子数组的和 <= x，用滑动窗口顺便统计它们的总和

        // 子问题3：x是当前尝试的子数组和上限，二分过程中还不确定它是不是第k小
        // window是nums[slow..fast]的和，相当于上面排序数组中的一个元素
        auto countAndSum = [&](int x)
        {
            int slow = 0;
            long long cnt = 0, sum = 0; // 所有已统计的合法子数组的个数与总和
            long long window = 0, curSum = 0;

            for (int fast = 0; fast < n; fast++)
            {
                // curSum只统计以fast结尾、起点从slow到fast的所有子数组的和
                // 右端加入新元素时，原来的fast - slow个子数组都加上它，还多了它自己
                // 例：加入3前，[1,2]和[2]的和为3、2，curSum = 5
                // 加入3后，[1,2,3]、[2,3]和[3]的和为6、5、3，curSum = 5 + 3 * 3 = 14
                window += nums[fast];
                curSum += 1LL * nums[fast] * (fast - slow + 1);

                // 每次右移slow，恰好排除一个子数组[slow..fast]，所以先减掉旧的window
                // 例：x = 3，依次排除[1,2,3]和[2,3]，curSum = 14 - 6 - 5 = 3
                while (window > x)
                {
                    curSum -= window;
                    window -= nums[slow++];
                }

                // nums全是正数，起点越靠右，和越小，所以起点在[slow,fast]内的都合法
                // 例：x = 3，三个右端点分别贡献1、2、1个子数组，总和分别为1、5、3
                cnt += fast - slow + 1;
                sum += curSum;
            }
            return make_pair(cnt, sum);
        };

        // 数组全是正数，最小的子数组和是最小元素，最大的就是整个数组的累加和
        int minSum = *min_element(nums.begin(), nums.end());
        int maxSum = accumulate(nums.begin(), nums.end(), 0);

        // 子问题2：求前k小的子数组和的总和
        auto F = [&](int k) -> long long
        {
            if (k == 0)
                return 0;

            // 二分的是子数组和的取值。x越大，和 <= x的子数组个数越多或不变
            // 例：k = 3，和 <= 2的有2个，和 <= 3的有4个，所以第3小的和是3
            int l = minSum, r = maxSum;
            while (l < r)
            {
                int mid = l + (r - l) / 2;
                auto [cnt, sum] = countAndSum(mid);

                // 恰好选中k个，已经得到前k小的总和，即使mid本身没在排序数组里出现
                if (cnt == k)
                    return sum;
                if (cnt > k) // 第k小的和 <= mid，重复值可能让它恰好等于mid
                    r = mid;
                else // 不足k个，第k小的和一定 > mid
                    l = mid + 1;
            }

            // 收敛时l是第k小的和。严格小于l的不足k个，所以多算的cnt - k个一定都等于l
            // 例：F(3)统计到[1,2,3,3]，cnt = 4，sum = 9，减去多算的一个3
            auto [cnt, sum] = countAndSum(l);
            return sum - (cnt - k) * l;
        };

        // 子问题1：left = 2，right = 3，答案为F(3) - F(1) = 6 - 1 = 5
        return (F(right) - F(left - 1)) % MOD;
    }
};
// @lc code=end
