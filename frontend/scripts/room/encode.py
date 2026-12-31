"""Turns render.mjs's PNGs into the files the page loads: python3 encode.py <folder of PNGs> <public> [names]"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

src, public = map(Path, sys.argv[1:3])
room = json.loads((Path(__file__).parent / "../../src/components/home/room.json").read_text())
spots, live = room["spots"], room["live"]

def soft(im):
    """Fades a see-through picture's shadow out before the edge, so it never stops in a straight line. The thing itself is solid, so it's left alone."""
    px = np.asarray(im.convert("RGBA")).astype(np.float32)
    h, w = px.shape[:2]
    x, y = np.arange(w) / w, np.arange(h) / h
    ramp = lambda d, reach: np.clip(d / reach, 0, 1) ** 2 * (3 - 2 * np.clip(d / reach, 0, 1))
    fade = ramp(np.minimum(x, 1 - x), 0.2)[None, :] * ramp(1 - y, 0.06)[:, None]
    alpha = px[..., 3] / 255
    shadow = np.clip((0.9 - alpha) / 0.15, 0, 1) * (px[..., :3].max(-1) < 90)
    px[..., 3] *= 1 - shadow * (1 - fade)
    return Image.fromarray(px.round().astype(np.uint8), "RGBA")

def save(name):
    if name.startswith("move-"):  # see-through, on the counter
        first, *rest = [soft(Image.open(f)) for f in sorted((src / name).glob("*.png"))]
        first.save(public / f"room/{name}.avif", save_all=True, append_images=rest, duration=42, loop=0, quality=50, speed=6)
        return
    if (src / name).is_dir():  # a loop
        frames = []
        for f in sorted((src / name).glob("*.png")):
            im = Image.open(f).convert("RGBA")
            flat = Image.new("RGBA", im.size, "#eef1f8")
            flat.alpha_composite(im)
            frames.append(flat.convert("RGB"))
        def film(to, pics, quality):
            pics[0].save(public / f"room/{to}.avif", save_all=True, append_images=pics[1:], duration=42, loop=0, quality=quality, speed=6)
        if name in live:  # in the room: one for the whole view, one for close up
            wide = round(live[name][2] / 100 * 2400 * 0.75)
            film(f"live-{name}", [p.resize((wide, round(p.height * wide / p.width)), Image.LANCZOS) for p in frames], 52)
            film(f"near-{name}", frames, 46)
        else:
            film(f"live-{name}", frames, 52)
        return
    im = Image.open(src / f"{name}.png")
    if name == "room":  # see-through, so it sits on the page
        im.save(public / "room/room.avif", quality=62, speed=6)
        im.resize((1400, 992), Image.LANCZOS).save(public / "room/room-small.avif", quality=60, speed=6)
    elif name == "shelf":
        im.convert("RGB").save(public / "room/shelf.avif", quality=58, speed=6)
        im.convert("RGB").resize((900, 850), Image.LANCZOS).save(public / "room/shelf-small.avif", quality=55, speed=6)
    elif name in ("counter", "home"):
        im.convert("RGB").save(public / f"room/{name}.avif", quality=52, speed=6)
        im.convert("RGB").resize((1920, 480), Image.LANCZOS).save(public / f"room/{name}-small.avif", quality=52, speed=6)
    elif name.startswith("thing-"):  # see-through, to stand on the counter
        im = soft(im)
        im.save(public / f"room/{name}.avif", quality=58, speed=6)
        im.resize((180, 180), Image.LANCZOS).save(public / f"room/{name}-small.avif", quality=58, speed=6)
    elif name == "board":
        im.convert("RGB").save(public / "room/board.avif", quality=52, speed=6)
        im.convert("RGB").resize((1440, 900), Image.LANCZOS).save(public / "room/board-small.avif", quality=50, speed=6)
    else:
        flat = Image.new("RGBA", im.size, "#eef1f8")
        flat.alpha_composite(im)
        flat.convert("RGB").save(public / f"room/{name}.avif", quality=56, speed=6)

with ThreadPoolExecutor(3) as pool:
    list(pool.map(save, sys.argv[3:] or ["room", "shelf", "board", "counter", "home", *(f"thing-{s}" for s in spots), *spots, *(d.name for d in src.iterdir() if d.is_dir())]))
