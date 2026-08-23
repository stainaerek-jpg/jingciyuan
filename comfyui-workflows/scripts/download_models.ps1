[CmdletBinding()]
param(
  [string]$ModelsRoot = $env:COMFYUI_MODELS_ROOT
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ModelsRoot)) {
  throw 'Set COMFYUI_MODELS_ROOT or pass -ModelsRoot explicitly.'
}
$downloads = @(
  @{
    Name = 'Qwen Image Edit 2511 INT8 ConvRot'
    Uri = 'https://huggingface.co/Comfy-Org/Qwen-Image-Edit_ComfyUI/resolve/main/split_files/diffusion_models/qwen_image_edit_2511_int8_convrot.safetensors'
    Destination = Join-Path $ModelsRoot 'diffusion_models\qwen_image_edit_2511_int8_convrot.safetensors'
    MinimumBytes = 18000000000
  },
  @{
    Name = 'Qwen 2.5 VL 7B FP8 text encoder'
    Uri = 'https://huggingface.co/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/text_encoders/qwen_2.5_vl_7b_fp8_scaled.safetensors'
    Destination = Join-Path $ModelsRoot 'text_encoders\qwen_2.5_vl_7b_fp8_scaled.safetensors'
    MinimumBytes = 8000000000
  },
  @{
    Name = 'Qwen Image VAE'
    Uri = 'https://huggingface.co/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/vae/qwen_image_vae.safetensors'
    Destination = Join-Path $ModelsRoot 'vae\qwen_image_vae.safetensors'
    MinimumBytes = 200000000
  }
)

foreach ($download in $downloads) {
  $parent = Split-Path -Parent $download.Destination
  New-Item -ItemType Directory -Force -Path $parent | Out-Null
  if ((Test-Path -LiteralPath $download.Destination) -and (Get-Item -LiteralPath $download.Destination).Length -ge $download.MinimumBytes) {
    Write-Host "SKIP $($download.Name): already present"
    continue
  }
  Write-Host "DOWNLOAD $($download.Name)"
  & curl.exe --location --fail --retry 5 --retry-delay 3 --continue-at - --output $download.Destination $download.Uri
  if ($LASTEXITCODE -ne 0) { throw "Download failed: $($download.Name)" }
  $actual = (Get-Item -LiteralPath $download.Destination).Length
  if ($actual -lt $download.MinimumBytes) { throw "Downloaded file is unexpectedly small: $($download.Destination) ($actual bytes)" }
  Write-Host "OK $($download.Name): $actual bytes"
}
