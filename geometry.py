"""The centres of the photographic mounts in walk/photographs.js in metres."""
import math
import numpy as np

HALF = [2.15,3.72,3.92,2.21,2.68,4.22,3.76,3.03,2.02,
        3.33,4.14,2.94,2.13,3.06,4.23,3.56,2.26,3.48]


def centre(i):
    if i == 1360:
        return [55.43,4.24,3.6]
    if not 0 <= i < 1360:
        raise IndexError(i)
    side = -1 if i < 680 else 1
    bay, slot = divmod(i % 680, 40)
    col, row = divmod(slot, 8)
    def wall(k):
        return side * (HALF[k] + (.43 * math.sin(k * 1.75) if side == 1 else 0))
    a, b = wall(bay), wall(bay+1)
    length = math.hypot(b-a, 2.6)
    t = .5 + (col-2) * (length-.175) / (5*length)
    x = a + (b-a)*t - .036*side*2.6/length
    z = -1.1 - (bay+t)*2.6 - .036*side*(b-a)/length
    y = .50 + .45*(7-row if (col+bay)%2 else row)
    return [8-z,y,3.6+x]


def neighbours(image, k):
    """Rank images by print index and mounts by slot index for stable ties."""
    n = len(image)
    pos = np.array([centre(i) for i in range(n)])
    distance = np.linalg.norm(pos[:,None] - pos[None,:], axis=2).round(6)
    np.fill_diagonal(distance, np.inf)
    cost = -image
    np.fill_diagonal(cost, np.inf)
    nearest = np.argsort(cost,kind="stable")[:,:k]
    physical = np.argsort(distance,kind="stable")[:,:k]
    return distance, nearest, physical


def measure(image, choices):
    n = len(image)
    distance, nearest, physical = neighbours(image, 10)
    hits = (nearest[:,:,None] == physical[:,None,:]).any(axis=2)
    edge = distance[np.arange(n),physical[:,-1]][:,None]
    tied = distance == edge
    room = 10 - (distance < edge).sum(axis=1)
    selected = distance[np.arange(n)[:,None],nearest]
    certain = (selected < edge).sum()
    options = (selected == edge).sum(axis=1)
    return dict(retained=int(hits.sum()), possible=n*10, none=int((~hits.any(axis=1)).sum()),
                tie_range=[int(certain + np.maximum(0,room+options-tied.sum(axis=1)).sum()),
                           int(certain + np.minimum(room,options).sum())],
                median_metres=[float(np.median(distance[np.arange(n),p]).round(3)) for p in choices])
