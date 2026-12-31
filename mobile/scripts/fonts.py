"""Builds the app's two fonts: Geist with a naira sign added, which it doesn't have. Needs fonttools and brotli.

python3 mobile/scripts/fonts.py, after npm install. The naira signs are the website's (frontend/src/fonts).
The result is renamed, as it's a changed copy. Geist's licence (SIL Open Font License) is beside it.
"""
from pathlib import Path
from shutil import copy
from fontTools.misc.transform import Transform
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent.parent
SITE = HERE.parent / "frontend/src/fonts"
NAIRA = 0x20A6
for weight, word in ((400, "Regular"), (500, "Medium")):
    font = TTFont(HERE / f"node_modules/@expo-google-fonts/geist/{weight}{word}/Geist_{weight}{word}.ttf")
    sign = TTFont(SITE / f"naira-{weight}.woff2")
    source = sign.getBestCmap()[NAIRA]
    by = font["head"].unitsPerEm / sign["head"].unitsPerEm
    pen = TTGlyphPen(None)
    sign.getGlyphSet()[source].draw(TransformPen(Cu2QuPen(pen, 1, reverse_direction="CFF " in sign), Transform().scale(by)))
    font.setGlyphOrder([*font.getGlyphOrder(), "naira.unifix"])
    font["glyf"]["naira.unifix"] = pen.glyph()
    font["glyf"]["naira.unifix"].recalcBounds(font["glyf"])
    font["hmtx"]["naira.unifix"] = (round(sign["hmtx"][source][0] * by), font["glyf"]["naira.unifix"].xMin)
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[NAIRA] = "naira.unifix"
    for name in font["name"].names:
        if name.nameID in (1, 3, 4, 6, 16):
            name.string = f"UniFixSans-{word}" if name.nameID in (3, 6) else f"UniFix Sans {word}" if name.nameID in (1, 4) else "UniFix Sans"
    font.save(HERE / f"assets/fonts/UniFixSans-{word}.ttf")
copy(SITE / "GEIST-LICENSE.txt", HERE / "assets/fonts/LICENSE.txt")
