#Requires -Version 7
<#
  批量语法检查仓库里所有 LeetCode 题解。
  LeetCode 的题解不带 include、也没有 ListNode/TreeNode 定义，
  所以统一用 -include .vscode/lc_prelude.h 补齐，再 -fsyntax-only 检查。

  用法:
    pwsh -NoProfile -File tools/check-all.ps1
    pwsh -NoProfile -File tools/check-all.ps1 -Gpp D:\path\to\g++.exe
#>
param(
    [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
    [string]$Gpp = 'C:\msys64\ucrt64\bin\g++.exe',
    [string]$Std = 'c++23'
)

$ErrorActionPreference = 'Stop'
$OutputEncoding = [Console]::OutputEncoding = [Text.Encoding]::UTF8

if (-not (Test-Path $Gpp)) {
    Write-Error "找不到编译器: $Gpp（装完 MSYS2 后把路径改到 -Gpp）"
}
# UCrt64 的 g++ 依赖同目录 DLL，必须在 PATH 里才能跑起来
$env:PATH = "$(Split-Path -Parent (Resolve-Path $Gpp));$env:PATH"
$prelude = Join-Path $Root '.vscode\lc_prelude.h'
if (-not (Test-Path $prelude)) {
    Write-Error "找不到 prelude: $prelude"
}

$dirs = @('已做题目') | ForEach-Object { Join-Path $Root $_ } | Where-Object { Test-Path $_ }
$files = Get-ChildItem -Path $dirs -Recurse -Filter *.cpp | Sort-Object FullName
if (-not $files) {
    Write-Host '没有找到任何 .cpp'
    exit 0
}

Write-Host "编译器: $(& $Gpp --version | Select-Object -First 1)"
Write-Host "检查 $($files.Count) 个文件（标准 $Std）`n"

$ok = 0
$failed = @()
foreach ($f in $files) {
    $out = & $Gpp "-std=$Std" '-fsyntax-only' '-include' $prelude $f.FullName 2>&1
    if ($LASTEXITCODE -ne 0) {
        $failed += $f
        Write-Host "FAIL  $($f.FullName.Substring($Root.Length + 1))" -ForegroundColor Red
        $out | Select-Object -First 4 | ForEach-Object { Write-Host "      $_" }
    }
    else {
        $ok++
    }
}

Write-Host ''
Write-Host "通过 $ok / $($files.Count)" -ForegroundColor Green
if ($failed.Count -gt 0) {
    Write-Host "失败 $($failed.Count) 个：" -ForegroundColor Yellow
    $failed | ForEach-Object { Write-Host "  - $($_.FullName.Substring($Root.Length + 1))" }
    exit 1
}
exit 0
