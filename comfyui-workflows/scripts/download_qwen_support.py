from __future__ import annotations

import argparse
import hashlib
import os
import subprocess
from pathlib import Path


FILES = (
    (
        "https://huggingface.co/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/vae/qwen_image_vae.safetensors",
        "vae/qwen_image_vae.safetensors",
        253_806_246,
        "a70580f0213e67967ee9c95f05bb400e8fb08307e017a924bf3441223e023d1f",
    ),
    (
        "https://huggingface.co/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/text_encoders/qwen_2.5_vl_7b_fp8_scaled.safetensors",
        "text_encoders/qwen_2.5_vl_7b_fp8_scaled.safetensors",
        9_384_670_680,
        "cb5636d852a0ea6a9075ab1bef496c0db7aef13c02350571e388aea959c5c0b4",
    ),
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(16 * 1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    models_root = os.environ.get("COMFYUI_MODELS_ROOT")
    parser.add_argument("--models-root", type=Path, default=Path(models_root) if models_root else None)
    args = parser.parse_args()
    if args.models_root is None:
        parser.error("set COMFYUI_MODELS_ROOT or pass --models-root")
    for url, relative, size, expected_sha in FILES:
        destination = args.models_root / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        if destination.exists() and destination.stat().st_size == size and sha256(destination) == expected_sha:
            print(f"SKIP={destination}", flush=True)
            continue
        partial = destination.with_suffix(destination.suffix + ".partial")
        print(f"DOWNLOAD={destination} RESUME_BYTES={partial.stat().st_size if partial.exists() else 0}", flush=True)
        subprocess.run(
            ["curl.exe", "--location", "--fail", "--retry", "20", "--retry-all-errors", "--retry-delay", "3",
             "--continue-at", "-", "--output", str(partial), url],
            check=True,
        )
        if partial.stat().st_size != size:
            raise RuntimeError(f"Size mismatch: {partial.stat().st_size} != {size}")
        actual_sha = sha256(partial)
        if actual_sha != expected_sha:
            raise RuntimeError(f"SHA-256 mismatch for {partial}: {actual_sha} != {expected_sha}")
        os.replace(partial, destination)
        print(f"OK={destination} SHA256={actual_sha}", flush=True)


if __name__ == "__main__":
    main()
