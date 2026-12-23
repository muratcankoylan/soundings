#!/usr/bin/env python3
"""How good is the picture from above? Run from_above.py first, then this. It takes less than a minute.

    python3 survey/proof.py

It counts the photographs and the ground that they show, says how far craters, stones, Eagle's foot
pads and the things of the crew lie in the picture from where the survey has them, and measures by how
far two photographs lay the same ground apart: where they meet in the picture, and anywhere.

Craters are measured by this program. All else is read by eye and stands in readings.json: from ruled
pieces of the finished picture that were turned and shifted at random, without a mark at the place of
the survey. Of a stone the foot is read, on the side of the camera, for the rest of it lies on its back.
"""
import json
from math import hypot

import numpy as np
from scipy import ndimage as nd

from from_above import (CAMERAS, CELL, COARSE, FINE, HEIGHT, HERE, NAMES, NONE, NORTH, WEST, WIDTH, WORK,
                        blocks, places, price, sheets, stack)

PATCH, REACH = 28, 14  # points of 4 centimetres: how large a patch is, and how far it is shifted at most


def shown():
    alpha, chosen = np.load(WORK / 'solid.npy') > .5, np.load(WORK / 'points.npy')
    x, z = places(0, HEIGHT, 0, WIDTH, COARSE)
    far, out = np.hypot(x, z), {}
    for most in (10, 20, 30):
        out[f'within {most} m'] = round(float(alpha[far < most].sum() / COARSE ** 2 / (np.pi * most ** 2)), 3)
    out['square metres'] = round(float(alpha.sum()) / COARSE ** 2)
    out['of these round Little West'] = round(float(alpha[x > 42].sum()) / COARSE ** 2)
    out['photographs with a camera'] = len(NAMES)
    out['photographs that show ground here'] = sum(1 for _ in sheets())
    out['photographs in the picture'] = len(np.unique(chosen[alpha & (chosen < NONE)]))
    return out


def shift(one, two):
    """By how many points the second patch has to move to lie best on the first, and how alike they are then."""
    a = one[REACH:-REACH, REACH:-REACH]
    a = a - a.mean()
    ones = np.ones(a.shape, 'f4')

    def sums(v, kernel):  # over all shifts at once
        size = [n + m for n, m in zip(v.shape, kernel.shape)]
        out = np.fft.irfft2(np.fft.rfft2(v, size) * np.conj(np.fft.rfft2(kernel, size)), size)
        return out[:2 * REACH + 1, :2 * REACH + 1]

    n = a.size
    spread = np.sqrt(np.maximum(sums(two * two, ones) - sums(two, ones) ** 2 / n, 1e-6) * (a * a).sum())
    alike = sums(two, a) / spread
    j, i = np.unravel_index(alike.argmax(), alike.shape)
    if not (0 < j < 2 * REACH and 0 < i < 2 * REACH):
        return None

    def top(before, at, after):  # of the parabola through three points
        return .5 * (before - after) / (before - 2 * at + after)

    return (i + top(alike[j, i - 1], alike[j, i], alike[j, i + 1]) - REACH,
            j + top(alike[j - 1, i], alike[j, i], alike[j + 1, i]) - REACH, float(alike[j, i]))


def compare(greys, y, x, one, two, bare):
    """How far do two photographs lay the same patch of ground apart? None where too much of it is bare."""
    wide = PATCH + 2 * REACH
    part = np.s_[y - wide // 2:y + wide // 2, x - wide // 2:x + wide // 2]
    a, b = (np.asarray(greys[m][part]).astype('f4') / 254 for m in (one, two))
    if max((a == 0).mean(), (b == 0).mean()) > bare:
        return None
    a, b = (np.where(v == 0, v[v > 0].mean(), v) for v in (a, b))
    a, b = (v - nd.gaussian_filter(v, 8) for v in (nd.gaussian_filter(v, .7) for v in (a, b)))
    found = shift(a, b) or (0, 0, 0)
    return (WEST + x / COARSE, NORTH + y / COARSE, found[0] * 100 / COARSE, found[1] * 100 / COARSE,
            found[2], NAMES[one], NAMES[two])


def seams(step=40):
    """Where two photographs meet in the picture. The seams were led to where two photographs agree,
    so this says how well the seams fit, and not how well the photographs agree elsewhere."""
    greys, chosen, solid = stack(), np.load(WORK / 'points.npy'), np.load(WORK / 'solid.npy')
    rows = []
    for y in range(step, HEIGHT - step, step):
        for x in range(step, WIDTH - step, step):
            if solid[y, x] < .5:
                continue
            here = chosen[y - step // 2:y + step // 2, x - step // 2:x + step // 2]
            pairs = np.concatenate([np.stack([here[1:], here[:-1]]).reshape(2, -1),
                                    np.stack([here[:, 1:], here[:, :-1]]).reshape(2, -1)], 1)
            pairs = np.sort(pairs[:, (pairs[0] != pairs[1]) & (pairs.max(0) < NONE)], 0)
            pairs, often = np.unique(pairs, axis=1, return_counts=True)
            tried = (compare(greys, y, x, *pair, .2) for pair in pairs[:, np.argsort(-often)].T)
            rows += [row for row in [next((row for row in tried if row), None)] if row]
    return rows


def anywhere(step=40):
    """The two photographs that show a place best, from cameras at least a metre apart, seam or no seam."""
    greys, best, rows = stack(), {}, []
    for number, name, d in sheets():
        a, b, p, q = d['box']
        full = np.full((HEIGHT // CELL, WIDTH // CELL), 99, 'f4')
        full[a // CELL:b // CELL, p // CELL:q // CELL] = np.minimum(price(name, d, CELL), 99)
        side = step // CELL
        best[number] = blocks(full[:HEIGHT // step * side, :WIDTH // step * side], side).max((1, 3))
    for j in range(1, HEIGHT // step - 1):
        for i in range(1, WIDTH // step - 1):
            order = [number for _, number in sorted((v[j, i], number) for number, v in best.items() if v[j, i] < 12)]
            at = [CAMERAS[NAMES[number]]['at'] for number in order[:6]]
            far = [two for two, place in zip(order[1:6], at[1:]) if hypot(*(place - at[0])[[0, 2]]) >= 1]
            tried = (compare(greys, j * step + step // 2, i * step + step // 2, order[0], two, 0) for two in far)
            rows += [row for row in [next((row for row in tried if row), None)] if row]
    return rows


def hollows(moved=0.):
    """The Sun is low, so a small crater is a dark patch. How far does the middle of that patch lie from
    the crater of the survey? With `moved` it asks at places so many metres beside the craters: as often
    as it finds a patch there, it finds one by chance."""
    grey, solid = np.load(WORK / 'joined.npy', 'r'), np.load(WORK / 'solid.npy')
    roll, rows, asked = np.random.default_rng(1969), [], 0
    for c in json.loads((HERE / 'land.json').read_text())['craters']:
        turn, d = roll.uniform(0, 2 * np.pi), c['d']
        x, z = c['x'] + moved * np.cos(turn), c['z'] + moved * np.sin(turn)
        half = max(1.5 * d, .5)
        n, j, i = (round(v * FINE) for v in (2 * half, z - half - NORTH, x - half - WEST))
        if not .18 <= d <= 1.4 or min(i, j) < 0 or j + n > HEIGHT * 2 or i + n > WIDTH * 2:
            continue
        if solid[j // 2:(j + n) // 2, i // 2:(i + n) // 2].min() < .9:
            continue
        asked += 1
        v = nd.gaussian_filter(grey[j:j + n, i:i + n].astype('f4'), max(.05 * d * FINE, .7))
        south, east = ((np.mgrid[:n, :n] + .5) / FINE).astype('f4')
        south, east = south + j / FINE + NORTH, east + i / FINE + WEST
        r = np.hypot(east - x, south - z) / d
        patches, _ = nd.label(v < .5 * np.median(v[(r > .8) & (r < 1.5)]))
        disc = np.pi / 4 * (FINE * d) ** 2
        area = np.bincount(patches.ravel()) / disc
        inside = np.bincount(patches[r < .5], minlength=len(area)) / disc
        inside[0] = 0
        k = inside.argmax()
        if inside[k] > .08 and .1 < area[k] < 1.8:  # larger: the shade of something else
            found = [float(v[patches == k].mean()) for v in (east, south)]
            rows.append(dict(what='crater ' + c['id'], kind='craters', wide=d, survey=[c['x'], c['z']],
                             read=[round(v, 2) for v in found], sure=c['metres']))
    return asked, rows


def middle(v):
    return dict(middle=round(float(np.median(v)), 1), nine_of_ten=round(float(np.percentile(v, 90)), 1), number=len(v))


if __name__ == '__main__':
    out = dict(shown=shown())
    print(json.dumps(out['shown'], indent=1))

    asked, craters = hollows()
    chance = [hollows(m) for m in (1, 1.5, 2, 2.5, 3)]
    out['small craters'] = dict(asked=asked, found=len(craters), asked_beside=sum(n for n, _ in chance),
                                found_beside=sum(len(r) for _, r in chance))
    table = json.loads((HERE / 'readings.json').read_text())['rows'] + craters
    print(f"\n{'place':34}{'survey':>16}{'picture':>16}   cm")
    for r in table:
        r['centimetres'] = round(100 * hypot(r['read'][0] - r['survey'][0], r['read'][1] - r['survey'][1]))
        print('%-34s%8.2f%8.2f%8.2f%8.2f%5d' % (r['what'], *r['survey'], *r['read'], r['centimetres']))
    kinds = {'all': []}
    for r in table:
        kinds['all'].append(r['centimetres'])
        kinds.setdefault(r['kind'], []).append(r['centimetres'])
        if 'first' in r:
            off = hypot(r['first'][0] - r['survey'][0], r['first'][1] - r['survey'][1])
            kinds.setdefault(r['kind'] + ', first reading', []).append(100 * off)
    out['centimetres beside the survey'] = {kind: middle(v) for kind, v in kinds.items()}
    out['places'] = table
    print(json.dumps([out['small craters'], out['centimetres beside the survey']], indent=1))

    out['centimetres between two photographs'] = {}
    for name, rows in (('where they meet in the picture', seams()), ('anywhere both show the ground', anywhere())):
        beside, alike = np.array([hypot(r[2], r[3]) for r in rows]), np.array([r[4] for r in rows])
        out['centimetres between two photographs'][name] = {'places': len(rows)} | {
            f'alike by more than {least}': middle(beside[alike > least]) for least in (.55, .7, .85)}
    print(json.dumps(out['centimetres between two photographs'], indent=1))
    (HERE / 'proof.json').write_text(json.dumps(out, indent=1))
