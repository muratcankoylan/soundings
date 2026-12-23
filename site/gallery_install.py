"""Apply the measured hang without changing a pixel or re-encoding a recording."""
from hashlib import sha256
import json

# These titles in the archive belong to the next picture, or leave out what else it shows.
# Checked against the photographs. The caption query was measured with the old ones.
TITLES = {
    'AS11-40-5882A': 'The shadow of Eagle',
    'AS11-40-5883': 'Stones beside the shadow of Eagle',
    'AS11-40-5884': 'The television camera and the shadow of the flag',
    'AS11-40-5886': 'An astronaut at Eagle’s equipment table, and the flag',
    'AS11-40-5916': 'The solar wind collector, and an astronaut walking past',
    **dict.fromkeys(('AS11-40-5927', 'AS11-40-5928', 'AS11-40-5929'),
                    'Eagle, and an astronaut at its equipment bay'),
    **dict.fromkeys(('AS11-40-5957', 'AS11-40-5958', 'AS11-40-5959'),
                    'The close-up camera beside a small crater'),
    # The near side: both stand at its eastern edge.
    'AS11-43-6483': 'Looking west from lunar orbit · Apollonius G',
    'AS11-43-6484': 'Looking west from lunar orbit · Mare Crisium, Picard',
}
# The Moon hid the Sun before the ship had reached it. NASA’s caption for these six says
# that they were taken on the way there: dvidshub.net/image/840057.
CORONA = tuple('AS11-42-' + n for n in ('6167', '6168', '6179', '6195', '6201', '6202'))
TITLES.update(dict.fromkeys(CORONA, 'The Sun’s corona behind the dark Moon, on the way out'))
# And these stand under another part of the journey than their own. 5847 and 5848 were
# taken through Eagle’s window, five hours before the walk: site/tranquility.json.
EVENTS = {**dict.fromkeys(CORONA, 'Outbound flight'),
          **dict.fromkeys(('AS11-40-5847', 'AS11-40-5848'), 'Tranquility Base')}


def apply(data, parts, plan):
    plates, lab, room = (json.loads(data[k]) for k in ('plates.json', 'lab/data.json', 'room.json'))
    rows, atlas = plates['rows'], lab['atlas']
    panel = room['panel']['voices']
    order = plan['order']  # wall slot -> original archive row
    n = len(rows)
    if (plan['schema'] != 1 or sorted(order) != list(range(n))
            or any(len(plan[k]) != n for k in ('rows', 'groups', 'preferred', 'ranks'))):
        raise ValueError('Expected one placement per original photograph')
    slot = {old: new for new, old in enumerate(order)}
    groups = [plan['phases'].index(EVENTS[row['frame']]) if row['frame'] in EVENTS else group
              for row, group in zip(rows, plan['groups'])]
    mounted, shelves, comparison = [], [], []
    a, b = atlas['a'], atlas['b']
    for i in order:
        row, shelf, record = rows[i], atlas['shelves'][i], plan['rows'][i]
        if (atlas['cells'][i] != [row['frame'], row['crop']] or
                any(row[k] != shelf[k] for k in ('sha', 'label', 'id'))):
            raise ValueError('Mismatched scan and label for ' + row['frame'])
        if row['frame'] in TITLES:
            row['label'] = shelf['label'] = TITLES[row['frame']]
        if row['frame'] in EVENTS:
            row['note'] = ' · '.join([EVENTS[row['frame']], *row['note'].split(' · ')[1:]])
        if not 0 <= groups[i] < len(plan['phases']):
            raise ValueError('Unknown mission phase')
        visual, title = record['visual'], record['title']
        first, second, third = record['case']
        if (len({first, second, third, i}) != 4 or visual[1] != 1 or title[2] != 1
                or i in (visual[0], title[0]) or bool(record['next']) != bool(shelf['next'])):
            raise ValueError('Invalid comparison for ' + row['frame'])
        links = [[slot[j], count, *ranks] for (j, count, *_), ranks
                 in zip(shelf['links'], record['geometry'], strict=True)]
        nxt = [slot[shelf['next'][0]], 0, *record['next']] if record['next'] else None
        if links:
            expected, support, *_ = min(shelf['links'], key=lambda link: (-link[1], link[0]))
            reason = 'overlap'
        elif nxt:
            expected, support, reason = shelf['next'][0], 0, 'next'
        else:
            expected, support, reason = visual[0], 0, 'visual'
        if first != expected:
            raise ValueError('Wrong first comparison for ' + row['frame'])
        mounted.append(dict(row, group=groups[i], partner=slot[first], reason=reason, support=support))
        comparison.append([slot[second], slot[third]])
        shelves.append(dict(shelf, image=[slot[visual[0]], 0, *visual[1:]],
                            mixed=[slot[title[0]], 0, *title[1:]], next=nxt, links=links))
    plates.update(rows=mounted, kernel='dinov2-small+siglip2-base-patch16-224',
                  groups=plan['phases'], captionQuery=True)
    parts['scans'] = [row['src'] for row in mounted]
    atlas.update(a=slot[a], b=slot[b], previous=order, captionQuery=True, shelves=shelves,
                 cells=[atlas['cells'][i] for i in order], ranks=[plan['ranks'][i] for i in order])
    lab['photo']['stats'].update(mixedRank=plan['ranks'][b][0], imageRank=plan['ranks'][b][1],
                                 mixedRankReverse=plan['reverse'][0], imageRankReverse=plan['reverse'][1],
                                 metres=plan['metres'])
    for key in ('image', 'mixed'):
        winner = mounted[shelves[slot[a]][key][0]]
        path = '/' + winner['frame'] + '.jpg'
        data['lab'+path] = data['media/'+winner['src']]
        lab['hashes'][path] = winner['sha']

    for i, choice in enumerate(plan['preferred']):
        if choice is not None and (not 0 <= choice < len(panel['voices']) or i not in panel['voices'][choice]['photos']):
            raise ValueError('Unreviewed transcript pairing')
    for v, voice in enumerate(panel['voices']):
        if slot[voice['anchor']] != voice['anchor']:
            raise ValueError('A listening station moved')
        voice.update(groups=sorted({groups[i] for i in voice['photos']}),
                     photos=[slot[i] for i in voice['photos']],
                     preference=[slot[i] for i, preferred in enumerate(plan['preferred']) if preferred == v])

    replacements = {}
    def store(name, obj):
        original = sha256(data[name]).hexdigest()
        data[name] = json.dumps(obj, separators=(',', ':'), sort_keys=True, ensure_ascii=False).encode()
        new = sha256(data[name]).hexdigest()
        replacements[original] = new
        return new

    panel['platesSha'] = room['files']['plates.json'] = store('plates.json', plates)
    store('comparison.json', comparison)
    store('lab/data.json', lab)
    store('room.json', room)
    return replacements
