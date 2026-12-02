#!/usr/bin/env python3
"""Build the film-strip sheet for "The whole reel": one 3:2 still per edit,
cropped from its poster, laid out 4 x 4 in strip order (13 used).

    python3 scripts/make-film.py public/media

writes film.png next to the posters; encode it with
    ffmpeg -i film.png -c:v libwebp -quality 82 film.webp
    ffmpeg -i film.png -c:v libaom-av1 -still-picture 1 -crf 26 -b:v 0 film.avif
"""
import sys
from pathlib import Path
from PIL import Image

# Must match filmOrder in lib/reel.js.
ORDER = ["showreel", "l03", "p02", "p03", "l01", "p07", "p04",
         "l02", "p05", "p08", "l04", "p01", "p06"]
# Where to centre the crop vertically in a portrait poster (0 top, 1 bottom):
# on the face or the title, not the middle of the frame.
FOCUS = {"default": 0.36, "p04": 0.47, "p03": 0.5}
CELL = (720, 480)
COLS, ROWS = 4, 4

src = Path(sys.argv[1] if len(sys.argv) > 1 else "public/media")
sheet = Image.new("RGB", (CELL[0] * COLS, CELL[1] * ROWS), (40, 40, 40))
for i, cid in enumerate(ORDER):
    im = Image.open(src / f"{cid}.webp").convert("RGB")
    w, h = im.size
    want = CELL[0] / CELL[1]
    if w / h > want:  # wider than 3:2: trim the sides
        cw = round(h * want)
        box = ((w - cw) // 2, 0, (w - cw) // 2 + cw, h)
    else:  # taller: take a band around the focus line
        ch = round(w / want)
        cy = FOCUS.get(cid, FOCUS["default"]) * h
        top = int(min(max(cy - ch / 2, 0), h - ch))
        box = (0, top, w, top + ch)
    cell = im.crop(box).resize(CELL, Image.LANCZOS)
    sheet.paste(cell, ((i % COLS) * CELL[0], (i // COLS) * CELL[1]))
sheet.save(src / "film.png")
print("wrote", src / "film.png", sheet.size)
