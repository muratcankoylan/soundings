"""Make the museum's modules and a map for other programs from site/tranquility.json.

That one file holds the walk of 21 July 1969: where both men stood, what happened when,
where the camera was. The museum needs the same numbers in walk/moon/crew.js and
walk/moon/poses.js. This script writes both again, so that nobody has to correct a
number in two places.

Usage: python tranquility.py FOLDER
       python tranquility.py --geojson out.geojson

FOLDER receives crew.js and poses.js. The functions and comments in them come from the
present modules, only the tables are new. Compare them, then copy them into walk/moon/.
The second form writes every place as longitude and latitude on the Moon, for programs
that draw maps. There Eagle stands as the photographs have it, not as in the museum.
"""
import argparse
from collections import Counter
from datetime import datetime, timedelta
import json
from math import cos, degrees, hypot, radians, sin, tan
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'site/tranquility.json'
MODULES = ROOT / 'walk/moon'
# Where Eagle stands: Wagner and others, Coordinates of anthropogenic features on the
# Moon, Icarus 283, 2017, https://doi.org/10.1016/j.icarus.2016.05.011. Good to a third
# of a metre. The sphere is the one that the coordinates belong to. walk/moon/frame.js
# has the same numbers.
LATITUDE, LONGITUDE, RADIUS = .67416, 23.47314, 1737400
WIDE, HIGH = 1224, 1280  # pixels of the museum's copy of a photograph


# --- numbers and words as the museum's modules write them ---

def short(v, digits):
    """A number without a needless zero: .5, -.25, 12."""
    text = f'{v:.{digits}f}'
    if '.' in text:
        text = text.rstrip('0').rstrip('.')
    text = re.sub(r'^(-?)0\.', r'\1.', text)
    return '0' if text in ('', '-', '-0') else text


def whole(v):
    """Six digits are enough for the path. That makes whole seconds of the mission."""
    if v is None:
        return 'null'
    return short(float(f'{round(v, 2):g}'), 2)


def quoted(text):
    return "'" + text.replace('\\', '\\\\').replace("'", "\\'") + "'"


def table(text, name, rows):
    """Put new rows between the brackets of a table in a module."""
    found = re.findall(rf'(export const {name}=\w*\(?\[\n)[\s\S]*?(\n\])', text)
    if len(found) != 1:
        raise ValueError(f'Review the table {name}')
    return re.sub(rf'(export const {name}=\w*\(?\[\n)[\s\S]*?(\n\])', lambda m: m[1] + ',\n'.join(rows) + m[2], text)


# --- walk/moon/crew.js ---

def crew(data, text):
    """The path of both men, a row to a stop."""
    for who, stops in data['paths'].items():
        rows = []
        for s in stops:
            row = [whole(s.get(k)) for k in ('t', 'until', 'east', 'south', 'wide', 'speed', 'pace', 'most', 'sure')] + [quoted(s['what'])]
            if s.get('on') or s.get('via'):
                row.append('1' if s.get('on') == 'ladder' else '0')
            if s.get('via'):
                row.append('[' + ','.join(f'[{whole(a)},{whole(b)}]' for a, b in s['via']) + ']')
            rows.append('  [' + ','.join(row) + ']')
        text = table(text, who, rows)
    return text


# --- walk/moon/poses.js ---

def quaternion(heading, tilt, roll):
    """The turn of a camera that looks along -z, the upright axis first."""
    (sy, cy), (sx, cx), (sz, cz) = ((sin(radians(v) / 2), cos(radians(v) / 2)) for v in (-heading, tilt, roll))
    q = sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz - sx * sy * cz, cx * cy * cz + sx * sy * sz
    return q if q[3] >= 0 else tuple(-v for v in q)


def focal(camera):
    """The focal length in pixels of the copy."""
    return camera.get('scan', (WIDE, HIGH))[0] / 2 / tan(radians(camera['across'] / 2))


POSES = '''// The second of the mission in which it was taken, and by whom: A is Neil
// Armstrong, B is Buzz Aldrin. Photographs of one panorama share a number after that.
// Before the walk began the camera stood at Eagle's window. The table is made by
// tranquility.py from site/tranquility.json.
const shot=(id,t,by,position,quaternion,ring=0,focal=%s,centre=[588,646])=>({id,t,by,ring,position,quaternion,focal,centre,width:1224,height:1280})
export const poses=[
%s
]
// The photograph in Shadow that is a door.
export const portrait=poses.find(p=>p.id==='as11-40-5903')
'''


def poses(data, text):
    """Where the lens was, a row to a photograph. The functions stay as they are."""
    cameras = [c for c in data['cameras'] if 'scan' not in c]
    for c in data['cameras']:
        if 'scan' in c:
            print(f'{c["id"]} is not in poses.js: the museum has no place yet for a copy of {" by ".join(map(str, c["scan"]))} pixels')
    lens = {c['id']: short(focal(c), 1) for c in cameras}
    usual = Counter(lens.values()).most_common(1)[0][0]
    rows = []
    for c in cameras:
        place = ','.join(short(c[k], 3) for k in ('east', 'level', 'south'))
        turn = ','.join(short(v, 6) for v in quaternion(c['heading'], c['tilt'], c['roll']))
        centre = ','.join(short(v, 1) for v in c['centre'])
        rows.append(f"  shot('{c['id']}',{whole(c['t'])},'{'A' if c['by'] == 'armstrong' else 'B'}',[{place}],[{turn}],{c.get('panorama', 0)},{lens[c['id']]},[{centre}])")
    # A portrait that was typed in by hand, and the old table with the comment above it.
    text = re.sub(r'export const portrait=\{[\s\S]*?\n\}\n(?=//|export)', '', text)
    head = text[:text.index('\nconst shot=') + 1]
    head = re.sub(r'(?:^//.*\n)+\Z', '', head, flags=re.M)
    return head + POSES % (usual, ',\n'.join(rows))


# --- the same on the Moon ---

def on_moon(east, south):
    """Longitude and latitude of a place that is given in metres from Eagle."""
    return [round(LONGITUDE + degrees(east / RADIUS / cos(radians(LATITUDE))), 7), round(LATITUDE - degrees(south / RADIUS), 7)]


def whereabouts(stops, t):
    """Where one of the two was at a second, on the way between two stops as well."""
    for last, stop in zip([None, *stops], stops):
        if t < stop['t']:
            if last is None:
                return None
            way = [(last['east'], last['south']), *map(tuple, stop.get('via', ())), (stop['east'], stop['south'])]
            legs = [hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(way, way[1:])]
            left = sum(legs) * (t - last['until']) / max(.1, stop['t'] - last['until'])
            for a, b, leg in zip(way, way[1:], legs):
                if left <= leg:
                    f = left / leg if leg else 0
                    return a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f
                left -= leg
            return way[-1]
        if t <= stop['until']:
            return stop['east'], stop['south']
    return None


def geojson(data):
    """Every place of the file as a point or a line, with true headings and with dates."""
    start = datetime.fromisoformat(data['clock']['start'].replace('Z', ''))
    a = radians(data['turned'])
    date = lambda t: (start + timedelta(seconds=round(t))).isoformat() + 'Z'
    # The museum turned the site clockwise with its Eagle. This turns it back.
    place = lambda east, south: on_moon(east * cos(a) + south * sin(a), south * cos(a) - east * sin(a))
    true = lambda heading: round((heading - data['turned']) % 360, 2)
    out = []

    def add(layer, kind, spots, row, skip=()):
        told = {k: v for k, v in row.items() if v not in (None, '') and k not in ('east', 'south', 'via', *skip)}
        if 'heading' in told:  # an azimuth is from true north already, an elevation from the true horizon
            told['heading'] = told.pop('azimuth', true(told['heading']))
        if 'tilt' in told:
            told['tilt'] = told.pop('elevation')
        for old, new in (('t', 'begin'), ('from', 'begin'), ('until', 'end')):
            if old in told:
                told[new] = date(told[old])
        out.append(dict(type='Feature', properties=dict(layer=layer, **told), geometry=dict(type=kind, coordinates=spots)))

    for who, stops in data['paths'].items():
        way = [spot for s in stops for spot in [*s.get('via', ()), (s['east'], s['south'])]]
        add('way', 'LineString', [place(*p) for p in way], dict(who=who, t=stops[0]['t'], until=stops[-1]['until']))
        for s in stops:
            add('stop', 'Point', place(s['east'], s['south']), dict(who=who, **s), ('speed', 'pace', 'most', 'pages'))
    for e in data['events']:
        men = [who for who in data['paths'] if e['who'] in (who, 'both')]
        spots = [place(*p) for p in (whereabouts(data['paths'][who], e['t']) for who in men) if p]
        if spots:
            add('moment', 'Point' if len(spots) == 1 else 'MultiPoint', spots[0] if len(spots) == 1 else spots, e, ('pages',))
    spot = lambda row: on_moon(*row['true']) if 'true' in row else place(row['east'], row['south'])
    for c in data['cameras']:
        add('photograph', 'Point', spot(c), c, ('centre', 'scan', 'level', 'roll', 'true'))
    for row in data['things']:
        line = row.get('via')
        add('thing', 'LineString' if line else 'Point', [place(*p) for p in line] if line else place(row['east'], row['south']), row, ('main',))
    for row in data['ground']:
        add('ground', 'Point', spot(row), row, ('true',))
    used = {k for f in out for k in f['properties']}
    fields = {k: v for k, v in data['fields'].items() if k in used}
    fields |= dict(tilt='How far the camera looked up, in degrees over the true horizon. Below zero it looked down.',
                   begin='The same second as a date, in Universal Time (UTC).', end='The date for until.',
                   layer='way: the whole way of one man. stop: a place where he stayed. moment: something that happened. photograph: where the camera was. thing: what stood there. ground: a crater or a stone.')
    # Today's GeoJSON has no 'crs' any more: every file is a map of the Earth. GDAL, on
    # which QGIS is built, still reads the old entry and then knows that this is the Moon.
    return dict(type='FeatureCollection', name=data['title'], crs=dict(type='name', properties=dict(name='urn:ogc:def:crs:IAU:2015:30100')),
                reference='Degrees of longitude east and latitude north on the Moon, a sphere with a radius of 1,737,400 metres (IAU_2015:30100). '
                          'If your program shows the Earth, tell it that this is the Moon.',
                origin=dict(name='Eagle', coordinates=[LONGITUDE, LATITUDE], source='https://doi.org/10.1016/j.icarus.2016.05.011'),
                licence=data['licence'], fields=fields, features=out)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('folder', nargs='?', type=Path, help='receives crew.js and poses.js')
    parser.add_argument('--geojson', type=Path, help='write the places as longitude and latitude')
    args = parser.parse_args()
    if not args.folder and not args.geojson:
        parser.error('name a folder, or --geojson and a file')
    data = json.loads(DATA.read_text(encoding='utf8'))
    if args.folder:
        args.folder.mkdir(parents=True, exist_ok=True)
        for name, make in (('crew.js', crew), ('poses.js', poses)):
            text = make(data, (MODULES / name).read_text(encoding='utf8'))
            (args.folder / name).write_text(text, encoding='utf8')
            print(f'{args.folder / name}: {len(text.encode())} bytes')
    if args.geojson:
        made = geojson(data)
        lines = ',\n'.join(json.dumps(f, ensure_ascii=False, separators=(',', ':')) for f in made.pop('features'))
        head = json.dumps(made, ensure_ascii=False, indent=1)[:-2]
        args.geojson.write_text(f'{head},\n "features": [\n{lines}\n]}}\n', encoding='utf8')
        print(f'{args.geojson}: {lines.count(chr(10)) + 1} places')


if __name__ == '__main__':
    main()
