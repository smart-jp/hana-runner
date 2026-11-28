import sys, os, glob
import numpy as np
from PIL import Image

RAW, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
SCALE = 0.4  # source ~889x2000 -> standing Hana ~ 300px tall


def key(path):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mx = np.maximum(r, b)
    # greenness: how much green exceeds other channels
    gness = g - mx
    alpha = np.clip(1.0 - (gness - 40) / 60.0, 0, 1)  # >100 => transparent, <40 => opaque
    # despill: clamp green to max(r,b) where spill present
    g2 = np.where(gness > 0, np.minimum(g, mx + 10), g)
    rgba = np.dstack([r, g2, b, alpha * 255]).astype(np.uint8)
    img = Image.fromarray(rgba, "RGBA")
    bbox = img.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox()
    return img.crop(bbox)


sprites = {}
for p in sorted(glob.glob(os.path.join(RAW, "*.webp"))):
    name = os.path.splitext(os.path.basename(p))[0]
    img = key(p)
    img = img.resize((round(img.width * SCALE), round(img.height * SCALE)), Image.LANCZOS)
    img.save(os.path.join(OUT, name + ".png"))
    sprites[name] = img
    print(name, img.size)

# run cycle strip: stride, passing, airborne stride, passing
order = ["hana_run_cand7", "hana_run_cand3", "hana_run_cand1", "hana_run_cand8"]
frames = [sprites[n] for n in order]
H = max(f.height for f in frames)
fw = max(f.width for f in frames)
fh = H
for i, f in enumerate(frames):
    s = fh / f.height  # normalize height
    frames[i] = f.resize((round(f.width * s), fh), Image.LANCZOS)
fw = max(f.width for f in frames)
sheet = Image.new("RGBA", (fw * len(frames), fh), (0, 0, 0, 0))
for i, f in enumerate(frames):
    sheet.paste(f, (i * fw + (fw - f.width) // 2, fh - f.height), f)
sheet.save(os.path.join(OUT, "hana_run_sheet.png"))
print("run sheet", sheet.size, "frame", fw, fh)

# preview contact sheet on checkerboard
names = sorted(sprites)
cell = 340
cols = 6
rows = (len(names) + cols - 1) // cols
prev = Image.new("RGBA", (cols * cell, rows * cell), (235, 245, 255, 255))
for i, n in enumerate(names):
    s = sprites[n].copy()
    s.thumbnail((cell - 20, cell - 20))
    x, y = (i % cols) * cell, (i // cols) * cell
    prev.paste(s, (x + (cell - s.width) // 2, y + cell - 10 - s.height), s)
prev.convert("RGB").save(os.path.join(OUT, "_preview.png"))

# animated preview of the run cycle
gif = []
for f in frames:
    bg = Image.new("RGBA", (fw, fh), (235, 245, 255, 255))
    bg.paste(f, ((fw - f.width) // 2, fh - f.height), f)
    gif.append(bg.convert("RGB"))
gif[0].save(os.path.join(OUT, "_run_preview.gif"), save_all=True, append_images=gif[1:], duration=110, loop=0)
