/*
 * @lc app=leetcode.cn id=2799 lang=cpp
 *
 * [2799] 统计完全子数组的数目
 */

// @lc code=start
class Solution
{
public:
    int countCompleteSubarrays(vector<int> &nums)
    {
        unordered_map<int, int> mapall;
        int total = 0, left = 0;
        int ans = 0, sum = 0;
        for (int i = 0; i < nums.size(); i++)
        {
            if (mapall[nums[i]]++ == 0)
                total++;
        }
        // int cnt[2001] = {0};
        unordered_map<int, int> cnt;
        for (int right = 0; right < nums.size(); right++)
        {
            // in
            if (cnt[nums[right]]++ == 0)
                sum++;
            // update
            //  越长越合法，刚进来的使条件满足了，逐渐去掉左边
            //  尝试把重复元素去掉
            //  最后刚好不满足的左边都是可行内容
            while (sum == total)
            {
                // out
                if (--cnt[nums[left++]] == 0)
                    sum--;
            }
            ans += left;
        }
        return ans;
    }
};
// @lc code=end
