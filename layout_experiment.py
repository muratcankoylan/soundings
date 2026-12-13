"""Compare image neighbours with a gallery, shuffled walls and a three-axis PCA view."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np

from geometry import neighbours
from replay import cosine, DATA, require


def image_ranks(nearest):
    """rank[a,b] is the zero-based visual rank of b for a, capped at the largest k."""
    n, k = nearest.shape
    rank = np.full((n, n), k, dtype=np.int32)
    rank[np.arange(n)[:, None], nearest] = np.arange(k)
    return rank


def retained(rank, physical, placement, sizes):
    """placement[slot] is a print. Count both directions of a mutual match."""
    scores = rank[placement[:, None], placement[physical]]
    return [int(np.count_nonzero(scores[:, :k] < k)) for k in sizes]


def mount_ties(distance, nearest, physical, k):
    """Vary the last physical slots per print, keeping the image ranking fixed."""
    rows = np.arange(len(distance))[:, None]
    cutoff = distance[rows, physical[:, k-1:k]]
    tied = (distance == cutoff).sum(axis=1)
    slots = k - (distance < cutoff).sum(axis=1)
    selected = distance[rows, nearest[:, :k]]
    certain = (selected < cutoff).sum()
    hits = (selected == cutoff).sum(axis=1)

    # A uniform draw without replacement includes each tied mount with
    # probability slots / tied. The bounds fill the slots with misses or hits first.
    return dict(mounts=int(np.count_nonzero(tied > slots)),
                low=int(certain + np.maximum(0, slots - (tied - hits)).sum()),
                high=int(certain + np.minimum(slots, hits).sum()),
                expected=float(certain + (hits * slots / tied).sum()))


def shuffles(groups, draws, seed):
    # The last photograph is the fixed end wall, even in the unrestricted arm.
    rng = np.random.default_rng(seed)
    slots = np.arange(len(groups))
    movable = slots[:-1]
    blocks = [movable[groups[:-1] == group] for group in np.unique(groups[:-1])]
    for _ in range(draws):
        free = slots.copy()
        free[:-1] = rng.permutation(movable)
        grouped = slots.copy()
        for block in blocks:
            grouped[block] = rng.permutation(block)
        yield free, grouped


def compare(image, groups, sizes=(1, 5, 10, 20, 50), draws=256, seed=361):
    n = len(groups)
    require(image.shape == (n, n) and np.isfinite(image).all(), 'image score matrix')
    require(len(sizes) and min(sizes) > 0 and max(sizes) < n and draws > 0, 'layout parameters')
    distance, nearest, physical = neighbours(image, max(sizes))
    rank = image_ranks(nearest)
    actual = retained(rank, physical, np.arange(n), sizes)
    runs = np.array([[retained(rank, physical, placement, sizes) for placement in pair]
                     for pair in shuffles(groups, draws, seed)])

    def summary(column):
        return dict(mean=round(float(column.mean()), 3),
                    low=int(column.min()), high=int(column.max()))

    report = dict(prints=n, draws=draws, seed=seed, results=[
        dict(k=k, links=n*k, installed=actual[i],
             within=summary(runs[:, 1, i]), free=summary(runs[:, 0, i]),
             ties=mount_ties(distance, nearest, physical, k))
        for i, k in enumerate(sizes)
    ])
    if 10 in sizes:
        # One count per mount for the figure, without exporting the neighbours or vectors.
        hits = rank[np.arange(n)[:, None], physical[:, :10]] < 10
        report['wall'] = hits.sum(axis=1).tolist()
    return report


def projection(vectors, sizes):
    """Compare distances in the film's 3D cloud with full image cosine ranks."""
    x = np.asarray(vectors, dtype=np.float64)
    require(x.ndim == 2 and min(x.shape) >= 3, 'expected a matrix with at least three axes')
    n, dims = x.shape
    require(len(sizes) and 0 < min(sizes) <= max(sizes) < n, 'projection cutoffs')
    norm = np.linalg.norm(x, axis=1, keepdims=True)
    require(np.isfinite(norm).all() and (norm > 0).all(), 'invalid image vector')
    unit = x / norm
    centred = unit - unit.mean(axis=0)
    eig, basis = np.linalg.eigh(centred.T @ centred)
    require(eig.sum() > 0 and (unit != unit[0]).any(), 'constant image vectors')
    # Keep axis scales. Unit-normalizing again would change the distances in the cloud.
    xyz = centred @ basis[:, -3:]
    distance = np.linalg.norm(xyz[:, None] - xyz[None, :], axis=2)

    def nearest(cost):
        np.fill_diagonal(cost, np.inf)
        return np.argsort(cost, kind='stable')[:, :max(sizes)]

    rank = image_ranks(nearest(-(unit @ unit.T)))
    counts = retained(rank, nearest(distance), np.arange(n), sizes)
    return dict(dimensions=dims, variance=(eig[-3:][::-1] / eig.sum()).round(8).tolist(),
                retained={str(k): count for k, count in zip(sizes, counts)})


def run(directory):
    meta = json.loads((directory / 'catalogue.json').read_text(encoding='utf-8'))
    features = directory / 'features.npz'
    require(hashlib.sha256(features.read_bytes()).hexdigest() == meta['features_sha256'],
            'feature checksum')
    rows = meta['prints']
    require(len(rows) == 1361 and rows[-1]['frame'] == 'AS11-44-6674', 'unexpected gallery')
    with np.load(features, allow_pickle=False) as arrays:
        vectors = arrays['image']
        require(vectors.shape == (len(rows), 512), 'unexpected image dimensions')
        result = compare(cosine(vectors), np.array([row['group'] for row in rows]))
        result['projection'] = projection(vectors, [row['k'] for row in result['results']])
    result['examples'] = {row['frame']: i for i, row in enumerate(rows)
                          if row['frame'] in ('AS11-40-5930', 'AS11-40-5931', 'AS11-44-6674')}
    require(len(result['examples']) == 3, 'missing example')
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data', type=Path, default=DATA,
                        help='Optional research packet directory containing catalogue and feature files')
    args = parser.parse_args()
    if not (args.data / 'catalogue.json').is_file():
        parser.error('The full replay needs the research packet listed in DATA.md.')
    print(json.dumps(run(args.data), indent=2))
