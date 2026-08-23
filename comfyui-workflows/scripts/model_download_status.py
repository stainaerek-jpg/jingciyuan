from __future__ import annotations

import argparse
import json
import os
from pathlib import Path


MANIFEST = Path(__file__).resolve().parents[1] / "model-manifest.json"


def main() -> None:
    parser = argparse.ArgumentParser()
    models_root = os.environ.get("COMFYUI_MODELS_ROOT")
    parser.add_argument("--models-root", type=Path, default=Path(models_root) if models_root else None)
    args = parser.parse_args()
    if args.models_root is None:
        parser.error("set COMFYUI_MODELS_ROOT or pass --models-root")

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    locations = {"diffusion_model": "diffusion_models", "text_encoder": "text_encoders", "vae": "vae"}
    for record in manifest["qwenFiles"]:
        final = args.models_root / locations[record["role"]] / record["installedName"]
        if final.exists():
            current = final.stat().st_size
            state = "complete-size-unverified-sha"
        elif record["role"] == "diffusion_model":
            parts = final.parent / f".{final.name}.parts"
            current = sum(path.stat().st_size for path in parts.glob("*.part")) if parts.exists() else 0
            state = "downloading-ranged-parts"
        else:
            partial = final.with_suffix(final.suffix + ".partial")
            current = partial.stat().st_size if partial.exists() else 0
            state = "downloading-resumable-file" if current else "not-started"
        expected = record["size"]
        print(f"{record['role']}: {current}/{expected} ({current / expected:.2%}) {state}")


if __name__ == "__main__":
    main()
