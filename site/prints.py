"""Make the two sheets of small pictures for the walks on the map, by hand: python3 site/prints.py [views]

prints.webp has every photograph of tranquility.json, for the list of a walk. walks.webp has the places
of the museum's own walks, for the examples on the page. Each sheet says inside whose pictures it has, in
which order, and plan.py refuses one that has others. This needs Pillow, and _site for the scans.

A spot has no photograph. Its picture is the one that the museum draws itself: on that walk, in the
console, house.dev.outside.inner.scenes.stops.picture('stop-1').toDataURL(). The folder 'views' has each
of them as a PNG, under the letters of its place.
"""
from pathlib import Path
import json
import sys

from PIL import Image

import plan

WIDE, HIGH = 160, 167  # pixels of one picture, for a screen that has two for each of ours


def sheet(name, ids, across, find):
    out = Image.new('RGB', (across * WIDE, -(-len(ids) // across) * HIGH))
    for i, at in enumerate(ids):
        image = Image.open(find(at)).convert('RGB')
        # The scans are a little higher than wide, and the museum's own pictures are square.
        w, h = image.size
        wide, high = min(w, round(h * WIDE / HIGH)), min(h, round(w * HIGH / WIDE))
        left, top = (w - wide) // 2, (h - high) // 2
        image = image.crop((left, top, left + wide, top + high)).resize((WIDE, HIGH), Image.LANCZOS)
        out.paste(image, (i % across * WIDE, i // across * HIGH))
    said = f'<x:xmpmeta xmlns:x="adobe:ns:meta/">{" ".join(ids)}</x:xmpmeta>'
    out.save(plan.SITE / name, quality=55, method=6, xmp=said.encode())
    print(name, len(ids), 'pictures,', (plan.SITE / name).stat().st_size, 'bytes')


if __name__ == '__main__':
    root = plan.SITE.parent
    views = Path(sys.argv[1]) if len(sys.argv) > 1 else root
    raw = (plan.SITE / 'tranquility.json').read_bytes()
    data, _, doors = plan.read(raw, *((root / f'walk/moon/{name}.js').read_text(encoding='utf-8') for name in ('voices', 'poses')))
    walks = plan.made((root / 'walk/moon/walks.js').read_text(encoding='utf-8'))

    def find(at):
        return root / f'_site/museum/media/record-{at}.jpg' if at.startswith('as11-') else views / f'{at}.png'

    everyone = [c['id'] for c in data['cameras']]
    sheet('prints.webp', everyone, plan.PRINTS['across'], find)
    shown = plan.shown(walks, doors)
    sheet('walks.webp', shown, len(shown), find)
