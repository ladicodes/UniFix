"""Makes small pictures for the map's pins: python3 scripts/pins.py

The map runs in a page of its own, which can't open the app's picture files, so these are written into src/lib/pins.ts as text.
"""
import base64
from io import BytesIO
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent.parent
rows = []
for p in sorted((HERE / "assets/things").glob("*.webp")):
    if p.stem.startswith(("cash-", "move-")) or p.stem.endswith("-fixed"):
        continue
    im = Image.open(p).convert("RGBA")
    im.thumbnail((112, 112))
    out = BytesIO()
    im.save(out, "WEBP", quality=72, method=6)
    rows.append(f'  "{p.stem}": "data:image/webp;base64,{base64.b64encode(out.getvalue()).decode()}",\n')
(HERE / "src/lib/pins.ts").write_text("// Written by scripts/pins.py. Don't edit it by hand.\nexport const PINS: Record<string, string> = {\n" + "".join(rows) + "};\n")
print(len(rows), "pins")
