"""Turns render.mjs's pictures of the vault, and of the things only the app shows, into the app's: python3 mobile/scripts/vault.py <folder of PNGs> (needs Pillow and numpy).

Render them first, from frontend/: node scripts/room/render.mjs <puppeteer-core.js> <chromium> <folder> thing-vault-0,thing-vault-1,thing-vault-2,thing-vault-3,thing-vault-door
For the things: thing-washer,thing-washer-fixed and so on, to assets/things. Only what's in the folder is made again.
The safe and its money are one picture for each amount. The door is on its own: shut, open, and one sheet with every step between, 5 across.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / "assets/vault"
out.mkdir(parents=True, exist_ok=True)

def soft(im):
    """Fades a shadow out before the edge of the picture. The thing itself is solid, so it's left alone."""
    px = np.asarray(im.convert("RGBA")).astype(np.float32)
    h, w = px.shape[:2]
    x, y = np.arange(w) / w, np.arange(h) / h
    ramp = lambda d, reach: np.clip(d / reach, 0, 1) ** 2 * (3 - 2 * np.clip(d / reach, 0, 1))
    fade = ramp(np.minimum(x, 1 - x), 0.2)[None, :] * ramp(1 - y, 0.06)[:, None]
    shadow = np.clip((0.9 - px[..., 3] / 255) / 0.15, 0, 1) * (px[..., :3].max(-1) < 90)
    px[..., 3] *= 1 - shadow * (1 - fade)
    return Image.fromarray(px.round().astype(np.uint8), "RGBA")

def save(im, name, size):
    im.resize((size, size), Image.LANCZOS).save(out / f"{name}.webp", quality=84, method=5)

for f in src.glob("thing-*.png"):
    if not f.stem.startswith("thing-vault"):
        soft(Image.open(f)).resize((600, 600), Image.LANCZOS).save(out.parent / f"things/{f.stem[6:]}.webp", quality=84, method=5)
if not (src / "move-vault-door").exists():
    sys.exit()

for n in range(4):
    save(soft(Image.open(src / f"thing-vault-{n}.png")), f"safe-{n}", 720)
frames = [soft(Image.open(f)) for f in sorted((src / "move-vault-door").glob("*.png"))]
save(soft(Image.open(src / "thing-vault-door.png")), "shut", 720)
save(soft(Image.open(src / "thing-vault-open.png")), "open", 720)
SIZE, ACROSS = 480, 5
sheet = Image.new("RGBA", (SIZE * ACROSS, SIZE * -(-len(frames) // ACROSS)))
for i, f in enumerate(frames):
    sheet.paste(f.resize((SIZE, SIZE), Image.LANCZOS), (i % ACROSS * SIZE, i // ACROSS * SIZE))
sheet.save(out / "swing.webp", quality=78, method=5)
