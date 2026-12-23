/*
 * @lc app=leetcode.cn id=4038 lang=cpp
 *
 * [4038] 计算单个区间中出现的整数数量
 */

// @lc code=start
class Solution
{
public:
    int countSpecialIntegers(vector<int> &nums)
    {
        int n = nums.size();
        int ans = 0;
        unordered_map<int, int> hashmap;
        for (int i = 0; i < n; i++)
        {
            if (i > 0 && nums[i] != nums[i - 1])
            {
                // 跳过已经减过的类别
                if (hashmap[nums[i]] < 0)
                    continue;
                // 没遇过
                if (hashmap[nums[i]] == 0)
                {
                    hashmap[nums[i]]++;
                    ans++;
                }
                // 第一次见到遇到过的元素
                else
                {
                    ans--;
                    hashmap[nums[i]] = -1; // 使该种类别不再干扰ans的减法
                    continue;
                }
            }
            if (i == 0)
            {
                ans++;
                hashmap[nums[i]]++;
            }
        }
        return ans;
    }
};
// @lc code=end
