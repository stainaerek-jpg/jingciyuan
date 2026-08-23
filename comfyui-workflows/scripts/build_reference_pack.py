from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def save_copy(source: Path, destination: Path, output: Path, source_id: str) -> dict:
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, destination)
    with Image.open(destination) as image:
        size = list(image.size)
    return {
        "file": destination.relative_to(output).as_posix(),
        "sha256": sha256(destination),
        "width": size[0],
        "height": size[1],
        "source_id": source_id,
        "crop_box": None,
    }


def save_crop(
    source: Path,
    destination: Path,
    output: Path,
    source_id: str,
    crop_box: tuple[int, int, int, int],
) -> dict:
    destination.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        image.convert("RGB").crop(crop_box).save(destination, quality=96, subsampling=0)
    with Image.open(destination) as image:
        size = list(image.size)
    return {
        "file": destination.relative_to(output).as_posix(),
        "sha256": sha256(destination),
        "width": size[0],
        "height": size[1],
        "source_id": source_id,
        "crop_box": list(crop_box),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--momo-source", type=Path, required=True)
    parser.add_argument("--style-source", type=Path, required=True)
    parser.add_argument("--comfy-input", type=Path)
    args = parser.parse_args()

    output = args.output.resolve()
    momo = output / "momo"
    style = output / "style"
    files: dict[str, dict] = {}
    momo_source = args.momo_source.resolve()
    style_source = args.style_source.resolve()

    source_detail = momo_source / "1-Photo-1.jpg"
    source_turn = momo_source / "2-Photo-2.jpg"
    source_main = momo_source / "3-Photo-3.jpg"

    files["momo_detail_sheet"] = save_copy(source_detail, momo / "momo_detail_sheet.jpg", output, "momo:1-Photo-1.jpg")
    files["momo_turnaround"] = save_copy(source_turn, momo / "momo_turnaround.jpg", output, "momo:2-Photo-2.jpg")
    files["momo_master_full"] = save_copy(source_main, momo / "momo_master_full.jpg", output, "momo:3-Photo-3.jpg")
    files["momo_face_identity"] = save_crop(source_main, momo / "momo_face_identity.jpg", output, "momo:3-Photo-3.jpg", (270, 35, 750, 520))
    files["momo_front_identity"] = save_crop(source_turn, momo / "momo_front_identity.jpg", output, "momo:2-Photo-2.jpg", (60, 70, 450, 900))
    files["momo_side_identity"] = save_crop(source_turn, momo / "momo_side_identity.jpg", output, "momo:2-Photo-2.jpg", (445, 70, 825, 900))
    files["momo_back_identity"] = save_crop(source_turn, momo / "momo_back_identity.jpg", output, "momo:2-Photo-2.jpg", (825, 70, 1220, 900))
    files["momo_glasses_detail"] = save_crop(source_detail, momo / "momo_glasses_detail.jpg", output, "momo:1-Photo-1.jpg", (15, 90, 380, 415))
    files["momo_hairclip_detail"] = save_crop(source_detail, momo / "momo_hairclip_detail.jpg", output, "momo:1-Photo-1.jpg", (385, 90, 660, 415))

    style_names = {
        1: "ygl_brand_board",
        2: "ygl_product_still_life",
        3: "ygl_momo_standing_poster",
        4: "ygl_momo_breaktime_poster",
    }
    for index, name in style_names.items():
        source_name = f"{index}-Photo-{index}.jpg"
        files[name] = save_copy(style_source / source_name, style / f"{name}.jpg", output, f"style:{source_name}")

    manifest = {
        "schema": "ygl-reference-pack/v1",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "status": "local_reference_inputs",
        "public_release_status": "human_review_required",
        "character_policy": {
            "identity": "locked",
            "clothing": "mutable_only_after_human_approval",
            "momo_sources": ["momo_detail_sheet", "momo_turnaround", "momo_master_full"],
        },
        "style_policy": {
            "usage": "style_reference_only",
            "pixel_template": False,
            "allowed_text_logo": ["余光里", "YUGUANGLI"],
            "prohibited_ai_symbols": ["eye icon", "invented logo", "watermark"],
        },
        "files": files,
    }
    manifest_path = output / "reference-manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.comfy_input:
        input_root = args.comfy_input.resolve()
        target = input_root / "Yuguangli" / "reference-system"
        if target.exists():
            shutil.rmtree(target)
        shutil.copytree(output, target)
        aliases = []
        for key, record in files.items():
            alias = input_root / f"YGL_{key}.jpg"
            shutil.copy2(output / record["file"], alias)
            aliases.append(alias.name)
        print(f"COMFY_INPUT={target}")
        print(f"COMFY_ALIASES={len(aliases)}")
    print(f"MANIFEST={manifest_path}")
    print(f"FILES={len(files)}")


if __name__ == "__main__":
    main()
