"""Make the photographs that open the museum, by hand: python3 site/cloud.py

cloud.avif has every photograph of the contact sheet once more, very small, in the order of plates.json, which
is the order of the walls. Below them two stand a little larger: frame 5903, because at the end of the opening it
flies onto its own place on the wall, and frame 5930, which leads the flight on the home page. cloud.bin tells where
each of them hangs and which ones look like it. walk/cloud.js and site/projection.js read both. This needs Pillow and
the installation pack, as the build does. The build only checks what was made.
"""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from struct import pack
import json

SITE = Path(__file__).resolve().parent
CELL, ACROSS, LARGE = 48, 37, 192  # pixels of a photograph, how many stand in a row, and pixels of the two large ones
LEAD = ('AS11-40-5903', 'AS11-40-5930')


def cell(crop):
    """How wide and how high a photograph is in its cell. It starts at the upper left corner."""
    _, _, w, h = crop
    return max(1, round(CELL * w / max(w, h))), max(1, round(CELL * h / max(w, h)))


def table(points, rows):
    """Ten numbers of 16 bits for each photograph: its place among those that look alike, times 50,000; its place
    in the gallery in steps of 2 mm; the two that look most like it; its turn by the number of the frame; its size."""
    if len(rows) != 1361 or [p[0] for p in points] != [row['frame'] for row in rows]:
        raise ValueError('Rebuild the film projection for this gallery order')
    turn = {frame: i for i, frame in enumerate(sorted(row['frame'] for row in rows))}
    return b''.join(pack('<8hH2B', *(round(v * 50000) for v in p[1:4]), *(round(v * 500) for v in p[4:7]),
                         *p[7:9], turn[p[0]], *cell(row['crop'])) for p, row in zip(points, rows, strict=True))


def check(sheet, numbers, points, plates):
    """A photograph on the wrong place would be a lie that nobody notices."""
    if numbers != table(points, plates['rows']) or plates['atlas'].encode() not in sheet:
        raise ValueError('The opening shows another gallery. Make it anew: python3 site/cloud.py')


def sheet(contact, rows, atlas, large):
    from PIL import Image
    out = Image.new('RGB', (ACROSS * CELL, -(-len(rows) // ACROSS) * CELL + LARGE))
    contact = Image.open(BytesIO(contact)).convert('RGB')
    for i, row in enumerate(rows):
        x, y, w, h = row['crop']
        small = contact.crop((x, y, x + w, y + h)).resize(cell(row['crop']), Image.LANCZOS)
        out.paste(small, (i % ACROSS * CELL, i // ACROSS * CELL))
    for i, body in enumerate(large):
        small = Image.open(BytesIO(body)).convert('RGB').resize((LARGE, LARGE), Image.LANCZOS)
        out.paste(small, (i * LARGE, out.height - LARGE))
    body = BytesIO()
    # The sheet says inside which contact sheet it was made from.
    said = f'<x:xmpmeta xmlns:x="adobe:ns:meta/">{atlas}</x:xmpmeta>'
    out.save(body, 'AVIF', quality=35, speed=0, xmp=said.encode())
    return body.getvalue()


if __name__ == '__main__':
    # Straight from the pack and the plan. A site that was built earlier may still show another gallery.
    from installation import apply, gallery_plan, records
    museum = records()
    parts = json.loads(museum.pop('calibration.json'))
    parts['scans'] = json.loads(museum.pop('scans.json'))
    apply(museum, parts, gallery_plan())
    plates, contact = json.loads(museum['plates.json']), museum['contact.jpg']
    if sha256(contact).hexdigest() != plates['atlas']:
        raise ValueError('Another contact sheet')
    files = {row['frame']: row['src'] for row in plates['rows']}
    points = json.loads((SITE / 'projection.json').read_bytes())
    made = {'cloud.bin': table(points, plates['rows']),
            'cloud.avif': sheet(contact, plates['rows'], plates['atlas'],
                                [museum['media/' + files[frame]] for frame in LEAD])}
    check(made['cloud.avif'], made['cloud.bin'], points, plates)
    for name, body in made.items():
        (SITE / name).write_bytes(body)
        print(sha256(body).hexdigest() + '  ' + name, len(body), 'bytes')
