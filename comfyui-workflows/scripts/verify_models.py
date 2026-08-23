from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path


DESTINATIONS = {
    "diffusion_model": "diffusion_models",
    "text_encoder": "text_encoders",
    "vae": "vae",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(32 * 1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def validate_safetensors(path: Path) -> None:
    with path.open("rb") as handle:
        header_size = int.from_bytes(handle.read(8), "little")
        if not 2 <= header_size <= 100_000_000:
            raise RuntimeError(f"Invalid safetensors header length for {path}: {header_size}")
        header = json.loads(handle.read(header_size))
        if not isinstance(header, dict) or not header:
            raise RuntimeError(f"Invalid safetensors header for {path}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, required=True)
    models_root = os.environ.get("COMFYUI_MODELS_ROOT")
    parser.add_argument("--models-root", type=Path, default=Path(models_root) if models_root else None)
    args = parser.parse_args()
    if args.models_root is None:
        parser.error("set COMFYUI_MODELS_ROOT or pass --models-root")
    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    for record in manifest["qwenFiles"]:
        path = args.models_root / DESTINATIONS[record["role"]] / record["installedName"]
        if not path.exists():
            raise FileNotFoundError(path)
        if path.stat().st_size != record["size"]:
            raise RuntimeError(f"Size mismatch for {path}: {path.stat().st_size} != {record['size']}")
        validate_safetensors(path)
        actual = sha256(path)
        if actual != record["sha256"]:
            raise RuntimeError(f"SHA-256 mismatch for {path}: {actual} != {record['sha256']}")
        print(f"MODEL_OK={path} SHA256={actual}")
    print("VERIFY_MODELS=PASS")


if __name__ == "__main__":
    main()
