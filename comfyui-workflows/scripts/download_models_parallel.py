from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import shutil
import subprocess
import threading
import time
from pathlib import Path

import requests


MODELS = (
    (
        "https://huggingface.co/Comfy-Org/Qwen-Image-Edit_ComfyUI/resolve/main/split_files/diffusion_models/qwen_image_edit_2511_int8_convrot.safetensors",
        "diffusion_models/qwen_image_edit_2511_int8_convrot.safetensors",
    ),
    (
        "https://huggingface.co/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/text_encoders/qwen_2.5_vl_7b_fp8_scaled.safetensors",
        "text_encoders/qwen_2.5_vl_7b_fp8_scaled.safetensors",
    ),
    (
        "https://huggingface.co/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/vae/qwen_image_vae.safetensors",
        "vae/qwen_image_vae.safetensors",
    ),
)


def resolve(url: str) -> tuple[str, int]:
    response = requests.get(url, headers={"Range": "bytes=0-0"}, stream=True, allow_redirects=True, timeout=90)
    response.raise_for_status()
    content_range = response.headers.get("Content-Range", "")
    final_url = response.url
    response.close()
    if "/" not in content_range:
        raise RuntimeError(f"Server does not expose byte ranges: status={response.status_code} Content-Range={content_range!r}")
    return final_url, int(content_range.rsplit("/", 1)[1])


def download_part(url: str, part_path: Path, start: int, end: int, progress: dict, lock: threading.Lock, part_index: int) -> None:
    expected = end - start + 1
    existing = part_path.stat().st_size if part_path.exists() else 0
    if existing == expected:
        with lock:
            progress["bytes"] += existing
        return
    if existing > expected:
        part_path.unlink()
        existing = 0
    for attempt in range(8):
        try:
            before = existing
            temporary = part_path.with_suffix(".download")
            if temporary.exists():
                temporary.unlink()
            range_start = start + existing
            subprocess.run(
                [
                    "curl.exe", "--location", "--fail", "--silent", "--show-error",
                    "--retry", "8", "--retry-all-errors", "--retry-delay", "2",
                    "--connect-timeout", "30", "--speed-limit", "10240", "--speed-time", "120",
                    "--range", f"{range_start}-{end}", "--output", str(temporary), f"{url}?download=true&ygl_part={part_index}",
                ],
                check=True,
            )
            with part_path.open("ab" if existing else "wb") as output, temporary.open("rb") as source:
                shutil.copyfileobj(source, output, 16 * 1024 * 1024)
            temporary.unlink()
            existing = part_path.stat().st_size
            with lock:
                progress["bytes"] += existing - before
            if existing == expected:
                return
            raise RuntimeError(f"Incomplete range {start}-{end}: {existing}/{expected}")
        except Exception:
            if attempt == 7:
                raise
            time.sleep(min(30, 2 ** attempt))
            existing = part_path.stat().st_size if part_path.exists() else 0


def validate_safetensors(path: Path, expected_size: int) -> None:
    if path.stat().st_size != expected_size:
        raise RuntimeError(f"Size mismatch for {path}: {path.stat().st_size} != {expected_size}")
    with path.open("rb") as handle:
        header_size = int.from_bytes(handle.read(8), "little")
        if not 2 <= header_size <= 100_000_000:
            raise RuntimeError(f"Invalid safetensors header length: {header_size}")
        header = json.loads(handle.read(header_size))
        if not isinstance(header, dict) or not header:
            raise RuntimeError("Invalid safetensors JSON header")


def download(url: str, destination: Path, workers: int, part_size: int) -> None:
    _, total = resolve(url)
    if destination.exists() and destination.stat().st_size == total:
        validate_safetensors(destination, total)
        print(f"SKIP={destination} BYTES={total}", flush=True)
        return
    destination.parent.mkdir(parents=True, exist_ok=True)
    parts_dir = destination.parent / f".{destination.name}.parts"
    parts_dir.mkdir(parents=True, exist_ok=True)
    ranges = [(start, min(total - 1, start + part_size - 1)) for start in range(0, total, part_size)]
    progress = {"bytes": 0}
    lock = threading.Lock()
    started = time.monotonic()
    print(f"START={destination} BYTES={total} PARTS={len(ranges)} WORKERS={workers}", flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as executor:
        futures = [
            # Resolve each ranged request from the stable Hugging Face URL. Reusing the
            # signed URL returned for the 0-0 probe causes 403 responses for other ranges.
            executor.submit(download_part, url, parts_dir / f"{index:05d}.part", start, end, progress, lock, index)
            for index, (start, end) in enumerate(ranges)
        ]
        while True:
            done = sum(future.done() for future in futures)
            with lock:
                current = progress["bytes"]
            elapsed = max(0.1, time.monotonic() - started)
            print(f"PROGRESS={destination.name} {current}/{total} {current / total:.2%} {current / elapsed / 1024 / 1024:.2f}MiB/s DONE={done}/{len(futures)}", flush=True)
            if done == len(futures):
                break
            time.sleep(10)
        for future in futures:
            future.result()
    assembled = destination.with_suffix(destination.suffix + ".assembling")
    with assembled.open("wb") as output:
        for index in range(len(ranges)):
            with (parts_dir / f"{index:05d}.part").open("rb") as part:
                shutil.copyfileobj(part, output, 16 * 1024 * 1024)
    validate_safetensors(assembled, total)
    os.replace(assembled, destination)
    shutil.rmtree(parts_dir)
    print(f"OK={destination} BYTES={total}", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    models_root = os.environ.get("COMFYUI_MODELS_ROOT")
    parser.add_argument("--models-root", type=Path, default=Path(models_root) if models_root else None)
    parser.add_argument("--workers", type=int, default=12)
    parser.add_argument("--part-mib", type=int, default=256)
    args = parser.parse_args()
    if args.models_root is None:
        parser.error("set COMFYUI_MODELS_ROOT or pass --models-root")
    for url, relative in MODELS:
        download(url, args.models_root / relative, args.workers, args.part_mib * 1024 * 1024)


if __name__ == "__main__":
    main()
