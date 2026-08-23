from __future__ import annotations

import argparse
import importlib.util
import json
import sys
import types
from pathlib import Path

import torch
from PIL import Image


def load_nodes(path: Path, output: Path):
    folder_paths = types.ModuleType("folder_paths")
    folder_paths.get_output_directory = lambda: str(output)
    sys.modules["folder_paths"] = folder_paths
    spec = importlib.util.spec_from_file_location("ygl_nodes_test", path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader
    spec.loader.exec_module(module)
    return module


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--nodes", type=Path, required=True)
    parser.add_argument("--reference", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--workflows", type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    ygl = load_nodes(args.nodes.resolve(), args.output.resolve())

    prompt, context = ygl.YGLCharacterContext().build(
        "pose_scene",
        False,
        "茉茉在教室窗边阅读，保持同一身份。",
        "低饱和、月纸白留白、错时蓝紫阴影、画面无文字。",
    )
    assert "same single character MOMO" in prompt
    context_data = json.loads(context)
    assert context_data["governance"]["status"] == "draft"
    assert context_data["governance"]["aiMayChangeStatus"] is False
    assert context_data["wardrobeChangeApproved"] is False
    try:
        ygl.YGLCharacterContext().build("campaign_outfit", False, "换装", "保持身份")
    except ValueError:
        pass
    else:
        raise AssertionError("Unapproved wardrobe change must be rejected")

    with Image.open(args.reference).convert("RGB") as image:
        image = image.resize((720, 900))
        tensor = torch.from_numpy(__import__("numpy").asarray(image).copy()).float()[None, ...] / 255.0
    composed, layout_json = ygl.YGLBrandLayout().compose(
        tensor, "social_4x5", "editorial_split", "课间", "世界，在余光里发生。",
        "余光里", "YUGUANGLI", "brand_serif", "right",
    )
    assert tuple(composed.shape) == (1, 1350, 1080, 3)
    layout = json.loads(layout_json)
    assert layout["targetColorRatio"] == {
        "moon_paper_white": 60,
        "displaced_blue_violet": 20,
        "deep_grape_gray": 12,
        "sunset_apricot": 5,
        "mist_cherry_gray": 3,
    }
    result = ygl.YGLSaveWithManifest().save(
        composed, "Yuguangli/tests/poster", layout_json, "draft"
    )
    image_path = Path(result["result"][0])
    manifest_path = Path(result["result"][1])
    assert image_path.exists() and manifest_path.exists()
    saved = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert saved["status"] == "draft"
    assert saved["governance"]["autoWriteToVisualOS"] is False

    for workflow_path in sorted(args.workflows.glob("*.json")):
        workflow = json.loads(workflow_path.read_text(encoding="utf-8"))
        node_ids = {node["id"] for node in workflow["nodes"]}
        for workflow_link in workflow["links"]:
            assert workflow_link[1] in node_ids and workflow_link[3] in node_ids
        print(f"WORKFLOW_OK={workflow_path.name} NODES={len(node_ids)} LINKS={len(workflow['links'])}")
    print(f"IMAGE={image_path}")
    print(f"MANIFEST={manifest_path}")
    print("VERIFY_YGL_NODES=PASS")


if __name__ == "__main__":
    main()
