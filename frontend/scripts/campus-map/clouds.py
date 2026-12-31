"""Makes the drifting clouds behind the home page's opening line: python3 clouds.py <public/city/clouds.avif>
The left and right edges meet, so the strip can slide for ever."""
import sys
import numpy as np
from PIL import Image, ImageFilter

W, H = 2048, 640
rng = np.random.default_rng(11)

def layer(fx, fy):
    """Smooth noise that repeats across W."""
    g = rng.random((fy + 2, fx))
    x, y = np.arange(W) / W * fx, np.arange(H) / H * fy
    xi, yi = x.astype(int), y.astype(int)
    s = lambda t: t * t * t * (t * (t * 6 - 15) + 10)
    u, v = s(x - xi)[None], s(y - yi)[:, None]
    a, b = xi % fx, (xi + 1) % fx
    return (g[yi][:, a] * (1 - u) + g[yi][:, b] * u) * (1 - v) + (g[yi + 1][:, a] * (1 - u) + g[yi + 1][:, b] * u) * v

big = layer(5, 4) * 0.62 + layer(11, 7) * 0.38
fine = sum(layer(16 * 2**i, 9 * 2**i) * 0.5**i for i in range(5)) / 1.94
y = np.linspace(0, 1, H)[:, None]
body = big + (fine - 0.5) * 0.62
cover = 0.60 - 0.05 * np.sin(np.pi * y)
d = np.clip((body - cover) / 0.2, 0, 1)
d = d * d * (3 - 2 * d)
# Thick parts shade what's under them, so the bottoms go grey-blue and the tops stay white.
above = np.cumsum(d, axis=0)
shade = np.clip((above - np.roll(above, 70, axis=0)) / 70, 0, 1)
shade[:70] = np.clip(above[:70] / 70, 0, 1)
lit = np.clip(1.06 - 0.42 * shade + (fine - 0.5) * 0.18, 0, 1)[..., None]
rgb = np.array([168, 196, 224]) * (1 - lit) + np.array([255, 255, 255]) * lit
edge = np.clip(y / 0.12, 0, 1) * np.clip((1 - y) / 0.3, 0, 1)
alpha = d * edge * 0.92 * 255
im = Image.fromarray(np.dstack([rgb, alpha]).astype("uint8"), "RGBA").filter(ImageFilter.GaussianBlur(1.2))
im.save(sys.argv[1], quality=50, speed=6)
