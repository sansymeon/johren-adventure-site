#!/usr/bin/env python3
"""Build website copies from artwork/merchant_images.

Original PNG files stay where they are. This writes WebP or JPEG derivatives
under site/media/merchants/<folder>/ and skips a file whose bytes have not
changed. Full-resolution originals are not copied into site/.
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "artwork" / "merchant_images"
DEST = ROOT / "site" / "media" / "merchants"
MANIFEST = SOURCE / ".optimize.json"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    digest.update(path.read_bytes())
    return digest.hexdigest()


def has_alpha(image: Image.Image) -> bool:
    if image.mode in ("RGBA", "LA"):
        alpha = image.getchannel("A")
        return alpha.getextrema()[0] < 255
    if image.mode == "P" and "transparency" in image.info:
        return True
    return False


def fit(image: Image.Image, max_width: int, max_height: int) -> Image.Image:
    copy = image.copy()
    copy.thumbnail((max_width, max_height), Image.Resampling.LANCZOS)
    return copy


def save_webp(image: Image.Image, path: Path, quality: int) -> None:
    image.save(path, "WEBP", quality=quality, method=6)


def save_jpg(image: Image.Image, path: Path, quality: int) -> None:
    flat = image.convert("RGB")
    flat.save(path, "JPEG", quality=quality, optimize=True)


def role(name: str) -> str:
    lower = name.lower()
    if "transparent" in lower or "sticker" in lower:
        return "sticker"
    if "916" in lower or "wallpaper" in lower:
        return "wallpaper"
    return "photo"


def write_pair(image: Image.Image, folder: Path, stem: str, kind: str) -> list[str]:
    written = []
    alpha = has_alpha(image)
    if kind == "sticker":
        main = fit(image.convert("RGBA"), 1200, 1200)
        path = folder / (stem + ".webp")
        save_webp(main, path, 90)
        thumb = fit(main, 480, 480)
        thumb_path = folder / "thumbs" / (stem + ".webp")
        thumb_path.parent.mkdir(parents=True, exist_ok=True)
        save_webp(thumb, thumb_path, 82)
        written.extend([path.name, "thumbs/" + thumb_path.name])
        return written
    if kind == "wallpaper":
        main = fit(image, 1080, 1920)
        if alpha:
            path = folder / (stem + ".webp")
            save_webp(main.convert("RGBA"), path, 90)
        else:
            path = folder / (stem + ".jpg")
            save_jpg(main, path, 90)
        thumb = fit(main, 360, 640)
        thumb_path = folder / "thumbs" / (path.stem + path.suffix)
        thumb_path.parent.mkdir(parents=True, exist_ok=True)
        if path.suffix == ".webp":
            save_webp(thumb.convert("RGBA"), thumb_path, 82)
        else:
            save_jpg(thumb, thumb_path, 82)
        written.extend([path.name, "thumbs/" + thumb_path.name])
        return written
    main = fit(image, 1600, 1600)
    if alpha:
        path = folder / (stem + ".webp")
        save_webp(main.convert("RGBA"), path, 86)
    else:
        path = folder / (stem + ".jpg")
        save_jpg(main, path, 84)
    thumb = fit(main, 480, 480)
    thumb_path = folder / "thumbs" / (path.stem + path.suffix)
    thumb_path.parent.mkdir(parents=True, exist_ok=True)
    if path.suffix == ".webp":
        save_webp(thumb.convert("RGBA"), thumb_path, 80)
    else:
        save_jpg(thumb, thumb_path, 80)
    written.extend([path.name, "thumbs/" + thumb_path.name])
    return written


def load_manifest() -> dict:
    if not MANIFEST.is_file():
        return {"files": {}}
    try:
        data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {"files": {}}
    data.setdefault("files", {})
    return data


def main() -> int:
    if not SOURCE.is_dir():
        print("artwork/merchant_images is missing")
        return 0
    manifest = load_manifest()
    seen = set()
    changed = 0
    for src in sorted(SOURCE.rglob("*.png")):
        if src.name.startswith("."):
            continue
        rel = src.relative_to(SOURCE).as_posix()
        seen.add(rel)
        digest = sha256(src)
        prior = manifest["files"].get(rel) or {}
        if prior.get("sha256") == digest and prior.get("outputs"):
            missing = [not (DEST / item).is_file() for item in prior["outputs"]]
            if not any(missing):
                continue
        folder_name = src.parent.name if src.parent != SOURCE else "shared"
        folder = DEST / folder_name
        folder.mkdir(parents=True, exist_ok=True)
        with Image.open(src) as image:
            outputs = write_pair(image, folder, src.stem, role(src.name))
        public = [folder_name + "/" + name for name in outputs]
        manifest["files"][rel] = {"sha256": digest, "outputs": public}
        changed += 1
        print("optimized " + rel)
    for rel in list(manifest["files"]):
        if rel not in seen:
            del manifest["files"][rel]
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print("merchant artwork: %s updated" % changed)
    return 0


if __name__ == "__main__":
    sys.exit(main())
