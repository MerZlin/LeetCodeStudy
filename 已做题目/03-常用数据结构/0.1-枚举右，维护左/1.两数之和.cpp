/*
 * @lc app=leetcode.cn id=1 lang=cpp
 *
 * [1] 两数之和
 */

// @lc code=start
class Solution
{
public:
    vector<int> twoSum(vector<int> &nums, int target)
    {
        unordered_map<int, int> map;
        for (int i = 0; i < nums.size(); i++)
        {
            // 先遍历每个nums[i]，找他的另一半
            // 因为他的另一半可能不存在，所以先存他自己
            int x = target - nums[i];
            // 看另一半x之前出现过没有
            // 如果出现过，那么x和nums[i]就是结果
            if (map.count(x))
                return {map[x], i};
            // 没有出现过，那么就把当前的nums[i]存了，他就是后面遍历到的元素的另一半
            // 存放他的下标，第一个元素用来查找出没出现过
            map[nums[i]] = i;
        }
        return {};
    }
};
// @lc code=end
