/*
 * @lc app=leetcode.cn id=3467 lang=cpp
 *
 * [3467] 将数组按照奇偶性转化
 */

// @lc code=start
class Solution {
public:
    vector<int> transformArray(vector<int>& nums) {
        int n = nums.size();
        int slow = 0;//先把所有偶数的0填上，后面剩下的都是1
        for (int fast = 0; fast < n;fast++)
        {
            if(nums[fast]%2==0)
            {
                nums[slow++] = 0;
            }
        }
        while(slow<n)
        {
            nums[slow++] = 1;
        }
        return nums;
    }
};
// @lc code=end
