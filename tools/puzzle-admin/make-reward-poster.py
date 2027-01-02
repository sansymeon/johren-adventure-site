#!/usr/bin/env python3
"""Compose a printable Chef Minou reward poster with the genuine TA-000099 QR.

The printed code is https://johrenadventure.com/q/TA-000099.
The published destination stays /shops/TS-000004/.
This script does not change the registry or destinations.json.
"""

from __future__ import annotations

import io
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
POSTCARD = ROOT / "tools" / "postcard-studio"
sys.path.insert(0, str(POSTCARD / "vendor"))
import segno  # noqa: E402

ART = ROOT / "artwork" / "merchant_images" / "bistro_mine" / "chef_minou_qrcode.png"
OUT = ROOT / "artwork" / "merchant_images" / "bistro_mine" / "print"
SCAN_URL = "https://johrenadventure.com/q/TA-000099"
# Inner cream panel of the illustrated dummy QR, in the 1199×1312 master.
PANEL = (603, 498, 1023, 897)
PRINT_SCALE = 3
QUIET_MODULES = 4


def qr_image(url, size_px):
    code = segno.make(url, error="m")
    modules = code.symbol_size(scale=1, border=QUIET_MODULES)[0]
    scale = max(4, int(round(size_px / modules)))
    buffer = io.BytesIO()
    code.save(buffer, kind="png", scale=scale, border=QUIET_MODULES, dark="#111111", light="#fffdf6")
    image = Image.open(buffer).convert("RGB")
    edge = max(1, int(round(size_px)))
    if image.size != (edge, edge):
        image = image.resize((edge, edge), Image.Resampling.NEAREST)
    return image, modules, code


def fit_panel(panel, qr_edge):
    left, top, right, bottom = panel
    width = right - left
    height = bottom - top
    side = min(width, height)
    x = left + (width - side) // 2
    y = top + (height - side) // 2
    inset = max(8, side // 18)
    return x + inset, y + inset, side - inset * 2


def banner(image, scale):
    draw = ImageDraw.Draw(image)
    band = 54 * scale
    draw.rectangle((0, 0, image.width, band), fill=(17, 29, 45))
    text = "TEST  ·  検証用  ·  TA-000099"
    font = None
    for path, index in (
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", 0),
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", 0),
        ("/usr/share/fonts/truetype/droid/DroidSansFallbackFull.ttf", 0),
        ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 0),
    ):
        try:
            font = ImageFont.truetype(path, 22 * scale, index=index)
            break
        except OSError:
            continue
    if font is None:
        font = ImageFont.load_default()
    box = draw.textbbox((0, 0), text, font=font)
    x = (image.width - (box[2] - box[0])) // 2
    y = (band - (box[3] - box[1])) // 2 - box[1]
    draw.text((x, y), text, fill=(229, 185, 79), font=font)
    return image


def compose():
    master = Image.open(ART).convert("RGB")
    if master.size != (1199, 1312):
        raise SystemExit("Unexpected poster master size: %s" % (master.size,))
    canvas = master.resize((master.width * PRINT_SCALE, master.height * PRINT_SCALE), Image.Resampling.LANCZOS)
    panel = tuple(value * PRINT_SCALE for value in PANEL)
    x, y, edge = fit_panel(panel, 0)
    qr, modules, code = qr_image(SCAN_URL, edge)
    canvas.paste(qr, (x, y))
    canvas = banner(canvas, PRINT_SCALE)
    OUT.mkdir(parents=True, exist_ok=True)
    png = OUT / "chef_minou_ta000099_poster.png"
    pdf = OUT / "chef_minou_ta000099_poster.pdf"
    qr_png = OUT / "TA-000099-qr.png"
    canvas.save(png, "PNG")
    canvas.save(pdf, "PDF", resolution=300.0)
    standalone, _, _ = qr_image(SCAN_URL, 37 * 12)
    standalone.save(qr_png, "PNG")
    return {
        "png": png,
        "pdf": pdf,
        "qr": qr_png,
        "version": code.version,
        "modules": modules,
        "paste": (x, y, edge),
        "url": SCAN_URL,
    }


if __name__ == "__main__":
    result = compose()
    print("wrote", result["png"])
    print("wrote", result["pdf"])
    print("wrote", result["qr"])
    print("url", result["url"])
    print("qr version", result["version"], "modules with quiet zone", result["modules"])
    print("paste", result["paste"])
