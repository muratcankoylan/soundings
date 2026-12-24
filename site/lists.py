"""The plain lists behind “Every single one” on the page credits/. Number, title, original.

They are made from the same files that the museum itself reads, so that nothing is said
twice. No picture and no script: a school with a slow line gets one of them in a second."""
from html import escape
from itertools import groupby
from pathlib import Path
import json
import re

SITE = Path(__file__).parent
text = lambda s: escape(s, quote=False)
link = lambda url, words: f'<a href="{escape(url)}">{text(words)}</a>'


def page(title, lead, body):
    """Head and foot come from the page that leads here."""
    top, rest = (SITE/'credits.html').read_text(encoding='utf-8').split('<main id="main">')
    top = re.sub(r'<meta (?:property="og:|name="(?:description|twitter:card)")[^>]*>\n', '', top)
    top = top.replace('<title>', f'<meta name="description" content="{escape(lead.split(". ")[0])}.">\n<title>', 1)
    top, n = re.subn(r'<title>[^<]*</title>', f'<title>{text(title)} · Soundings</title>', top)
    if n != 1:
        raise ValueError('The credits page has no title')
    return (f'{top}<main id="main">\n<div class="wrap list">\n<p><a href="./#who">What is real here</a></p>\n<h1>{text(title)}</h1>\n<p>{lead}</p>\n'
            f'{body}</div>\n</main>{rest.split("</main>")[1]}').encode()


def section(name, title, rows, note=''):
    return f'<h2 id="{escape(name)}">{text(title)}</h2>\n{note}<ul>\n' + ''.join(f'<li>{row}\n' for row in rows) + '</ul>\n'


def inside(parts):
    return '<nav aria-label="On this page">' + ' '.join(link('#' + name, title) for name, title in parts) + '</nav>\n'


def photographs(plates, credits):
    original = lambda row: credits.get(key := row['src'].rsplit('.', 1)[0]) or credits[key.replace('record-witness-', 'record-witness-source-')]
    def roll(row):
        found = re.match(r'AS11-(\d\d)', row['frame'])
        return ('m' + found[1], 'Magazine ' + found[1]) if found else ('ground', 'On Earth')
    rows = sorted(plates, key=lambda r: (not r['frame'].startswith('AS11'), r['frame']))
    parts = [(name, [link(original(r)['url'], r['frame']) + ' ' + text(r['label']) for r in group]) for name, group in groupby(rows, roll)]
    return page('Every single photograph', f'{len(rows):,} photographs hang in the museum. A number opens the original, at NASA or at the Lunar and Planetary Institute. That can be a large file.',
                inside([name for name, _ in parts]) + ''.join(section(*name, group) for name, group in parts))


def recordings(tapes):
    # HR1 and HR2 are the two recorders of Mission Control. Each wrote about thirty tracks at once.
    def one(tape):
        # From and to stand in the name of the file: …_01-56-10_09-56-10-…
        hours = re.search(r'_(\d\d)-(\d\d)-\d\d_(\d\d)-(\d\d)-\d\d', tape['id'])
        # The page of the archive has a player. The file itself is hours long.
        where = re.sub(r'/download/([^/]+)/.*', r'/details/\1', tape['url'])
        return link(where, tape['tape'] + (', {}:{} to {}:{}'.format(*hours.groups()) if hours else ''))
    tapes = sorted(tapes, key=lambda t: (t['channel'], t['tape'], t['id']))
    rows = lambda recorder: [f'<b>{text(channel)}</b> ' + ' · '.join(map(one, group))
                             for channel, group in groupby((t for t in tapes if t['channel'].startswith(recorder)), lambda t: t['channel'])]
    channels = len({t['channel'] for t in tapes})
    return page('Every single recording', f'{len(tapes)} recordings from {channels} channels of Mission Control. Each link opens the whole tape at the Internet Archive, where you can listen to it. The hours are those in the name of the file.',
                ''.join(section(name.lower(), 'Recorder ' + name[2:], rows(name)) for name in ('HR1', 'HR2')))


def film(shots, credits):
    source = {c['credit']: c['url'] for c in credits.values()}
    def original(credit):
        number = re.search(r'SVS (\d+)', credit)
        return f'https://svs.gsfc.nasa.gov/{number[1]}/' if number else source.get(credit)
    parts = []
    for n, (credit, group) in enumerate(groupby(sorted(shots, key=lambda s: s['credit']), lambda s: s['credit'])):
        note = f'<p>{link(original(credit), "The original at NASA")}</p>\n' if original(credit) else ''
        parts.append(section(f'film-{n+1}', credit.replace('NASA/', 'NASA ').replace(' · ', ', '),
                             [link('../museum' + s['url'], f'{s["duration"]:.0f} seconds') + ' ' + text(s['text']) for s in group], note))
    return page('Every single shot', f'{len(shots)} shots of film run in the museum. The seconds open a shot as it runs there.', ''.join(parts))


def lists(assets):
    read = lambda name: json.loads(assets['museum/' + name])
    credits = read('credits.json')
    return {'credits/photographs.html': photographs(read('plates.json')['rows'], credits),
            'credits/recordings.html': recordings(read('radio/sources.json')),
            'credits/film.html': film(read('films.json')['shots'], credits)}
