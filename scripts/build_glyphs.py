"""Turn the profile fonts into SVG glyph outlines once, so the cards draw text as paths.

Text drawn as paths renders the same in every browser (GitHub shows the cards as images, which
load web fonts unreliably) and keeps each card small: it carries only the glyphs it uses.
Run it again only when the fonts or the faces below change:

    python scripts/build_glyphs.py
"""
import json
import os

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, 'data', 'fonts')
# face name -> (font file, weight): Bricolage Grotesque, Instrument Sans, JetBrains Mono (SIL OFL 1.1)
FACES = {
    'display': ('bricolage.woff2', 700),
    'sans': ('instrument.woff2', 400),
    'sansBold': ('instrument.woff2', 600),
    'mono': ('jetbrains.woff2', 400),
}
CHARS = [chr(c) for c in range(32, 127)] + ['·', '—', '’']

out = {}
for face, (file, weight) in FACES.items():
    font = TTFont(os.path.join(FONTS, file))
    if 'fvar' in font:
        loc = {a.axisTag: (weight if a.axisTag == 'wght' else a.defaultValue) for a in font['fvar'].axes}
        font = instancer.instantiateVariableFont(font, loc)
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    glyphs = {}
    for ch in CHARS:
        name = cmap.get(ord(ch))
        if not name:
            continue
        pen = SVGPathPen(gs, lambda v: f'{v:.0f}')
        gs[name].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))  # y down, baseline at 0
        glyphs[ch] = {'w': gs[name].width, 'd': pen.getCommands()}
    out[face] = {'upm': font['head'].unitsPerEm, 'glyphs': glyphs}
    print(face, len(glyphs), 'glyphs')

with open(os.path.join(FONTS, 'glyphs.json'), 'w', encoding='utf8') as f:
    json.dump(out, f, separators=(',', ':'), ensure_ascii=False)
print('wrote', os.path.getsize(os.path.join(FONTS, 'glyphs.json')) // 1024, 'KB')
