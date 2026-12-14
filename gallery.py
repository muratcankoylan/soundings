"""Recompute the gallery plan from the original installation and four feature matrices."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np

from coverage_pairs import coverage
from geometry import centre


def packed(obj):
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode() + b'\n'


def unit(x, shape):
    if x.shape != shape or not np.isfinite(x).all():
        raise ValueError('Unexpected feature matrix')
    x = x.astype(np.float64)
    n = np.linalg.norm(x, axis=1, keepdims=True)
    if (n == 0).any():
        raise ValueError('Empty vector')
    return x / n


def rank(scores):
    """Index zero always means the query, even for a text-to-image search."""
    np.fill_diagonal(scores, np.inf)
    return np.argsort(np.argsort(-scores, kind='stable'), kind='stable')


def phase(row):
    note = row['note'].split(' · ')[0]
    if row['frame'] in ('USN-A11-SPLASH', 'S69-41567'):
        return 'Recovery'
    if row['frame'].startswith('S69'):
        return 'On Earth'
    if note.startswith('Landing-site'):
        return 'Tranquility Base'
    return {
        'event only, unknown exposure MET': 'Exposure time unknown',
        'Earth departure and outward flight': 'Outbound flight',
        'Lunar approach and orbit': 'Lunar approach',
        'Lunar orbit before separation': 'Lunar orbit',
        'Eagle separates from Columbia': 'Separation',
    }.get(note, note)


PHASES = ['Moonwalk', 'Tranquility Base', 'Rendezvous', 'Lunar departure',
          'Outbound flight', 'Earth departure', 'Lunar approach', 'Lunar orbit',
          'Separation', 'Eagle before landing', 'Return to Earth', 'On Earth', 'Recovery', 'Exposure time unknown']


def arrange(rows, atlas, voices, visual, semantic):
    """Fill the serpentine columns. Keep sound sources at their physical receivers."""
    fixed = {v['anchor'] for v in voices}
    phases = np.array([PHASES.index(phase(row)) for row in rows])
    available = set(range(len(rows))) - fixed
    seed = atlas['a']
    if phases[seed] != 0 or atlas['b'] not in [p[0] for p in atlas['shelves'][seed]['links']]:
        raise ValueError('Check the opening overlap')
    order = []
    last = None
    for slot in range(len(rows)):
        if slot in fixed:
            order.append(slot)
            continue
        group = min(phases[i] for i in available)
        pool = [i for i in available if phases[i] == group]
        if last is None:
            take = seed
        elif phases[last] != group:
            take = min(pool, key=lambda j: rows[j]['frame'])
        else:
            ties = {p[0]: p[1] for p in atlas['shelves'][last]['links']}
            # An observed overlap comes first. Otherwise prefer a short step
            # in both image rankings. Stable IDs resolve equal scores.
            take = min(pool, key=lambda j: (-ties.get(j, 0), visual[last,j]+semantic[last,j], j))
        order.append(take)
        available.remove(take)
        last = take
    return order, phases.tolist()


def case(first, visual, caption):
    used = {first}
    result = [first]
    for scores in (visual, caption):
        candidate = next(int(j) for j in np.argsort(scores) if scores[j] and j not in used)
        result.append(candidate)
        used.add(candidate)
    return result


def distances(order, visual, edges):
    pos = np.array([centre(i) for i in range(len(order))])[np.argsort(order)]
    d = np.linalg.norm(pos[:,None] - pos[None,:], axis=-1).round(6)
    np.fill_diagonal(d, np.inf)
    # Mount number, rather than record ID, decides distance ties.
    mounts = np.asarray(order)[np.argsort(d[:,order], kind='stable')[:,:10]]
    kept = np.take_along_axis(visual, mounts, axis=1) <= 10
    return dict(visual=int(kept.sum()), none=int((~kept.any(axis=1)).sum()),
                overlapMetres=round(float(np.median([d[i,j] for i,j in edges])), 3),
                near=sum(int(d[i,j] <= 1) for i,j in edges))


def plan(plates, lab, voices, arrays):
    rows, atlas = plates['rows'], lab['atlas']
    n = len(rows)
    if [r['frame'] for r in rows] != [c[0] for c in atlas['cells']]:
        raise ValueError('Atlas mismatch')
    dino = unit(arrays['dino-full'], (n,384))
    siglip = unit(arrays['siglip2-default'], (n,768))
    titles = unit(arrays['features'], (n,768))
    radio = unit(arrays['radio'], (len(voices),768))
    visual = rank(dino @ dino.T)
    semantic = rank(siglip @ siglip.T)
    caption = rank(titles @ siglip.T)
    order, groups = arrange(rows, atlas, voices, visual, semantic)
    source, target = atlas['a'], atlas['b']
    where = np.argsort(order)
    features = []
    access = []
    edges = set()
    for i, shelf in enumerate(atlas['shelves']):
        def ranks(j):
            return [int(visual[i,j]),int(caption[i,j])]
        def match(j):
            return [j, *ranks(j)]
        links = sorted(shelf['links'], key=lambda item: (-item[1], item[0]))
        edges.update((min(i,p[0]), max(i,p[0])) for p in links)
        nxt = shelf['next']
        image = int(np.argmin(np.where(visual[i] == 0, n, visual[i])))
        text = int(np.argmin(np.where(caption[i] == 0, n, caption[i])))
        first = links[0][0] if links else nxt[0] if nxt else image
        picks = case(first, visual[i], caption[i])
        features.append(dict(case=picks, visual=match(image), title=match(text),
                             next=ranks(nxt[0]) if nxt else None, geometry=[ranks(p[0]) for p in shelf['links']]))
        access.append(dict(case=picks, image=[image], mixed=[text],
                           next=[nxt[0]] if nxt else [], links=[p[0] for p in links]))
    # Use the transcript only among already reviewed thematic candidates.
    eligible = [[] for _ in rows]
    for v, voice in enumerate(voices):
        for i in voice['photos']:
            eligible[i].append(v)
    scores = siglip @ radio.T
    preferred = [max(vs, key=lambda v: scores[i,v]) if len(vs)>1 else None for i,vs in enumerate(eligible)]
    anchor = [[int(caption[source,j]),int(visual[source,j])] for j in range(n)]
    a, b = (np.array(centre(int(where[i]))) for i in (source,target))
    return dict(schema=1, order=order, groups=groups, phases=PHASES, rows=features, preferred=preferred,
                ranks=anchor, reverse=[int(caption[target,source]),int(visual[target,source])],
                metres=round(float(np.linalg.norm(a-b)), 5), access=coverage(access),
                before=distances(list(range(n)),visual,edges), after=distances(order,visual,edges),
                vectors={k:sha256(x.tobytes()).hexdigest() for k,x in arrays.items()})


def projection(plates, features, order):
    """Project mounted prints onto three PCs, preserving full-space links."""
    x = unit(features, (1361, 384))
    neighbours = np.argsort(rank(x @ x.T))[:, 1:3]
    slot = np.argsort(order)
    centred = x[order] - x.mean(axis=0)
    values, vectors = np.linalg.eigh(centred.T @ centred)
    axes = vectors[:, -3:][:, ::-1]
    # Fix each arbitrary eigenvector sign to keep the camera orientation stable.
    axes *= np.sign(axes[np.abs(axes).argmax(axis=0), np.arange(3)])
    xyz = (centred @ axes).round(5).tolist()
    rows = [[plates['rows'][j]['frame'], *xyz[i], *np.round(centre(i), 4).tolist(),
             *slot[neighbours[j]].tolist()] for i, j in enumerate(order)]
    return rows, float(values[-3:].sum() / values.sum())


def generate(archive, directory, projection_path=None):
    with ZipFile(archive) as z:
        plates, lab, room = [json.loads(z.read(key)) for key in ('plates.json','lab/data.json','room.json')]
    arrays = {name:np.load(directory/(name+'.npy'), allow_pickle=False)
              for name in ('dino-full','siglip2-default','features','radio')}
    result = plan(plates, lab, room['panel']['voices']['voices'], arrays)
    if projection_path is not None:
        rows, fraction = projection(plates, arrays['dino-full'], result['order'])
        projection_path.write_bytes(packed(rows))
        print(f'Variance in the first three components {fraction:.3%}')
    return result


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('archive', type=Path)
    cli.add_argument('features', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--projection', type=Path, help='Write the film preview coordinates and links')
    args = cli.parse_args()
    if args.projection and args.projection.resolve() == args.output.resolve():
        cli.error('Use separate paths for the projection and gallery plan')
    args.output.write_bytes(packed(generate(args.archive, args.features, args.projection)))
