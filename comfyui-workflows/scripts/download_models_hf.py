from __future__ import annotations

import argparse
import os
import shutil
from pathlib import Path

from huggingface_hub import hf_hub_download


MODELS = (
    (
        "Comfy-Org/Qwen-Image-Edit_ComfyUI",
        "split_files/diffusion_models/qwen_image_edit_2511_int8_convrot.safetensors",
        "diffusion_models/qwen_image_edit_2511_int8_convrot.safetensors",
        18_000_000_000,
    ),
    (
        "Comfy-Org/Qwen-Image_ComfyUI",
        "split_files/text_encoders/qwen_2.5_vl_7b_fp8_scaled.safetensors",
        "text_encoders/qwen_2.5_vl_7b_fp8_scaled.safetensors",
        8_000_000_000,
    ),
    (
        "Comfy-Org/Qwen-Image_ComfyUI",
        "split_files/vae/qwen_image_vae.safetensors",
        "vae/qwen_image_vae.safetensors",
        200_000_000,
    ),
)


def main() -> None:
    parser = argparse.ArgumentParser()
    models_root = os.environ.get("COMFYUI_MODELS_ROOT")
    parser.add_argument("--models-root", type=Path, default=Path(models_root) if models_root else None)
    args = parser.parse_args()
    if args.models_root is None:
        parser.error("set COMFYUI_MODELS_ROOT or pass --models-root")
    root = args.models_root.resolve()
    os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

    for repo_id, filename, relative_destination, minimum_size in MODELS:
        destination = root / relative_destination
        destination.parent.mkdir(parents=True, exist_ok=True)
        if destination.exists() and destination.stat().st_size >= minimum_size:
            print(f"SKIP={destination}", flush=True)
            continue
        print(f"DOWNLOAD={repo_id}/{filename}", flush=True)
        staged = Path(hf_hub_download(repo_id=repo_id, filename=filename, local_dir=root / ".hf-stage"))
        if staged.stat().st_size < minimum_size:
            raise RuntimeError(f"Unexpectedly small model: {staged} ({staged.stat().st_size} bytes)")
        shutil.move(str(staged), str(destination))
        print(f"OK={destination} BYTES={destination.stat().st_size}", flush=True)


if __name__ == "__main__":
    main()
