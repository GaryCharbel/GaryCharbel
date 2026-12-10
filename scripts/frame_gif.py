"""Frames a showcase GIF to match the profile cards: rounded transparent corners, a thin border
and a pixel-font LIVE badge whose red dot blinks. Needs Pillow; run locally, not in CI.

    python scripts/frame_gif.py <in.gif> <out.gif> <pixel-font.ttf>
"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageSequence

src, out, font_path = sys.argv[1:4]
R, BORDER, RED, PILL = 14, (42, 39, 53, 255), (255, 59, 59, 255), (13, 11, 20, 200)
im = Image.open(src)
W, H = im.size
font = ImageFont.truetype(font_path, 8)

mask = Image.new('L', (W, H), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, W - 1, H - 1), R, fill=255)

frames, durations = [], []
for i, f in enumerate(ImageSequence.Iterator(im)):
    fr = f.convert('RGBA')
    d = ImageDraw.Draw(fr)
    d.rounded_rectangle((0, 0, W - 1, H - 1), R, outline=BORDER, width=1)
    # LIVE badge, top right; the dot blinks about twice a second
    tw = d.textlength('LIVE', font=font)
    bw, bh = int(tw) + 26, 18
    x0, y0 = W - bw - 12, 12
    d.rounded_rectangle((x0, y0, x0 + bw, y0 + bh), 9, fill=PILL, outline=(90, 70, 140, 255))
    if (i // 3) % 2 == 0:
        d.rectangle((x0 + 8, y0 + 7, x0 + 11, y0 + 10), fill=RED)
    d.text((x0 + 17, y0 + 4), 'LIVE', font=font, fill=(236, 230, 255, 255))
    fr.putalpha(Image.composite(fr.getchannel('A'), Image.new('L', (W, H), 0), mask))
    frames.append(fr)
    durations.append(f.info.get('duration', 90))

# One shared palette for every frame (no colour flicker); index 255 is transparent.
ref = frames[0].convert('RGB').quantize(255, method=Image.Quantize.MEDIANCUT)
pal_frames = []
for fr in frames:
    p = fr.convert('RGB').quantize(palette=ref, dither=Image.Dither.NONE)
    p.paste(255, mask=fr.getchannel('A').point(lambda a: 255 if a < 128 else 0))
    pal = ref.getpalette()[: 255 * 3] + [0, 0, 0]
    p.putpalette(pal)
    pal_frames.append(p)
pal_frames[0].save(out, save_all=True, append_images=pal_frames[1:], duration=durations,
                   loop=0, transparency=255, disposal=2, optimize=False)
print(f'{out}: {len(pal_frames)} frames')
