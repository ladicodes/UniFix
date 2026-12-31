"""Turns the website's pictures into the app's: python3 mobile/scripts/pictures.py (needs Pillow 11.3 or newer).

The site's AVIF files become WebP, which every phone the app runs on can show, moving ones included.
It also writes src/lib/pictures.ts, because the app can only load pictures it knows by name when it's built.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent.parent
SITE = HERE.parent / "frontend/public"
OUT = HERE / "assets"
(OUT / "things").mkdir(parents=True, exist_ok=True)

def still(job):
    src, to, size = job
    im = Image.open(src)
    im.thumbnail(size)
    im.save(to, quality=82, method=4)

def moving(job):
    src, to = job
    im = Image.open(src)
    frames = []
    for i in range(im.n_frames):
        im.seek(i)
        frames.append(im.convert("RGBA").resize((400, 400)))
    frames[0].save(to, save_all=True, append_images=frames[1:], duration=1000 // 24, loop=0, quality=62, method=2)

things = sorted(p for p in (SITE / "room").glob("thing-*.avif") if not p.stem.endswith("-small"))
moves = sorted((SITE / "room").glob("move-*.avif"))
stills = [(p, OUT / "things" / f"{p.stem[6:]}.webp", (600, 600)) for p in things]
stills += [(SITE / "room/counter.avif", OUT / "counter.webp", (2880, 720)), (SITE / "room/home.avif", OUT / "home.webp", (2880, 720)), (SITE / "city/campus.avif", OUT / "campus.webp", (3200, 1900))]
with ThreadPoolExecutor(6) as pool:
    list(pool.map(still, stills))
    list(pool.map(moving, [(p, OUT / "things" / f"{p.stem}.webp") for p in moves]))

def table(name, note, rows):
    return f"/** {note} */\nexport const {name}: Record<string, number> = {{\n" + "".join(f'  "{k}": require("../../assets/things/{f}.webp"),\n' for k, f in rows) + "};\n"
(HERE / "src/lib/pictures.ts").write_text(
    "// Written by scripts/pictures.py. Don't edit it by hand.\n"
    + table("THINGS", "Every thing that can break, broken and fixed, and the box with more or less money in it.", [(p.stem[6:],) * 2 for p in things])
    + table("MOVES", "The ones that move.", [(p.stem[5:], p.stem) for p in moves])
    + 'export const COUNTER: number = require("../../assets/counter.webp");\nexport const HOME: number = require("../../assets/home.webp");\nexport const CAMPUS: number = require("../../assets/campus.webp");\n')
