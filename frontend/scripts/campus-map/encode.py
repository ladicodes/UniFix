"""Turns render.mjs's PNGs into the files the page loads: python3 encode.py <folder of PNGs> <public/city>"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

src, out = map(Path, sys.argv[1:])

def save(p):
    im = Image.open(p).convert("RGB")
    if p.stem == "campus":
        im.save(out / "campus.avif", quality=56, speed=5)
        im.save(out / "campus.webp", quality=68, method=5)
        im.resize((1920, 1140), Image.LANCZOS).save(out / "campus-small.avif", quality=56, speed=5)
    else:
        im.save(out / f"{p.stem}.avif", quality=50, speed=6)

with ThreadPoolExecutor(3) as pool:
    list(pool.map(save, src.glob("*.png")))
