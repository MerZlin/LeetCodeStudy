#Requires -Version 7
<#
  打包并安装插件。
  优先用 npx @vscode/vsce 打出 .vsix 再安装（VSCode 认这种方式，扩展列表里能看到 local.lc-route）；
  没网导致 npx 失败时，退化为直接复制到用户扩展目录。

  用法: pwsh -NoProfile -File tools/lc-route/install.ps1
#>
$ErrorActionPreference = 'Stop'
$OutputEncoding = [Console]::OutputEncoding = [Text.Encoding]::UTF8

$src = $PSScriptRoot
$pkg = Get-Content (Join-Path $src 'package.json') -Raw | ConvertFrom-Json
$version = $pkg.version
$vsix = Join-Path $src "lc-route-$version.vsix"

Write-Host "打包 lc-route $version ..."
Push-Location $src
try {
    & npx --yes @vscode/vsce package --allow-missing-repository --no-dependencies --skip-license 2>&1 | Out-Null
}
finally {
    Pop-Location
}

if (Test-Path $vsix) {
    & code --install-extension $vsix --force 2>&1 | Select-Object -Last 1
    Write-Host "已通过 vsix 安装: $vsix"
}
else {
    Write-Host 'npx vsce 打包失败（可能没网），改为直接复制到扩展目录。' -ForegroundColor Yellow
    $dest = Join-Path $env:USERPROFILE ".vscode\extensions\local.lc-route-$version"
    if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    foreach ($f in @('package.json', 'extension.js', 'README.md')) { Copy-Item (Join-Path $src $f) (Join-Path $dest $f) }
    foreach ($d in @('src', 'media')) { Copy-Item (Join-Path $src $d) (Join-Path $dest $d) -Recurse }
    New-Item -ItemType Directory -Path (Join-Path $dest 'data') -Force | Out-Null
    Copy-Item (Join-Path $src 'data\routes.json') (Join-Path $dest 'data\routes.json')
    if (Test-Path (Join-Path $src 'data\samples.json')) {
        Copy-Item (Join-Path $src 'data\samples.json') (Join-Path $dest 'data\samples.json')
    }
    Write-Host "已复制到 $dest"
}

Write-Host '在 VSCode 里执行「开发人员: 重新加载窗口」(Ctrl+Shift+P) 后，活动栏会出现「灵神路线」。'
