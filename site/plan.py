"""Draw the plan of Tranquility Base and write the walk down as a list.

Everything on the page is read from tranquility.json. A better number moves the mark
on the chart, the line in the list and the way into the museum together. The page is
whole without JavaScript. plan.js turns the clock.
"""
from base64 import urlsafe_b64decode, urlsafe_b64encode
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from hashlib import sha256
from html import escape
from math import atan, atan2, ceil, cos, degrees, floor, hypot, pi, radians, sin, tan
from pathlib import Path
from statistics import median
import json
import re
import struct
import zlib

SITE = Path(__file__).resolve().parent
MEN = {'armstrong': 'Neil Armstrong', 'aldrin': 'Buzz Aldrin'}
# The letters in front of the lines of NASA's transcript: see walk/moon/voices.js.
SPEAKS = {'A': 'Neil Armstrong', 'B': 'Buzz Aldrin', 'H': 'Houston', 'P': 'President Nixon', 'C': 'The control room'}
EYE = 1.64  # metres over the ground, as in walk/moon/gait.js
LETTERS = 'postcard', 'frame', 'magazine'  # what plan.js imports from walk/moon, all of it
LANDING = 369777  # 102:42:57, the first words on the tape of the landing: walk/moon/voices.js
OPENING = 'as11-40-5903'  # the photograph that people know. The page opens at its second.
PRINTS = dict(file='prints.webp', across=12)  # every photograph of 'cameras' in that order, small: see prints.py

# The chart on paper. A4 and Letter both hold it on its side, with ten millimetres round it.
WIDE, HIGH = 257, 160
SCALES = 200, 250, 300, 350, 400, 500, 750, 1000, 1500
DOT = 96 / 25.4  # what a browser takes for a millimetre
NEAR = 40  # metres. All but one of the ways stay inside.
BEYOND = 200  # metres. What lies farther away is off every chart of the walk.


def clock(t):
    t = floor(t)
    return f'{t // 3600}:{t // 60 % 60:02}:{t % 60:02}'


def number(v, digits=1):
    text = f'{v:.{digits}f}'
    text = text.rstrip('0').rstrip('.') if '.' in text else text
    return '0' if text == '-0' else text


def metres(v):
    """Centimetres where they are known, and no false ones where they are not."""
    if v < .995:
        return f'{round(v * 100)} cm'
    return number(v, 1 if v < 10 else 0) + ' m'


def bearing(x, z):
    return degrees(atan2(x, -z)) % 360


POINTS = ('north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west')


def compass(deg):
    return POINTS[round(deg / 45) % 8]


def away(x, z):
    far = hypot(x, z)
    return 'at the middle of Eagle' if far < .5 else f'{number(far, 1 if far < 20 else 0)} m {compass(bearing(x, z))} of Eagle'


def digits(camera):
    """The number that people know a photograph by: 5903."""
    return camera['id'].rpartition('-')[2]


def html(text):
    return escape(str(text), quote=False)


def attr(text):
    return escape(str(text), quote=True)


def whole(text):
    """A sentence in which the number of a photograph is not torn at the end of a line."""
    return re.sub(r'AS11-\d\d-\d{4}\w?', r'<span class="whole">\g<0></span>', html(text))


def named(text):
    """A sentence about one of the two. His colour stands in front of his name."""
    return re.sub('^(Armstrong|Aldrin)', lambda m: f'<b class="{m[1].lower()}">{m[1]}</b>', whole(text))


# --- where somebody is, and the way into the museum ---

def whereabouts(stops, t):
    """The place of one of the two at a second. None while he is inside Eagle."""
    for i, stop in enumerate(stops):
        if t < stop['t']:
            if not i:
                return None
            last = stops[i - 1]
            way = [(last['east'], last['south']), *map(tuple, stop.get('via', ())), (stop['east'], stop['south'])]
            legs = [hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(way, way[1:])]
            left = sum(legs) * (t - last['until']) / max(.1, stop['t'] - last['until'])
            for (a, b), leg in zip(zip(way, way[1:]), legs):
                if left <= leg:
                    f = left / leg if leg else 0
                    return a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f
                left -= leg
            return way[-1]
        if t <= stop['until']:
            return stop['east'], stop['south']
    return None


def doing(stops, t):
    """What one of the two is doing at a second, and where, in the words of plan.js."""
    place = whereabouts(stops, t)
    if not place:
        return ('Still inside Eagle.', 'He comes out at ' + clock(stops[0]['t'])) if t < stops[0]['t'] else ('Inside Eagle again.', '')
    i = max(i for i, s in enumerate(stops) if s['t'] <= t)
    stop = stops[i]
    if t > stop['until']:
        then = stops[i + 1]
        what = then['what']
        if re.match("[A-Z][a-z’ ]", what) and not re.match('Armstrong|Aldrin|Houston|Eagle|Washington|Nixon', what):
            what = what[0].lower() + what[1:]
        return 'On his way. Next: ' + what, f'{upper(away(*place))}, good to {metres(max(stop["sure"], then["sure"]))}'
    minutes = floor((t - stop['t']) / 60 + .5)
    since = f'For {many(minutes, "minute")} now, ' if minutes else 'Just arrived, '
    return stop['what'], f'{since}{away(*place)}, good to {metres(stop["sure"])}'


def follows(text):
    """The same right after his name. A line that begins with what he does makes one sentence with it."""
    low = text[0].lower() + text[1:]
    if re.match('On his way|Still inside|Inside Eagle', text):
        return ' is ' + low
    return ' ' + low if re.match(r'[A-Z][a-z]*s\b', text) else ': ' + text


def letters(t, east, south, up, heading, tilt=0, roll=0):
    """Twenty letters that the museum opens at one place, direction and second.

    The same as pack() in walk/moon/postcard.js. tests/plan.test.js reads them back
    with the museum's own unpack().
    """
    whole = lambda v, most: max(-most, min(most, floor(v + .5)))
    tenths = max(0, min(0xffffff, floor((t - 360000) * 10 + .5)))
    yaw, tilt, roll = ((v + 180) % 360 - 180 for v in (-heading, tilt, roll))
    raw = struct.pack('>BHhhHhhh', tenths >> 16, tenths & 0xffff, whole(east * 100, 32767), whole(south * 100, 32767),
                      max(0, min(65535, floor(up * 1000 + .5))), whole(yaw / 180 * 32767, 32767),
                      whole(tilt / 90 * 32767, 32767), whole(roll / 180 * 32767, 32767))
    return urlsafe_b64encode(raw).decode()


def door(*view):
    return f'../museum/#photo={letters(*view)}&from=plan'


# Eagle from above: to the crew's right, and toward the ladder. In metres.
CORNERS = [(.704, 2.112), (2.112, .704), (2.112, -.704), (.704, -2.112),
           (-.704, -2.112), (-2.112, -.704), (-2.112, .704), (-.704, 2.112)]


def on_site(heading):
    """From the lander's own frame to metres east and south."""
    c, s = cos(radians(heading)), sin(radians(heading))
    return lambda x, z: (x * c + z * s, x * s - z * c)


def solids(data):
    """Circles that nobody can stand in: the body, the feet and what the crew put down."""
    eagle = thing(data, 'eagle')
    put = on_site(eagle['heading'])
    out = [(*put(0, r), .62 if r == 3.2 else .85) for r in (3.2, 4.24)]
    out += [(*put(*p), r) for r, p in ((.62, (3.2, 0)), (.85, (4.24, 0)), (.62, (0, -3.2)), (.85, (0, -4.24)),
                                       (.62, (-3.2, 0)), (.85, (-4.24, 0)), (3.05, (0, 0)))]
    out += [(row['east'], row['south'], .38 + max(.12, min(.8, (row['size'] or 0) / 2))) for row in outside(data)]
    return [tuple(round(v, 2) for v in c) for c in out]


def thing(data, name):
    return next((row for row in data['things'] if row['id'].startswith(name)), None)


def outside(data):
    """What stands beside Eagle. Its own parts have ids that begin with its name, and a cable is a line."""
    return [row for row in data['things'] if not row['id'].startswith('eagle') and not row.get('via')]


def solid_rock(row):
    return any(word in row['kind'] for word in ('rock', 'boulder', 'stone'))


def near_ground(data):
    """The craters and stones of the chart. West Crater is half a kilometre away."""
    return [g for g in data['ground'] if hypot(g['east'], g['south']) < BEYOND]


def sun(data, t):
    """Its bearing from true north, and its height."""
    rows = data['sun']
    for a, b in zip(rows, rows[1:]):
        if t <= b['t']:
            break
    f = max(0, min(1, (t - a['t']) / (b['t'] - a['t'])))
    return tuple(a[k] + (b[k] - a[k]) * f for k in ('azimuth', 'elevation'))


def beside(data, t, target):
    """A place to stand a few steps from somebody, clear of everything, with the Sun behind."""
    x, z = target
    block, light = solids(data), sun(data, t)[0]
    best = None
    for far in (3.6, 4.4, 5.4, 6.8):
        for turn in range(0, 360, 10):
            east, south = x + far * sin(radians(turn)), z - far * cos(radians(turn))
            if any(hypot(east - a, south - b) < r + .2 for a, b, r in block):
                continue
            view = bearing(x - east, z - south)
            # What stands between the two would hide the place.
            hidden = 0
            for a, b, r in block:
                along = ((a - east) * (x - east) + (b - south) * (z - south)) / far
                if 0 < along < far - .3 and abs((a - east) * (z - south) - (b - south) * (x - east)) / far < r * .8:
                    hidden = 1
            glare = max(0, 1 - abs((view - light + 180) % 360 - 180) / 70)
            home = abs((view - bearing(-east, -south) + 180) % 360 - 180) / 90
            cost = far * .3 + 4 * hidden + 3 * glare + min(1, home)
            if best is None or cost < best[0]:
                best = cost, east, south, view, -degrees(atan((EYE - .9) / far))
    if best is None:
        raise ValueError(f'No place to stand at {clock(t)}')
    _, east, south, view, tilt = best
    return door(t, east, south, EYE, view, tilt)


def meeting(data, t, who=None):
    """The place that an event is about: his, or theirs, or the foot of the ladder."""
    here = [whereabouts(data['paths'][name], t) for name in (MEN if who not in MEN else [who])]
    here = [p for p in here if p]
    if not here:
        return on_site(thing(data, 'eagle')['heading'])(0, 5.4)
    if len(here) == 2 and hypot(here[0][0] - here[1][0], here[0][1] - here[1][1]) < 6:
        return tuple((a + b) / 2 for a, b in zip(*here))
    return here[0]


# --- the shadow ---

def ring(r, n=8):
    return [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n)) for i in range(n)]


def _parts():
    """What of Eagle stops the light, as plain bodies: corners to the right, to the ladder, up."""
    box = lambda x, z, y: [(a, b, c) for a in x for b in z for c in y]
    both = lambda points: points + [(-x, z, y) for x, z, y in points]
    parts = [
        [(x, z, y) for x, z in CORNERS for y in (1.2, 3.28)],                       # descent stage
        both([(1.52, z, 3.45) for z in (-.82, .8)] + [(1.37, z, 5.78) for z in (-.82, .8)]
             + [(.79, z, 6.13) for z in (-.82, .8)]),                               # the room in the middle
        [(1.24 * a, z, 4.5 + 1.24 * b) for a, b in ring(1, 12) for z in (.8, 1.72)],  # the cabin
        both([(.45, 2.2, 3.4), (.45, 2.2, 4.6), (1, 1.75, 5.6), (1.25, 1.2, 4.6)]),  # its front
        both([(1.04, z, y) for z in (-1.8, -.82) for y in (3.92, 5.19)] + [(.45, -1.8, 5.48), (.45, -.82, 5.48)]),
        [(-1.4, .82, 4.75), (-1.4, -.82, 4.75), (-2.49, .27, 4.29), (-2.49, -.27, 4.29), (-2.49, .27, 3.67),
         (-2.49, -.27, 3.67), (-1.86, .82, 3.27), (-1.86, -.82, 3.27)],              # the left tank
        [(1.37, .81, 3.45), (1.37, -.81, 3.45), (1.89, .27, 3.48), (1.89, -.27, 3.48), (1.89, .27, 4.66),
         (1.89, -.27, 4.66), (1.56, .27, 5.1), (1.56, -.27, 5.1)],                   # the right tank
        [(x, z, y) for x, z in ring(.46) for y in (6, 6.25)],                        # the tunnel
        box((-.41, .41), (1.85, 2.86), (3.07, 3.3)),                                 # the porch
        [(2.35 + .3 * a, -.2, 6.03 + .33 * b) for a, b in ring(1)],                  # the dish for the Earth
        [(.3 * a, 2.5, 6.2 + .3 * b) for a, b in ring(1)],                           # the radar
    ]
    parts += [box((x - .2, x + .2), (z - .2, z + .2), (4.4, 4.95)) for x in (-1.7, 1.7) for z in (-1.7, 1.7)]
    bars = [((-.33, -.97, 5.9), (-.33, -.97, 7.07), .03), ((1.2, 0, 6), (2.35, -.2, 6.03), .05)]
    bars += [((x, 2.99, 2.61), (x, 3.85, 1.14), .04) for x in (-.25, .25)]
    for turn in (lambda x, z: (x, z), lambda x, z: (z, -x), lambda x, z: (-x, -z), lambda x, z: (-z, x)):
        parts.append([(*turn(x, 4.24 + z), y) for x, z in ring(.47) for y in (.08, .26)])
        bars += [((*turn(0, 2.92), 2.86), (*turn(0, 4.25), .2), .19)]
        for s in (-1, 1):
            bars += [((*turn(.6 * s, 2.1), 3.15), (*turn(0, 2.92), 2.9), .2),
                     ((*turn(1.03 * s, 2.92), 1.36), (*turn(0, 3.77), 1.16), .11),
                     ((*turn(.75 * s, 2.1), 1.5), (*turn(1.03 * s, 2.92), 1.36), .07)]
    return parts, bars


PARTS, BARS = _parts()


def hull(points):
    """The rubber band round some points, clockwise as seen on the page."""
    points = sorted(set(points))
    out = []
    for run in (points, points[::-1]):
        start = len(out)
        for p in run:
            while len(out) - start > 1:
                (ax, ay), (bx, by) = out[-2:]
                if (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax) > 0:
                    break
                out.pop()
            out.append(p)
        out.pop()
    return out


def cast(data, t):
    """How far a point throws its shadow for each metre of its height, east and south.

    'slope' is what the ground rises for each metre to the east and to the south. Without
    it the ground is taken as level.
    """
    azimuth, elevation = sun(data, t)
    east, south = -sin(radians(azimuth)), cos(radians(azimuth))
    slope = data.get('slope') or {}
    rise = slope.get('east', 0) * east + slope.get('south', 0) * south
    far = 1 / (tan(radians(elevation)) + rise)
    return east * far, south * far


def path(points):
    return 'M' + 'L'.join(f'{round(x, 2):g} {round(z, 2):g}' for x, z in points) + 'Z'


def shadow(data, t):
    """Eagle's shadow as one path. Its parts all turn the same way, so none cuts a hole in another."""
    put, (east, south) = on_site(thing(data, 'eagle')['heading']), cast(data, t)

    def fall(x, z, y):
        a, b = put(x, z)
        return a + y * east, b + y * south

    out = [hull([fall(*p) for p in part]) for part in PARTS]
    for a, b, wide in BARS:
        # A round bar throws a strip that is as wide as itself.
        (ax, az), (bx, bz) = fall(*a), fall(*b)
        long = hypot(bx - ax, bz - az) or 1
        ox, oz = (az - bz) / long * wide / 2, (bx - ax) / long * wide / 2
        out.append(hull([(ax + ox, az + oz), (ax - ox, az - oz), (bx + ox, bz + oz), (bx - ox, bz - oz)]))
    return ''.join(map(path, out))


# Nylon, three by five feet, on a rod that did not go out all the way: walk/moon/flag.js.
CLOTH = .914


def flag_shape(row):
    """The pole and the outer end of the rod, east and south, and how high both are."""
    high = row.get('up') or (row['size'] if row['size'] > 1.6 else 2.18)
    along = 1.15
    turn = radians(row['heading'] or 0)
    return (row['east'], row['south']), (row['east'] + along * sin(turn), row['south'] - along * cos(turn)), high


def flag_shadow(data, t):
    row = thing(data, 'flag')
    (x, z), (u, v), high = flag_shape(row)
    east, south = cast(data, t)
    cloth = hull([(a + y * east, b + y * south) for a, b in ((x, z), (u, v)) for y in (high, high - CLOTH)])
    long = hypot(east, south)
    ox, oz = -south / long * .02, east / long * .02
    pole = hull([(x + ox, z + oz), (x - ox, z - oz), (x + high * east + ox, z + high * south + oz),
                 (x + high * east - ox, z + high * south - oz)])
    return path(cloth) + path(pole)


# --- the chart ---

def points_of(data):
    ways = [(p['east'], p['south']) for way in data['paths'].values() for p in way]
    return ways + [(c['east'], c['south']) for c in data['cameras']] + [
        (r['east'], r['south']) for r in data['things']]


def sheet(data):
    """The scale of the printed chart and its north-west corner. A round number, so that a ruler works on it."""
    points = points_of(data)
    near = [p for p in points if hypot(*p) < NEAR]
    left, right = min(x for x, _ in points), max(x for x, _ in points)
    top, foot = min(z for _, z in near), max(z for _, z in near)
    for scale in SCALES:
        wide, high = WIDE * scale / 1000, HIGH * scale / 1000
        if wide >= right - left + 6 and high >= foot - top + 7:
            break
    else:
        raise ValueError('The walk does not fit on one sheet')
    return dict(scale=scale, k=1000 / scale * DOT, x=round((left + right - wide) / 2, 1),
                z=round((top + foot - high) / 2, 1), wide=wide, high=high,
                near=[round(v, 1) for v in (min(x for x, _ in near), top, max(x for x, _ in near), foot)],
                far=[round(v, 1) for v in (left, min(z for _, z in points), right, max(z for _, z in points))])


def wedge(camera, size=15):
    """What the lens took in, as a slice with its tip at the camera."""
    half = camera['across'] / 2
    a, b = ((size * sin(radians(camera['heading'] + d)), -size * cos(radians(camera['heading'] + d))) for d in (-half, half))
    return f'M0 0L{a[0]:.1f} {a[1]:.1f}A{size} {size} 0 0 1 {b[0]:.1f} {b[1]:.1f}Z'


def stone(row, seed):
    """No two stones look alike. The width is true, the outline is not."""
    out, n = [], 7
    for i in range(n):
        wild = sin((seed + 1) * 12.9898 + i * 78.233) * 43758.5453
        r = max(.13, row['radius']) * (.78 + .36 * (wild - floor(wild)))
        out.append((row['east'] + r * sin(2 * pi * i / n), row['south'] - r * cos(2 * pi * i / n)))
    return path(out)


def crater(row):
    r = row['radius']
    deep = r * (.16 if r > 8 else .24 if r > 2 else .36)
    ticks = max(9, round(2 * pi * r / max(.42, min(1.1, r * .16))))
    where = f'cx="{row["east"]:g}" cy="{row["south"]:g}"'
    return (f'<circle class="rim" {where} r="{r:g}"/>'
            f'<circle class="hatch" {where} r="{r - deep / 2:.2f}" pathLength="{ticks}" style="stroke-width:{deep:.2f}"/>')


def names_of(data):
    """What gets its name on the chart, the most needed first. 'level' is how close one must be to read it."""
    out = [dict(id=row['id'], text=row['name'], x=row['east'], z=row['south'], r=8 if row.get('main') else 5, size=11.5,
                kind='thing', level=0 if row.get('main') else 2) for row in outside(data)]
    out.sort(key=lambda n: n['level'])
    named = []
    for g in near_ground(data):
        # The halves of one crater share a name, which stands once between them.
        whole = g['name'].partition(', ')[0]
        halves = [h for h in near_ground(data) if h['name'].partition(', ')[0] == whole]
        if whole and g is halves[0]:
            middle = {side: sum(h[side] for h in halves) / len(halves) for side in ('east', 'south')}
            named.append(dict(name=g['name'] if len(halves) == 1 else whole, radius=max(h['radius'] for h in halves), **middle))
    # A small crater does not carry a long name, unless one comes close.
    named.sort(key=lambda g: -g['radius'])
    out += [dict(id='', text=g['name'], x=g['east'], z=g['south'], r=g['radius'], size=13 if g['radius'] > 1.4 else 11.5,
                 kind='land', level=0 if g['radius'] > 4 else 1 if g['radius'] * 8.7 > len(g['name']) else 2) for g in named]
    return sorted(out, key=lambda n: n['level'])


def place(names, busy, k, frame=None):
    """Put each name beside its mark, where it hides the least. The first ones choose first.

    The name of a crater hangs on its rim, not on its middle, so it stays off the rim at every scale.
    """
    out, taken = [], list(busy)
    for name in names:
        size = name['size']
        w, x, y = len(name['text']) * size * .5 + 2, name['x'] * k, name['z'] * k
        r = name['r'] * k if name['kind'] == 'land' else name['r']
        inside = name['kind'] == 'land' and r * 2 > w + 14
        gap = r + 5
        spots = [(0, size * .3 + step * size * 1.2, 'middle', 0, 0) for step in (0, 1, -1)] if inside else []
        spots += [(gap, size * .33, 'start', 1, 0), (-gap, size * .33, 'end', -1, 0), (0, gap + size * .8, 'middle', 0, 1), (0, -gap, 'middle', 0, -1)]
        spots += [(sx * gap * .72, sy * gap * .72 + (size * .75 if sy > 0 else 0), 'start' if sx > 0 else 'end', sx * .72, sy * .72)
                  for sx in (1, -1) for sy in (-1, 1)]
        best = None
        for i, (dx, dy, anchor, *side) in enumerate(spots):
            left = x + dx - {'start': 0, 'middle': w / 2, 'end': w}[anchor]
            box = left - 2, y + dy - size * .85, left + w + 2, y + dy + size * .3
            cost = i * .7
            for a, b, c, d, weight in taken:
                wide, high = min(box[2], c) - max(box[0], a), min(box[3], d) - max(box[1], b)
                if wide > 0 and high > 0:
                    cost += weight * wide * high / 20
            if frame:
                cost += 40 * sum(max(0, v) for v in (frame[0] - box[0], frame[1] - box[1], box[2] - frame[2], box[3] - frame[3]))
            if best is None or cost < best[0]:
                best = cost, dx, dy, anchor, box, side
        if best[0] > 60 and name['level']:
            continue
        _, dx, dy, anchor, box, (sx, sy) = best
        taken.append((*box, 6))
        if name['kind'] == 'land':
            off = sx * name['r']
            name, dx, dy = {**name, 'x': round(name['x'] + off, 2), 'z': round(name['z'] + sy * name['r'], 2), 'off': round(off, 2)}, dx - sx * r, dy - sy * r
        out.append((name, dx, dy, anchor))
    return out


def busy(data, k):
    """What a name should not cover, in pixels from Eagle: the lander, the marks, the photographs, the ways and the rims."""
    out = [(-2.6 * k, -2.6 * k, 2.6 * k, 2.6 * k, 4), (-4.6 * k, -4.6 * k, 4.6 * k, 4.6 * k, .7)]
    for row in outside(data):
        x, y, r = row['east'] * k, row['south'] * k, 6 if row.get('main') else 3
        out.append((x - r, y - r, x + r, y + r, 5))
    for g in near_ground(data):
        if g['radius'] > 1.4 and not solid_rock(g):
            for i in range(n := max(8, round(g['radius'] * k / 4))):
                x, y = ((g[side] + g['radius'] * turn(2 * pi * i / n)) * k for side, turn in (('east', sin), ('south', cos)))
                out.append((x - 5, y - 5, x + 5, y + 5, 1.5))
    for c in data['cameras']:
        x, y = (c['east'] * k + 8 * sin(radians(c['heading'])), c['south'] * k - 8 * cos(radians(c['heading'])))
        out.append((x - 6, y - 6, x + 6, y + 6, .6))
    for way in data['paths'].values():
        for a, b in legs(way):
            n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) * k / 5))
            for i in range(n):
                x, y = ((a[j] + (b[j] - a[j]) * (i + .5) / n) * k for j in (0, 1))
                out.append((x - 2, y - 2, x + 2, y + 2, 1.2))
    return out


def corners(way):
    """All the points of a way, in order."""
    out = []
    for stop in way:
        out += [*map(tuple, stop.get('via', ())), (stop['east'], stop['south'])]
    return out


def legs(way):
    points = corners(way)
    return zip(points, points[1:])


def line(points):
    return 'M' + 'L'.join(f'{x:g} {z:g}' for x, z in points)


def fixes(data, k, taken):
    """Times beside the ways, as on a sea chart. Only where there is room for them."""
    names = []
    for who, way in data['paths'].items():
        for stop in sorted(way, key=lambda s: s['t'] - s['until']):
            x, z = stop['east'], stop['south']
            if stop.get('on') or any(hypot(x - n['x'], z - n['z']) < 3.4 for n in names):
                continue
            names.append(dict(text=clock(stop['t'])[:-3], x=x, z=z, r=3, size=8.5, kind='fix', level=1, who=who))
    return place(names, taken, k)


def eagle(heading):
    """Eagle from above, drawn once and turned to where the ladder points."""
    c, s = cos(radians(heading)), sin(radians(heading))
    legs = ''.join(f'<g transform="rotate({turn})"><path d="M-.6 2.11L0 2.92L.6 2.11M-.75 2.1L-1.03 2.92L0 3.77L1.03 2.92L.75 2.1M0 2.11V4.24"/>'
                   '<circle class="pad" cy="4.24" r=".47"/></g>' for turn in (0, 90, 180, 270))
    rungs = ''.join(f'M-.25 {2.99 + .1075 * i:.3f}H.25' for i in range(9))
    cabin = [(-1.24, .8), (-1.24, 1.2), (-.95, 1.75), (-.45, 2.2), (.45, 2.2), (.95, 1.75), (1.24, 1.2), (1.24, .8)]
    return (f'<g id="eagle" transform="matrix({c:.5f} {s:.5f} {s:.5f} {-c:.5f} 0 0)">' + legs +
            f'<path class="body" d="{path(CORNERS)}"/>'
            f'<path d="M-.25 2.99V3.85M.25 2.99V3.85{rungs}"/>'
            '<path class="body" d="M-.41 1.85H.41V2.86H-.41Z"/>'
            '<path class="top" d="M-1.4 -.82L-2.06 -.82L-2.49 -.27V.27L-2.06 .82H-1.4ZM1.4 -.81L1.89 -.27V.27L1.4 .81ZM-1.04 -1.8H1.04V-.82H-1.04Z"/>'
            f'<path class="top" d="{path(cabin)}"/><path class="top" d="M-1.4 -.82H1.4V.8H-1.4Z"/>'
            '<circle class="top" r=".46"/><path d="M1.2 0L2.35 -.2"/><circle class="top" cx="2.35" cy="-.2" r=".33"/>'
            '<path d="M1.5 1.5L1.9 1.9M1.9 1.5L1.5 1.9M-1.5 1.5L-1.9 1.9M-1.9 1.5L-1.5 1.9M1.5 -1.5L1.9 -1.9M1.9 -1.5L1.5 -1.9'
            'M-1.5 -1.5L-1.9 -1.9M-1.9 -1.5L-1.5 -1.9"/></g>')


def symbol(row):
    """How a thing looks from above. Pixels, so that it can be found at every scale."""
    turn, name = row.get('heading') or 0, row['id']
    if name == 'flag':
        x, y = 13 * sin(radians(turn)), -13 * cos(radians(turn))
        return f'<path class="cloth" d="M0 0L{x:.1f} {y:.1f}"/><circle class="dot" r="2.4"/>'
    if name.startswith('television'):
        return f'<g transform="rotate({turn:g})"><path class="solid" d="M-3 -4.5H3V4.5H-3ZM0 -4.5V-8"/></g>'
    if name == 'solar-wind':
        x, y = 6 * cos(radians(turn)), 6 * sin(radians(turn))
        return f'<path class="cloth" d="M{-x:.1f} {-y:.1f}L{x:.1f} {y:.1f}"/><circle class="dot" r="1.8"/>'
    if name == 'seismometer':
        return '<circle class="open" r="5"/><circle class="dot" r="2"/>'
    if name == 'reflector':
        return f'<g transform="rotate({turn:g})"><path class="open" d="M-4.5 -4.5H4.5V4.5H-4.5ZM-4.5 0H4.5M0 -4.5V4.5"/></g>'
    if name == 'table':
        return f'<g transform="rotate({turn:g})"><path class="open" d="M-5 -3H5V3H-5Z"/></g>'
    return '<circle class="open" r="2.3"/>'


def frame(view):
    """The edge of a printed chart: a bar of five metres in ink, then one in paper."""
    k, w, h = view['k'], view['wide'] * view['k'], view['high'] * view['k']
    bars, words = [], []
    for along, start, size in (('H', view['x'], view['wide']), ('V', view['z'], view['high'])):
        for i in range(floor(start / 5), ceil((start + size) / 5)):
            a, b = (max(0, min(size, v * 5 - start)) * k for v in (i, i + 1))
            if i % 2 == 0 and b > a:
                bars += [f'M{a:.1f} 2.5H{b:.1f}M{a:.1f} {h - 2.5:.1f}H{b:.1f}' if along == 'H' else
                         f'M2.5 {a:.1f}V{b:.1f}M{w - 2.5:.1f} {a:.1f}V{b:.1f}']
        for v in range(ceil(start / 10) * 10, floor(start + size) + 1, 10):
            at = (v - start) * k
            side = ('W' if v < 0 else 'E') if along == 'H' else ('N' if v < 0 else 'S')
            text = f'{abs(v)} {side}' if v else '0'
            if along == 'H' and 40 < at < w - 60:
                words.append(f'<text x="{at:.1f}" y="17" text-anchor="middle">{text}</text>')
            if along == 'V' and 40 < at < h - 50:
                words.append(f'<text x="10" y="{at + 3:.1f}">{text}</text>')
    return f'<path class="bars" d="{"".join(bars)}"/><rect class="edge" x=".5" y=".5" width="{w - 1:.1f}" height="{h - 1:.1f}"/><rect class="edge" x="5" y="5" width="{w - 10:.1f}" height="{h - 10:.1f}"/>' + ''.join(words)


def beyond(data, view):
    """A word at the edge for what is named and lies off the chart."""
    k, out = view['k'], []
    for g in data['ground']:
        if g['name'] and hypot(g['east'], g['south']) >= BEYOND and g['east'] > 0:
            y, light = ((view['x'] + view['wide']) * g['south'] / g['east'] - view['z']) * k, -view['z'] * k
            if abs(y - light) < 46:
                y = light + 46  # The sign for the Sun stands there.
            out.append(f'<g class="beyond" transform="translate({view["wide"] * k - 14:.1f} {y:.1f})"><path d="M-9 -4L0 0L-9 4Z"/>'
                       f'<text x="-14" y="4" text-anchor="end">{html(g["name"])}, {number(round(hypot(g["east"], g["south"]), -1), 0)} m</text></g>')
    return ''.join(out)


def courts():
    """Two places of a size that people know, with Eagle on the middle spot."""
    tennis = ('M-11.885 -5.485H11.885V5.485H-11.885ZM-11.885 -4.115H11.885M-11.885 4.115H11.885'
              'M-6.4 -4.115V4.115M6.4 -4.115V4.115M-6.4 0H6.4M0 -5.485V5.485')
    end = 'M{s}52.5 -20.16H{s}36V20.16H{s}52.5M{s}52.5 -9.16H{s}47V9.16H{s}52.5M{s}36 -7.3A9.15 9.15 0 0 {f} {s}36 7.3'
    football = ('M-52.5 -34H52.5V34H-52.5ZM0 -34V34M9.15 0A9.15 9.15 0 1 1 -9.15 0A9.15 9.15 0 1 1 9.15 0'
                + end.format(s='-', f=1) + end.format(s='', f=0))
    return (f'<g class="court" id="court-tennis" hidden><path d="{tennis}"/></g>'
            f'<g class="court" id="court-football" hidden><path d="{football}"/></g>')


def chart(data, view, minute):
    k = view['k']
    w, h = view['wide'] * k, view['high'] * k
    lander = thing(data, 'eagle')
    grid = ''.join(f'M{x} -150V150' for x in range(-150, 201, 10)) + ''.join(f'M-150 {z}H200' for z in range(-150, 151, 10))
    land = near_ground(data)
    rocks, holes = ([g for g in land if solid_rock(g) == hard] for hard in (True, False))
    # Small things carry no name on a sheet of paper. They wait for the page that can say what they are.
    minor = {row['id'] for row in outside(data) if not row.get('main') and not row.get('via')}
    marked = lambda row, more='': f'class="{attr(" ".join(filter(None, [more, row["kind"], "minor" if row["id"] in minor else ""])))}" data-thing="{attr(row["id"])}"'
    out = [f'<path class="grid" d="{grid}"/>',
           '<g class="craters">' + ''.join(map(crater, sorted(holes, key=lambda g: -g['radius']))) + '</g>',
           '<path class="rocks" d="' + ''.join(stone(g, i) for i, g in enumerate(rocks)) + '"/>' if rocks else '',
           courts(),
           f'<g class="shade"><path id="shadow" d="{shadow(data, minute)}"/><path id="flag-shadow" d="{flag_shadow(data, minute)}"/></g>']
    for row in data['things']:
        if row.get('across'):
            half, far = row['across'] / 2, 60
            a, b = ((row['east'] + far * sin(radians(row['heading'] + d)),
                     row['south'] - far * cos(radians(row['heading'] + d))) for d in (-half, half))
            out.append(f'<path {marked(row, "field")} d="{path([(row["east"], row["south"]), a, b])}"/>')
        if row.get('via'):
            out.append(f'<path {marked(row, "cable")} d="{line(row["via"])}"/>')
    out.append('<g class="ways">' + ''.join(
        f'<path class="way {who}" d="{line(corners(way))}"/>' for who, way in data['paths'].items()) + '</g>')
    out.append('<g id="gone"></g>')
    out.append('<g id="cone"></g>')
    out.append(eagle(lander['heading']))
    out.append('<g id="things">' + ''.join(
        f'<g {marked(row)} transform="translate({row["east"]:g} {row["south"]:g})"><g class="px">{symbol(row)}</g></g>'
        for row in outside(data)) + '</g>')
    out.append('<g id="photographs">' + ''.join(
        f'<g class="{c["by"]}" transform="translate({c["east"]:g} {c["south"]:g})"><path class="px" d="{wedge(c)}"/></g>'
        for c in data['cameras']) + '</g>')
    names = names_of(data)
    levels = []
    for level, scale, most in (('far', 6.4, 0), ('mid', k, 1), ('near', 24, 2)):
        room = (view['x'] * k + 44, view['z'] * k + 24, (view['x'] + view['wide']) * k - 10, (view['z'] + view['high']) * k - 10)
        # From far away the word would hide the lander, so there it stands beside it.
        beside_it = 4.6 * scale + 7 if level == 'far' else 0
        marks = busy(data, scale) + ([(beside_it - 4, -10, beside_it + 60, 8, 9)] if beside_it else [])
        set_ = place([n for n in names if n['level'] <= most], marks, scale, room if level == 'mid' else None)
        eagles = f'<g class="lander" transform="translate(0 0)"><text class="px" x="{beside_it:.0f}" y="4" text-anchor="{"start" if beside_it else "middle"}">EAGLE</text></g>'
        levels.append(f'<g class="names {level}">{eagles}' + ''.join(
            f'<g transform="translate({n["x"]:g} {n["z"]:g})"' + (' class="minor"' if n['id'] in minor else '')
            + (f' data-thing="{attr(n["id"])}"' if n['id'] else '') + (f' data-off="{n["off"]:g}"' if n.get('off') else '') + f'><text class="px {n["kind"]}" x="{dx:.0f}" y="{dy:.0f}" text-anchor="{anchor}">{html(n["text"])}</text></g>'
            for n, dx, dy, anchor in set_) + '</g>')
        if level == 'mid':
            taken = marks + [(n['x'] * k + dx - len(n['text']) * 6.2 * {'start': 0, 'middle': .5, 'end': 1}[anchor], n['z'] * k + dy - 11,
                              n['x'] * k + dx + len(n['text']) * 6.2 * {'start': 1, 'middle': .5, 'end': 0}[anchor], n['z'] * k + dy + 4, 8)
                             for n, dx, dy, anchor in set_]
            times = fixes(data, k, taken)
    out += levels
    out.append('<g class="fixes">' + ''.join(
        f'<g class="{n["who"]}" transform="translate({n["x"]:g} {n["z"]:g})"><circle class="px" r="1.7"/>'
        f'<text class="px" x="{dx:.0f}" y="{dy:.0f}" text-anchor="{anchor}">{n["text"]}</text></g>'
        for n, dx, dy, anchor in times) + '</g>')
    azimuth, elevation = sun(data, minute)
    # On the photographs north and the Sun stand on a piece of paper, as plan.js draws it on the screen.
    back = ''.join(f'<rect class="back if-real" x="{w - x:.1f}" y="{y:.1f}" width="{wide}" height="{high}"/>'
                   for x, y, wide, high in ((40, 15, 30, 75), (78, -view['z'] * k - 31, 70, 62)))
    return f'''<svg id="map" role="img" aria-labelledby="map-name" aria-describedby="armstrong aldrin where" viewBox="0 0 {w:.1f} {h:.1f}" style="--k:{k:.3f}">
<g id="ground" transform="translate({-view["x"] * k:.1f} {-view["z"] * k:.1f}) scale({k:.4f})">
{chr(10).join(out)}
<g id="you"></g><g id="men"></g>
</g>
<g class="fixed">{back}{frame(view)}
<g class="light" transform="translate({w:.1f} {-view["z"] * k:.1f})"><circle cx="-24" r="5"/><path d="M-24 -11V-8M-24 11V8M-35 0H-32M-31.8 -7.8L-29.7 -5.7M-31.8 7.8L-29.7 5.7M-40 0H-62M-57 -3L-62 0L-57 3"/><text x="-13" y="-17" text-anchor="end">Sun</text><text x="-13" y="24" text-anchor="end">{elevation:.1f}° high</text></g>
<g class="north" transform="translate({w - 26:.1f} 24)"><path d="M0 44V0M-4 9L0 0L4 9"/><text y="58" text-anchor="middle">N</text></g>
{beyond(data, view)}
<g class="bar" transform="translate(20 {h - 20:.1f})"><path class="half" d="M0 0H{5 * k:.1f}"/><path d="M0 -4V4M{5 * k:.1f} -4V4M{10 * k:.1f} -4V4M0 -2.5H{10 * k:.1f}V2.5H0Z"/><text x="{10 * k + 8:.1f}" y="4">10 metres</text></g></g>
<g id="rim"></g>
</svg>'''


# --- the ground as the photographs show it ---

def squares(png):
    """The rows of a picture that was saved without loss, three bytes to a square. Pages builds with no more than Python itself."""
    at, parts = 8, {}
    while at < len(png):
        size, name = struct.unpack('>I4s', png[at:at + 8])
        parts[name] = parts.get(name, b'') + png[at + 8:at + 8 + size]
        at += size + 12
    wide, high, *form = struct.unpack('>IIBBBBB', parts[b'IHDR'])
    if form != [8, 2, 0, 0, 0]:
        raise ValueError('Save the table of the ground as a plain PNG with eight bits for each of three colours')
    raw, step, rows, up = zlib.decompress(parts[b'IDAT']), wide * 3 + 1, [], bytes(wide * 3 + 3)
    for start in range(0, high * step, step):
        # Each row begins with the rule by which it was packed. Three empty bytes stand to the left of it.
        way, row = raw[start], bytearray(3) + raw[start + 1:start + step]
        for i in range(3, len(row)) if way else ():
            a, b, c = row[i - 3], up[i], up[i - 3]
            near = a + b - c
            guess = a if way == 1 else b if way == 2 else (a + b) // 2 if way == 3 else min((a, b, c), key=lambda v: abs(near - v))
            row[i] = (row[i] + guess) % 256
        up = row
        rows.append(bytes(row[3:]))
    return rows


@lru_cache
def flat():
    """What above.json says about the pictures that lie beside it, and the table of the photograph that shows each square best."""
    told = json.loads((SITE / 'above.json').read_bytes())
    return told, squares((SITE / told['which']['file']).read_bytes())


def laid(data):
    """The photographs that show some square of the ground better than all others, in the order of time."""
    told, rows = flat()
    best = {told['which']['photographs'][n - 1] for row in rows for n in set(row[::3]) if n}
    return sorted((c for c in data['cameras'] if c['id'] in best), key=lambda c: c['t'])


def hours(data):
    shots = laid(data)
    return tuple(clock(shots[i]['t'])[:-3] for i in (0, -1))


def table():
    """The same table for plan.js, as letters. From ten centimetres on, whole centimetres are enough. 250 is 'or more'.
    The museum lays the two pictures under a visitor's feet (walk/moon/underfoot.js). It reads here where they lie and checks their digests."""
    told, rows = flat()
    fine = lambda v: v if v < 100 else min(250, round(v, -1))
    parts = {part: told[part] | {'sha': sha256((SITE / told[part]['file']).read_bytes()).hexdigest()} for part in ('whole', 'near')}
    return dict(**parts, box=told['which']['box'], perMetre=told['which']['perMetre'], photographs=told['which']['photographs'],
                who=[row[::3].hex() for row in rows], fine=[bytes(map(fine, row[1::3])).hex() for row in rows])


# --- the ruler of time ---

def ruler(data):
    start, end = data['from'], data['to']
    at = lambda t: round(t - start)
    tick = lambda rows, a, b: ''.join(f'M{at(r["t"])} {a}V{b}' for r in rows if start <= r['t'] <= end)
    minutes = range(ceil(start / 60) * 60, floor(end) + 1, 60)
    kept = [(max(start, r['from']), min(end, r['until'])) for r in data['radio'] if r['until'] > start and r['from'] < end]
    lines = [f'<path class="minutes" d="{"".join(f"M{at(t)} 64V{71 if t % 600 else 78}" for t in minutes)}"/>',
             f'<path class="base" d="M0 64H{end - start}"/>',
             f'<path class="kept" d="{"".join(f"M{at(a)} 57H{at(b)}" for a, b in kept)}"/>']
    lines += [f'<path class="shots {who}" d="{tick([c for c in data["cameras"] if c["by"] == who], 32, 50)}"/>' for who in MEN]
    lines.append(f'<path class="moments" d="{tick(data["events"], 8, 26)}"/>')
    tens = [t for t in minutes if not t % 600]
    labels = ''.join(f'<span style="left:{(t - start) / (end - start) * 100:.3f}%"{"" if t % 1800 == 0 else " class=odd"}>{clock(t)[:-3]}</span>'
                     for t in tens)
    return (f'<svg viewBox="0 0 {end - start} 80" preserveAspectRatio="none" aria-hidden="true">{"".join(lines)}</svg>'
            f'<div class="hours" aria-hidden="true">{labels}</div>'
            '<ul class="rows" aria-hidden="true"><li>Moments</li><li>Photographs</li><li>Tapes</li></ul>')


# --- the walk as a list ---

def said(text):
    """The stretches of tape in walk/moon/voices.js. The file is one table, a row to a stretch."""
    rows = [json.loads(row) for row in re.findall(r'^\s*(\[".*\]),?\s*$', text, re.M)]
    if not rows or any(len(row) != 7 for row in rows):
        raise ValueError('Review the table in walk/moon/voices.js')
    keys = 'title', 'desk', 'segment', 'shift', 'seconds', 'cuts', 'words'
    return [dict(zip(keys, row), t=row[2] + row[5][0] / 16000 + row[3]) for row in rows]


def utc(data, t):
    return datetime.fromisoformat(data['clock']['start'].replace('Z', '+00:00')) + timedelta(seconds=t)


def houston(data, t):
    """The wall clock in Houston. Summer time in Texas is five hours behind Greenwich."""
    then = utc(data, t).astimezone(timezone(timedelta(hours=-5)))
    return f'{then.hour % 12 or 12}:{then.minute:02} {"am" if then.hour < 12 else "pm"} on {then.day} {then:%B}'


def scan(name):
    return f'../museum/media/record-{attr(name)}.jpg'


def told(data, words, doors, minute):
    """Every moment, every sentence and every photograph in the order of time, ten minutes to a chapter."""
    # The way in before all the others: Eagle's window, where the museum's tape of the landing begins.
    rows = [(LANDING, 0, f'''<li class="moment" id="landing"><span class="time">{clock(LANDING)}</span>
<div><h4>The last minutes of the landing</h4><p>Stand at Eagle’s left window, where Armstrong stood, and hear the crew on their own tape. If you like, take the stick and land Eagle yourself.</p><small>The voices are the recording. The view between the numbers that Aldrin reads out is rebuilt.</small></div>
<a class="in" href="../museum/#ride=eagle" aria-label="Walk in at {clock(LANDING)}, to Eagle’s window">Walk in</a></li>''')]
    script = next((s['url'] for s in data['sources'] if s['id'] == 'transcript'), '')
    for e in data['events']:
        page = ' ' + link('Open the page', f'{script}#page={e["pages"][0]}') + '.' if e.get('pages') and script else ''
        rows.append((e['t'], 0, f'''<li class="moment" id="t-{e['t']:g}"><a class="time" href="#t-{e['t']:g}">{clock(e['t'])}</a>
<div><h4>{html(e['name'])}</h4><p>{named(e['what'])}</p><small>Good to {number(e['sure'])} s. {html(e['source'])}{page}</small></div>
<a class="in" href="{attr(beside(data, e['t'], meeting(data, e['t'], e['who'])))}" aria-label="Walk in at {clock(e['t'])}">Walk in</a></li>'''))
    before = None
    for s in words:
        # Two desks can share a sentence: the second tape goes on where the first one ends. It stands here once.
        once = [w[2:] for w in before['words'][-1:]] if before and abs(before['t'] + before['seconds'] - s['t']) < .1 else []
        before, new = s, [w for w in s['words'] if w[2:] not in once]
        lines = ''.join(f'<p data-s="{at:g}"{" hidden" if [page, text] in once else ""}><b>{SPEAKS[who]}</b> “{html(text)}” '
                        f'<small>{f"page {page}" if page else "written down by a machine"}</small></p>' for at, who, page, text in s['words'])
        # Some tapes run for seconds before anybody speaks. A row has the time of its first words, and leads to the piece of tape with them.
        first, who = new[0][:2] if new else (0, None)
        cuts = [(n - s['cuts'][0]) / 16000 for n in s['cuts']]
        at = max(c for c in cuts if c <= first + .1)
        rows.append((s['t'] + first, 1, f'''<li class="said" id="s-{s['t']:.1f}" data-long="{s['seconds']:g}" data-cuts="{' '.join(f"{c:.4g}" for c in cuts)}"><a class="time" href="#s-{s['t']:.1f}"{f' data-at="{at:.1f}"' if at else ''}>{clock(s['t'] + first)}</a>
<div><h4>{html(s['title'])}</h4>{lines}<small>Tape of the desk {html(s['desk'])}. Good to 2.5 s.</small></div>
<a class="in" href="{attr(beside(data, s['t'] + at, meeting(data, s['t'] + at, {'A': 'armstrong', 'B': 'aldrin'}.get(who))))}" aria-label="Walk in at {clock(s['t'] + first)}">Walk in</a></li>'''))
    # Photographs that follow each other within two minutes, by the same man, share a row.
    runs = []
    for c in data['cameras']:
        if runs and runs[-1][-1]['by'] == c['by'] and c['t'] - runs[-1][-1]['t'] < 120 and not any(
                runs[-1][-1]['t'] < e['t'] <= c['t'] for e in data['events']):
            runs[-1].append(c)
        else:
            runs.append([c])
    for run in runs:
        # The chart shows a photograph to whoever chooses it. Without the script this link does.
        items = ''.join(f'<li id="{attr(c["id"])}"><a href="{attr(doors[c["id"]])}"><span>{attr(digits(c))}</span> {html(c["title"])}</a>'
                        f' <a class="bare" href="{scan(c["id"])}" aria-label="See photograph {attr(digits(c))}">See it</a></li>' for c in run)
        a, b = run[0], run[-1]
        many = f'{len(run)} photographs' if len(run) > 1 else 'A photograph'
        rows.append((a['t'], 2, f'''<li class="shot"><a class="time" href="#{attr(a['id'])}">{clock(a['t'])}</a>
<div><p><b class="{a['by']}">{MEN[a['by']]}.</b> {many}{f", until {clock(b['t'])}" if len(run) > 1 and b['t'] - a['t'] > 20 else ""}.</p><ol>{items}</ol></div></li>'''))
    rows.sort(key=lambda row: row[:2])
    chapters = {}
    for t, _, row in rows:
        chapters.setdefault(floor(t / 600) if t >= data['from'] else 0, []).append(row)
    out = []
    for part, items in chapters.items():
        start, end = max(data['from'], part * 600), min(data['to'], part * 600 + 600)
        title = f'{clock(start)[:-3]} to {clock(end)[:-3]}' if part else 'Before the walk'
        names = ' · '.join(html(e['name']) for e in data['events'] if start <= e['t'] and floor(e['t'] / 600) == part) or 'The last minutes of the landing · Photographs through a window of Eagle' * (not part)
        out.append(f'<details class="ten"{" open" * (part == minute // 600)}><summary><h3>{title}</h3> <span>{names}</span></summary><ol>{"".join(items)}</ol></details>')
    return ''.join(out)


# --- what stands here, how we know it, and who found it out ---

KINDS = {'measured': 'measured in several photographs', 'photographed': 'read off a picture', 'reconstructed': 'worked out from other things'}


def link(text, url):
    return f'<a rel="noreferrer" href="{attr(url)}">{html(text)}</a>' if str(url or '').startswith('https://') else html(text)


def origin(camera, way):
    """Who took a photograph and how well its place is known. Letters lead to a view that the museum draws."""
    how = 'Through a window of Eagle, before the walk. ' if camera.get('on') == 'window' else ''
    return f'{clock(camera["t"])}. {how}Taken by {MEN[camera["by"]]}, the record says. The place is good to {metres(camera["sure"])}.' + (
        ' Inside hangs the museum’s own picture of this view, with nobody in it.' if '#photo=' in way else '')


# Two things came with Eagle and were opened or uncovered later: the word before their time.
SINCE = {'eagle-bay': 'Open', 'eagle-plaque': 'In sight'}


def stands(data):
    rows, eagle = [], thing(data, 'eagle')
    for row in data['things']:
        x, z = row['east'], row['south']
        when = [f'from {clock(row["from"])}' if row.get('from') else '', f'until {clock(row["until"])}' if row.get('until') else '']
        # Whoever walks in finds it there: a minute after it came, or half-way through its time if that was short.
        start = max(row.get('from') or data['from'], data['from'])
        t = min(start + 60, (start + (row.get('until') or data['to'])) / 2)
        spot = on_site(eagle['heading'])(0, 5.4) if row is eagle else (x, z)
        rows.append(f'''<tr><th scope="row" id="thing-{attr(row['id'])}">{html(row['name'])}</th>
<td>{html(row['line'])}{f' <small>{SINCE.get(row["id"], "There")} {" ".join(filter(None, when))}.</small>' if any(when) else ''}</td>
<td>{'the middle of the plan' if hypot(x, z) < .5 else away(x, z)}</td><td>{metres(row['sure'])}</td>
<td>{link(row['source'], row['url'])}<small>{upper(KINDS.get(row['kind'], row['kind']))}.</small></td>
<td><a class="in" href="{attr(beside(data, t, spot))}" aria-label="Walk in beside: {attr(row['name'])}">Walk in</a></td></tr>''')
    return ''.join(rows)


def many(n, one=''):
    words = 'none one two three four five six seven eight nine ten eleven twelve'.split()
    return f'{words[n] if n < len(words) else n} {one + "s" if one and n != 1 else one}'.strip()


def listed(parts):
    return ', '.join(parts[:-1]) + ' and ' + parts[-1] if len(parts) > 1 else parts[0]


def seconds_long(v):
    return f'{number(v, 0)} seconds' if v < 100 else f'{number(v / 60)} minutes'


def dated(shots):
    """When the photographs on the ground were taken. Some of them may look out of the window, before the walk."""
    early, walk = ([c for c in shots if (c.get('on') == 'window') == inside] for inside in (True, False))
    first, last = (clock(walk[i]['t'])[:-3] for i in (0, -1))
    took = (walk[-1]['t'] - walk[0]['t']) / 3600
    whole = max(1, round(took))
    long = f'{"almost" if took < whole else "more than"} {many(whole, "hour")}'
    if not early:
        return f'The photographs were taken over {long}, from {first} to {last}.'
    return (f'Most of the photographs were taken during {long} of the walk, from {first} to {last}. '
            f'{upper(many(len(early)))} came before it, at {clock(early[0]["t"])[:-3]}, through Eagle’s window.')


def upper(text):
    return text[:1].upper() + text[1:]


def half(values, unit=metres):
    values = sorted(values)
    return unit(median(values)), unit(values[-1])


def proof(data, words):
    """For each kind of number: how it was found and how sure it is. All sums are done here."""
    stops = [s for way in data['paths'].values() for s in way]
    events, cameras, things = data['events'], data['cameras'], data['things']
    walk = [(max(data['from'], r['from']), min(data['to'], r['until'])) for r in data['radio']]
    kept = sum(max(0, b - a) for a, b in walk)
    lines = [w for s in words for w in s['words']]
    machine = sum(not w[2] for w in lines)
    walked = {who: sum(hypot(b[0] - a[0], b[1] - a[1]) for a, b in legs(way)) for who, way in data['paths'].items()}
    by = {who: sum(c['by'] == who for c in cameras) for who in MEN}
    ground = near_ground(data)
    rocks = [g for g in ground if solid_rock(g)]
    low, high = sun(data, data['from'])[1], sun(data, data['to'])[1]
    slope = (data.get('slope') or {}).get('east', 0)
    rise = (f"on ground that rises {number(abs(slope) * 100)} centimetres with every metre to the {'west' if slope < 0 else 'east'}, as it does there"
            if slope else 'as if the ground were level')
    typed = f"{upper(many(machine, 'line'))} {'is' if machine == 1 else 'are'} not in it. A machine wrote {'it' if machine == 1 else 'them'} down, and it can be wrong." if machine else ''
    gaps = 'Where it has three stars, words are missing. ' if any('***' in w[3] for w in lines) else ''
    kinds = [(len(rows), KINDS[k]) for k in KINDS if (rows := [r for r in things if r['kind'] == k])]
    record = lambda key, words: f'<a href="#source-{key}">{words}</a>' if any(s['id'] == key for s in data['sources']) else words
    rows = [
        ('The seconds', half([e['sure'] for e in events], seconds_long),
         f'''Nobody wrote a timetable. NASA typed {record('transcript', 'the radio')} in 1969 and noted when each man began to speak.
         {record('tapes', 'The tapes of Mission Control')} have a clock of their own. Together they date {len(events)} moments.
         {upper(many(sum(e['sure'] <= 5 for e in events), 'moment'))} are good to five seconds or better.'''),
        ('Where the two men were', half([s['sure'] for s in stops]),
         f'''Put together from their words, {record('television', 'the television picture')}, {record('film', 'the film from Eagle’s window')} and their own
         photographs: {len(stops)} places. The circle round each man is as wide as the doubt. Between two places the plan draws the shortest way, with the
         corners that are known. Nobody knows every step. Added up, Armstrong went at least {number(walked['armstrong'], 0)} metres and Aldrin at least {number(walked['aldrin'], 0)}.'''),
        ('Where a photograph was taken', half([c['sure'] for c in cameras]),
         f'''Worked out from {record('photographs', 'the photographs')} themselves. A stone that can be seen in several of them ties their cameras together,
         and Eagle, whose size is known, gives the scale. This was done for {len(cameras)} photographs. Who held the camera, and the second, are from
         {record('photograph-times', 'a table that other people made')}. It has Armstrong {by['armstrong']} times and Aldrin {by['aldrin']} times.'''),
        ('Where things stand', half([r['sure'] for r in things]),
         f'''Found in the photographs, and compared with {record('map-1969', 'the first map of 1969')}. Of the {len(things)} things in the table above
         {listed([f"{many(n)} {'was' if n == 1 else 'were'} {words}" for n, words in kinds])}.'''),
        ('The ground from above', None,
         '''The switch “Real ground” lays the crew’s photographs flat on the chart. Points that several photographs share say where each camera stood. From
         there each photograph was laid on the measured ground, as if you looked straight down. Where Eagle, a man or an instrument stood in the way, another
         photograph shows the ground behind. Where none shows it well, the paper stays clear. Nothing is painted in. Only brightness, contrast and colour were
         made to match, and the thin crosses that the camera printed into every picture were closed with the grey beside them.'''),
        ('What the real ground shows', None,
         f'''{dated(laid(data))} So the footprints of all that time lie on the ground at once, and not every shadow is of the same hour. The long black figure
         just south of the tip of Eagle’s shadow is Buzz Aldrin’s own shadow, with the camera in his hands. Around Eagle there are three holes. At each of them
         a man stood and turned round with the camera, and no photograph shows the ground at his feet well. Choose a spot, and the page names the photograph
         that shows it best, and how much ground one point of it covers.'''),
        ('What to doubt in the real ground', None,
         '''What stands up is stretched: a stone lies on its back, away from the camera, and it can lie half a metre beside its sign on the chart. Far from the
         camera, the shade in a small crater becomes a long black stroke. The same soil can look smooth or rough: smooth with the Sun behind the camera, rough
         with the Sun in front of it. Little West Crater was photographed from one spot on its rim. Near by its ground is right to a few centimetres. Its far wall may be a metre or two off, and nobody can see its dark floor.'''),
        ('Craters and stones', half([g['sure'] for g in ground]),
         f'''Read in the same photographs. The chart has {len(ground) - len(rocks)} craters and {len(rocks)} stones. The real ground has many more.
         The farther from Eagle, the greater the doubt. The width of a stone is true, its outline is only drawn.'''),
        ('The Sun and the shadows', None,
         f'''Calculated. The Sun rose slowly in the east, from {low:.1f} degrees when the hatch opened to {high:.1f} degrees when it was closed. Eagle’s shadow is
         thrown by its true shape, {rise}. Its tip is good to about a metre.'''),
        ('The voices', None,
         f'''The recordings of 1969, good to 2.5 seconds. Of {round((data['to'] - data['from']) / 60)} minutes this museum has {round(kept / 60)}. What is missing
         here may be on {record('photograph-times', 'Apollo in Real Time')}, which other people made. The words are NASA’s own transcript, with the number of the
         printed page. {gaps}{typed}'''),
        ('What nobody knows', None,
         '''What the two saw and did where no picture, no word and no camera caught it. Behind the doors of this page lies a reconstruction.
         It says so there as well.'''),
    ]
    # The chart leads to these three, and without the script there is no such picture to explain.
    mark = {'The ground from above': ' class="flat" id="flat"', 'What the real ground shows': ' class="flat"', 'What to doubt in the real ground': ' class="flat"'}
    return ''.join(f'<div{mark.get(name, "")}><dt>{name}{f" <span>half of them within {near}, the least sure within {far}</span>" if sure and (near := sure[0]) and (far := sure[1]) else ""}</dt>'
                   f'<dd>{" ".join(text.split())}</dd></div>' for name, sure, text in rows)


def credits(data):
    return ''.join(f'<li id="source-{attr(s["id"])}"><b>{link(s["title"], s["url"])}</b> <span>{html(s["by"])}</span> {html(s["what"])}</li>'
                   for s in data['sources'])


def fields(data):
    """The words of the data file about itself."""
    if not data.get('fields'):
        return ''
    return ('    <details><summary>What the names in the file mean</summary><dl>'
            + ''.join(f'<dt>{html(name)}</dt><dd>{html(text)}</dd>' for name, text in data['fields'].items()) + '</dl></details>\n')


def options(data):
    groups = []
    for who, name in MEN.items():
        groups.append(f'<optgroup label="Taken by {name}">' + ''.join(
            f'<option value="{attr(c["id"])}">{attr(digits(c))} · {clock(c["t"])} · {html(c["title"])}</option>'
            for c in data['cameras'] if c['by'] == who) + '</optgroup>')
    groups.append('<optgroup label="Things and craters">' + ''.join(
        f'<option value="thing-{attr(r["id"])}">{html(r["name"])}</option>' for r in data['things'] if not r.get('via')) + ''.join(
        f'<option value="land-{attr(g["id"])}">{html(g["name"])}</option>' for g in near_ground(data) if g['name']) + '</optgroup>')
    return ''.join(groups)


ARROW = '<span aria-hidden="true">→</span>'
ICONS = {
    'back': '<path d="M4 3V13M13 3L6 8L13 13Z"/>',
    'next': '<path d="M12 3V13M3 3L10 8L3 13Z"/>',
    'play': '<path class="go" d="M4 2.5L13 8L4 13.5Z"/><path class="halt" d="M5 3V13M11 3V13"/>',
    'hear': '<path class="go" d="M2 6H4.5L8 3V13L4.5 10H2ZM10.5 5.6Q12.4 8 10.5 10.4M12.6 3.6Q15.8 8 12.6 12.4"/><path class="halt" d="M4 4H12V12H4Z"/>',
}


def icon(name):
    return f'<svg viewBox="0 0 16 16" aria-hidden="true">{ICONS[name]}</svg>'


def legend(data, minute):
    man = lambda who: (f'<svg viewBox="-12 -11 42 22" aria-hidden="true"><path class="way {who}" d="M2 0H29"/>'
                       f'<circle class="doubt {who}" r="10"/><circle class="man {who}" r="4.5"/></svg>')
    slice_ = wedge(dict(across=47, heading=60), 16)
    rows = [
        (man('armstrong'), 'Neil Armstrong and his way'),
        (man('aldrin'), 'Buzz Aldrin and his way'),
        ('<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle class="doubt" r="10"/></svg>', 'the wider the circle, the less sure the place'),
        (f'<svg viewBox="-2 -13 20 17" aria-hidden="true"><path class="wedge armstrong" d="{slice_}"/></svg>', 'a photograph and what it looked at'),
        ('<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M-2 -5H2L5 -2V2L2 5H-2L-5 2V-2ZM0 -5V-7M5 0H7M0 5V7M-5 0H-7"/>'
         + ''.join(f'<circle cx="{x}" cy="{y}" r="1.3"/>' for x, y in ((0, -8.3), (8.3, 0), (0, 8.3), (-8.3, 0))) + '</svg>', 'Eagle, the lander'),
        ('<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle class="rim" r="9"/><circle class="hatch" r="7.4" pathLength="14" style="stroke-width:3"/></svg>', 'a crater'),
        ('<svg viewBox="0 0 28 16" aria-hidden="true"><path class="dark" d="M2 3H20L26 8L20 13H2Z"/></svg>', f'<span class="if-drawn">shadow at <span id="shade">{clock(minute)[:-3]}</span></span>'
         f'<span class="if-real">real ground and shadows, photographed from {" to ".join(hours(data))}</span>'),
    ]
    return ''.join(f'<li>{sign}{text}</li>' for sign, text in rows)


def where(data, minute):
    """The chart in words, for everybody who does not see it."""
    rows = [f'{row["name"]}: {away(row["east"], row["south"])}'
            + (f', from {clock(row["from"])}' if (row.get('from') or 0) > data['from'] else '')
            + (f' until {clock(row["until"])}' if row.get('until') else '') for row in outside(data) if row.get('main')]
    rows += [f'{g["name"]}: {away(g["east"], g["south"])}' for g in sorted(data['ground'], key=lambda g: -g['radius'])
             if g['name'] and g['radius'] > 4]
    return 'Eagle, the lander, stands in the middle. ' + '. '.join(rows) + '.'


def made(source):
    """The walks that the museum made itself: the list WALKS in walk/moon/walks.js."""
    source = source.partition('export const WALKS=[')[2].partition('\n]')[0]
    return [(title, re.findall(r"\{at:'([\w-]+)',words:'([^']+)'\}", stops))
            for title, stops in re.findall(r"\{title:'([^']+)',stops:\[(.*?)\n  \]\}", source, re.S)]


def whose(at, doors):
    """The photograph of a place, if it is one. A few cannot be stepped into, and letters lead to them."""
    return next((name for name, way in doors.items() if at in (name, way.partition('#photo=')[2].partition('&')[0])), None)


def shown(walks, doors):
    """What walks.webp has pictures of, in their order: see prints.py."""
    return list(dict.fromkeys(whose(at, doors) or at for _, stops in walks for at, _ in stops))


def tour(title, stops, by=''):
    """A walk as the letters of a link. The same as write() in walk/moon/tour.js."""
    rows = [title, by, *([at.removeprefix('as11-40-'), text] for at, text in stops)]
    return '1' + urlsafe_b64encode(json.dumps(rows, separators=(',', ':'), ensure_ascii=False).encode()).decode().rstrip('=')


def examples(data, doors, walks):
    """The museum's own walks: something to look at, to walk along, and to change."""
    if not walks:
        return ''
    shots, sheet, rows = {c['id']: c for c in data['cameras']}, shown(walks, doors), []
    for title, stops in walks:
        hours, own, strip = [], [], ''
        for n, (at, _) in enumerate(stops, 1):
            name = whose(at, doors) or at
            # The first letters of a place are its second: see door().
            late, low = struct.unpack('>BH', urlsafe_b64decode(at)[:3]) if len(at) == 20 else (0, 0)
            hours.append(shots[name]['t'] if name in shots else 360000 + (late << 16 | low) / 10)
            if name not in shots:
                own.append(str(n))
            strip += (f'<li><b class="no">{n}</b><span class="small"><img src="./walks.webp" alt="{attr(shots[name]["title"]) if name in shots else "The museum’s own view"}" '
                      f'loading="lazy" style="width:{len(sheet) * 100}%;left:{-sheet.index(name) * 100}%"></span></li>')
        told = f' {listed(own)} are the museum’s own views, not photographs.' if own else ''
        rows.append(f'''<li><h3>{html(title)}</h3><p class="by">Made by Soundings. {upper(many(len(stops), 'place'))}, {clock(min(hours))[:-3]} to {clock(max(hours))[:-3]}.{told}</p>
<ol class="strip">{strip}</ol>
<p class="keys-of"><a class="door" href="../museum/#tour={tour(title, stops)}&amp;from=plan">Walk it {ARROW}</a> <button type="button" class="on-map">See it on the map</button></p></li>''')
    return f'''  <section id="walks">
    <h2>{upper(many(len(walks), 'walk'))} to begin with</h2>
    <p class="dek">Each has a few places, and some words for every one. Walk along in the museum, or see it on the map, where you can change it and send it as your own.</p>
    <ul class="walks">{''.join(rows)}</ul>
  </section>
'''


def pictures(name, ids):
    """A sheet of small pictures. It says itself whose they are."""
    raw = (SITE / name).read_bytes()
    if f'>{" ".join(ids)}<'.encode() not in raw:
        raise ValueError(f'{name} has other pictures than the page wants. Make it anew: python3 site/prints.py')
    return raw


def render(data, words, doors, size, walks=()):
    first = next((c for c in data['cameras'] if c['id'] == OPENING), data['cameras'][0])
    minute, view = first['t'], sheet(data)
    start, k = utc(data, 0), view['k']
    name, _, rest = data['title'].partition(', ')
    # What plan.js needs besides the numbers of tranquility.json.
    shape = json.dumps(dict(laid=json.loads((SITE / 'laid.json').read_bytes()), parts=PARTS, bars=BARS, solids=solids(data), sheet=view, first=first['id'],
                            cloth=[*flag_shape(thing(data, 'flag')), CLOTH],
                            flat={part: flat()[0][part] for part in ('whole', 'near')},
                            prints=PRINTS), separators=(',', ':'))
    dawn, dusk = hours(data)
    west, north, east, south = flat()[0]['whole']['box']
    now = {who: doing(way, minute) for who, way in data['paths'].items()}
    men = ''.join(f'<p id="{who}"><b class="{who}">{MEN[who]}</b>{whole(follows(what))}<small>{html(note)}</small></p>' for who, (what, note) in now.items())
    last = max((e for e in data['events'] if e['t'] <= minute), key=lambda e: e['t'], default=None)
    just = f'<small>{clock(last["t"])}</small> <b>{html(last["name"])}.</b> {whole(last["what"])}' if last else ''
    about = 'A map of the first moonwalk, true to scale. Turn the time, see where both men stood, choose any spot and walk in at that second. Or lay out a walk for somebody else.'
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="#091516">
<title>{html(data['title'])} · Soundings</title>
<meta name="description" content="{about}">
<meta property="og:title" content="{attr(data['title'])} · Soundings">
<meta property="og:description" content="{about}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://muratcankoylan.github.io/soundings/docs/plan.jpg">
<meta property="og:image:alt" content="Tranquility Base from above. The crew’s photographs are laid flat on a printed map, with Eagle’s long shadow, both men’s ways and the places of the cameras.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../mark.svg">
<link rel="stylesheet" href="./plan.css">
{''.join(f'<link rel="modulepreload" href="../museum/moon/{name}.js">' for name in LETTERS)}
<link rel="preload" href="./tranquility.json" as="fetch" crossorigin>
<style>@page{{size:landscape;margin:10mm}}@media print{{#map{{--k:{k:.4f}!important;width:{WIDE}mm!important;height:{HIGH}mm!important}}#ground{{transform:translate({-view['x'] * k:.1f}px,{-view['z'] * k:.1f}px) scale({k:.4f})!important}}.bed div{{width:{(east - west) * k:.1f}px!important;height:{(south - north) * k:.1f}px!important;transform:translate({(west - view['x']) * k - 5:.1f}px,{(north - view['z']) * k - 5:.1f}px)!important}}}}</style>
<script>if('noModule'in HTMLScriptElement.prototype){{document.documentElement.className='js';addEventListener('error',function(e){{var r=document.documentElement;if(r.className==='js'&&(e.target.tagName||'SCRIPT')==='SCRIPT')r.className=''}},true)}}</script>
<script type="module" src="./plan.js"></script>
</head>
<body>
<a href="#main" class="skip">Skip to the plan</a>
<header><div class="wrap">
  <a class="brand" href="../">Soundings</a>
  <nav aria-label="Main"><a href="../museum/">Museum</a><a href="../paper/">Paper</a><a class="real" href="../credits/">What is real here</a><a class="repository" href="https://github.com/muratcankoylan/soundings">GitHub <span aria-hidden="true">↗</span></a></nav>
</div></header>
<main id="main">
<div class="table">
  <div class="title">
    <h1>{html(name)}{f', <em>{html(rest)}</em>' if rest else ''}</h1>
    <p>The first walk on the Moon<span>: Neil Armstrong and Buzz Aldrin</span>, Apollo 11, {start:%B %Y}. <b>Turn the time. Each slice is a photograph. Press one, or any spot, and walk in.</b> <i>Every moment, photograph and thing in the lists below is a way in.</i> <span>The museum opens there, at that second.</span></p>
    <div class="band" id="tour-band" hidden></div>
    <p class="on-paper tour-paper"></p>
  </div>
  <div class="sheet">
    <section class="when" aria-label="The time">
      <p class="clock" id="clock">{clock(minute)}</p>
      <p class="since">Hours since launch. <span id="houston">Houston: {houston(data, minute)}.</span></p>
      <p class="keys"><button id="back" type="button" aria-label="The moment before">{icon('back')}</button><button id="play" type="button" aria-pressed="false">{icon('play')}<span>Play</span> <small>60 times as fast</small></button><button id="next" type="button" aria-label="The next moment">{icon('next')}</button></p>
    </section>
    <section class="slip" id="slip" aria-label="What somebody wrote for this place" hidden></section>
    <figure class="chart">
      <figcaption class="unseen" id="map-name">{html(name)} from above, north at the top. One line of the grid is ten metres from the next.</figcaption>
      <div class="stage" id="stage">
{chart(data, view, minute)}
      </div>
      <p class="zoom" role="group" aria-label="Keys of the chart"><button id="closer" type="button" aria-label="Closer">+</button><button id="wider" type="button" aria-label="Farther away">−</button><button id="near" type="button">Eagle</button><button id="whole" type="button">Whole walk</button><button id="hand" type="button" aria-pressed="false">Move</button><button id="real" type="button" aria-pressed="false" aria-describedby="real-is">Real ground</button></p>
      <p class="unseen" id="real-is">Lays the crew’s photographs flat on the chart, as if you looked straight down.</p>
      <p class="plate" id="coming" hidden></p>
      <p class="plate" id="plate" hidden><span>Photographs from {dawn} to {dusk}, laid flat.</span><span class="slim">Photos, {dawn} to {dusk}.</span> <a href="#flat">How?</a></p>
      <p class="tip" id="tip" hidden></p>
    </figure>
    <section class="chosen" id="chosen" aria-label="What you chose">
      <noscript><a class="print" href="{scan(first['id'])}"><img src="{scan(first['id'])}" alt="{attr(first['title'])}" width="1224" height="1280"></a><p>The museum behind this door needs JavaScript. Everything below can be read without it.</p></noscript>
      <button class="print" id="print" type="button" aria-haspopup="dialog" aria-label="Show the photograph larger" hidden><img id="picture" src="data:," alt="" width="1224" height="1280" decoding="async"></button>
      <div>
        <h2 id="name">{html(first['id'].upper())}</h2>
        <p id="line">{html(first['title'])}</p>
        <p id="facts">{origin(first, doors[first['id']])}</p>
      </div>
      <p id="best" hidden></p>
      <p id="then" hidden><button id="meanwhile" type="button"></button></p>
      <p id="lay" hidden><button id="unroll" type="button">Lay it flat<i> on the chart</i></button></p>
      <p class="doors"><a class="door" id="door" href="{attr(doors[first['id']])}">Walk in here {ARROW}</a> <button id="add" type="button">Add to <i>a </i>walk</button> <button id="copy" type="button">Copy <i>the </i><span>link</span></button></p>
      <p id="sent" hidden></p>
      <button class="shut" id="shut" type="button" aria-label="Put it away">×</button>
    </section>
    <p class="none" id="none" hidden>Choose a photograph on the chart. Or press on any spot and drag to where you want to look.</p>
    <section class="time" aria-label="The walk from the first minute to the last">
      <div class="ruler" id="ruler">
        {ruler(data)}
        <input id="time" type="range" min="{data['from']}" max="{data['to']}" value="{minute}" step="1" aria-label="Time of the mission" aria-valuetext="{clock(minute)}">
        <p class="tip" id="note" hidden></p>
      </div>
      <div class="now">
        <p id="just">{just}</p>
        <div><p class="tape"><button id="hear" type="button">{icon('hear')}<span>Hear this minute</span></button> <span id="tape"></span></p><p id="words"></p></div>
      </div>
    </section>
    <section class="men" aria-label="Where they are">
      {men}
    </section>
    <section class="tour" id="tour" aria-labelledby="tour-name">
      <h2 id="tour-name">A walk for somebody else</h2>
      <p id="tour-hint">Choose up to eight places on the chart, write a sentence for each, and send them as one link.{f' <a href="#walks">Look at {many(len(walks))} that we made</a>' if walks else ''}</p>
      <p class="on-paper tour-paper"></p>
      <p class="on-paper"><a id="tour-open">Open this walk in the museum</a>. If you have it only on paper, ask for the link.</p>
      <div id="tour-sheet" hidden></div>
      <p class="landing">Before the walk came the landing. <a href="../museum/#ride=eagle">Come down with Eagle {ARROW}</a></p>
    </section>
    <section class="legend" aria-label="Signs on the chart">
      <ul>{legend(data, minute)}</ul>
      <p class="size">For size, lay over it <button type="button" aria-pressed="false" data-court="tennis">a tennis court</button> <button type="button" aria-pressed="false" data-court="football">a football pitch</button></p>
      <p class="on-paper">Both ways and all {len(data['cameras'])} photographs, {clock(data['from'])[:-3]} to {clock(data['to'])[:-3]} mission time. Scale 1:{view['scale']}. The numbers beside the ways are hours and minutes. Sources and data: muratcankoylan.github.io/soundings/tranquility</p>
    </section>
    <details class="by-hand">
      <summary>Choose from a list, or by numbers</summary>
      <p><label for="pick">A photograph, a thing or a crater</label> <select id="pick"><option value="">Choose one</option>{options(data)}</select></p>
      <form id="spot"><label>Metres east of Eagle <input name="east" type="number" step="0.1" min="-90" max="130" value="-8" required></label> <label>Metres south <input name="south" type="number" step="0.1" min="-90" max="90" value="4" required></label> <label>Looking to, in degrees from north <input name="toward" type="number" step="1" min="0" max="360" value="65" required></label> <button type="submit">Put me there</button></form>
      <p><button type="button" data-beside="armstrong">Beside Neil Armstrong now</button> <button type="button" data-beside="aldrin">Beside Buzz Aldrin now</button> <button type="button" id="add-too">Add it to a walk</button></p>
      <p>On the ruler, <kbd>←</kbd> and <kbd>→</kbd> are ten seconds, <kbd>Page Up</kbd> and <kbd>Page Down</kbd> the moment before and the next. On the chart, the arrow keys move it and <kbd>+</kbd> and <kbd>−</kbd> change its scale.</p>
    </details>
  </div>
  <p class="unseen" id="where">{html(where(data, minute))}</p>
  <p class="unseen" id="live" role="status"></p>
</div>
<div class="reading">
{examples(data, doors, walks)}  <section id="walk">
    <h2>The walk, line by line</h2>
    <p class="dek">Every moment that could be dated, every sentence on the museum’s tapes, and every photograph whose place is known. A time sets the chart to it. <i>Walk in</i> opens the museum beside whoever it is about.</p>
    <p class="sift" hidden>Show <button type="button" aria-pressed="true" data-sift="moment">Moments</button> <button type="button" aria-pressed="true" data-sift="said">Words</button> <button type="button" aria-pressed="true" data-sift="shot">Photographs</button> <button type="button" class="all" id="all" aria-expanded="false">Open every chapter</button></p>
    {told(data, words, doors, minute)}
  </section>
  <section id="here">
    <h2>What stands here</h2>
    <div class="scroll" tabindex="0" role="group" aria-label="What stands here, a table"><table><thead><tr><th scope="col">Name</th><th scope="col">What it is</th><th scope="col">Where</th><th scope="col">Good to</th><th scope="col">Who says so</th><th scope="col"><span class="unseen">Way in</span></th></tr></thead><tbody>{stands(data)}</tbody></table></div>
  </section>
  <section id="know">
    <h2>How do we know?</h2>
    <p class="dek">Each kind of number was found in its own way, and each one says how far off it may be. Where nobody knows, the page says so. <b>{html(data['made'])}</b></p>
    <dl>{proof(data, words)}</dl>
  </section>
  <section id="sources">
    <h2>Sources</h2>
    <ul>{credits(data)}</ul>
  </section>
  <section id="data">
    <h2>Take it with you</h2>
    <p>The places, the times and the sources on this page come from one file: <a href="./tranquility.json" download>tranquility.json</a>, {round(size / 1000)} kB. {html(data['licence'])}</p>
    <p>{html(data['frame'])} Times are seconds since the launch at {start:%H:%M:%S} UTC on {start.day} {start:%B %Y}.</p>
{fields(data)}    <p>Do you know something better? <a rel="noreferrer" href="https://github.com/muratcankoylan/soundings/issues">Tell us</a>, and say where it is written.</p>
  </section>
</div>
</main>
<footer><div class="wrap"><span><a href="../">Soundings</a>, a museum of Apollo 11</span><span><a href="../credits/">What is real here</a></span><span>Photographs and recordings: NASA</span></div></footer>
<dialog id="larger" aria-labelledby="larger-name"><form method="dialog"><button aria-label="Close">×</button></form><img id="full" src="data:," alt="" width="1224" height="1280"><p id="larger-name"></p></dialog>
<script type="application/json" id="shape">{shape}</script>
</body>
</html>
"""


def known(poses):
    """The photographs that can be walked into on the museum's easel: the list in walk/moon/poses.js. To any
    other one, as to the big one on the wall while it is not in that list, letters lead."""
    return set(re.findall(r"'(as11-40-5[89]\d\da?)'", poses.partition('export const poses=')[2]))


def tapes(words, read):
    """Where each cut of the walk's own stretches lies in the archive, and nothing else of it."""
    index, out = {}, {}
    for s in words:
        rows = index.setdefault(s['segment'], None) or json.loads(read(f'radio/{s["segment"]}.json'))
        index[s['segment']] = rows
        for n in s['cuts']:
            name = f'radio-{s["desk"][2:].replace(".", "-")}-{s["segment"]}-{n}'
            source, _, part, start, length, digest, mounted = rows[name]
            if part < 0:
                raise ValueError('No audio for ' + name)
            out[name] = [part, start, length, digest, int(mounted)]
    return out


def read(raw, voices, poses):
    """The numbers, the words of the walk, and for each photograph its way into the museum."""
    data = json.loads(raw)
    words = [s for s in said(voices) if data['from'] <= s['t'] <= data['to']]
    # The museum lets nobody step into a photograph from before the walk. Letters lead there all the same.
    mine = known(poses)
    doors = {c['id']: f'../museum/#frame={c["id"]}&from=plan' if c['id'] in mine and c['t'] >= data['from'] else
             door(c['t'], c['east'], c['south'], c['up'], c['heading'], c['tilt'], c['roll']) for c in data['cameras']}
    return data, words, doors


def publish(assets):
    """The files of the page, made from the museum that goes with it."""
    raw = (SITE / 'tranquility.json').read_bytes()
    data, words, doors = read(raw, *(assets[f'museum/moon/{name}.js'].decode() for name in ('voices', 'poses')))
    for name in doors:
        if f'museum/media/record-{name}.jpg' not in assets:
            raise ValueError('The museum has no scan of ' + name)
    # The source is tested where it lies, beside walk/. On the site that folder is the museum.
    scripts = {name: (SITE / name).read_bytes().replace(b"'../walk/", b"'../museum/").replace(b"'./deck.js'", b"'../deck.js'")
               for name in ('plan.js', 'plan-walk.js')}
    for name in re.findall(rb"'\.\./(museum/[\w/-]+\.js)'", b''.join(scripts.values())):
        if name.decode() not in assets:
            raise ValueError('The museum has no ' + name.decode())
    walks = made(assets['museum/moon/walks.js'].decode())
    if not walks or not all(stops for _, stops in walks):
        raise ValueError('The walks in walk/moon/walks.js cannot be read')
    return {
        'tranquility/index.html': render(data, words, doors, len(raw), walks).encode(),
        'tranquility/plan.css': (SITE / 'plan.css').read_bytes(),
        'tranquility/plan-laid.js': (SITE / 'plan-laid.js').read_bytes(),
        **{f'tranquility/{name}': script for name, script in scripts.items()},
        'tranquility/prints.webp': pictures('prints.webp', [c['id'] for c in data['cameras']]),
        'tranquility/walks.webp': pictures('walks.webp', shown(walks, doors)),
        'tranquility/tranquility.json': raw,
        **{f'tranquility/{told["file"]}': (SITE / told['file']).read_bytes() for told in (flat()[0][part] for part in ('whole', 'near'))},
        'tranquility/above.json': json.dumps(table(), separators=(',', ':')).encode(),
        'tranquility/tapes.json': json.dumps(dict(
            cuts=tapes(words, lambda name: assets['museum/' + name]),
            stretches=[[s['title'], s['desk'], s['segment'], s['shift'], s['seconds'], s['cuts'], s['words']] for s in words]),
            separators=(',', ':'), ensure_ascii=False).encode(),
    }
