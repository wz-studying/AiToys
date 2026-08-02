$backupPath = 'src\app\(tabs)\index.tsx.backup'
$tinyPath = 'src\app\index.tsx'
$root = 'd:\project\AiToys\AiToysApp'

Set-Location $root

# 抠 import 路径
$re = [regex]"(?:from\s+[`'"'"'"]([^`'"'"'"]+)[`'"'"'"])|(?:import\s+[`'"'"'"]([^`'"'"'"]+)[`'"'"'"])"

function Get-Imports($path) {
  $text = Get-Content $path -Encoding UTF8 -Raw
  $matches = $re.Matches($text)
  $paths = @()
  foreach ($m in $matches) {
    if ($m.Groups[1].Value) { $paths += $m.Groups[1].Value }
    if ($m.Groups[2].Value) { $paths += $m.Groups[2].Value }
  }
  return $paths | Sort-Object -Unique
}

$backupImports = Get-Imports $backupPath
$tinyImports = Get-Imports $tinyPath

Write-Host "===== backup 引用的 import 数量: $($backupImports.Count) ====="
foreach ($imp in $backupImports) {
  if ([string]::IsNullOrWhiteSpace($imp)) { continue }
  if ($imp.StartsWith('@/')) {
    $rel = 'src\' + $imp.Substring(2) -replace '/', '\'
    $candidates = @("$rel.tsx", "$rel.ts", "$rel.jsx", "$rel.js", "$rel\index.tsx", "$rel\index.ts")
    $hit = $null
    foreach ($c in $candidates) { if (Test-Path $c) { $hit = $c; break } }
    if ($hit) { Write-Host "  OK   $imp  =>  $hit" }
    else { Write-Host "  ??   $imp  (try: $($candidates -join ', '))" }
  } elseif ($imp -match '^[a-zA-Z@]') {
    # node module - 跳过
    Write-Host "  NPM  $imp"
  } else {
    # 相对路径 - 不解析
    Write-Host "  REL  $imp"
  }
}

Write-Host ""
Write-Host "===== tiny version (事故后) 引用的 import ====="
foreach ($imp in $tinyImports) {
  if ([string]::IsNullOrWhiteSpace($imp)) { continue }
  Write-Host "  $imp"
}
