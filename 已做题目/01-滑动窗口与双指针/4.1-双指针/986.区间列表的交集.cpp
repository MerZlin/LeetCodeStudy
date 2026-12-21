/*
 * @lc app=leetcode.cn id=986 lang=cpp
 *
 * [986] 区间列表的交集
 */

// @lc code=start
class Solution
{
public:
    vector<vector<int>> intervalIntersection(vector<vector<int>> &firstList, vector<vector<int>> &secondList)
    {
        // 判断逻辑优化
        int m = firstList.size(), n = secondList.size();
        int i = 0, j = 0;
        vector<vector<int>> ans;

        while (i < m && j < n)
        {
            int fstart = firstList[i][0], fend = firstList[i][1];
            int sstart = secondList[j][0], send = secondList[j][1];

            // 计算候选交集
            int start = max(fstart, sstart);
            int end = min(fend, send);
            // |  区间 A |  区间 B | start | end  |  结果   |
            // | `[1,3]` | `[5,8]` |   5   |   3 | 不相交  |
            // | `[1,3]` | `[3,8]` |   3   |   3 | `[3,3]` |
            // | `[1,5]` | `[3,8]` |   3   |   5 | `[3,5]` |
            // | `[1,8]` | `[3,5]` |   3   |   5 | `[3,5]` |
            // | `[1,8]` | `[1,8]` |   1   |   8 | `[1,8]` |
            // start > end;  // 不相交
            // start == end; // 边界擦边
            // start < end;  // 存在一段交集

            // 判断交集是否合法，包含边界擦边
            if (start <= end)
                ans.push_back({start, end});

            // 移动右端点小的区间
            // 右端点较小的区间不可能再产生新的交集
            // 如果一个区间移动后数组结束了，那个数组就没有能再产生交集的区间了
            // 直接返回就行
            // A： [1─────5]
            // B：    [3────────8][10────12][14────16]
            // A 当前右端点 < B 当前右端点 < B 下一个左端点
            //      5       <      8     <      10
            // A 当前区间不可能再与 B 后面的任何区间产生交集。可以永久抛弃。
            // 这也就意味着，当某一个列表耗尽的时候，它最后一个被抛弃的区间已经完成了所有可能的比较。
            // 剩余区间不可能再产生新的交集。
            if (fend < send)
                i++;
            else
                j++;
        }

        return ans;
        /* 初始自己做的情况判断，有许多重复判断
        int m = firstList.size(), n = secondList.size();
        if (m == 0 || n == 0)
            return {};
        // 两个数组各自有序
        int i = 0, j = 0;
        int fstart, fend, sstart, send, start, end;
        vector<vector<int>> ans;

        while (i < m && j < n)
        {
            fstart = firstList[i][0], fend = firstList[i][1];
            sstart = secondList[j][0], send = secondList[j][1];
            // 不相交情况
            if (fstart >= send)
            {
                // 可能有second上一个右边界擦边，second下一个有交集的情况
                if (fstart == send)
                    ans.push_back({fstart, send});
                // second小了，看下一个
                j++;
                continue;
            }
            if (fend <= sstart)
            {
                // 边界擦边问题
                if (fend == sstart)
                    ans.push_back({fend, sstart});
                // first小了，看下一个
                i++;
                continue;
            }
            // 相交部分
            // 边界不等
            start = max(fstart, sstart);
            end = min(fend, send);
            ans.push_back({start, end});
            // 谁的右边界小，先移动
            if (fend < send)
                i++;
            else
                j++;
        }
        // 不管哪个先结束，最后一次比较时的i/j一定已经和另外一个比较过了
        // 所以需要跳过这个已经比较过的内容，防止重复
        if (i < m)
            i++;
        if (j < n)
            j++;
        // 大区间内可以有多个不相交的子交集
        while (i < m)
        {
            fstart = firstList[i][0], fend = firstList[i][1];
            sstart = secondList[j - 1][0], send = secondList[j - 1][1];
            if (fstart > send || fend < sstart)
            {
                i++;
                continue;
            }
            if (fstart == send)
            {
                ans.push_back({fstart, send});
                i++;
                continue;
            }
            if (fend == sstart)
            {
                ans.push_back({fend, sstart});
                i++;
                continue;
            }
            start = max(fstart, sstart);
            end = min(fend, send);
            ans.push_back({start, end});
            i++;
        }
        while (j < n)
        {
            fstart = firstList[i - 1][0], fend = firstList[i - 1][1];
            sstart = secondList[j][0], send = secondList[j][1];
            if (sstart > fend || send < fstart)
            {
                j++;
                continue;
            }
            if (fstart == send)
            {
                ans.push_back({fstart, send});
                j++;
                continue;
            }
            if (fend == sstart)
            {
                ans.push_back({fend, sstart});
                j++;
                continue;
            }
            start = max(fstart, sstart);
            end = min(fend, send);
            ans.push_back({start, end});
            j++;
        }
        return ans;
        */
    }
};
// @lc code=end
