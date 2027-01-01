/*
 * @lc app=leetcode.cn id=222 lang=cpp
 *
 * [222] 完全二叉树的节点个数
 */

// @lc code=start
/**
 * Definition for a binary tree node.
 * struct TreeNode {
 *     int val;
 *     TreeNode *left;
 *     TreeNode *right;
 *     TreeNode() : val(0), left(nullptr), right(nullptr) {}
 *     TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
 *     TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
 * };
 */
class Solution
{
public:
    // 二分查找，时间复杂度O(log² n)，额外空间复杂度O(1)
    int countNodes(TreeNode *root)
    {
        if (root == nullptr)
            return 0;

        // 完全二叉树只有最后一层可能没填满，沿最左侧就能求出总层数
        int h = 0;
        TreeNode *node = root;
        // 遍历左节点找高度
        while (node)
        {
            h++;
            node = node->left;
        }

        // 根据二叉树的性质，第h层有capacity=2^（h-1）个，那前h层总和=capacity-1
        // 每一层都是2的h-1次方，所以可以用左移法快速获得
        // 最后一层最多有2^(h - 1)个节点，前面所有满层共有capacity - 1个节点
        // 例：h = 4，前3层有1 + 2 + 4 = 7个节点，只需求最后一层有几个
        // 最后一层最大节点个数，前h-1层总和+1
        int capacity = 1 << (h - 1);

        // 最后一层从左到右连续排列，按位置编号，和节点的val无关
        // 下标：0 1 2 3 4 5 6 7
        // 存在：T T T T T F F F
        // 第一个不存在的位置是5，说明最后一层有5个节点

        // 判断这个位置存不存在
        // 内层二分：给定最后一层的下标index，如何从根节点走到这个位置？
        auto check = [&](int index) -> bool
        {
            TreeNode *cur = root;
            int l = 0, r = capacity - 1;

            // 当前子树覆盖最后一层的下标[l,r]，左右子树各占一半
            // 例：找下标4，[0,7] -> [4,7] -> [4,5] -> [4,4]，依次走右、左、左
            while (l < r)
            {
                int mid = l + (r - l) / 2;
                if (index <= mid)
                {
                    cur = cur->left;
                    r = mid;
                }
                else
                {
                    cur = cur->right;
                    l = mid + 1;
                }
            }
            // 走到最后一层时，mid就收敛到最终位置了
            // 前面各层都是满的，只有走到最后一层时才可能为空
            return cur != nullptr;
        };

        // 外层二分：找最后一层第一个不存在的位置
        // right取capacity，最后一层全满时，答案就是capacity
        int left = 0, right = capacity;
        while (left < right)
        {
            int mid = left + (right - left) / 2;
            // left最终收敛到第一个不满足check的地方
            if (check(mid))
                left = mid + 1;
            else
                right = mid;
        }

        // 前面所有满层的节点数 + 最后一层的节点数
        return capacity - 1 + left;
    }

    // 层次遍历，用队列。每个节点入队、出队各一次，时间和额外空间复杂度均为O(n)
    /*
    int countNodes(TreeNode *root)
    {
        if (root == nullptr)
            return 0;

        queue<TreeNode *> q;
        q.push(root);
        int cnt = 0;

        while (!q.empty())
        {
            TreeNode *node = q.front();
            q.pop();
            cnt++;

            if (node->left)
                q.push(node->left);
            if (node->right)
                q.push(node->right);
        }
        return cnt;
    }
    */
};
// @lc code=end
