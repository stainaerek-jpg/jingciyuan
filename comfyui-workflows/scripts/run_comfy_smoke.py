from __future__ import annotations

import argparse
import json
import time
import urllib.error
import urllib.request
import uuid


def request_json(url: str, method: str = "GET", payload: dict | None = None) -> dict:
    body = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(url, data=body, method=method, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {error.code} from {url}: {detail}") from error


def layout_prompt() -> dict:
    return {
        "1": {"class_type": "LoadImage", "inputs": {"image": "YGL_momo_master_full.jpg"}},
        "2": {
            "class_type": "YGLBrandLayout",
            "inputs": {
                "image": ["1", 0], "preset": "social_4x5", "layout": "editorial_split",
                "title": "课间", "body": "世界，在余光里发生。", "logo_zh": "余光里",
                "logo_en": "YUGUANGLI", "font_role": "brand_serif", "visual_position": "right",
            },
        },
        "3": {
            "class_type": "YGLSaveWithManifest",
            "inputs": {
                "images": ["2", 0], "filename_prefix": "Yuguangli/smoke/layout",
                "manifest_json": ["2", 1], "status": "draft",
            },
        },
    }


def qwen_prompt(seed: int) -> dict:
    return {
        "1": {"class_type": "LoadImage", "inputs": {"image": "YGL_momo_master_full.jpg"}},
        "2": {"class_type": "LoadImage", "inputs": {"image": "YGL_momo_side_identity.jpg"}},
        "3": {"class_type": "LoadImage", "inputs": {"image": "YGL_momo_glasses_detail.jpg"}},
        "4": {
            "class_type": "YGLCharacterContext",
            "inputs": {
                "mode": "pose_scene",
                "wardrobe_change_approved": False,
                "scene_instruction": "MOMO stands beside a classroom window during a quiet afternoon break, holding a closed notebook, natural relaxed pose, warm peripheral sunlight and soft leaf shadows.",
                "campaign_notes": "Refined editorial anime illustration, moon-paper-white negative space, displaced blue-violet shadows, small sunset-apricot highlights, restrained low saturation. Keep the character fully visible and the same person.",
            },
        },
        "10": {"class_type": "UNETLoader", "inputs": {"unet_name": "qwen_image_edit_2511_int8_convrot.safetensors", "weight_dtype": "default"}},
        "11": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["10", 0], "shift": 3.1}},
        "12": {"class_type": "CFGNorm", "inputs": {"model": ["11", 0], "strength": 1.0}},
        "13": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen_2.5_vl_7b_fp8_scaled.safetensors", "type": "qwen_image", "device": "default"}},
        "14": {"class_type": "VAELoader", "inputs": {"vae_name": "qwen_image_vae.safetensors"}},
        "15": {"class_type": "FluxKontextImageScale", "inputs": {"image": ["1", 0]}},
        "16": {"class_type": "TextEncodeQwenImageEditPlus", "inputs": {"clip": ["13", 0], "vae": ["14", 0], "image1": ["15", 0], "image2": ["2", 0], "image3": ["3", 0], "prompt": ""}},
        "17": {"class_type": "FluxKontextMultiReferenceLatentMethod", "inputs": {"conditioning": ["16", 0], "reference_latents_method": "index_timestep_zero"}},
        "18": {"class_type": "TextEncodeQwenImageEditPlus", "inputs": {"clip": ["13", 0], "vae": ["14", 0], "image1": ["15", 0], "image2": ["2", 0], "image3": ["3", 0], "prompt": ["4", 0]}},
        "19": {"class_type": "FluxKontextMultiReferenceLatentMethod", "inputs": {"conditioning": ["18", 0], "reference_latents_method": "index_timestep_zero"}},
        "20": {"class_type": "VAEEncode", "inputs": {"pixels": ["15", 0], "vae": ["14", 0]}},
        "21": {
            "class_type": "KSampler",
            "inputs": {
                "model": ["12", 0], "positive": ["19", 0], "negative": ["17", 0], "latent_image": ["20", 0],
                "seed": seed, "steps": 20, "cfg": 4.0, "sampler_name": "euler", "scheduler": "simple", "denoise": 1.0,
            },
        },
        "22": {"class_type": "VAEDecode", "inputs": {"samples": ["21", 0], "vae": ["14", 0]}},
        "23": {
            "class_type": "YGLSaveWithManifest",
            "inputs": {"images": ["22", 0], "filename_prefix": "Yuguangli/smoke/qwen_momo", "manifest_json": ["4", 1], "status": "draft"},
        },
    }


def klein_prompt(seed: int) -> dict:
    prompt = (
        "Yuguangli composition draft, quiet classroom by a sunlit window during an afternoon break, "
        "single young woman standing with a notebook, refined editorial anime illustration, warm peripheral light, "
        "restrained indigo shadows, moon-paper-white negative space, low saturation, no text, no logo, no watermark. "
        "This is composition exploration only and does not claim MOMO identity consistency."
    )
    return {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": "flux-2-klein-base-4b.safetensors", "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen_3_4b.safetensors", "type": "flux2", "device": "default"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": "flux2-vae.safetensors"}},
        "4": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": prompt}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": ""}},
        "6": {"class_type": "CFGGuider", "inputs": {"model": ["1", 0], "positive": ["4", 0], "negative": ["5", 0], "cfg": 5.0}},
        "7": {"class_type": "RandomNoise", "inputs": {"noise_seed": seed}},
        "8": {"class_type": "KSamplerSelect", "inputs": {"sampler_name": "euler"}},
        "9": {"class_type": "Flux2Scheduler", "inputs": {"steps": 20, "width": 768, "height": 960}},
        "10": {"class_type": "EmptyFlux2LatentImage", "inputs": {"width": 768, "height": 960, "batch_size": 1}},
        "11": {"class_type": "SamplerCustomAdvanced", "inputs": {"noise": ["7", 0], "guider": ["6", 0], "sampler": ["8", 0], "sigmas": ["9", 0], "latent_image": ["10", 0]}},
        "12": {"class_type": "VAEDecode", "inputs": {"samples": ["11", 0], "vae": ["3", 0]}},
        "13": {"class_type": "YGLSaveWithManifest", "inputs": {"images": ["12", 0], "filename_prefix": "Yuguangli/smoke/klein_scene", "manifest_json": json.dumps({"branch": "klein_fast_composition", "identityClaim": False}), "status": "draft"}},
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--server", default="http://127.0.0.1:8188")
    parser.add_argument("--mode", choices=["layout", "klein", "qwen"], required=True)
    parser.add_argument("--seed", type=int, default=20260812)
    parser.add_argument("--timeout", type=int, default=1800)
    args = parser.parse_args()
    client_id = str(uuid.uuid4())
    prompt = layout_prompt() if args.mode == "layout" else klein_prompt(args.seed) if args.mode == "klein" else qwen_prompt(args.seed)
    queued = request_json(f"{args.server}/prompt", "POST", {"prompt": prompt, "client_id": client_id})
    prompt_id = queued["prompt_id"]
    print(f"PROMPT_ID={prompt_id}", flush=True)
    deadline = time.monotonic() + args.timeout
    while time.monotonic() < deadline:
        history = request_json(f"{args.server}/history/{prompt_id}")
        if prompt_id in history:
            record = history[prompt_id]
            status = record.get("status", {})
            print(json.dumps({"status": status, "outputs": record.get("outputs", {})}, ensure_ascii=False, indent=2))
            if status.get("status_str") != "success":
                raise RuntimeError(f"ComfyUI execution failed: {status}")
            return
        time.sleep(2)
    raise TimeoutError(f"Prompt did not finish in {args.timeout} seconds: {prompt_id}")


if __name__ == "__main__":
    main()
