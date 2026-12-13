"""Reconstruct the placement and three comparisons for every print. No model downloads."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from geometry import measure

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
BANKS = ((0, 3, 4, 8, 5, 11), (7, 6, 2, 9, 10, 1))


def require(ok, message):
    if not ok:
        raise ValueError(message)


def cosine(x):
    norm = np.linalg.norm(x, axis=1, keepdims=True)
    require(np.isfinite(x).all() and (norm > 0).all(), "invalid feature row")
    x = x / norm
    return x @ x.T


def assign(records, seeds, sim):
    # Group membership and the order within each group are separate decisions.
    score = np.stack([sim[:, g].max(axis=1) for g in seeds], axis=1)
    membership = score.argmax(axis=1)
    for i, record in enumerate(records):
        if record["override"] is not None:
            membership[i] = record["override"]
    forced = set()
    for group, anchors in enumerate(seeds):
        membership[anchors] = group
        forced.update(anchors)
    require(len(forced) == 36, "missing or repeated landmark")
    return membership, score, forced


def arrange(records, seeds, sim):
    membership, score, forced = assign(records, seeds, sim)
    ordered = []
    for group, anchors in enumerate(seeds):
        rest = [i for i in np.flatnonzero(membership == group) if i not in forced]
        order = list(anchors)
        prev = anchors[0]
        while rest:
            priority = sim[prev, rest] + .12 * score[rest, group]
            prev = rest.pop(int(priority.argmax()))
            order.append(prev)
        ordered.append(order)
    end = next(i for i,r in enumerate(records) if r["id"] == "record-photo-as11-44-6674")
    banks = [[i for g in bank for i in ordered[g]
              if records[i]["kind"] == "photo" and i != end] for bank in BANKS]
    require(list(map(len,banks)) == [680,680], "bank sizes")
    return np.array(banks[0] + banks[1] + [end]), membership


def best(sim, allowed):
    require(allowed.any(axis=1).all(), "no eligible comparison")
    return np.where(allowed, sim, -np.inf).argmax(axis=1)


def compare(hybrid, image, groups, keys):
    i = np.arange(len(groups))
    same = np.equal.outer(groups, groups)
    np.fill_diagonal(same, False)
    original = best(hybrid, same)
    valid = np.not_equal.outer(keys, keys)
    valid[i, original] = False
    visual = best(image, valid)
    valid[i, visual] = False
    across = best(image, valid & ~same)
    return original, visual, across


def audit(meta, matrices, focus):
    joint = cosine(matrices["joint"])
    full = .77 * joint + .23 * cosine(matrices["lexical"])
    rows = meta["prints"]
    order, membership = arrange(meta["records"], meta["seeds"], full)
    require(order.tolist() == [r["row"] for r in rows], "layout changed")
    groups = membership[order]
    require(groups.tolist() == [r["group"] for r in rows], "membership changed")
    # Keep the same examples, document overrides and row order. The joint
    # representation still contains captions when the lexical term is absent.
    alternate, _, _ = assign(meta["records"], meta["seeds"], joint)
    changed = np.count_nonzero(groups != alternate[order])
    keys = np.array([r["key"] for r in rows])
    hybrid = full[np.ix_(order,order)]
    image = cosine(matrices["image"])
    choices = compare(hybrid, image, groups, keys)
    require(np.stack(choices,axis=1).tolist() == [r["choices"] for r in rows], "partner drift")
    mask = np.zeros(len(rows),dtype=np.int32)
    for k, motif in enumerate(meta["motifs"]):
        mask[np.isin(keys, motif["label_keys"])] |= 1 << k
        require(mask[motif["anchor"]] & (1 << k), "lost exhibit anchor")
    linked = mask != 0
    def describe(p):
        shared = (mask & mask[p]) != 0
        same = keys == keys[p]
        return dict(shared=int(shared.sum()), same_title=int(same.sum()),
                    linked_same_title=int((linked & same).sum()),
                    shared_different_title=int((shared & ~same).sum()),
                    distinct_companions=len(set(p)), max_reuse=int(np.bincount(p).max()))
    n = len(rows)
    nonself = ~np.eye(n,dtype=bool)
    diff = np.not_equal.outer(keys, keys)
    original, visual, across = choices
    # A paired comparison keeping the eligibility set identical for both scores.
    tests = dict(installed=original, image_alternative=visual, other_group=across,
                 image_unrestricted=best(image,nonself),
                 hybrid_different_title=best(hybrid,diff), image_different_title=best(image,diff))
    tests = {k:describe(p) for k,p in tests.items()}
    rng = np.random.default_rng(361)
    null = []
    for _ in range(256):
        shuffled = rng.permutation(mask)
        constrained = mask.copy()
        for g in np.unique(groups):
            k = np.flatnonzero(groups == g)
            constrained[k] = rng.permutation(mask[k])
        null.append([int(np.count_nonzero(m & m[original])) for m in (shuffled,constrained)])
    places = {p["frame"]:i for i,p in enumerate(rows)}
    require(focus in places,"unknown frame")
    a = places[focus]
    subject = groups[a]
    seeds = meta["seeds"][subject]
    winner = seeds[int(full[order[a], seeds].argmax())]
    grouping = dict(subject=meta["groups"][subject], example=meta["records"][winner]["id"],
                    score=round(float(full[order[a], winner]), 6),
                    joint_only_subject=meta["groups"][alternate[order[a]]],
                    changed_prints=int(changed))
    def pair(p):
        b = int(p[a])
        return dict(frame=rows[b]["frame"], hybrid=round(float(hybrid[a,b]),6),
                    image=round(float(image[a,b]),6), group=meta["groups"][groups[b]])
    return dict(spatial=measure(image,choices), prints=n, linked=int(linked.sum()), links=sum(int(m).bit_count() for m in mask),
                trials=tests, shuffle_mean=np.mean(null,axis=0).round(3).tolist(),
                shuffle_max=np.max(null,axis=0).tolist(),
                frame=focus, grouping=grouping, companions=list(map(pair,choices)),
                possible_cues=[m["id"] for k,m in enumerate(meta["motifs"]) if mask[a] & (1<<k)])


def replay(frame="AS11-44-6674"):
    if not (DATA/'catalogue.json').is_file() or not (DATA/'features.npz').is_file():
        raise FileNotFoundError("This replay requires the separate research packet. See DATA.md.")
    meta = json.loads((DATA/"catalogue.json").read_text(encoding="utf-8"))
    path = DATA/"features.npz"
    require(hashlib.sha256(path.read_bytes()).hexdigest() == meta["features_sha256"], "feature checksum")
    with np.load(path, allow_pickle=False) as features:
        return audit(meta, features, frame)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--frame", default="AS11-44-6674")
    print(json.dumps(replay(parser.parse_args().frame), indent=2))
