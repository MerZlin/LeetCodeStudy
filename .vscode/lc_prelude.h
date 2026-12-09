// LeetCode 题解文件里没有 #include，ListNode / TreeNode 也都写在注释里。
// 本地编译时用:  g++ -include .vscode/lc_prelude.h <题解.cpp>
// 这样不用改题目文件就能做语法检查和本地运行。
#pragma once

#include <bits/stdc++.h>

using namespace std;

#ifndef LC_PRELUDE_TYPES
#define LC_PRELUDE_TYPES

struct ListNode
{
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};

struct TreeNode
{
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};

#endif
