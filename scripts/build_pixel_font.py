"""Builds scripts/data/pixel-font.json: the Silkscreen glyphs as bitmaps, so generate.mjs can draw
pixel text as SVG rects (crisp at any size, no font file to embed). Needs Pillow; run locally.

    python scripts/build_pixel_font.py <Silkscreen-Regular.ttf> <Silkscreen-Bold.ttf>
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

TOP, ROWS = 4, 5  # at size 8 the caps sit on rows 4-8

out = {}
for style, path in zip(('regular', 'bold'), sys.argv[1:3]):
    font = ImageFont.truetype(path, 8)
    glyphs = {}
    for code in range(32, 127):
        ch = chr(code)
        adv = round(font.getlength(ch))
        im = Image.new('L', (adv + 4, 16), 0)
        ImageDraw.Draw(im).text((0, 0), ch, font=font, fill=255)
        glyphs[ch] = [''.join('1' if im.getpixel((x, y)) > 127 else '0' for x in range(adv))
                      for y in range(TOP, TOP + ROWS)]
    out[style] = glyphs
dest = Path(__file__).parent / 'data' / 'pixel-font.json'
dest.write_text(json.dumps(out, separators=(',', ':')))
print(f'{dest}: {sum(len(g) for g in out.values())} glyphs')
