#!/usr/bin/env python3
"""Tranquility Base from straight above, out of the crew's own photographs.

    python3 survey/from_above.py              everything
    python3 survey/from_above.py join files   only these steps, with what the steps before them left

We know where 118 cameras stood and how the ground lies. So each photograph can be laid flat on the
ground from the place of its camera, and all of them together make one picture seen from above.

    layers   Lays each photograph on the ground of the museum. Where Eagle, a thing of the crew, a man or
             a rise of the land stood in the way, that part is left out.
    tone     Finds one law for all: how the film darkens toward its corners, and how the soil looks
             brighter and smoother with the Sun behind the camera.
    cut      Chooses a photograph for each 16 centimetres: the one that looks down most steeply and
             closely, in areas that hang together, with seams where two photographs agree.
    fine     Leads the seams once more, point by point.
    join     Paints the picture at 2 centimetres a point and blends the seams, wide for brightness
             and narrow for detail.
    files    Writes above.webp, above-near.webp, above-which.png and above.json.

Nothing is painted in. Where no photograph shows the ground well, the picture is clear.

It needs Python 3.11 with NumPy, SciPy and Pillow, Node for from_above.mjs, the built museum with its
scans in _site, 2 GB of memory and 1.2 GB of disk. It takes a quarter of an hour. README.md says how
the files lie on the map. How the cameras and the ground were measured: docs/site-survey.md.
"""
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import time
import zlib

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd, sparse
from scipy.interpolate import PchipInterpolator
from scipy.sparse.csgraph import breadth_first_order, connected_components, maximum_flow

HERE = Path(__file__).resolve().parent
SCANS = HERE / '../_site/museum/media'
WORK = HERE / 'from_above'  # what the steps leave for each other. Delete it to begin again

# Metres on the map: x to the east, z to the south, zero under the middle of Eagle, y up.
WEST, NORTH, EAST, SOUTH = -28, -34, 92, 38  # Little West crater ends at 90
NEAR = -18, -16, 14, 32  # Eagle, the flag and the instruments: the part that has a finer picture
COARSE, FINE = 25, 50  # points per metre
WIDTH, HEIGHT = (EAST - WEST) * COARSE, (SOUTH - NORTH) * COARSE
CELL = 4  # so many points wide is a cell when photographs are chosen
FARTHEST = 45.  # a point of the scan that covers more centimetres than this shows nothing
REACH = 45  # metres from the camera. What lies farther away is hardly more than the horizon
FILM = 45, 102, 1130, 1172  # left, top, right and bottom edge of the film in a scan 1224 points wide

# Cameras that were solved again after poses.json was written: place and quaternion.
REFITTED = {
    '5893': ([-1.964, 1.798, 4.74], [.2029, -.28271, -.03632, .9368]),
    '5894': ([-2.421, 1.812, 4.582], [.10016, -.12911, -.02116, .98633]),
    '5897': ([-4.109, 2.221, 1.071], [-.21722, -.60381, -.18989, .74308]),
    '5898': ([-4.106, 2.218, 1.064], [-.21397, -.60784, -.20488, .73673]),
    '5899': ([-4.153, 2.247, 1.091], [-.17309, -.60734, -.17301, .75581]),
    '5917': ([-.554, 1.192, -6.303], [.01805, .95871, .19766, .20368]),
    '5918': ([.092, 1.044, -5.945], [-.01468, .94559, .20891, .24901]),
    '5919': ([.568, 1.167, -4.945], [.04509, .95357, .02261, .29691]),
    '5921': ([1.189, 1.147, -2.74], [.00905, .9583, .20834, .19536]),
    '5925': ([5.964, .733, -.799], [-.14898, .54416, .11409, .81773]),
    '5926': ([5.771, .75, -.184], [-.19783, .53856, .10429, .81237]),
    '5951': ([-2.344, .776, 32.23], [-.14388, -.27329, -.08289, .94749]),
    '5952': ([-4.021, 1.059, 24.474], [-.14929, -.2474, -.07632, .9543]),
}
# 5871 shows a plate close to the lens, and FILM does not fit the scan of 5882a. The other four look through under
# Eagle, past blurred parts of her, and show no ground that is not in other photographs as well.
LEFT_OUT = '5871', '5882a', '5897', '5898', '5899', '5900'

LAND = dict(west=-39.875, north=-39.875, step=.25, columns=545, rows=337)  # where the museum has its own samples

# Things that lie low enough to be seen from above, and from which second on they lay there.
TOPS = -8, -8, 8, 32  # all of them stand in this part
LOW = {1: 0, 6: 400000, 7: 399900, 8: 394260}  # Eagle's feet, seismometer, reflector, bag and strip
FEET = (-4.16, 1.08), (1.07, 4.09), (4.09, -1.07), (-1.07, -4.09)

# Men and what they carried have no shape in the museum's world. men.json holds rough outlines of
# them, read off the scans, and of their shadows. A shadow only makes a photograph the last choice.
MEN = json.loads((HERE / 'men.json').read_text())

# The Sun, or a leak of light, shone into these, and they count less. The veil is taken off: as much
# as the darkest points have in common, in neighbourhoods of so many points of the scan.
VEIL = {'5864': 40, '5865': 40, '5872': 40, '5873': 40, '5887': 40, '5888': 40, '5935': 24, '5936': 24, '5955': 40}
WEAK = {'5865': .4, '5872': .2, '5873': .2, '5887': .8, '5888': .3, '5935': 2., '5936': 1.6, '5955': .6, '5970': 3.}
WINDOW = '5847', '5848'  # out of Eagle's window. They have no voice in the law of light, and count a little less
# Before that second a place looked otherwise: east, south, how far around, second. The seismometer, the reflector, and
# the shadows of the solar wind sheet, of the flag, and of Buzz Aldrin with his camera in 5882.
EARLIER = ((-.04, 28.3, 2.4, 400000), (-2.4, 21.1, 1.4, 399600), (-6.4, -7.4, 2.6, 396200), (-12.5, -6.4, 4.5, 396583),
           (-18.9, 3.2, 2, 397900))
# Two photographs from two sides put a deep shade up to a metre apart. With a seam in it, it would be cut or be there
# twice. So these take each such place from one spot: east, south, how far around, photographs.
ALONE = (15, 20.6, 2.4, ('5938', '5939')), (23.6, 1.4, 2.3, ('5934',)), (6.3, 15, .9, ('5943', '5944'))

# Visitors of the museum step out through this photograph, at its second (walk/outside.js), and can walk on the picture.
# Of two photographs that show a place near them about equally well, the one that had been taken by then is better.
# So every later one costs so much more, up to so many metres from there. So many metres farther out nothing is left of it.
DOOR, LATER = '5903', (2., 7, 6)

SEAM, STEP = 4., .3  # a seam costs the difference of the two greys, and a little for being there
SOFT, EDGE = 8, 5  # points over which one photograph goes over into the next, and fades toward its own edge
BANDS = 7  # coarse to fine. Detail is joined within centimetres, brightness over some metres
CLEAR = 26, 31  # centimetres of smear: from the first on the picture fades, at the second it is gone
DEARER = .15  # and for each centimetre over the first another photograph may cost so much more
BRIDGE = 1.6, 31, 36  # a weak spot stays amid good ground: metres to each side, and again centimetres of smear
STOOD = 3.3, 17, 21  # the same within so many metres of a man who turned round on one spot and took pictures
STREAKS = 45, 60  # the same for the smear on the land as it is, with its slopes. Beyond it a crumb looks like a trench
RING = 10, 15  # the same within two metres of a hole inside the picture
ASTRAY = 1, 2.2  # the same for metres that a place may lie wrong where the land was not measured
COLOUR = .14, .30  # weaker colour than the first is noise, from the second on it is whole
# From light to print, one curve for all.
CURVE = ((0, 0), (.12, .03), (.24, .075), (.33, .17), (.42, .33), (.55, .60), (.64, .765), (.75, .9),
         (.9, .975), (1, 1))

began = time.time()


def say(*words):
    print(f'{time.time() - began:5.0f} s', *words, flush=True)


# --- cameras ---

def cameras():
    out = {}
    for c in json.loads((HERE / 'poses.json').read_text())['cameras']:
        name = c['id'][8:]
        if name in LEFT_OUT:
            continue
        place, q = REFITTED.get(name, (c['position'], c['quaternion']))
        x, y, z, w = np.array(q) / np.linalg.norm(q)
        out[name] = dict(
            id=c['id'], t=c['t'], at=np.array(place), focal=c['focal'], middle=c['centre'],
            scale=c['width'] / 1224, sure=c['metres'], aside=name in WINDOW,
            turn=np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                           [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                           [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]))
    return out


CAMERAS = cameras()
NAMES = list(CAMERAS)
NONE = len(NAMES)  # stands for "no photograph" where photographs are counted


def see(c, x, y, z):
    """Places to points of the scan, how far away they are, and whether the picture shows them."""
    a, b, d = (np.float32(v) for v in c['at'])
    m, s = c['turn'].astype('f4'), c['scale']
    dx, dy, dz = x - a, y - b, z - d
    far = -(dx * m[0, 2] + dy * m[1, 2] + dz * m[2, 2])
    ok = far > .3
    zoom = c['focal'] / np.where(ok, far, 1)
    u = c['middle'][0] + zoom * (dx * m[0, 0] + dy * m[1, 0] + dz * m[2, 0])
    v = c['middle'][1] - zoom * (dx * m[0, 1] + dy * m[1, 1] + dz * m[2, 1])
    left, top, right, bottom = (edge * s for edge in FILM)
    return u, v, far, ok & (u > left) & (u < right) & (v > top) & (v < bottom)


def in_the_way():
    """Let from_above.mjs draw what stood before each camera, and write down the ground, unless that is done.
    When a camera or the ground is another one than in the last run, everything begins again."""
    ground = hashlib.sha256(b''.join((HERE.parent / 'walk/moon' / n).read_bytes() for n in ('ground.js', 'land.js')))
    order = json.dumps(dict(
        cameras=[dict(id=n, t=c['t'], position=c['at'].tolist(), turn=c['turn'].tolist(), focal=c['focal'],
                      centre=list(c['middle']), scale=c['scale']) for n, c in CAMERAS.items()],
        tops=dict(box=TOPS, perMetre=FINE, t=401274), land=LAND, ground=ground.hexdigest()))
    asked, last = WORK / 'order.json', WORK / 'tops.z'
    if last.exists() and asked.exists() and asked.read_text() == order:
        return
    shutil.rmtree(WORK, ignore_errors=True)
    WORK.mkdir()
    asked.write_text(order)
    say('Node draws what stood in the way')
    subprocess.run(['node', HERE / 'from_above.mjs', WORK], check=True)


# --- the land ---

def grid(x, z):
    return [(np.asarray(z, 'f8') - LAND['north']) / LAND['step'], (np.asarray(x, 'f8') - LAND['west']) / LAND['step']]


@lru_cache(None)
def land():
    """The ground of the museum every quarter of a metre: as a spline, without the small hollows, without
    all hollows, and the metres from each place to the next that was measured."""
    y = np.frombuffer(zlib.decompress((WORK / 'land.z').read_bytes()), '<f4').reshape(LAND['rows'], LAND['columns'])
    x, z = np.meshgrid(LAND['west'] + LAND['step'] * np.arange(LAND['columns']),
                       LAND['north'] + LAND['step'] * np.arange(LAND['rows']))
    r = json.loads((HERE / 'relief.json').read_text())['true']
    unknown = np.array([[c != '1' for c in row] for row in r['measured']])
    far = nd.map_coordinates(nd.distance_transform_edt(unknown), [(z - r['z0']) / r['step'], (x - r['x0']) / r['step']],
                             order=1, mode='nearest') + np.maximum(x - r['x0'] - 76, 0)
    little_west = np.minimum(np.hypot(x - 71.5, z + 6.55) - 19, np.hypot(x - 58, z - 10) - 6)
    far = np.minimum(far, np.maximum(little_west, 0))
    closed = nd.grey_closing(y, footprint=disc(2.5 / LAND['step']))
    return dict(spline=nd.spline_filter(y.astype('f8'), order=3), calm=nd.gaussian_filter(closed, 1.2 / LAND['step']),
                flat=nd.gaussian_filter(y, 5 / LAND['step']), far=far)


def relief(x, z):
    return nd.map_coordinates(land()['spline'], grid(x, z), order=3, mode='nearest', prefilter=False)


@lru_cache(None)
def rises():
    """How the land rises, to the east and to the south."""
    return [np.gradient(land()['calm'], LAND['step'], axis=k).astype('f4') for k in (1, 0)]


def looks(c, x, y, z):
    """Metres to the camera along the ground, metres that it stands above the slope there, and
    centimetres of ground under one point of the scan."""
    at = [np.asarray(v, 'f4') for v in grid(x, z)]
    east, south = (nd.map_coordinates(e, at, order=1, mode='nearest') for e in rises())
    dx, dz = x - np.float32(c['at'][0]), z - np.float32(c['at'][2])
    up = np.maximum(np.float32(c['at'][1]) - y + east * dx + south * dz, .05)
    far = np.hypot(dx, dz)
    return far, up, 100 * (far * far + up * up) / (c['focal'] / c['scale'] * up)


# --- the scans ---

# Black is 22, 61.5 and 63 in the red, green and blue of these scans. Red keeps the shade apart, so
# the two others are brought onto its scale.
GREEN = np.interp(np.arange(256),
                  [0, 60, 63, 66, 69, 72, 75, 78, 84, 90, 100, 110, 120, 140, 160, 180, 200, 220, 255],
                  [22, 25, 29, 42, 53, 60.7, 66.2, 71.6, 80.5, 88.1, 99.6, 110, 120, 139, 158, 175.5, 192, 212, 255])
BLUE = np.interp(np.arange(256),
                 [0, 61, 64, 67, 70, 73, 76, 79, 85, 91, 101, 111, 121, 141, 161, 181, 201, 221, 255],
                 [22, 25, 30, 43, 53, 59.5, 65.5, 70.5, 80, 88, 99, 109.5, 119.7, 141, 159.5, 176, 193, 216, 255])
CROSS = 209.19  # points between two of the small crosses, ten millimetres on the film


def channels(name):
    a = np.asarray(Image.open(SCANS / f'record-as11-40-{name}.jpg').convert('RGB'))
    return a[..., 0], GREEN[a[..., 1]], BLUE[a[..., 2]]


def linear(v):
    """The value in the file to light. Sunlit soil is about .2."""
    v = v / 255
    return np.maximum(np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4) - .0082, 0).astype('f4')


def without_crosses(v, c):
    """The camera printed 25 small crosses into every picture. The points on both sides of each
    line, which is two points wide, close it."""
    s = c['scale']
    pitch, wide = CROSS * s, max(1, round(1.2 * s))
    for row in range(-2, 3):
        for column in range(-2, 3):
            across = round(c['middle'][0] + pitch * (column + .0073 * row))
            down = round(c['middle'][1] + pitch * (row - .0073 * column))
            arm = int(24 * s) * (2 if row == column == 0 else 1)
            if not (arm + 9 < across < v.shape[1] - arm - 9 and arm + 9 < down < v.shape[0] - arm - 9):
                continue
            for picture, line, at in ((v, across, down), (v.T, down, across)):
                along = np.r_[at - arm:at - 6, at + 7:at + arm]
                dark = picture[along][:, line - 7:line + 8].mean(0)
                dark = dark - nd.median_filter(dark, 9)
                line += int(dark[5:10].argmin()) - 2
                part = slice(at - arm, at + arm + 1)
                left = picture[part, line - wide - 2:line - wide].mean(1)
                right = picture[part, line + wide + 1:line + wide + 3].mean(1)
                for i in range(-wide, wide + 1):
                    share = (i + wide + 1) / (2 * wide + 2)
                    picture[part, line + i] = left * (1 - share) + right * share


def light(name):
    """A scan as grey light."""
    red, green, blue = channels(name)
    v = linear(.5 * red + .25 * green + .25 * blue)
    without_crosses(v, CAMERAS[name])
    if name in VEIL:  # it is what the darkest points of each neighbourhood have in common
        wide = VEIL[name]
        h, w = (k // wide * wide for k in v.shape)
        low = np.percentile(v[:h, :w].reshape(h // wide, wide, w // wide, wide), 1.5, (1, 3))
        low = nd.gaussian_filter(nd.median_filter(low, 3), 1.2)
        low = nd.zoom(low, (v.shape[0] / low.shape[0], v.shape[1] / low.shape[1]), order=1)
        v = np.maximum(v - .95 * low[:v.shape[0], :v.shape[1]], 0)
    left, top, right, bottom = (round(edge * CAMERAS[name]['scale']) for edge in FILM)
    inside = v[top:bottom, left:right]  # the dark frame must not blur into the picture
    return np.pad(inside, ((top, v.shape[0] - bottom), (left, v.shape[1] - right)), 'edge')


def tints(name):
    """How much more red, and how much more blue than grey each point of a scan is, as a share of it."""
    red, green, blue = (nd.gaussian_filter(linear(v.astype('f4')), 1.2) for v in channels(name))
    grey = .5 * red + .25 * green + .25 * blue
    return grey, (red - grey) / (grey + .02), (blue - grey) / (grey + .02)


def softer(v):
    """The scan and four softer ones, for places close to the lens."""
    return np.stack([v] + [nd.gaussian_filter(v, s) for s in (.8, 1.6, 3.2, 6.4)])


def take(stack, u, v, level, ok):
    at = [np.clip(level, 0, 4), np.where(ok, v, 0), np.where(ok, u, 0)]
    return nd.map_coordinates(stack, [e.astype('f4') for e in at], order=1, mode='nearest', output='f4')


# --- what stood in the way ---

def unpack(name, shape, kind):
    """Millimetres and the number of the thing, as from_above.mjs left them."""
    data, size = zlib.decompress((WORK / name).read_bytes()), shape[0] * shape[1]
    return (np.frombuffer(data[:size * 2], kind).reshape(shape) / np.float32(1000),
            np.frombuffer(data[size * 2:], 'u1').reshape(shape))


def depths(name):
    """How far away the first thing before the ground is, at half the size of the scan. The same with
    its rim, where the lens mixes it with the ground, and with all that is only a hand away."""
    far, who = unpack(f'hide/{name}.z', (640, 612), '<u2')
    far = np.where((who > 0) & (who != 9), far, np.float32(99))  # 9 is the television cable, on the soil
    return far, nd.minimum_filter(far, 3), nd.minimum_filter(far, 5)


def outline(name, of):
    im = Image.new('L', (612, 640))
    for corners in MEN[of].get(name, []):
        ImageDraw.Draw(im).polygon([v / 2 for v in corners], fill=1)
    return np.asarray(im) > 0


def part_of(name):
    """The part of the picture that a photograph shows: north, south, west and east edge in points."""
    x, z = np.meshgrid(np.arange(WEST, EAST + .1, .5), np.arange(NORTH, SOUTH + .1, .5))
    y = relief(x, z)
    ok = see(CAMERAS[name], x, y, z)[3] & (looks(CAMERAS[name], x, y, z)[2] < FARTHEST)
    if ok.sum() < 6:
        return None
    rows, columns = np.nonzero(nd.binary_dilation(ok, np.ones((3, 3))))

    def edges(at, most):  # whole cells of eight points
        low, high = at.min() * .5 * COARSE, at.max() * .5 * COARSE
        return int(max(0, low // 8 * 8)), int(min(most, -(-high // 8) * 8))

    return *edges(rows, HEIGHT), *edges(columns, WIDTH)


@lru_cache(None)
def heights():
    """The land, and apart from it the top of what lies low enough to be seen from above."""
    x = np.float32(WEST + (np.arange(WIDTH * 2) + .5) / FINE)
    y = np.empty((HEIGHT * 2, WIDTH * 2), 'f4')
    for j in range(0, HEIGHT * 2, 200):
        y[j:j + 200] = relief(*np.meshgrid(x, np.float32(NORTH + (np.arange(j, j + 200) + .5) / FINE)))
    west, north, east, south = TOPS
    high, thing = unpack('tops.z', ((south - north) * FINE, (east - west) * FINE), '<i2')
    high, thing = high.copy(), thing.copy()
    x, z = np.meshgrid(west + (np.arange(high.shape[1]) + .5) / FINE, north + (np.arange(high.shape[0]) + .5) / FINE)
    for a, b in FEET:  # a foot pad is a dish. Seen as a lid on its rim, the photographs show what lies inside
        far = np.hypot(x - a, z - b)
        rim = (far > .4) & (far < .47) & (thing == 1)
        high[far < .48] = np.median(high[rim])
        thing[far < .48] = 1
    top, who = np.zeros_like(y), np.zeros(y.shape, 'u1')
    part = np.s_[(north - NORTH) * FINE:(south - NORTH) * FINE, (west - WEST) * FINE:(east - WEST) * FINE]
    top[part], who[part] = high, thing
    return y, top, who


def surface(name, part):
    """Heights as they were at the second of the photograph, at 50 points a metre, and what is a thing."""
    y, top, who = heights()
    y, who = y[part].copy(), who[part]
    thing = np.zeros(y.shape, '?')
    for number, since in LOW.items():
        if CAMERAS[name]['t'] >= since:
            thing |= who == number
    y[thing] = top[part][thing]
    return y, thing


def places(a, b, p, q, perMetre):
    """East and south of the points in rows a to b and columns p to q."""
    return np.meshgrid(np.float32(WEST + (np.arange(p, q) + .5) / perMetre),
                       np.float32(NORTH + (np.arange(a, b) + .5) / perMetre))


@lru_cache(None)
def smooth():
    """The land without its small hollows, at 50 points a metre."""
    x = np.float32(WEST + (np.arange(WIDTH * 2) + .5) / FINE)
    z = np.float32(NORTH + (np.arange(HEIGHT * 2) + .5) / FINE)
    return np.concatenate([nd.map_coordinates(land()['calm'], grid(*np.meshgrid(x, part)), order=1, output='f4')
                           for part in np.split(z, 18)])


def behind(c, x, y, z, far):
    """By how many metres the land rises over the line from each place to the camera. Small hollows have no
    part in it. The wall of one hides a strip of its own floor, and without that strip the picture would be
    full of holes. `over_the_wall` sees to it."""
    ground = smooth()
    dx, dz = (np.float32(c['at'][0]) - x) / far, (np.float32(c['at'][2]) - z) / far
    climb = (np.float32(c['at'][1]) - y) / far
    over = np.full(x.shape, -9, 'f4')
    for s in (.05, .1, .16, .24, .34, .46, .6, .8, 1.05, 1.4, 1.9, 2.6, 3.6, 5, 7, 10, 14, 20, 26, 33, 42, 53, 66, 80):
        if s > far.max():
            break
        i = np.clip(((x + dx * s - WEST) * FINE).astype('i4'), 0, ground.shape[1] - 1)
        j = np.clip(((z + dz * s - NORTH) * FINE).astype('i4'), 0, ground.shape[0] - 1)
        over = np.maximum(over, np.where(s < far - .3, ground[j, i] - y - climb * s, -9))
    return over


def over_the_wall(c, x, y, z):
    """By how many metres the floor of a small hollow has to rise until the camera sees it over the wall before it.
    Laid down on the hidden floor as it is, the photograph would show there what lies before the hollow: a bright
    disc in the shade, which nobody saw. Raised, the floor takes what is seen right above that wall, drawn out."""
    ground, up = heights()[0], np.zeros(x.shape, 'f4')
    column, row = (x - WEST) * FINE, (z - NORTH) * FINE
    deep = smooth()[row.astype('i4'), column.astype('i4')] - y > .02
    column, row, floor = column[deep], row[deep], y[deep]
    east, south = np.float32(c['at'][0]) - x[deep], np.float32(c['at'][2]) - z[deep]
    far, most = np.hypot(east, south), np.zeros(floor.shape, 'f4')
    for s in np.arange(.04, 5, .04, 'f4'):
        t = np.minimum(s / far, .9)  # the share of the way to the camera
        i = np.clip((column + east * t * FINE).astype('i4'), 0, ground.shape[1] - 1)
        j = np.clip((row + south * t * FINE).astype('i4'), 0, ground.shape[0] - 1)
        most = np.maximum(most, (ground[j, i] - np.float32(c['at'][1]) * t) / (1 - t) - floor)
    up[deep] = most + np.minimum(most, .02)  # clear of the edge of the wall
    return up


# --- layers: every photograph flat on the ground ---

def softness(points, raised):
    """Which of the softer scans to take: for places where many of its points make one, and for the hidden floors,
    so that these get no hard stripes."""
    return np.log2(np.maximum(points, 1)) + 2 * np.minimum(raised / .05, 1)


def halves(v):
    """Four points of the fine picture make one of the coarse."""
    return v.astype('f4').reshape(v.shape[0] // 2, 2, v.shape[1] // 2, 2).mean((1, 3))


def lay(name):
    box = part_of(name)
    if box is None:
        return None
    a, b, p, q = (v * 2 for v in box)
    c = CAMERAS[name]
    y, thing = surface(name, np.s_[a:b, p:q])
    x, z = places(a, b, p, q, FINE)
    raised = over_the_wall(c, x, y, z)
    u, v, away, ok = see(c, x, y + raised, z)
    far, up, cm = looks(c, x, y, z)
    ok &= (cm < FARTHEST) & (far < REACH)
    grey = take(softer(light(name)), u, v, softness(2 / cm, raised), ok)
    j = np.clip(np.round(v / c['scale'] / 2), 0, 639).astype('i4')
    i = np.clip(np.round(u / c['scale'] / 2), 0, 611).astype('i4')
    first, rim, around = depths(name)
    hidden = np.where(thing, first[j, i] < away - .7, rim[j, i] < away - .05)
    itself = thing & ~hidden & (first[j, i] < away - .07)  # another part of the same thing stands before it
    over = behind(c, x, y + (smooth() - heights()[0])[a:b, p:q], z, far)
    hidden |= nd.binary_dilation(outline(name, 'men'), iterations=2)[j, i] | (over > .08)
    close = (around[j, i] < away - .05) & ~thing | (over > .025)  # what hides something is only a hand away
    close |= raised > .05  # a photograph that looks down onto the floor of the hollow is better
    good = halves(ok & ~hidden) > .7

    def thousandths(v, most):
        return np.minimum(halves(np.minimum(v, most)) * 1000, 65535).astype('u2')

    np.savez(WORK / 'flat' / f'{name}.npz', box=np.array(box), ok=good,
             grey=(np.sqrt(np.clip(halves(grey), 0, 1)) * 65535).astype('u2'),
             dim=(halves(itself) > .5) & good,
             last=(halves(outline(name, 'shadows')[j, i]) > .5) & good,
             close=(halves(close) > .3) & good, cm=thousandths(cm, 60), flat=thousandths(far / up, 60))
    return good.mean()


def layers():
    in_the_way()
    (WORK / 'flat').mkdir(exist_ok=True)
    for name in NAMES:
        if (WORK / 'flat' / f'{name}.npz').exists():
            continue
        share = lay(name)
        say(name, 'shows nothing here' if share is None else f'shows {share:.0%} of its part')


def sheet(name):
    """A photograph as `layers` left it: light, centimetres under a point, metres along for one up."""
    file = WORK / 'flat' / f'{name}.npz'
    if not file.exists():
        return None
    d = np.load(file)
    out = {k: d[k] for k in ('ok', 'dim', 'last', 'close')}
    out['box'] = [int(v) for v in d['box']]
    out['light'] = (d['grey'] / np.float32(65535)) ** 2
    out['cm'], out['flat'] = d['cm'] / np.float32(1000), d['flat'] / np.float32(1000)
    return out


def sheets():
    for number, name in enumerate(NAMES):
        d = sheet(name)
        if d is not None:
            yield number, name, d


# --- tone: one law of light and one of grain ---

KNOTS = np.radians([0, 8, 16, 26, 38, 52, 66, 75, 86, 100, 115, 130, 150])  # angles between camera and Sun
STILL = np.radians(75.3)  # from straight above the Sun is so far away. The picture is to look like that
BLOCK = 8  # the laws are found on squares of 32 centimetres


def sun(t):
    """The direction of the Sun. Azimuth and height from walk/moon/ephemeris.js, which are straight
    lines for these hours."""
    azimuth, height = np.radians(88.84), np.radians(13.94 + (t - 392853) * 1.29 / 9100)
    return np.array([np.cos(height) * np.sin(azimuth), np.sin(height), -np.cos(height) * np.cos(azimuth)], 'f4')


def angles(name, box, step):
    """For each square: the angle between camera and Sun, and how far from the middle of the film it
    lies, in tens of millimetres."""
    a, b, p, q = box
    c = CAMERAS[name]
    x, z = places(a // step, b // step, p // step, q // step, COARSE / step)
    y = relief(x, z).astype('f4')
    way = [np.float32(o) - e for o, e in zip(c['at'], (x, y, z))]
    far = np.sqrt(sum(e * e for e in way))
    angle = np.arccos(np.clip(sum(e * s for e, s in zip(way, sun(c['t']))) / far, -1, 1))
    u, v = see(c, x, y, z)[:2]
    return angle, np.hypot(u - c['middle'][0], v - c['middle'][1]) / c['scale'] / CROSS


def between(angle):
    """The knot below an angle, and the share of the one above."""
    i = np.clip(np.searchsorted(KNOTS, angle) - 1, 0, len(KNOTS) - 2)
    return i, np.clip((angle - KNOTS[i]) / (KNOTS[i + 1] - KNOTS[i]), 0, 1)


def to_grey(light):
    """Light to a grey that looks even to the eye."""
    return np.clip(light / .8, 0, 1) ** (1 / 2.2)


def blocks(v, step=BLOCK):
    return v.reshape(v.shape[0] // step, step, v.shape[1] // step, step)


def law():
    return json.loads((WORK / 'law.json').read_text())


def even(name, box, step):
    """What a photograph is multiplied by, so that all look as if one camera had looked down."""
    known = law()
    angle, out = angles(name, box, step)
    i, share = between(angle)
    bend, gain = np.array(known['bend']), known['gain']
    return np.exp(-(bend[i] * (1 - share) + bend[i + 1] * share) - known['corner'] * np.minimum(out, 4) ** 2
                  - gain.get(name, np.median(list(gain.values())))).astype('f4')


def grain(angle):
    """How much stronger or weaker the grain of the soil looks at this angle, in doublings."""
    return np.interp(angle, KNOTS, law()['grain'])


def smear(d, mean=lambda v: v):
    """Centimetres over which a photograph smears the ground: its own points, and a clod of 2.5
    centimetres laid down flat."""
    return np.hypot(mean(d['cm']), 2.5 * mean(d['flat']))


def larger(v, times=BLOCK):
    return nd.zoom(v, times, order=1, mode='nearest', grid_mode=True)


def tone():
    law_of_light()
    law_of_grain()
    borrow()


def law_of_light():
    """Least squares over all squares that two photographs show: the logarithm of the light is the
    sum of the place, the photograph, a line through the knots and the distance from the middle."""
    rows = []
    for number, name, d in sheets():
        if CAMERAS[name]['aside']:
            continue
        cut = blocks(d['light'])
        mean, dark = cut.mean((1, 3)), (cut < .02).mean((1, 3))
        ok = blocks(d['ok'] & ~d['close']).all((1, 3)) & (blocks(d['cm']).mean((1, 3)) < 16)
        j, i = np.nonzero(ok & (dark < .35) & (mean > .03) & (mean < .75))
        if len(j) < 20:
            continue
        angle, out = angles(name, d['box'], BLOCK)
        place = (j + d['box'][0] // BLOCK) * (WIDTH // BLOCK) + i + d['box'][2] // BLOCK
        rows.append(np.stack([np.full(len(j), number), place, np.log(mean[j, i]), angle[j, i], out[j, i]], 1))
    all_ = np.concatenate(rows).astype('f8')
    _, at, many = np.unique(all_[:, 1], return_inverse=True, return_counts=True)
    all_ = all_[many[at] > 1]
    _, at = np.unique(all_[:, 1], return_inverse=True)
    who, of = np.unique(all_[:, 0], return_inverse=True)
    n, line = len(all_), np.arange(len(all_))
    i, share = between(all_[:, 3])
    sums = sparse.hstack([
        sparse.csr_matrix((np.ones(n), (line, of))),
        sparse.csr_matrix((np.r_[1 - share, share], (np.r_[line, line], np.r_[i, i + 1])), (n, len(KNOTS))),
        sparse.csr_matrix(all_[:, 4:5] ** 2)]).tocsr()
    want, weight = all_[:, 2], np.ones(n)
    for _ in range(15):  # what disagrees much counts little in the next round
        of_place = sparse.csr_matrix((weight, (at, line)))
        mean = sparse.diags(1 / np.asarray(of_place.sum(1)).ravel()) @ of_place
        A = (sums - (mean @ sums)[at]).tocsr()
        e = want - (mean @ want)[at]
        N = (A.T @ sparse.diags(weight) @ A).toarray()
        N[np.diag_indices(len(N))] += 1e-3
        x = np.linalg.solve(N, A.T @ (weight * e))
        rest = e - A @ x
        spread = 1.4826 * np.median(abs(rest))
        weight = 1 / (1 + (rest / (2 * spread)) ** 2)
    # Little West shares no ground with the rest. Its soil is taken to be as bright as that round Eagle.
    # A few squares in common do not tie a photograph to another one.
    seen = sparse.csr_matrix((np.ones(n), (of, at)))
    _, group = connected_components((seen @ seen.T) >= 20, False)
    level, of_row = want - sums @ x, group[of]
    most = np.bincount(of_row).argmax()
    gain, bend, corner = x[:len(who)], x[len(who):-1], x[-1]
    for other in set(of_row) - {most}:
        gain[group == other] += np.median(level[of_row == other]) - np.median(level[of_row == most])
        say('as bright as the rest:', *(NAMES[int(k)] for k in who[group == other]))
    bend = bend - np.interp(STILL, KNOTS, bend)
    found = dict(knots=np.degrees(KNOTS).round().tolist(), bend=bend.round(4).tolist(), corner=round(corner, 5),
                 left_over=round(spread, 4), gain={NAMES[int(k)]: round(v, 4) for k, v in zip(who, gain)})
    (WORK / 'law.json').write_text(json.dumps(found, indent=1))
    say('light: corner', found['corner'], 'angles', dict(zip(found['knots'], found['bend'])),
        'left over', found['left_over'], 'of', n, 'squares')


def law_of_grain():
    """With the Sun behind the camera no shadow is seen and the soil looks flat. How flat: from the
    greys within a square, by the angle to the Sun and by the smear."""
    rows = []
    for _, name, d in sheets():
        if CAMERAS[name]['aside']:
            continue
        cut = blocks(to_grey(d['light'] * larger(even(name, d['box'], BLOCK))))
        mean = cut.mean((1, 3))
        j, i = np.nonzero(blocks(d['ok']).all((1, 3)) & (mean > .42) & (mean < .75) & (cut.min((1, 3)) > .02))
        rows.append(np.stack([angles(name, d['box'], BLOCK)[0][j, i], np.log2(blocks(smear(d)).mean((1, 3))[j, i]),
                              np.log2(np.maximum(cut.std((1, 3))[j, i], 1e-3))], 1))
    all_ = np.concatenate(rows).astype('f8')
    i, share = between(all_[:, 0])
    line, weight = np.arange(len(all_)), np.ones(len(all_))
    A = sparse.csr_matrix((np.r_[1 - share, share, all_[:, 1]],
                           (np.r_[line, line, line], np.r_[i, i + 1, np.full(len(all_), len(KNOTS))]))).tocsr()
    for _ in range(12):
        N = (A.T @ sparse.diags(weight) @ A).toarray()
        x = np.linalg.solve(N + 1e-6 * np.eye(len(N)), A.T @ (weight * all_[:, 2]))
        weight = 1 / (1 + abs(all_[:, 2] - A @ x) / .5)
    strong = x[:-1] - np.interp(STILL, KNOTS, x[:-1])
    strong[0] = strong[1]  # straight along the light there is too little to go by
    found = law() | dict(grain=strong.round(3).tolist(), softer=round(x[-1], 3))
    (WORK / 'law.json').write_text(json.dumps(found, indent=1))
    say('grain, in doublings', dict(zip(found['knots'], found['grain'])),
        'and for each doubling of the smear', found['softer'])


def borrow():
    """Some photographs show too little sunlit soil for the common sum, as those of the shade under
    Eagle. They become as bright as what the others say there."""
    known, total = law(), np.zeros((HEIGHT // BLOCK, WIDTH // BLOCK))
    count, usual, rest = np.zeros(total.shape), np.median(list(known['gain'].values())), []
    for _, name, d in sheets():
        a, b, p, q = (v // BLOCK for v in d['box'])
        mean = blocks(d['light']).mean((1, 3)) * even(name, d['box'], BLOCK)
        ok = blocks(d['ok'] & ~d['close']).all((1, 3)) & ((blocks(d['light']) < .02).mean((1, 3)) < .3) & (mean > .05)
        part, value = np.s_[a:b, p:q], np.log(np.maximum(mean, 1e-4))
        if name in known['gain']:
            total[part] += np.where(ok, value, 0)
            count[part] += ok
        else:
            rest.append((name, part, value, ok))
    for name, part, value, ok in rest:
        ok = ok & (count[part] > 0)
        if ok.sum() >= 3:
            more = np.median(value[ok] - (total[part] / np.maximum(count[part], 1))[ok])
            known['gain'][name] = round(float(usual + more), 4)
            say(name, 'takes its brightness from', int(ok.sum()), 'squares')
    (WORK / 'law.json').write_text(json.dumps(known, indent=1))


# --- cut: which photograph for which place ---

def price(name, d, step):
    """How badly a photograph shows each square of so many points. 99: not at all."""
    a, b, p, q = d['box']
    c = CAMERAS[name]

    def mean(v):
        return blocks(v, step).mean((1, 3)) if step > 1 else v

    wide = smear(d, mean)
    out = 1.4 * (wide / 2.5) ** .6 + DEARER * np.maximum(wide - CLEAR[0], 0)
    out += .75 * np.maximum(-grain(angles(name, d['box'], step)[0]), 0)
    out += WEAK.get(name, 0) + .4 * c['aside'] + .3 * (c['sure'] > .6)
    for part, more in (('dim', 4), ('close', 4), ('last', 8)):
        out += more * mean(d[part].astype('f4'))
    out += 2.5 * np.clip((mean(d['light']) - .42) / .2, 0, 1)  # the film is all white there
    x, z = places(a // step, b // step, p // step, q // step, COARSE / step)
    for east, south, around, since in EARLIER:
        if c['t'] < since:
            out += 3 * (np.hypot(x - east, z - south) < around)
    file, strange = WORK / 'odd' / f'{name}.npy', 0
    if file.exists():
        strange = np.kron(np.load(file).astype('f4'), np.ones((CELL // step, CELL // step), 'f4'))
    for east, south, around, only in ALONE:
        strange = np.where(np.hypot(x - east, z - south) < around, 0 if name in only else 5, strange)
    out += strange
    return np.where(mean(d['ok'].astype('f4')) > .5, out, 99).astype('f4')


def later(name, box, step):
    """What a photograph costs more near the door because it was taken after visitors step out. It says nothing about how
    well it shows the ground, so it has no part in the vote on what is ground and what is a thing."""
    door, (more, near, fade) = CAMERAS[DOOR], LATER
    if CAMERAS[name]['t'] <= door['t']:
        return 0
    x, z = places(*(v // step for v in box), COARSE / step)
    return np.interp(np.hypot(x - door['at'][0], z - door['at'][2]), [near, near + fade], [more, 0]).astype('f4')


def stack():
    """All photographs over the whole box as they would look from above, in 254 greys. 0: not shown."""
    file = WORK / 'stack.npy'
    if file.exists():
        return np.load(file, mmap_mode='r')
    out = np.lib.format.open_memmap(file, 'w+', 'u1', (NONE + 1, HEIGHT, WIDTH))
    for number, name, d in sheets():
        a, b, p, q = d['box']
        grey = to_grey(d['light'] * larger(even(name, d['box'], BLOCK)))
        out[number, a:b, p:q] = np.where(d['ok'], 1 + 254 * grey, 0)
    out.flush()
    return out


def one_place():
    """Which photographs were taken from one place, for each place."""
    at = np.array([c['at'] for c in CAMERAS.values()])
    _, place = connected_components(np.linalg.norm(at[:, None] - at, axis=2) < .8, False)
    return [place == k for k in range(place.max() + 1)]


def from_feet(x, z):
    """Metres to the nearest man who turned round and took eight pictures or more from one spot."""
    at = np.array([c['at'] for c in CAMERAS.values()])
    spots = [at[own].mean(0) for own in one_place() if own.sum() >= 8]
    return np.min([np.hypot(x - east, z - south) for east, up, south in spots if up < 3], 0)


def odd():
    """Outvoted: where a photograph differs over most of a metre from what the others say. That is a
    man, his shadow or stray light, and it makes the photograph dearer there."""
    (WORK / 'odd').mkdir(exist_ok=True)
    for file in (WORK / 'odd').glob('*.npy'):
        file.unlink()
    greys, shape = stack(), (NONE, HEIGHT // CELL, WIDTH // CELL)
    says, prices, along, parts = np.full(shape, np.nan, 'f4'), np.full(shape, 99, 'f4'), np.zeros(shape, 'f4'), {}
    for number, name, d in sheets():
        a, b, p, q = d['box']
        shown = np.asarray(greys[number, a:b, p:q]).astype('f4')
        total, count = (nd.uniform_filter(blocks(v, CELL).sum((1, 3)), 5, mode='constant')
                        for v in (shown, (shown > 0).astype('f4')))
        parts[name] = part = np.s_[number, a // CELL:b // CELL, p // CELL:q // CELL]
        says[part] = np.where(count > 3, total / np.maximum(count, 1e-3) / 254, np.nan)
        prices[part], along[part] = price(name, d, CELL), blocks(d['flat'], CELL).mean((1, 3))
    prices[~np.isfinite(says)] = 99
    # Where the land is a hand higher than measured, a flat view is wrong by a metre, and a steep one is not.
    votes = np.exp(-1.1 * (prices - prices.min(0))) / (1 + (along / 12) ** 2)
    votes[prices > 90] = 0
    # What was taken from one place sees the same side of all things. It has one vote together.
    for own in one_place():
        if own.sum() > 1:
            votes[own] *= votes[own].max(0) / np.maximum(votes[own].sum(0), 1e-6)
    order = np.argsort(np.nan_to_num(says, nan=9), 0)
    line = np.take_along_axis(says, order, 0)
    count = np.cumsum(np.take_along_axis(votes, order, 0), 0)

    def share(of):  # the grey that this share of the votes does not exceed
        at = np.minimum((count < count[-1] * of).sum(0), NONE - 1)
        return np.take_along_axis(line, at[None], 0)[0]

    middle, low = share(.5), share(.2)
    for name, part in parts.items():
        away = np.nan_to_num(abs(says[part] - middle[part[1:]]))
        more = np.nan_to_num(says[part] - low[part[1:]])
        shade = middle[part[1:]] < .36  # there stray light can only make it brighter
        dearer = 8 * np.clip(away - .07, 0, .45) + np.where(shade, 15 * np.clip(more - .02, 0, .3), 0)
        np.save(WORK / 'odd' / f'{name}.npy', dearer.astype('f2'))


def expand(chosen, m, now, new, free, weight, greys, box, cell):
    """One move of a graph cut: which squares of the box are better off with photograph m.
    Boykov, Veksler and Zabih, Fast approximate energy minimization via graph cuts, 2001."""
    a, b, p, q = box
    mine, price_now = chosen[a:b, p:q], now[a:b, p:q]
    h, w = mine.shape
    can = (new < price_now + 5) & (mine != m) & (new < 90) & free
    if not can.any():
        return 0
    rows, columns = np.ogrid[a * cell:b * cell, p * cell:q * cell]

    def of(which):
        """The greys of the photographs that a map of numbers names."""
        if cell > 1:
            which = np.repeat(np.repeat(which, cell, 0), cell, 1)
        return greys[which, rows, columns]

    def gap(one, other):
        """How much two pictures differ in each square: most of all in brightness."""
        both, e = (one > 0) & (other > 0), (one.astype('f4') - other) / 254
        if cell == 1:
            return np.where(both, abs(e), .5)
        e = np.where(both, e, 0)
        return np.where(blocks(both.astype('f4'), cell).mean((1, 3)) > .6,
                        1.2 * abs(blocks(e, cell).mean((1, 3))) + .35 * blocks(abs(e), cell).mean((1, 3)), .5)

    own, theirs = of(mine), np.asarray(greys[m, a * cell:b * cell, p * cell:q * cell])
    number = np.full(mine.shape, -1)
    n = int(can.sum())
    number[can] = np.arange(n)
    # What it costs one square to change, less what it costs to stay, and what two neighbours pay
    # when only one of them changes.
    change, pairs = (new - price_now)[can].astype('f8') * weight, []
    for down, right in ((0, 1), (1, 0)):
        first, second = np.s_[:h - down, :w - right], np.s_[down:, right:]
        one, two = mine[first], mine[second]
        next_, last = mine.copy(), mine.copy()
        next_[first], last[second] = two, one
        after, before = of(next_), of(last)

        def cost(where, *gaps):
            return np.where(where, SEAM * (gaps[0][first] + gaps[1][second]) + STEP, 0) * cell / 4

        stay = cost((one != two) & (one < NONE) & (two < NONE), gap(own, after), gap(before, own))
        first_goes = cost((two != m) & (two < NONE), gap(theirs, after), gap(theirs, own))
        second_goes = cost((one != m) & (one < NONE), gap(own, theirs), gap(before, theirs))
        i, j = number[first], number[second]
        both, only_first, only_second = (i >= 0) & (j >= 0), (i >= 0) & (j < 0), (i < 0) & (j >= 0)
        np.add.at(change, i[both], (first_goes - stay)[both])
        np.add.at(change, j[both], -first_goes[both])
        np.add.at(change, i[only_first], (first_goes - stay)[only_first])
        np.add.at(change, j[only_second], (second_goes - stay)[only_second])
        pairs.append((i[both], j[both], np.maximum((first_goes + second_goes - stay)[both], 0)))
    i, j, both_pay = (np.concatenate(v) for v in zip(*pairs))
    every, source, sink = np.arange(n), n, n + 1
    flow_from = np.r_[i, np.full(n, source), every]
    flow_to = np.r_[j, every, np.full(n, sink)]
    most = np.round(np.r_[both_pay, np.maximum(change, 0), np.maximum(-change, 0)] * 1000).astype('i4')
    good = most > 0
    graph = sparse.csr_matrix((most[good], (flow_from[good], flow_to[good])), (n + 2, n + 2))
    graph.sum_duplicates()
    rest = graph - maximum_flow(graph, source, sink).flow
    rest.data[rest.data < 0] = 0
    rest.eliminate_zeros()
    # What still reaches the sink changes. What is equally good both ways stays as it is.
    goes = np.zeros(n + 2, '?')
    goes[breadth_first_order(rest.T.tocsr(), sink, return_predecessors=False)] = True
    moved = np.zeros(mine.shape, '?')
    moved[can] = goes[:n]
    mine[moved] = m
    price_now[moved] = new[moved]
    return int(moved.sum())


def cut():
    odd()
    greys, prices = stack(), {}
    now = np.full((HEIGHT // CELL, WIDTH // CELL), 90, 'f4')
    chosen = np.full(now.shape, NONE, 'i4')
    for number, name, d in sheets():
        new, box = price(name, d, CELL) + later(name, d['box'], CELL), [v // CELL for v in d['box']]
        if (new < 90).sum() < 20:
            continue
        prices[number] = new, box
        part = np.s_[box[0]:box[1], box[2]:box[3]]
        better = new < now[part]
        now[part][better], chosen[part][better] = new[better], number
    say(f'{(chosen < NONE).mean():.0%} of the box is seen, by', len(prices), 'photographs')
    for turn in range(3):
        moved = sum(expand(chosen, m, now, new, True, 1.4, greys, box, CELL) for m, (new, box) in prices.items())
        say('round', turn + 1, 'moved', moved, 'cells.', len(np.unique(chosen)) - 1, 'photographs are left')
        if moved < 200:
            break
    np.save(WORK / 'cells.npy', chosen.astype('i2'))


def fine():
    """The same for single points along the seams, so that these run round stones and shadows."""
    greys, cells = stack(), np.load(WORK / 'cells.npy').astype('i4')
    chosen = np.repeat(np.repeat(cells, CELL, 0), CELL, 1)
    j, i = np.ogrid[:HEIGHT, :WIDTH]
    shows = greys[chosen, j, i] > 0
    # Where the photograph of a cell does not show all its points, the next best shows them.
    now, spare, prices = np.full(chosen.shape, 90, 'f4'), np.full(chosen.shape, NONE, 'i4'), {}
    for number, name, d in sheets():
        a, b, p, q = d['box']
        new = np.where(greys[number, a:b, p:q] == 0, 99, price(name, d, 1) + later(name, d['box'], 1))
        prices[number] = new.astype('f2'), d['box']
        better = new < now[a:b, p:q]
        now[a:b, p:q][better], spare[a:b, p:q][better] = new[better], number
    chosen = np.where(shows, chosen, spare)
    for number, (new, (a, b, p, q)) in prices.items():
        own = chosen[a:b, p:q] == number
        now[a:b, p:q][own] = new[own]
    for turn in range(2):
        edge = np.zeros(chosen.shape, '?')
        edge[:, 1:] |= chosen[:, 1:] != chosen[:, :-1]
        edge[1:] |= chosen[1:] != chosen[:-1]
        band, moved = nd.binary_dilation(edge, iterations=5), 0
        for number, (new, (a, b, p, q)) in prices.items():
            free = nd.binary_dilation(chosen[a:b, p:q] == number, iterations=5) & band[a:b, p:q]
            if turn == 0:
                free |= new < now[a:b, p:q] - .6  # what is much better elsewhere
            if not free.any():
                continue
            rows, columns = np.nonzero(free)
            j0, j1 = max(rows.min() - 1, 0), min(rows.max() + 2, b - a)
            i0, i1 = max(columns.min() - 1, 0), min(columns.max() + 2, q - p)
            moved += expand(chosen, number, now, new[j0:j1, i0:i1].astype('f4'), free[j0:j1, i0:i1],
                            1.4 / CELL ** 2, greys, (a + j0, a + j1, p + i0, p + i1), 1)
        say('seams, round', turn + 1, 'moved', moved, 'points')
    np.save(WORK / 'points.npy', chosen.astype('i2'))


# --- join: one picture ---
# Burt and Adelson, A multiresolution spline with application to image mosaics, 1983.

FIVE = np.array([1, 4, 6, 4, 1], 'f4') / 16
SQUARE = 1 << BANDS  # the picture is painted in squares of 2.56 metres


def half(v):
    v = nd.convolve1d(v, FIVE, 0, mode='nearest')[::2]
    return nd.convolve1d(v, FIVE, 1, mode='nearest')[:, ::2]


def twice(v):
    out = np.zeros((v.shape[0] * 2, v.shape[1] * 2), 'f4')
    out[::2, ::2] = v
    return nd.convolve1d(nd.convolve1d(out, FIVE * 2, 0, mode='mirror'), FIVE * 2, 1, mode='mirror')


def doubled(v):
    return np.repeat(np.repeat(v, 2, 0), 2, 1)


def run_on(v, ok):
    """The picture led on softly beyond its own edge, so that no band sees an edge."""
    steps = [(np.where(ok, v, 0).astype('f4'), ok.astype('f4'))]
    while min(steps[-1][0].shape) > 3 and len(steps) < 9:
        steps.append(tuple(half(e) for e in steps[-1]))
    total, count = steps.pop()
    out = np.where(count > 0, total / np.maximum(count, 1e-4), total.sum() / max(count.sum(), 1e-6))
    for total, count in reversed(steps):
        share = np.clip(count * 3, 0, 1)
        out = twice(out)[:total.shape[0], :total.shape[1]]
        out = share * (total / np.maximum(count, 1e-4)) + (1 - share) * out
    return out


def paint(name, box, where):
    """One photograph from above at 50 points a metre, each made of four, in the squares asked for.
    Which of them lie on its film, and how much stronger its grain has to become."""
    a, b, p, q = box
    c, stack_ = CAMERAS[name], softer(light(name))
    out, seen = np.zeros((b - a, q - p), 'f4'), np.zeros((b - a, q - p), '?')
    small = a // 2, b // 2, p // 2, q // 2
    for row, columns in enumerate(where):
        columns = np.nonzero(columns)[0]
        if not len(columns):
            continue
        j, k = a + row * SQUARE, min(a + (row + 1) * SQUARE, HEIGHT * 2)
        s, t = p + columns[0] * SQUARE, min(p + (columns[-1] + 1) * SQUARE, WIDTH * 2)
        if k <= j or t <= s:
            continue
        y = surface(name, np.s_[j:k, s:t])[0]
        x, z = places(j, k, s, t, FINE)
        raised = over_the_wall(c, x, y, z)
        x, z = places(j * 2, k * 2, s * 2, t * 2, FINE * 2)
        u, v, _, ok = see(c, x, doubled(y + raised), z)
        level = softness(1 / looks(c, x, doubled(y), z)[2], doubled(raised))
        part, share = np.s_[j - a:k - a, s - p:t - p], halves(ok)
        out[part] = halves(take(stack_, u, v, level, ok) * ok) / np.maximum(share, .25)
        seen[part] = share > 0
    more = 2 ** np.clip(-grain(angles(name, small, BLOCK)[0]), -.5, 1).astype('f4')
    return to_grey(out * larger(even(name, small, BLOCK), 16)), seen, larger(more, 16)


def tint(name, d, chosen):
    """The colour of a photograph as a share of its grey. Soil is grey in all of them."""
    a, b, p, q = d['box']
    y = surface(name, np.s_[a * 2:b * 2, p * 2:q * 2])[0][::2, ::2]
    x, z = places(a, b, p, q, COARSE)
    u, v, _, ok = see(CAMERAS[name], x, y + over_the_wall(CAMERAS[name], x, y, z), z)
    grey, red, blue = (nd.map_coordinates(e, [np.where(ok, v, 0), np.where(ok, u, 0)], order=1) for e in tints(name))
    soil = d['ok'] & (grey > .08) & (grey < .5)
    if soil.sum() > 400:
        red, blue = red - np.median(red[soil]), blue - np.median(blue[soil])
    return red, blue, nd.gaussian_filter(chosen.astype('f4'), 1.2) * ok


def join():
    chosen = np.load(WORK / 'points.npy').astype('i4')
    out, colour = blend(chosen)
    np.save(WORK / 'joined.npy', out.astype('f2'))
    np.save(WORK / 'colour.npy', colour.astype('f2'))
    say('joined', len(np.unique(chosen)) - 1, 'photographs')


def blend(chosen):
    greys = stack()
    high, wide = (-(-v * 2 // SQUARE) * SQUARE for v in (HEIGHT, WIDTH))
    total = [np.zeros((high >> l, wide >> l), 'f4') for l in range(BANDS + 1)]
    weight = [np.zeros(v.shape, 'f4') for v in total]
    j, i = np.ogrid[:HEIGHT, :WIDTH]
    now = np.asarray(greys[chosen, j, i]).astype('f4') / 254
    colour, coloured = np.zeros((2, HEIGHT, WIDTH), 'f4'), np.zeros((HEIGHT, WIDTH), 'f4')
    for number, name, d in sheets():
        if not (chosen == number).any():
            continue
        full = np.zeros((high // 2, wide // 2), '?')
        full[:HEIGHT, :WIDTH] = chosen == number
        squares = blocks(full, SQUARE // 2).any((1, 3))
        parts, _ = nd.label(nd.binary_dilation(squares, np.ones((3, 3))), np.ones((3, 3)))
        for k, (rows, columns) in enumerate(nd.find_objects(parts)):
            where = parts[rows, columns] == k + 1
            box = [v * SQUARE for v in (rows.start, rows.stop, columns.start, columns.stop)]
            a, b, p, q = box
            part = np.s_[a // 2:min(b // 2, HEIGHT), p // 2:min(q // 2, WIDTH)]
            own = np.zeros(((b - a) // 2, (q - p) // 2), '?')
            inside = np.s_[:part[0].stop - part[0].start, :part[1].stop - part[1].start]
            own[inside] = chosen[part] == number
            own &= np.kron(where, np.ones((SQUARE // 2, SQUARE // 2), '?'))
            # Beyond its own part a photograph counts only where it says the same as the picture there.
            shown = np.asarray(greys[number][part]).astype('f4') / 254
            differs = abs(nd.gaussian_filter(np.where(shown > 0, shown - now[part], 0), 3)) >= .09
            ok = own.copy()
            ok[inside] |= (shown > 0) & ~nd.binary_dilation(differs & (shown > 0))
            picture, seen, more = paint(name, box, where)
            picture = run_on(picture, doubled(ok) & seen)
            fades = np.clip(nd.distance_transform_edt(ok) / EDGE, 0, 1).astype('f4')
            w = nd.gaussian_filter(doubled(own).astype('f4'), SOFT) * doubled(fades)
            for l in range(BANDS + 1):
                at = np.s_[a >> l:b >> l, p >> l:q >> l]
                band = picture
                if l < BANDS:
                    picture = half(picture)
                    band = band - twice(picture)
                if l < 4:  # the grain of the soil. A shadow or a thing is far stronger, and stays as it is
                    band = band * (1 + (more - 1) * np.exp(-(band / .08) ** 2))
                total[l][at] += band * w
                weight[l][at] += w
                w, more = half(w), more[::2, ::2]
        red, blue, w = tint(name, d, chosen[d['box'][0]:d['box'][1], d['box'][2]:d['box'][3]] == number)
        at = np.s_[d['box'][0]:d['box'][1], d['box'][2]:d['box'][3]]
        colour[0][at] += red * w
        colour[1][at] += blue * w
        coloured[at] += w
    out = total[-1] / np.maximum(weight[-1], 1e-6)
    for l in range(BANDS - 1, -1, -1):
        out = twice(out) + total[l] / np.maximum(weight[l], 1e-6)
    return out[:HEIGHT * 2, :WIDTH * 2], colour / np.maximum(coloured, 1e-3)


# --- files: what the page needs ---

def calm(name, box, step=BLOCK):
    """The smear, and metres along for one up, on a land without its hollows: how far the picture
    reaches should not hang on each of them."""
    c = CAMERAS[name]
    a, b, p, q = (v // step for v in box)
    x, z = places(a, b, p, q, COARSE / step)

    def flat(x, z):
        return nd.map_coordinates(land()['flat'], grid(x, z), order=1, mode='nearest')

    y, dx, dz = flat(x, z), c['at'][0] - x, c['at'][2] - z
    up = np.maximum(c['at'][1] - y - (flat(x + .05 * dx, z + .05 * dz) - y) / .05, .3)
    far = np.hypot(dx, dz)
    cm = 100 * (far ** 2 + up ** 2) / (c['focal'] / c['scale'] * up)
    return [larger(np.minimum(v, 99).astype('f4'), step) for v in (np.hypot(cm, 2.5 * far / up), far / up)]


def disc(r):
    y, x = np.ogrid[-round(r):round(r) + 1, -round(r):round(r) + 1]
    return x * x + y * y <= round(r) ** 2


def solid(chosen):
    """How solid the picture is: gone where no photograph shows the ground, or only a smear of it,
    or where the land was not measured. Also the centimetres under a point of the scan."""
    cm, blurred, streaks, wrong = (np.full(chosen.shape, 99, 'f4') for _ in range(4))
    x, z = places(0, HEIGHT, 0, WIDTH, COARSE)
    unsure = .03 + .02 * np.maximum(nd.map_coordinates(land()['far'], grid(x, z), order=1) - 1.5, 0)
    for number, name, d in sheets():
        a, b, p, q = d['box']
        own = chosen[a:b, p:q] == number
        if own.any():
            smeared, flat = calm(name, d['box'])
            cm[a:b, p:q][own] = d['cm'][own]
            streaks[a:b, p:q][own] = smear(d)[own]
            blurred[a:b, p:q][own] = np.minimum(smeared, smear(d))[own]
            along = unsure[a:b, p:q] * np.maximum(flat, d['flat'])
            wrong[a:b, p:q][own] = np.hypot(along, min(CAMERAS[name]['sure'], 1))[own]
    parts, _ = nd.label(chosen == NONE)
    size = np.bincount(parts.ravel()) / COARSE ** 2  # of each hole, in square metres
    size[0] = 0
    known = size[parts] < .02  # what is smaller than a point of the scan is no hole
    near = np.maximum(nd.gaussian_filter(known.astype('f4'), .6 * COARSE), 1e-3)

    def fade(v, most, limits):
        v = nd.gaussian_filter(np.where(known, np.minimum(v, most), 0), .6 * COARSE) / near
        return np.clip((limits[1] - v) / (limits[1] - limits[0]), 0, 1)

    good = fade(blurred, 60, CLEAR) * fade(wrong, 5, ASTRAY)
    # A weak spot amid good ground stays, unless it is no more than a smear.
    closed = nd.grey_closing(good[::4, ::4], footprint=disc(BRIDGE[0] * COARSE / 4))
    good = np.maximum(good, nd.gaussian_filter(larger(closed, 4), 4) * fade(blurred, 60, BRIDGE[1:])) * known
    # A smeared ring round a hole inside the picture looks like the wall of a pit. It goes too.
    clear, _ = nd.label(good < .5)
    outside = np.unique([*clear[0], *clear[-1], *clear[:, 0], *clear[:, -1]])
    away = nd.distance_transform_edt((clear == 0) | np.isin(clear, outside)) / COARSE
    good *= 1 - np.clip(2 - away, 0, 1) * (1 - fade(blurred, 60, RING))
    # Of the ground at his own feet a man took no picture. Seen from far away and smeared, amid sharp
    # ground, it looks like a pond.
    good *= np.maximum(fade(blurred, 60, STOOD[1:]), np.clip(from_feet(x, z) - STOOD[0], 0, 1))
    good *= fade(streaks, 60, STREAKS)
    row, column = np.arange(HEIGHT)[:, None] + .5, np.arange(WIDTH)[None] + .5
    rim = np.minimum(np.minimum(row, HEIGHT - row), np.minimum(column, WIDTH - column)) / COARSE
    out = good * np.clip(rim / 2, 0, 1)
    for least, soft in ((.02, .12), (.05, .5), (1.5, 1.)):  # the larger a hole, the softer its edge
        hole = size[parts] >= least
        hole |= nd.gaussian_filter(hole.astype('f4'), soft * COARSE / 3) > .2  # round, without corners
        out *= np.clip(nd.distance_transform_edt(~hole) / (soft * COARSE), 0, 1)
    out = out * out * (3 - 2 * out) * (chosen != NONE)
    # No narrow tongues and no small islands.
    body, _ = nd.label(nd.binary_opening(out[::5, ::5] > .3, disc(8)))
    size = np.bincount(body.ravel())
    size[0] = 0
    body = nd.binary_dilation(size[body] > 40 * (COARSE / 5) ** 2, iterations=4)
    return (out * nd.gaussian_filter(larger(body.astype('f4'), 5), 8)).astype('f4'), cm


def webp(channels, file, most):
    """The best quality that keeps the size."""
    *colours, clear = channels
    clear = np.round(clear * 63) / 63  # nobody sees these steps, and they save a seventh of the file
    picture = Image.fromarray(np.dstack([np.uint8(np.clip(v, 0, 1) * 255 + .5) for v in (*colours, clear)]))
    low, high, new = 20, 92, WORK / file
    while low < high:
        quality = (low + high + 1) // 2
        picture.save(new, quality=quality, method=6, alpha_quality=100)
        if new.stat().st_size <= most:
            low = quality
        else:
            high = quality - 1
    picture.save(new, quality=low, method=6, alpha_quality=100)
    new.replace(HERE / file)  # in one step: the page may be reading
    say(file, picture.size, 'quality', low, (HERE / file).stat().st_size // 1000, 'kB')


def files():
    chosen = np.load(WORK / 'points.npy').astype('i4')
    alpha, cm = solid(chosen)
    np.save(WORK / 'solid.npy', alpha.astype('f2'))
    curve = PchipInterpolator(*zip(*CURVE))(np.linspace(0, 1, 4096)).astype('f4')
    grey = curve[np.clip(np.load(WORK / 'joined.npy').astype('f4') * 4095, 0, 4095).astype('i4')]
    red, blue = nd.gaussian_filter(np.load(WORK / 'colour.npy').astype('f4'), (0, .7, .7))
    more = np.stack([red, -2 * red - blue, blue])
    strong = np.clip((np.sqrt((more ** 2).sum(0)) - COLOUR[0]) / (COLOUR[1] - COLOUR[0]), 0, 1)
    more *= nd.gaussian_filter(strong, .6)

    def coloured(grey, more):
        return [np.clip(grey ** 2.2 * (1 + v), 0, 1) ** (1 / 2.2) for v in more]

    webp([*coloured(halves(grey), more), alpha], 'above.webp', 450000)
    west, north, east, south = NEAR
    part = np.s_[(north - NORTH) * COARSE:(south - NORTH) * COARSE, (west - WEST) * COARSE:(east - WEST) * COARSE]
    finer = tuple(slice(s.start * 2, s.stop * 2) for s in part)
    grey = grey[finer]
    row, column = np.arange(grey.shape[0])[:, None] + .5, np.arange(grey.shape[1])[None] + .5
    rim = np.minimum(np.minimum(row, grey.shape[0] - row), np.minimum(column, grey.shape[1] - column)) / FINE
    rim = np.clip(rim / .8, 0, 1)
    alpha_near = larger(alpha, 2)[finer] * rim * rim * (3 - 2 * rim)
    webp([*coloured(grey, [doubled(v[part]) for v in more]), alpha_near], 'above-near.webp', 1100000)
    which(chosen, cm, alpha > .5)


def which(chosen, cm, shown, per_metre=4):
    """Which photograph shows each quarter of a metre, and millimetres under one point of its scan."""
    wide, high = per_metre * (EAST - WEST), per_metre * (SOUTH - NORTH)
    j = (np.arange(HEIGHT) + .5) * per_metre // COARSE
    i = (np.arange(WIDTH) + .5) * per_metre // COARSE
    at = ((j[:, None] * wide + i) * (NONE + 1) + chosen)[shown].astype('i8')
    many = np.bincount(at, minlength=wide * high * (NONE + 1)).reshape(-1, NONE + 1)
    total = np.bincount(at, cm[shown], wide * high * (NONE + 1)).reshape(-1, NONE + 1)
    best, line = many.argmax(1), np.arange(wide * high)
    known = many[line, best] > 8
    size = np.round(total[line, best] / np.maximum(many[line, best], 1) * 10)
    red, green = np.where(known, best + 1, 0), np.where(known, np.clip(size, 1, 255), 0)
    table = np.dstack([red, green, 0 * red]).astype('u1').reshape(high, wide, 3)
    box = [WEST, NORTH, EAST, SOUTH]
    # How high the ground is that they lie on, every three metres and in the middle of each crater that is not tiny, so
    # that a test can see whether the museum still has the same.
    def lies(x, z):
        inside = shown[np.int32((z - NORTH) * COARSE), np.int32((x - WEST) * COARSE)]
        return np.where(inside, np.round(relief(x, z) * 1000).astype(int).astype('O'), None)

    x, z = np.meshgrid(np.arange(WEST, EAST, 3), np.arange(NORTH, SOUTH, 3))
    pits = np.array([(c['x'], c['z']) for c in json.loads((HERE / 'land.json').read_text())['craters']
                     if c['d'] >= .8 and WEST <= c['x'] < EAST and NORTH <= c['z'] < SOUTH])
    pits = [[*at, high] for at, high in zip(pits.tolist(), lies(*pits.T)) if high is not None]
    Image.fromarray(table).save(WORK / 'above-which.png', optimize=True)
    (WORK / 'above.json').write_text(json.dumps(dict(
        whole=dict(file='above.webp', box=box, perMetre=COARSE),
        near=dict(file='above-near.webp', box=list(NEAR), perMetre=FINE),
        which=dict(file='above-which.png', box=box, perMetre=per_metre,
                   photographs=[CAMERAS[n]['id'] for n in NAMES]),
        ground=dict(west=WEST, north=NORTH, step=3, millimetres=lies(x, z).tolist(), craters=pits))))
    for file in ('above-which.png', 'above.json'):
        (WORK / file).replace(HERE / file)
    say('table', (HERE / 'above-which.png').stat().st_size // 1000, 'kB,', int(known.sum()), 'quarters of a metre,',
        len(np.unique(red)) - 1, 'photographs')


STEPS = dict(layers=layers, tone=tone, cut=cut, fine=fine, join=join, files=files)
if __name__ == '__main__':
    for step in sys.argv[1:] or STEPS:
        say('step', step)
        STEPS[step]()
