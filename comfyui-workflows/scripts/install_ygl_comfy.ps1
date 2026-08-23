[CmdletBinding()]
param(
  [string]$ComfyRoot = $env:COMFYUI_ROOT,
  [string]$ComfyInput = '',
  [string]$MomoSource = $env:YGL_MOMO_REFERENCE_SOURCE,
  [string]$StyleSource = $env:YGL_STYLE_REFERENCE_SOURCE
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ComfyRoot)) {
  throw 'Set COMFYUI_ROOT or pass -ComfyRoot explicitly.'
}
if ([string]::IsNullOrWhiteSpace($MomoSource) -or [string]::IsNullOrWhiteSpace($StyleSource)) {
  throw 'Set YGL_MOMO_REFERENCE_SOURCE and YGL_STYLE_REFERENCE_SOURCE or pass -MomoSource and -StyleSource.'
}
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$python = Join-Path $ComfyRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $python)) { throw "ComfyUI Python not found: $python" }
if ([string]::IsNullOrWhiteSpace($ComfyInput)) { $ComfyInput = Join-Path $ComfyRoot 'input' }

& $python (Join-Path $PSScriptRoot 'build_reference_pack.py') `
  --output (Join-Path $projectRoot 'reference-pack') `
  --momo-source $MomoSource `
  --style-source $StyleSource `
  --comfy-input $ComfyInput
& $python (Join-Path $PSScriptRoot 'build_workflows.py') `
  --qwen-blueprint (Join-Path $ComfyRoot 'blueprints\Image Edit (Qwen 2511).json') `
  --flux-workflow (Join-Path $ComfyRoot 'user\default\workflows\Yuguangli_01_character_concept_FLUX2_Klein.json') `
  --output (Join-Path $projectRoot 'workflows')

$customTarget = Join-Path $ComfyRoot 'custom_nodes\ComfyUI-Yuguangli'
$workflowTarget = Join-Path $ComfyRoot 'user\default\workflows'
New-Item -ItemType Directory -Force -Path $customTarget, $workflowTarget | Out-Null
Copy-Item -LiteralPath (Join-Path $projectRoot 'ComfyUI-Yuguangli\__init__.py') -Destination $customTarget -Force
Copy-Item -LiteralPath (Join-Path $projectRoot 'ComfyUI-Yuguangli\ygl_nodes.py') -Destination $customTarget -Force
Copy-Item -LiteralPath (Join-Path $projectRoot 'ComfyUI-Yuguangli\README.md') -Destination $customTarget -Force
if (Test-Path -LiteralPath (Join-Path $projectRoot 'ComfyUI-Yuguangli\fonts')) {
  Copy-Item -LiteralPath (Join-Path $projectRoot 'ComfyUI-Yuguangli\fonts') -Destination $customTarget -Recurse -Force
}
Get-ChildItem -LiteralPath (Join-Path $projectRoot 'workflows') -Filter '*.json' | Copy-Item -Destination $workflowTarget -Force
Copy-Item -LiteralPath (Join-Path $projectRoot 'extra_model_paths.yaml') -Destination (Join-Path $ComfyRoot 'extra_model_paths_yuguangli.yaml') -Force

Write-Host "CUSTOM_NODE=$customTarget"
Write-Host "WORKFLOWS=$workflowTarget"
Write-Host "MODEL_PATHS=$(Join-Path $ComfyRoot 'extra_model_paths_yuguangli.yaml')"
