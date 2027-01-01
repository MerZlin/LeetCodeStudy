/*
 * @lc app=leetcode.cn id=1539 lang=cpp
 *
 * [1539] 第 k 个缺失的正整数
 */

// @lc code=start
class Solution
{
public:
    // 缺失的正整数不好直接统计，可以反过来数已经出现的正整数
    // [1, x]内缺失的个数 = x - 数组中小于等于x的元素个数

    // 方法一：二分答案值，手写upperBound统计已出现的个数
    // 时间复杂度O(log(n + k) * log n)，额外空间复杂度O(1)
    /*
    int upperBound(const vector<int> &arr, int x)
    {
        // lowerBound找第一个 >= x的下标，upperBound找第一个 > x的下标
        // 遇到相等时，lowerBound保留mid，upperBound要越过mid继续向右找
        // 例：arr = [2,3,4,7,11]，x = 7，lowerBound返回3，upperBound返回4
        int left = 0, right = arr.size();
        while (left < right)
        {
            int mid = left + (right - left) / 2;
            if (arr[mid] > x)
                right = mid;
            else
                left = mid + 1;
        }

        // [0, left)中的元素都 <= x，所以left也就是它们的个数
        return left;
    }

    int findKthPositive(vector<int> &arr, int k)
    {
        int n = arr.size();
        // 判断剩余数量是否大于等于k，是的话说明是至少第k小
        auto check = [&](int x) -> bool
        {
            int cnt = upperBound(arr, x);
            return x - cnt >= k;
        };

        // [1, n + k]内最多出现n个数，所以至少缺失k个数
        int left = 1, right = n + k;
        while (left < right)
        {
            // 利用收敛性，让left最终指向第一个满足第k小的元素
            int mid = left + (right - left) / 2;
            if (check(mid))
                right = mid;
            else
                left = mid + 1;
        }

        // 只有遇到缺失的数，缺失个数才会增加，所以第一次达到k时的值就是答案
        return left;
    }
    */
    // 需要统计不存在的元素时，可以优先考虑能否通过全集减去已经存在的元素来计算
    // 方法二：直接二分数组下标，利用下标在O(1)时间内统计已出现的个数
    // 时间复杂度O(log n)，额外空间复杂度O(1)
    int findKthPositive(vector<int> &arr, int k)
    {
        int n = arr.size();

        // arr严格递增，所以[1, arr[i]]内恰好出现了i + 1个数
        // 第i个元素，他的坐标i说明了他前面包括他自己刚好出现了有i+1个元素
        // 那么此位以前缺失的总数量就是arr[i]-(i+1)
        // 所以第一个总数量>=k的就是我们要找的边界
        // 然后利用k去加这个边界的下标left，就是我们要找的结果
        // 因为left是前面已经有的个数（这里就不包括自己），那么直接加k就是第k个缺失的
        // 如果left+k存在于arr，那么check到left+k坐标时他就应该继续找后面缺失的内容了
        // 第k个缺失的数
        // 下标i：      0  1  2  3   4
        // arr[i]：     2  3  4  7  11
        // 缺失个数：   1  1  1  3   6
        auto check = [&](int i) -> bool
        {
            return arr[i] - (i + 1) >= k;
        };

        // 找第一个缺失个数至少为k的下标，若整个数组都不满足则返回n
        int left = 0, right = n;
        while (left < right)
        {
            int mid = left + (right - left) / 2;
            if (check(mid))
                right = mid;
            else
                left = mid + 1;
        }

        // 为什么是left + k？
        // 设第k个缺失的正整数为ans。因为ans不在arr中，所以：
        // 下标 < left时，缺失个数不足k，说明arr[i] < ans
        // 下标 >= left时，缺失个数至少为k，说明arr[i] > ans
        // 因此[1, ans]内恰好有left个已出现的数和k个缺失的数，ans = left + k
        // 例：k = 5，left = 4，已出现[2,3,4,7]，缺失[1,5,6,8,9]，所以ans = 4 + 5 = 9
        // 反过来说就是，如果ans = left+k如果存在于arr，那他就不会是最终结果，在遍历过程中已经往他之后找了
        // left为0或n时，答案分别在首元素之前或末元素之后，公式仍然成立
        return left + k;
    }
};
// @lc code=end
