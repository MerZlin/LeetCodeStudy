/*
 * @lc app=leetcode.cn id=442 lang=cpp
 *
 * [442] 数组中重复的数据
 */

// @lc code=start
class Solution
{
public:
    vector<int> findDuplicates(vector<int> &nums)
    {
        int n = nums.size();
        // 根据条件1 <= nums[i] <= n
        // 可以使用nums[i]-1对应其下标的特性
        // 能归位的都在对应位置上，剩下的没正常归位的就是重复的了
        // 第一阶段：原地归位（2784）
        for (int i = 0; i < n; i++)
        {
            // 直到正常归位才停，其他重复了就放在异常位置留着统计
            while (nums[i] != i + 1)
            {
                int j = nums[i] - 1;

                // 目标位置已经存在相同数字
                if (nums[i] == nums[j])
                    break;

                swap(nums[i], nums[j]);
            }
        }
        // // 第二阶段：快慢指针，筛选重复元素（26）
        int slow = 0;
        for (int fast = 0; fast < n; fast++)
        {
            // 重复数值出现了
            if (nums[fast] != fast + 1)
            {
                nums[slow++] = nums[fast];
            }
        }
        nums.resize(slow);
        return nums;
    }
};
// @lc code=end
