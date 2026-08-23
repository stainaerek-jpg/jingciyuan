# 余光里 ComfyUI「角色与图文」V1

本目录包含余光里本地内容生产链路：

1. `workflows/00_YGL_REFERENCE_SYSTEM.json`：检查正式母图组、视觉参考组与规则清单。
2. `workflows/01_MOMO_SCENE_BALANCED.json`：FLUX.2 Klein 快速探索，Qwen-Image-Edit-2511 执行多参考身份精修。
3. `workflows/02_YGL_POSTER_COMPOSER.json`：将审核过的无字底图组合为确定性中文图文。

## 模型分工

| 模型 | 角色 | 本机策略 |
| --- | --- | --- |
| FLUX.2 Klein 4B | 快速构图、光影与场景草案 | 使用已安装 Base 4B；结果不声明身份保持 |
| Qwen Image Edit 2511 | 茉茉多参考身份保持与场景编辑 | 使用 INT8 ConvRot 权重，适配 16GB 显存并允许内存卸载 |
| 确定性 PIL 排版 | 中文、文字标识、色板与版式 | 不把中文交给扩散模型生成 |

Qwen 2511 的选择依据是它的图像编辑、角色一致性和多图参考能力；这里的“一致性”仍需要真实样张复核，不能把模型能力说明等同于本项目已经通过身份验收。

## 事实与边界

- 茉茉三张母图是当前最高优先级角色视觉事实。
- 视觉设计四图只提供风格参考，不要求像素级复刻。
- 正式色彩比例为 60 / 20 / 12 / 5 / 3。
- 只采用确定排版的 `余光里 / YUGUANGLI` 临时文字标识；它不是最终矢量 Logo。忽略参考图中的 AI 眼睛和其他杂项符号。
- 所有生成结果默认是 `draft`，必须人工审核后再导入 Visual OS。
- 没有真实商品参考时，任何生成眼镜都只能标记为概念视觉。

## 本机安装位置

- 节点：`ComfyUI/custom_nodes/ComfyUI-Yuguangli`
- 工作流：`ComfyUI/user/default/workflows`
- UI 可选参考图：`ComfyUI/input/YGL_*.jpg`
- 完整参考包：`ComfyUI/input/Yuguangli/reference-system`
- 输出：当前运行实例的 `output/Yuguangli`
- 共享模型配置：`ComfyUI/extra_model_paths_yuguangli.yaml`

仓库只提供 `extra_model_paths.example.yaml`。请复制为
`extra_model_paths.yaml` 并填写本机目录；真实配置和参考包图像不会进入公开 Git。

## 安装

在仓库根目录运行：

```powershell
$env:COMFYUI_ROOT = 'X:\path\to\ComfyUI'
$env:COMFYUI_MODELS_ROOT = 'X:\path\to\ComfyUI-Shared\models'
$env:YGL_MOMO_REFERENCE_SOURCE = 'X:\private\momo-source'
$env:YGL_STYLE_REFERENCE_SOURCE = 'X:\private\style-source'
Copy-Item .\comfyui-workflows\extra_model_paths.example.yaml `
  .\comfyui-workflows\extra_model_paths.yaml
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\comfyui-workflows\scripts\download_fonts.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\comfyui-workflows\scripts\install_ygl_comfy.ps1
```

模型下载支持普通 `curl`、Hugging Face Xet 与分块三种脚本；本机代理下以实际稳定性为准：

```powershell
$ComfyPython = Join-Path $env:COMFYUI_ROOT '.venv\Scripts\python.exe'
& $ComfyPython `
  .\comfyui-workflows\scripts\download_models_parallel.py --workers 2 --part-mib 64
```

命令行启动 ComfyUI 时必须显式读取共享模型目录：

```powershell
& $ComfyPython (Join-Path $env:COMFYUI_ROOT 'main.py') `
  --listen 127.0.0.1 --port 8188 `
  --extra-model-paths-config (Join-Path $env:COMFYUI_ROOT 'extra_model_paths_yuguangli.yaml')
```

## 验证

```powershell
& $ComfyPython `
  .\comfyui-workflows\scripts\verify_ygl_nodes.py `
  --nodes .\comfyui-workflows\ComfyUI-Yuguangli\ygl_nodes.py `
  --reference .\comfyui-workflows\reference-pack\momo\momo_master_full.jpg `
  --output .\comfyui-workflows\test-output `
  --workflows .\comfyui-workflows\workflows

& $ComfyPython `
  .\comfyui-workflows\scripts\run_comfy_smoke.py --mode layout
```

真实 Qwen 烟测使用 `run_comfy_smoke.py --mode qwen`。只有输出 PNG、同名 JSON 且人物身份经人工复核后，才能说本项目的身份保持链路通过。
