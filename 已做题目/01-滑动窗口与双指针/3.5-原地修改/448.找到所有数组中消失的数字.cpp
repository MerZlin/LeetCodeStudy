/*
 * @lc app=leetcode.cn id=448 lang=cpp
 *
 * [448] 找到所有数组中消失的数字
 */

// @lc code=start
class Solution
{
public:
    vector<int> findDisappearedNumbers(vector<int> &nums)
    {
        int n = nums.size();
        // 先用原地排序
        for (int i = 0; i < n; i++)
        {
            while (nums[i] != i + 1)
            {
                int j = nums[i] - 1;
                // 要移到的位置重复了就停
                if (nums[i] == nums[j])
                    break;
                swap(nums[i], nums[j]);
            }
        }
        // 快慢指针查找
        int slow = 0;
        for (int fast = 0; fast < n;fast++)
        {
            // 遇到错位，不管是不是重复，说明这个位置的已经不见了
            // 这个位置本来应该的值fast+1就是要返回的结果
            if(nums[fast]!=fast+1)
                nums[slow++] = fast + 1;
        }
        nums.resize(slow);
        return nums;
    }
};
// @lc code=end
