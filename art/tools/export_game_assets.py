"""Export game-ready assets from art/raw (green-screen generations).

Usage: python export_game_assets.py <project_root>

- public/assets/*.webp     sprites sized for the game (RES x display size)
- public/assets/hana_run.webp   run cycle spritesheet (4 frames)
- public/icons/*.png       PWA / apple-touch icons (dog face)
- public/splash/*.png      iOS startup images
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = sys.argv[1]
RAW = os.path.join(ROOT, "art", "raw")
ASSETS = os.path.join(ROOT, "public", "assets")
ICONS = os.path.join(ROOT, "public", "icons")
SPLASH = os.path.join(ROOT, "public", "splash")
for d in (ASSETS, ICONS, SPLASH):
    os.makedirs(d, exist_ok=True)

RES = 1.8  # texture pixels per logical game pixel (keeps sprites crisp on retina)

# display height in logical game pixels (game world is 540 wide)
POSES = {
    "hana_idle_hips": 130,
    "hana_idle_wave": 132,
    "hana_jump_takeoff": 100,
    "hana_jump_peak": 125,
    "hana_fall": 145,
    "hana_doublejump": 100,
    "hana_slide": 78,
    "hana_hit": 118,
    "hana_rescue": 150,
    "hana_record": 165,
    "hana_gameover": 108,
    "dog_walk": 66,
}
RUN_FRAMES = ["hana_run_cand7", "hana_run_cand3", "hana_run_cand1", "hana_run_cand8"]
RUN_HEIGHT = 128


def key_full(path):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mx = np.maximum(r, b)
    gness = g - mx
    alpha = np.clip(1.0 - (gness - 40) / 60.0, 0, 1)
    g2 = np.where(gness > 0, np.minimum(g, mx + 10), g)
    return Image.fromarray(np.dstack([r, g2, b, alpha * 255]).astype(np.uint8), "RGBA")


def trim(img):
    bbox = img.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox()
    return img.crop(bbox)


def fit_h(img, h):
    h = round(h)
    return img.resize((max(1, round(img.width * h / img.height)), h), Image.LANCZOS)


def raw(name):
    return os.path.join(RAW, name + ".webp")


# ---------- sprites ----------
for name, h in POSES.items():
    img = fit_h(trim(key_full(raw(name))), h * RES)
    img.save(os.path.join(ASSETS, name + ".webp"), "WEBP", quality=90, method=6)
    print("sprite", name, img.size)

frames = [fit_h(trim(key_full(raw(n))), RUN_HEIGHT * RES) for n in RUN_FRAMES]
fw = max(f.width for f in frames)
fh = frames[0].height
sheet = Image.new("RGBA", (fw * len(frames), fh), (0, 0, 0, 0))
for i, f in enumerate(frames):
    # feet at bottom, horizontally centred
    sheet.paste(f, (i * fw + (fw - f.width) // 2, fh - f.height), f)
sheet.save(os.path.join(ASSETS, "hana_run.webp"), "WEBP", quality=90, method=6)
print("run sheet", sheet.size, "frame", fw, fh)
with open(os.path.join(ASSETS, "hana_run.json"), "w") as fp:
    fp.write('{"frameWidth": %d, "frameHeight": %d, "frames": %d}\n' % (fw, fh, len(frames)))


# ---------- Micaela (perrita): galope + salto, misma escala que dog_walk ----------
walk_h = trim(key_full(raw("dog_walk"))).height
dog_k = POSES["dog_walk"] * RES / walk_h  # px de textura por px de la imagen original
# cada generación salió a un tamaño un poco distinto: corrección por cuadro
DOG_RUN_FIX = [1.3, 1.0, 1.0, 1.0]  # escala
DOG_RUN_LIFT = [0.14, 0.0, 0.0, 0.06]  # cuánto se eleva (fracción del alto) en los cuadros en el aire
dframes = [trim(key_full(raw(f"dog_run{i}"))) for i in range(1, 5)]
dframes = [
    f.resize((round(f.width * dog_k * k), round(f.height * dog_k * k)), Image.LANCZOS) for f, k in zip(dframes, DOG_RUN_FIX)
]
dfw = max(f.width for f in dframes)
base_h = max(f.height for f in dframes)
dfh = round(base_h * (1 + max(DOG_RUN_LIFT)))
dsheet = Image.new("RGBA", (dfw * len(dframes), dfh), (0, 0, 0, 0))
for i, f in enumerate(dframes):
    lift = round(base_h * DOG_RUN_LIFT[i])
    dsheet.paste(f, (i * dfw + (dfw - f.width) // 2, dfh - f.height - lift), f)
dsheet.save(os.path.join(ASSETS, "dog_run.webp"), "WEBP", quality=90, method=6)
print("dog run sheet", dsheet.size, "frame", dfw, dfh)
dj = trim(key_full(raw("dog_jump")))
dj = dj.resize((round(dj.width * dog_k * 0.9), round(dj.height * dog_k * 0.9)), Image.LANCZOS)
dj.save(os.path.join(ASSETS, "dog_jump.webp"), "WEBP", quality=90, method=6)
print("dog jump", dj.size)

# ---------- icons ----------
def sky(w, h):
    top, bot = np.array([126, 200, 240]), np.array([200, 236, 255])
    t = np.linspace(0, 1, h)[:, None]
    col = (top * (1 - t) + bot * t).astype(np.uint8)
    arr = np.repeat(col[:, None, :], w, axis=1)
    return Image.fromarray(arr, "RGB").convert("RGBA")


# El ícono sale de art/icon_source.jpg (ilustración de Hana y el perrito).
src_icon = Image.open(os.path.join(ROOT, "art", "icon_source.jpg")).convert("RGB")
SW, SH = src_icon.size
ICON_CX = 0.47  # centro horizontal de la cara de Hana


def icon(size, zoom):
    """zoom < 1 deja más margen (para el ícono maskable)."""
    side = min(SW, SH)
    left = int(min(max(SW * ICON_CX - side / 2, 0), SW - side))
    sq = src_icon.crop((left, 0, left + side, side)).resize((size, size), Image.LANCZOS)
    if zoom >= 1:
        return sq
    bg = sq.resize((size, size)).filter(ImageFilter.GaussianBlur(size * 0.04))
    inner = sq.resize((int(size * zoom), int(size * zoom)), Image.LANCZOS)
    bg.paste(inner, ((size - inner.width) // 2, (size - inner.height) // 2))
    return bg


icon(180, 1).save(os.path.join(ICONS, "apple-touch-icon.png"))
icon(192, 1).save(os.path.join(ICONS, "icon-192.png"))
icon(512, 1).save(os.path.join(ICONS, "icon-512.png"))
icon(512, 0.82).save(os.path.join(ICONS, "icon-maskable-512.png"))
icon(64, 1).save(os.path.join(ICONS, "favicon-64.png"))
icon(630, 1).save(os.path.join(ICONS, "og-image.jpg"), quality=88)
print("icons ok")

# ---------- iOS splash screens ----------
# (width, height, device-width, device-height, dpr)
DEVICES = [
    (1320, 2868, 440, 956, 3),  # 16 Pro Max
    (1206, 2622, 402, 874, 3),  # 16 Pro
    (1290, 2796, 430, 932, 3),  # 14/15 Pro Max, 15/16 Plus
    (1179, 2556, 393, 852, 3),  # 14/15 Pro, 15/16
    (1284, 2778, 428, 926, 3),  # 12/13 Pro Max, 14 Plus
    (1170, 2532, 390, 844, 3),  # 12/13/14, 12/13 Pro
    (1080, 2340, 360, 780, 3),  # 12/13 mini
    (1125, 2436, 375, 812, 3),  # X/XS/11 Pro
    (1242, 2688, 414, 896, 3),  # XS Max/11 Pro Max
    (828, 1792, 414, 896, 2),  # XR/11
    (750, 1334, 375, 667, 2),  # SE 2/3, 8
]
font_path = "/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf"
hana = trim(key_full(raw("hana_idle_wave")))
dog = trim(key_full(raw("dog_walk")))
links = []
for w, h, dw, dh, dpr in DEVICES:
    img = sky(w, h)
    d = ImageDraw.Draw(img)
    d.rectangle((0, h * 0.70, w, h * 0.735), fill=(217, 212, 204, 255))
    d.rectangle((0, h * 0.735, w, h * 0.75), fill=(168, 163, 155, 255))
    d.rectangle((0, h * 0.75, w, h), fill=(74, 78, 87, 255))
    hs = fit_h(hana, h * 0.24)
    ds = fit_h(dog, h * 0.12)
    base = int(h * 0.705)
    img.alpha_composite(hs, (int(w * 0.5 - hs.width * 0.75), base - hs.height))
    img.alpha_composite(ds, (int(w * 0.5 + hs.width * 0.05), base - ds.height))
    font = ImageFont.truetype(font_path, int(w * 0.11))
    text = "Hana Runner"
    tw = d.textlength(text, font=font)
    ty = int(h * 0.26)
    d.text(((w - tw) / 2 + w * 0.006, ty + w * 0.008), text, font=font, fill=(40, 90, 140, 255))
    d.text(((w - tw) / 2, ty), text, font=font, fill=(255, 255, 255, 255))
    fn = f"splash-{w}x{h}.png"
    img.convert("RGB").save(os.path.join(SPLASH, fn), optimize=True)
    links.append(
        f'<link rel="apple-touch-startup-image" href="splash/{fn}" media="(device-width: {dw}px) and (device-height: {dh}px) and (-webkit-device-pixel-ratio: {dpr}) and (orientation: portrait)">'
    )
with open(os.path.join(ROOT, "art", "splash_links.html"), "w") as fp:
    fp.write("\n".join(links) + "\n")
print("splash ok", len(links))
