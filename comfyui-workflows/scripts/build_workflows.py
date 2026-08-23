from __future__ import annotations

import argparse
import copy
import json
import uuid
from pathlib import Path


def node(node_id: int, node_type: str, pos: tuple[int, int], size: tuple[int, int], *,
         inputs: list | None = None, outputs: list | None = None,
         widgets: list | None = None, title: str | None = None) -> dict:
    result = {
        "id": node_id,
        "type": node_type,
        "pos": list(pos),
        "size": list(size),
        "flags": {},
        "order": node_id,
        "mode": 0,
        "inputs": inputs or [],
        "outputs": outputs or [],
        "properties": {"Node name for S&R": node_type},
        "widgets_values": widgets or [],
    }
    if title:
        result["title"] = title
    return result


def load_image(node_id: int, pos: tuple[int, int], filename: str, title: str) -> dict:
    return node(
        node_id, "LoadImage", pos, (315, 314),
        inputs=[{"name": "image", "type": "COMBO", "widget": {"name": "image"}, "link": None},
                {"name": "upload", "type": "IMAGEUPLOAD", "widget": {"name": "upload"}, "link": None}],
        outputs=[{"name": "IMAGE", "type": "IMAGE", "links": []},
                 {"name": "MASK", "type": "MASK", "links": None}],
        widgets=[filename, "image"], title=title,
    )


def preview(node_id: int, pos: tuple[int, int], title: str) -> dict:
    return node(node_id, "PreviewImage", pos, (330, 360),
                inputs=[{"name": "images", "type": "IMAGE", "link": None}],
                outputs=[], title=title)


def note(node_id: int, pos: tuple[int, int], size: tuple[int, int], text: str, title: str | None = None) -> dict:
    return node(node_id, "MarkdownNote", pos, size, widgets=[text], title=title)


def link(workflow: dict, origin: int, origin_slot: int, target: int, target_slot: int, value_type: str) -> int:
    link_id = workflow["last_link_id"] + 1
    workflow["last_link_id"] = link_id
    workflow["links"].append([link_id, origin, origin_slot, target, target_slot, value_type])
    origin_node = next(n for n in workflow["nodes"] if n["id"] == origin)
    target_node = next(n for n in workflow["nodes"] if n["id"] == target)
    if origin_node["outputs"][origin_slot].get("links") is None:
        origin_node["outputs"][origin_slot]["links"] = []
    origin_node["outputs"][origin_slot]["links"].append(link_id)
    target_node["inputs"][target_slot]["link"] = link_id
    return link_id


def base() -> dict:
    return {
        "id": str(uuid.uuid4()), "revision": 0, "last_node_id": 0, "last_link_id": 0,
        "nodes": [], "links": [], "groups": [], "definitions": {"subgraphs": []},
        "config": {}, "extra": {"ds": {"scale": 0.65, "offset": [450, 300]}}, "version": 0.4,
    }


def replace_model_reference(value, old_name: str, new_name: str, new_url: str):
    """Replace a model reference in copied blueprint metadata and widgets."""
    if isinstance(value, dict):
        for key, item in value.items():
            if item == old_name:
                value[key] = new_name
            elif key == "url" and isinstance(item, str) and old_name in item:
                value[key] = new_url
            else:
                replace_model_reference(item, old_name, new_name, new_url)
    elif isinstance(value, list):
        for index, item in enumerate(value):
            if item == old_name:
                value[index] = new_name
            else:
                replace_model_reference(item, old_name, new_name, new_url)


def reference_workflow() -> dict:
    w = base()
    w["nodes"].append(note(1, (-720, -620), (650, 420), """# 余光里参考系统 / Reference System

**人物事实层**：三张母图共同定义茉茉身份；身份锁定，服装仅经人工批准后可变。

**风格参考层**：四张视觉稿只作为构图、光影与色彩参考，不是像素模板。

**禁止事项**：不得生成眼睛图标、虚构 Logo、水印；概念眼镜不得写成真实 SKU。

色彩比例：#F5F1E8 60% / #6B6F9E 20% / #5C5563 12% / #E6A07A 5% / #D8CED1 3%。""", "余光里参考治理"))
    refs = [
        ("YGL_momo_detail_sheet.jpg", "MOMO 细节母图"),
        ("YGL_momo_turnaround.jpg", "MOMO 三视图母图"),
        ("YGL_momo_master_full.jpg", "MOMO 主母图"),
        ("YGL_ygl_brand_board.jpg", "品牌视觉板"),
        ("YGL_ygl_product_still_life.jpg", "产品静物风格"),
        ("YGL_ygl_momo_standing_poster.jpg", "人物站姿海报风格"),
        ("YGL_ygl_momo_breaktime_poster.jpg", "人物课间海报风格"),
    ]
    for index, (filename, title) in enumerate(refs, 2):
        col = (index - 2) % 4
        row = (index - 2) // 4
        source = load_image(index, (-700 + col * 680, -120 + row * 760), filename, title)
        view = preview(index + 20, (-350 + col * 680, -120 + row * 760), title + " · 预览")
        w["nodes"].extend([source, view])
        link(w, index, 0, index + 20, 0, "IMAGE")
    w["last_node_id"] = max(n["id"] for n in w["nodes"])
    return w


def character_context(node_id: int, pos: tuple[int, int]) -> dict:
    return node(
        node_id, "YGLCharacterContext", pos, (420, 360),
        inputs=[
            {"name": "mode", "type": "COMBO", "widget": {"name": "mode"}, "link": None},
            {"name": "wardrobe_change_approved", "type": "BOOLEAN", "widget": {"name": "wardrobe_change_approved"}, "link": None},
            {"name": "scene_instruction", "type": "STRING", "widget": {"name": "scene_instruction"}, "link": None},
            {"name": "campaign_notes", "type": "STRING", "widget": {"name": "campaign_notes"}, "link": None},
        ],
        outputs=[{"name": "PROMPT", "type": "STRING", "links": []},
                 {"name": "MANIFEST", "type": "STRING", "links": []}],
        widgets=["pose_scene", False, "午后课间，茉茉站在教室窗边，暖色余光、安静克制、编辑插画质感。保持人物身份与眼镜结构。", "月纸白留白、错时蓝紫阴影、日落杏余光；画面内不添加文字或图标。"],
        title="MOMO 身份锁定与场景约束",
    )


def save_manifest(node_id: int, pos: tuple[int, int], prefix: str, title: str) -> dict:
    return node(
        node_id, "YGLSaveWithManifest", pos, (360, 260),
        inputs=[
            {"name": "images", "type": "IMAGE", "link": None},
            {"name": "filename_prefix", "type": "STRING", "widget": {"name": "filename_prefix"}, "link": None},
            {"name": "manifest_json", "type": "STRING", "widget": {"name": "manifest_json"}, "link": None},
            {"name": "status", "type": "COMBO", "widget": {"name": "status"}, "link": None},
        ], outputs=[{"name": "image_paths", "type": "STRING", "links": None},
                    {"name": "manifest_paths", "type": "STRING", "links": None}],
        widgets=[prefix, "{}", "draft"], title=title,
    )


def balanced_workflow(qwen_blueprint: dict, flux_workflow: dict) -> dict:
    w = base()
    qwen_def = copy.deepcopy(qwen_blueprint["definitions"]["subgraphs"][0])
    replace_model_reference(
        qwen_def,
        "qwen_image_edit_2511_bf16.safetensors",
        "qwen_image_edit_2511_int8_convrot.safetensors",
        "https://huggingface.co/Comfy-Org/Qwen-Image-Edit_ComfyUI/resolve/main/split_files/diffusion_models/qwen_image_edit_2511_int8_convrot.safetensors",
    )
    flux_def = copy.deepcopy(flux_workflow["definitions"]["subgraphs"][0])
    w["definitions"]["subgraphs"] = [qwen_def, flux_def]
    w["nodes"].append(note(1, (-1250, -760), (760, 440), """# 01 · MOMO SCENE BALANCED

**默认成片支路**：Qwen Image Edit 2511，使用主母图 + 侧面身份裁切 + 眼镜细节裁切。

**快速探索支路**：FLUX.2 Klein 4B，只用于构图草案，不声明身份保持。其结果必须回到 Qwen 支路精修后才能进入排版。

所有输出均为 `draft`；节点不会自动批准 VOS 状态。""", "运行说明"))
    w["nodes"].extend([
        load_image(2, (-1260, -250), "YGL_momo_master_full.jpg", "主母图"),
        load_image(3, (-1260, 130), "YGL_momo_side_identity.jpg", "侧面身份约束"),
        load_image(4, (-1260, 510), "YGL_momo_glasses_detail.jpg", "眼镜结构约束"),
        character_context(5, (-850, 20)),
    ])
    qwen = copy.deepcopy(qwen_blueprint["nodes"][0])
    qwen["id"] = 6
    qwen["pos"] = [-330, -20]
    qwen["order"] = 6
    qwen["title"] = "Qwen 2511 · 身份保持精修"
    qwen["widgets_values"] = ["", None, None, "qwen_image_edit_2511_int8_convrot.safetensors", "qwen_2.5_vl_7b_fp8_scaled.safetensors", "qwen_image_vae.safetensors"]
    for entry in qwen["inputs"]:
        entry["link"] = None
    qwen["outputs"][0]["links"] = []
    w["nodes"].append(qwen)
    w["nodes"].extend([
        preview(7, (120, -20), "Qwen 身份保持结果"),
        save_manifest(8, (500, -20), "Yuguangli/drafts/momo_scene", "保存草稿与可审计清单"),
    ])
    link(w, 2, 0, 6, 0, "IMAGE")
    link(w, 3, 0, 6, 1, "IMAGE")
    link(w, 4, 0, 6, 2, "IMAGE")
    link(w, 5, 0, 6, 3, "STRING")
    link(w, 6, 0, 7, 0, "IMAGE")
    link(w, 6, 0, 8, 0, "IMAGE")
    link(w, 5, 1, 8, 2, "STRING")

    prompt = node(20, "PrimitiveStringMultiline", (20, 600), (520, 250),
                  inputs=[{"name": "value", "type": "STRING", "widget": {"name": "value"}, "link": None}],
                  outputs=[{"name": "STRING", "type": "STRING", "links": []}],
                  widgets=["Yuguangli composition draft: quiet classroom by a sunlit window, editorial anime illustration, warm peripheral light, restrained indigo shadows, no text, no logo, no watermark."],
                  title="Klein 快速构图提示词")
    flux = node(21, flux_def["id"], (600, 520), (410, 390),
                inputs=copy.deepcopy(flux_workflow["nodes"][1]["inputs"]),
                outputs=copy.deepcopy(flux_workflow["nodes"][1]["outputs"]),
                widgets=[1024, 1024, "flux-2-klein-base-4b.safetensors", "qwen_3_4b.safetensors", "flux2-vae.safetensors", "", 20260812, "randomize"],
                title="FLUX.2 Klein · 仅快速构图")
    for i in flux["inputs"]:
        i["link"] = None
    for o in flux["outputs"]:
        o["links"] = []
    w["nodes"].extend([prompt, flux, preview(22, (1070, 520), "Klein 构图草案")])
    # The built-in Klein subgraph exposes its prompt at slot 5.
    link(w, 20, 0, 21, 5, "STRING")
    link(w, 21, 0, 22, 0, "IMAGE")
    w["groups"] = [
        {"id": 1, "title": "A · Qwen 身份保持成片支路", "bounding": [-1320, -310, 2260, 1110], "color": "#6B6F9E", "font_size": 24, "flags": {}},
        {"id": 2, "title": "B · Klein 快速构图支路", "bounding": [-30, 470, 1500, 520], "color": "#5C5563", "font_size": 24, "flags": {}},
    ]
    w["last_node_id"] = max(n["id"] for n in w["nodes"])
    return w


def poster_workflow() -> dict:
    w = base()
    w["nodes"].append(note(1, (-800, -520), (720, 360), """# 02 · YGL POSTER COMPOSER

把审核过的“无字场景图”载入左侧节点。排版节点只使用确定性字体、色彩与版式，不让扩散模型写中文。

允许文字标识：`余光里 / YUGUANGLI`。禁止眼睛图标及其他 AI 自创符号。

默认状态为草稿，不自动进入 VOS 审批。""", "确定性海报排版"))
    source = load_image(2, (-780, -90), "YGL_ygl_momo_standing_poster.jpg", "替换为审核过的无字场景图")
    layout = node(
        3, "YGLBrandLayout", (-360, -90), (430, 480),
        inputs=[
            {"name": "image", "type": "IMAGE", "link": None},
            {"name": "preset", "type": "COMBO", "widget": {"name": "preset"}, "link": None},
            {"name": "layout", "type": "COMBO", "widget": {"name": "layout"}, "link": None},
            {"name": "title", "type": "STRING", "widget": {"name": "title"}, "link": None},
            {"name": "body", "type": "STRING", "widget": {"name": "body"}, "link": None},
            {"name": "logo_zh", "type": "STRING", "widget": {"name": "logo_zh"}, "link": None},
            {"name": "logo_en", "type": "STRING", "widget": {"name": "logo_en"}, "link": None},
            {"name": "font_role", "type": "COMBO", "widget": {"name": "font_role"}, "link": None},
            {"name": "visual_position", "type": "COMBO", "widget": {"name": "visual_position"}, "link": None},
        ],
        outputs=[{"name": "IMAGE", "type": "IMAGE", "links": []},
                 {"name": "MANIFEST", "type": "STRING", "links": []}],
        widgets=["social_4x5", "editorial_split", "课间", "世界，在余光里发生。", "余光里", "YUGUANGLI", "brand_serif", "right"],
        title="余光里确定性品牌排版",
    )
    w["nodes"].extend([source, layout, preview(4, (130, -90), "品牌海报预览"),
                       save_manifest(5, (520, -90), "Yuguangli/drafts/poster", "保存海报与清单")])
    link(w, 2, 0, 3, 0, "IMAGE")
    link(w, 3, 0, 4, 0, "IMAGE")
    link(w, 3, 0, 5, 0, "IMAGE")
    link(w, 3, 1, 5, 2, "STRING")
    w["last_node_id"] = 5
    return w


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--qwen-blueprint", type=Path, required=True)
    parser.add_argument("--flux-workflow", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    qwen = json.loads(args.qwen_blueprint.read_text(encoding="utf-8"))
    flux = json.loads(args.flux_workflow.read_text(encoding="utf-8"))
    args.output.mkdir(parents=True, exist_ok=True)
    workflows = {
        "00_YGL_REFERENCE_SYSTEM.json": reference_workflow(),
        "01_MOMO_SCENE_BALANCED.json": balanced_workflow(qwen, flux),
        "02_YGL_POSTER_COMPOSER.json": poster_workflow(),
    }
    for name, workflow in workflows.items():
        path = args.output / name
        path.write_text(json.dumps(workflow, ensure_ascii=False, indent=2), encoding="utf-8")
        print(path)


if __name__ == "__main__":
    main()
