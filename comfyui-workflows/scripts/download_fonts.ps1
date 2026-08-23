[CmdletBinding()]
param(
  [string]$FontsRoot = ''
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($FontsRoot)) {
  $FontsRoot = Join-Path $PSScriptRoot '..\ComfyUI-Yuguangli\fonts'
}
New-Item -ItemType Directory -Force -Path $FontsRoot | Out-Null
$files = @(
  @('https://raw.githubusercontent.com/adobe-fonts/source-han-sans/release/OTF/SimplifiedChinese/SourceHanSansSC-Regular.otf', 'SourceHanSansSC-Regular.otf'),
  @('https://raw.githubusercontent.com/adobe-fonts/source-han-serif/release/OTF/SimplifiedChinese/SourceHanSerifSC-Regular.otf', 'SourceHanSerifSC-Regular.otf'),
  @('https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/fonts/TTF/LXGWWenKai-Regular.ttf', 'LXGWWenKai-Regular.ttf'),
  @('https://raw.githubusercontent.com/adobe-fonts/source-han-sans/release/LICENSE.txt', 'OFL-SourceHanSans.txt'),
  @('https://raw.githubusercontent.com/adobe-fonts/source-han-serif/release/LICENSE.txt', 'OFL-SourceHanSerif.txt'),
  @('https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/OFL.txt', 'OFL-LXGWWenKai.txt')
)
foreach ($file in $files) {
  $target = Join-Path $FontsRoot $file[1]
  if (Test-Path -LiteralPath $target) { continue }
  & curl.exe --location --fail --retry 3 --output $target $file[0]
  if ($LASTEXITCODE -ne 0) { throw "Font download failed: $($file[1])" }
}
Get-ChildItem -LiteralPath $FontsRoot | Select-Object Name, Length
