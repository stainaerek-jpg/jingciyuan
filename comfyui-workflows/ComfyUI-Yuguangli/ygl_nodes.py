from __future__ import annotations

import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import torch
from PIL import Image, ImageDraw, ImageFont, PngImagePlugin

import folder_paths


NODE_ROOT = Path(__file__).resolve().parent
FONT_ROOT = NODE_ROOT / "fonts"
WORKFLOW_VERSION = "ygl-comfy-v1.0.0"

PALETTE = {
    "moon_paper_white": "#F5F1E8",
    "displaced_blue_violet": "#6B6F9E",
    "deep_grape_gray": "#5C5563",
    "sunset_apricot": "#E6A07A",
    "mist_cherry_gray": "#D8CED1",
}
COLOR_RATIO = {
    "moon_paper_white": 60,
    "displaced_blue_violet": 20,
    "deep_grape_gray": 12,
    "sunset_apricot": 5,
    "mist_cherry_gray": 3,
}

IDENTITY_LOCK = {
    "character_id": "CHR000001",
    "name": "茉茉（MOMO）",
    "immutable": [
        "young woman with an 18-year-old youthful impression and a petite, light silhouette",
        "very long black-brown hair with wine-red inner streaks and tips",
        "wine-red or red-brown eyes",
        "thin dark round full-rim eyeglasses",
        "one geometric wine-red crystal hair clip on each side, fixed count and placement",
        "warm, lively and approachable light-anime editorial illustration identity",
    ],
    "base_outfit": [
        "ivory ruffled blouse",
        "wine-red ribbon and pendant",
        "dark brown cropped cable-knit cardigan with crest",
        "dark brown and wine-red asymmetric high-low skirt",
        "waist belt and restrained chain details",
        "dark platform ankle boots",
    ],
    "prohibited": [
        "male or mature-woman identity drift",
        "short hair or changed hair color",
        "missing glasses or missing/extra hair clips",
        "changed eye color or changed face identity",
        "random text, eye icons, pseudo logos, watermarks or decorative symbol clutter",
        "neon cyberpunk, excessive saturation, heavy business eyewear or exaggerated chuunibyou styling",
    ],
}


def _font_path(role: str) -> Path:
    candidates = {
        "brand_serif": ["SourceHanSerifSC-Regular.otf", "SourceSerif4-Regular.ttf"],
        "brand_sans": ["SourceHanSansSC-Regular.otf", "SourceSans3-Regular.ttf"],
        "campaign_wenkai": ["LXGWWenKai-Regular.ttf", "SourceHanSerifSC-Regular.otf"],
    }[role]
    for candidate in candidates:
        path = FONT_ROOT / candidate
        if path.exists():
            return path
    return Path("C:/Windows/Fonts/simsun.ttc")


def _font(role: str, size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    try:
        return ImageFont.truetype(str(_font_path(role)), size=size)
    except OSError:
        return ImageFont.load_default()


def _hex(color: str) -> tuple[int, int, int]:
    value = color.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))


def _tensor_to_pil(image: torch.Tensor) -> Image.Image:
    data = image.detach().cpu().numpy()
    data = np.clip(data * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(data, mode="RGB")


def _pil_to_tensor(image: Image.Image) -> torch.Tensor:
    data = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
    return torch.from_numpy(data)[None, ...]


def _cover(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    target_w, target_h = size
    scale = max(target_w / image.width, target_h / image.height)
    resized = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.LANCZOS)
    left = max(0, (resized.width - target_w) // 2)
    top = max(0, (resized.height - target_h) // 2)
    return resized.crop((left, top, left + target_w, top + target_h))


def _wrap(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.ImageFont, width: int) -> list[str]:
    lines: list[str] = []
    for paragraph in text.splitlines() or [""]:
        current = ""
        for char in paragraph:
            proposal = current + char
            if current and draw.textlength(proposal, font=font) > width:
                lines.append(current)
                current = char
            else:
                current = proposal
        lines.append(current)
    return lines


class YGLCharacterContext:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "mode": (["base_outfit", "campaign_outfit", "expression_only", "pose_scene"],),
                "wardrobe_change_approved": ("BOOLEAN", {"default": False}),
                "scene_instruction": ("STRING", {"multiline": True, "default": "茉茉站在课间窗边，柔和自然光，轻松温暖。"}),
                "campaign_notes": ("STRING", {"multiline": True, "default": "保持余光里克制、低饱和、纸张感和大片留白；画面内不要出现文字。"}),
            }
        }

    RETURN_TYPES = ("STRING", "STRING")
    RETURN_NAMES = ("prompt", "context_manifest")
    FUNCTION = "build"
    CATEGORY = "余光里/Brand"

    def build(self, mode: str, wardrobe_change_approved: bool, scene_instruction: str, campaign_notes: str):
        if mode == "campaign_outfit" and not wardrobe_change_approved:
            raise ValueError("campaign_outfit requires explicit human approval via wardrobe_change_approved")
        mode_rule = {
            "base_outfit": "Keep the complete base outfit and every identity anchor unchanged.",
            "campaign_outfit": "The outfit may change only as instructed, but every identity anchor must remain unchanged.",
            "expression_only": "Change only the facial expression. Preserve pose, outfit, composition and identity.",
            "pose_scene": "Change pose and scene only. Preserve identity and the selected outfit.",
        }[mode]
        prompt = "\n".join(
            [
                "Edit the same single character MOMO from image 1; do not create a second person.",
                mode_rule,
                "Identity anchors: " + "; ".join(IDENTITY_LOCK["immutable"]) + ".",
                "Base outfit: " + "; ".join(IDENTITY_LOCK["base_outfit"]) + ".",
                "Requested edit: " + scene_instruction.strip(),
                "Yuguangli art direction: " + campaign_notes.strip(),
                "No text, no letters, no numbers, no logo, no eye icon, no watermark, no pseudo-symbols.",
                "Avoid: " + "; ".join(IDENTITY_LOCK["prohibited"]) + ".",
            ]
        )
        manifest = {
            "schema": "ygl_generation_context_v1",
            "workflowVersion": WORKFLOW_VERSION,
            "mode": mode,
            "wardrobeChangeApproved": wardrobe_change_approved,
            "sceneInstruction": scene_instruction,
            "campaignNotes": campaign_notes,
            "identityLock": IDENTITY_LOCK,
            "palette": PALETTE,
            "colorRatio": COLOR_RATIO,
            "governance": {
                "status": "draft",
                "aiMayChangeStatus": False,
                "conceptEyewearIsSkuFact": False,
            },
        }
        return (prompt, json.dumps(manifest, ensure_ascii=False, indent=2))


class YGLBrandLayout:
    PRESETS = {
        "social_4x5": (1080, 1350),
        "poster_square": (1080, 1080),
        "story_4x5": (1080, 1350),
    }

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image": ("IMAGE",),
                "preset": (list(cls.PRESETS),),
                "layout": (["editorial_split", "full_bleed", "quiet_arc"],),
                "title": ("STRING", {"multiline": True, "default": "课间"}),
                "body": ("STRING", {"multiline": True, "default": "世界，在余光里发生。"}),
                "logo_zh": ("STRING", {"default": "余光里"}),
                "logo_en": ("STRING", {"default": "YUGUANGLI"}),
                "font_role": (["brand_serif", "brand_sans", "campaign_wenkai"],),
                "visual_position": (["right", "left", "full"],),
            }
        }

    RETURN_TYPES = ("IMAGE", "STRING")
    RETURN_NAMES = ("composed_image", "layout_manifest")
    FUNCTION = "compose"
    CATEGORY = "余光里/Brand"

    def compose(self, image: torch.Tensor, preset: str, layout: str, title: str, body: str, logo_zh: str, logo_en: str, font_role: str, visual_position: str):
        if logo_zh not in ("", "余光里") or logo_en not in ("", "YUGUANGLI"):
            raise ValueError("Only the approved temporary text signature 余光里 / YUGUANGLI, or blank, is allowed")
        width, height = self.PRESETS[preset]
        source = _tensor_to_pil(image[0])
        canvas = Image.new("RGB", (width, height), _hex(PALETTE["moon_paper_white"]))
        draw = ImageDraw.Draw(canvas)
        text_color = _hex(PALETTE["deep_grape_gray"])
        accent = _hex(PALETTE["displaced_blue_violet"])
        apricot = _hex(PALETTE["sunset_apricot"])

        if layout == "full_bleed" or visual_position == "full":
            canvas.paste(_cover(source, (width, height)), (0, 0))
            overlay = Image.new("RGBA", (width, height), (*_hex(PALETTE["moon_paper_white"]), 212))
            canvas = Image.alpha_composite(canvas.convert("RGBA"), overlay).convert("RGB")
            draw = ImageDraw.Draw(canvas)
            visual_box = [0, 0, width, height]
            text_x, text_width = round(width * 0.08), round(width * 0.46)
        else:
            text_width = round(width * 0.38)
            visual_width = width - text_width
            visual = _cover(source, (visual_width, height))
            if visual_position == "left":
                canvas.paste(visual, (0, 0)); visual_box = [0, 0, visual_width, height]; text_x = visual_width + round(width * 0.05)
            else:
                canvas.paste(visual, (text_width, 0)); visual_box = [text_width, 0, width, height]; text_x = round(width * 0.06)
            if layout == "quiet_arc":
                draw.arc([round(width * 0.05), round(height * 0.04), round(width * 0.9), round(height * 0.98)], 205, 335, fill=accent, width=2)

        logo_font = _font("brand_serif", round(width * 0.045))
        english_font = _font("brand_serif", round(width * 0.016))
        title_font = _font(font_role, round(width * 0.105))
        body_font = _font("brand_serif", round(width * 0.026))
        draw.text((text_x, round(height * 0.09)), logo_zh, font=logo_font, fill=text_color)
        draw.text((text_x, round(height * 0.145)), logo_en, font=english_font, fill=text_color, spacing=6)
        draw.line((text_x, round(height * 0.185), text_x + round(width * 0.04), round(height * 0.185)), fill=text_color, width=2)
        title_y = round(height * 0.28)
        for line in _wrap(draw, title, title_font, max(120, text_width - round(width * 0.08))):
            draw.text((text_x, title_y), line, font=title_font, fill=accent)
            title_y += round(width * 0.12)
        body_y = round(height * 0.72)
        for line in _wrap(draw, body, body_font, max(120, text_width - round(width * 0.08))):
            draw.text((text_x, body_y), line, font=body_font, fill=text_color)
            body_y += round(width * 0.038)
        draw.ellipse((text_x, round(height * 0.88), text_x + 8, round(height * 0.88) + 8), fill=apricot)
        draw.line((text_x + 18, round(height * 0.88) + 4, text_x + round(width * 0.14), round(height * 0.88) + 4), fill=accent, width=1)

        manifest = {
            "schema": "ygl_layout_manifest_v1",
            "workflowVersion": WORKFLOW_VERSION,
            "preset": preset,
            "canvas": {"width": width, "height": height},
            "layout": layout,
            "visualPosition": visual_position,
            "visualBox": visual_box,
            "text": {"title": title, "body": body, "logoZh": logo_zh, "logoEn": logo_en},
            "fontRole": font_role,
            "palette": PALETTE,
            "targetColorRatio": COLOR_RATIO,
            "logoRule": "Only deterministic text logo 余光里 / YUGUANGLI is allowed; AI eye and miscellaneous symbols are prohibited.",
        }
        return (_pil_to_tensor(canvas), json.dumps(manifest, ensure_ascii=False, indent=2))


class YGLSaveWithManifest:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "images": ("IMAGE",),
                "filename_prefix": ("STRING", {"default": "Yuguangli/draft"}),
                "manifest_json": ("STRING", {"multiline": True, "default": "{}"}),
                "status": (["draft"],),
            },
            "hidden": {"prompt": "PROMPT", "extra_pnginfo": "EXTRA_PNGINFO"},
        }

    RETURN_TYPES = ("STRING", "STRING")
    RETURN_NAMES = ("image_paths", "manifest_paths")
    FUNCTION = "save"
    OUTPUT_NODE = True
    CATEGORY = "余光里/Brand"

    def save(self, images: torch.Tensor, filename_prefix: str, manifest_json: str, status: str, prompt=None, extra_pnginfo=None):
        output_dir = Path(folder_paths.get_output_directory())
        prefix = filename_prefix.replace("\\", "/").strip("/") or "Yuguangli/draft"
        relative_dir, base = os.path.split(prefix)
        target_dir = output_dir / relative_dir
        target_dir.mkdir(parents=True, exist_ok=True)
        try:
            manifest = json.loads(manifest_json)
        except json.JSONDecodeError:
            manifest = {"rawManifest": manifest_json}
        timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        image_paths: list[str] = []
        manifest_paths: list[str] = []
        ui_images: list[dict[str, Any]] = []
        for index, tensor in enumerate(images):
            stem = f"{base}_{timestamp}_{index + 1:02d}"
            image_path = target_dir / f"{stem}.png"
            manifest_path = target_dir / f"{stem}.json"
            pil = _tensor_to_pil(tensor)
            pnginfo = PngImagePlugin.PngInfo()
            pnginfo.add_text("ygl_status", status)
            pnginfo.add_text("ygl_workflow_version", WORKFLOW_VERSION)
            if prompt is not None:
                pnginfo.add_text("prompt", json.dumps(prompt, ensure_ascii=False))
            if extra_pnginfo:
                for key, value in extra_pnginfo.items():
                    pnginfo.add_text(key, json.dumps(value, ensure_ascii=False))
            pil.save(image_path, pnginfo=pnginfo, compress_level=4)
            sha = hashlib.sha256(image_path.read_bytes()).hexdigest()
            record = {
                **manifest,
                "status": status,
                "workflowVersion": WORKFLOW_VERSION,
                "generatedAt": datetime.now(timezone.utc).isoformat(),
                "image": {"filename": image_path.name, "width": pil.width, "height": pil.height, "sha256": sha},
                "governance": {"humanApprovalRequired": True, "autoWriteToVisualOS": False, "conceptEyewearIsSkuFact": False},
            }
            manifest_path.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
            image_paths.append(str(image_path)); manifest_paths.append(str(manifest_path))
            ui_images.append({"filename": image_path.name, "subfolder": relative_dir, "type": "output"})
        return {"ui": {"images": ui_images}, "result": ("\n".join(image_paths), "\n".join(manifest_paths))}


NODE_CLASS_MAPPINGS = {
    "YGLCharacterContext": YGLCharacterContext,
    "YGLBrandLayout": YGLBrandLayout,
    "YGLSaveWithManifest": YGLSaveWithManifest,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "YGLCharacterContext": "余光里 · 茉茉角色约束",
    "YGLBrandLayout": "余光里 · 确定性图文排版",
    "YGLSaveWithManifest": "余光里 · 图片与审计清单保存",
}
