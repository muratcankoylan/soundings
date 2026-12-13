"""Count access to previously accepted geometric links, preserving the starting print."""
from __future__ import annotations
from itertools import combinations
import json
from pathlib import Path
import sys


def coverage(rows):
    if not rows:
        raise ValueError('empty gallery')
    indices = set(range(len(rows)))
    rules = {name: set() for name in ('mixed', 'image', 'next', 'case')}
    known = set()
    for i, row in enumerate(rows):
        for name, targets in row.items():
            if name not in (*rules, 'links'):
                raise ValueError('unknown comparison')
            if any(type(j) is not int or j not in indices or j == i for j in targets):
                raise ValueError('invalid companion')
            if len(set(targets)) != len(targets):
                raise ValueError('duplicate companion')
        for name, selected in rules.items():
            if name != 'case' and len(row[name]) > 1:
                raise ValueError('one choice per method')
            selected.update((i,j) for j in row[name])
        known.update((i,j) for j in row['links'])
    if not known or any((j,i) not in known for i,j in known):
        raise ValueError('geometric links must be present in both directions')

    def counts(edges):
        hits = known & edges
        return dict(directed=len(hits), starts=len({i for i,_ in hits}),
                    pairs=len({tuple(sorted(edge)) for edge in hits}))

    result = {'prints':len(rows), 'geometry':counts(known)}
    for size in range(1,len(rules)+1):
        for group in combinations(rules,size):
            result['+'.join(group)] = counts(set().union(*(rules[name] for name in group)))
    return result


if __name__=='__main__':
    path = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent/'examples/pairs.json'
    print(json.dumps(coverage(json.loads(path.read_text())),indent=2))
