"""Frames showcase media to match the profile cards and saves it as WebP: rounded transparent
corners, a thin border and, optionally, a pixel-font LIVE badge whose red dot blinks.
Works for stills and animations (GIF or WebP in). Needs Pillow; run locally, not in CI.

    python scripts/frame_media.py <in> <out.webp> [--width N] [--lossless] [--quality Q]
                                  [--live <pixel-font.ttf>] [--no-frame]

--width     resize to this width first (keeps the aspect ratio)
--lossless  lossless WebP: best for pixel art with few colours
--quality   lossy quality, 0-100 (default 80)
--live      draw the LIVE badge with this font (the clock uses Silkscreen)
--no-frame  only convert and resize (for stills shown inside a fold-out)
"""
import argparse

from PIL import Image, ImageDraw, ImageFont, ImageSequence

RADIUS, BORDER = 14, (42, 39, 53, 255)
RED, PILL, PILL_EDGE, PILL_TEXT = (255, 59, 59, 255), (13, 11, 20, 200), (90, 70, 140, 255), (236, 230, 255, 255)

p = argparse.ArgumentParser()
p.add_argument('src')
p.add_argument('out')
p.add_argument('--width', type=int)
p.add_argument('--lossless', action='store_true')
p.add_argument('--quality', type=int, default=80)
p.add_argument('--live')
p.add_argument('--no-frame', action='store_true')
a = p.parse_args()

im = Image.open(a.src)
frames, durations = [], []
for f in ImageSequence.Iterator(im):
    fr = f.convert('RGBA')
    if a.width and fr.width != a.width:
        h = round(fr.height * a.width / fr.width)
        # Pixel art keeps hard edges; photos and UI recordings are smoothed.
        fr = fr.resize((a.width, h), Image.NEAREST if a.lossless else Image.LANCZOS)
    frames.append(fr)
    durations.append(f.info.get('duration', 100))

W, H = frames[0].size
mask = Image.new('L', (W, H), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, W - 1, H - 1), RADIUS, fill=255)
font = ImageFont.truetype(a.live, 8) if a.live else None

out = []
for i, fr in enumerate(frames):
    if not a.no_frame:
        d = ImageDraw.Draw(fr)
        d.rounded_rectangle((0, 0, W - 1, H - 1), RADIUS, outline=BORDER, width=1)
        if font:
            tw = d.textlength('LIVE', font=font)
            bw, bh = int(tw) + 26, 18
            x0, y0 = W - bw - 12, 12
            d.rounded_rectangle((x0, y0, x0 + bw, y0 + bh), 9, fill=PILL, outline=PILL_EDGE)
            if (i // 3) % 2 == 0:  # the dot blinks about twice a second
                d.rectangle((x0 + 8, y0 + 7, x0 + 11, y0 + 10), fill=RED)
            d.text((x0 + 17, y0 + 4), 'LIVE', font=font, fill=PILL_TEXT)
        fr.putalpha(Image.composite(fr.getchannel('A'), Image.new('L', (W, H), 0), mask))
    out.append(fr)

opts = dict(lossless=a.lossless, quality=100 if a.lossless else a.quality, method=6)
if len(out) > 1:
    out[0].save(a.out, save_all=True, append_images=out[1:], duration=durations, loop=0, **opts)
else:
    out[0].save(a.out, **opts)
print(f'{a.out}: {W}x{H}, {len(out)} frame(s)')
