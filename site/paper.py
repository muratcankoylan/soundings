"""Public reading edition. Embed only reviewed illustrations and derived charts."""
from html import escape, unescape
from pathlib import Path
from subprocess import check_output
from urllib.parse import urlsplit
import json
import re


REPO = 'https://github.com/muratcankoylan/soundings'
FIGURES = {
    'museum': ('01', '702', 'Floor plan', 'A print crosses the passage by its archive ID.'),
    'access': ('06', '240', 'Pair coverage', 'The original case, then frame order, then two similarity rankings.'),
}


# Keep the long-form paper URLs on the sections and the old homepage URLs
# on their headings. The interactive figures retain their original IDs.
BOOKMARKS = {
    'how-the-archive-became-a-room': 'layout',
    'would-three-dimensions-work-better': 'projection',
    'what-972-actually-measured': 'titles',
    'what-the-next-frame-knew': 'pairs',
    'what-did-the-walk-make-reachable': 'cases',
    'hearing-a-line-the-caption-missed': 'radio',
    'what-happens-when-the-film-changes': 'film',
}


def diagram(match):
    key, alt = match.groups()
    number, height, title, caption = FIGURES[key]
    url = f'../docs/{key}.svg'
    return f'''<figure id="{key}">
<a class="enlarge" aria-label="Enlarge figure {number}. {alt}" href="{url}">
<img width="1080" height="{height}" alt="{alt}" src="{url}">
<span aria-hidden="true">Enlarge <b>↗</b></span></a>
<figcaption><span>Fig. {number}</span> <strong>{title}.</strong> {caption}</figcaption>
</figure>'''


def external(match):
    href = unescape(match[1])
    parts = urlsplit(href)
    if parts.scheme != 'https' or not parts.hostname or parts.username or parts.password:
        raise ValueError('Expected a public HTTPS citation')
    if href in {'https://muratcankoylan.github.io/soundings/museum/',
                'https://muratcankoylan.github.io/soundings/demo/'}:
        return '<a href="../' + parts.path.split('/')[-2] + '/"'
    return '<a rel="noreferrer" href="' + escape(href, quote=True) + '"'


def frontispiece():
    # The arcs indicate the direction of travel, without implying an orbital reconstruction.
    return '''<svg class="journey" viewBox="0 0 406 246" role="img" aria-labelledby="journey-title">
<title id="journey-title">The recording comes from the descent to the Moon. The photograph comes from the return to Earth.</title>
<defs>
  <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
    <path d="M1 0V4" stroke="currentColor" stroke-width="1.3"/>
  </pattern>
  <clipPath id="night"><path d="M0 -65A65 65 0 1 1 0 65A36 65 0 0 0 0 -65Z"/></clipPath>
</defs>
<g fill="none" stroke="currentColor" transform="translate(79 123) rotate(-23)">
  <circle r="75" stroke-dasharray="1 4.236" stroke-width="2.6"/>
  <circle r="65" fill="url(#hatch)" stroke-width="1.5"/>
  <circle r="65" clip-path="url(#night)" fill="currentColor"/>
  <g stroke="var(--paper)" stroke-width=".9" clip-path="url(#night)">
    <ellipse rx="55" ry="65"/><ellipse rx="22" ry="65"/>
    <path d="M0 -65V65M-65 0H65M-59 -27H59M-59 27H59M-41 -51H41M-41 51H41"/>
  </g>
</g>
<g fill="none" stroke="currentColor" transform="translate(366 123)">
  <circle r="36" stroke-dasharray="1 4.14"/>
  <circle r="28" fill="url(#hatch)"/>
  <path d="M-13 -25A28 28 0 0 0 13 25Q-22 9 -13 -25" fill="currentColor"/>
  <circle cx="6" cy="-11" r="6"/><circle cx="13" cy="6" r="3"/><circle cx="-2" cy="11" r="5"/>
</g>
<g fill="none" stroke="var(--rust)" stroke-width="1.6">
  <path d="M121 59Q251 -9 349 91M345 151Q234 244 121 187"/>
  <path d="M332 85L349 91 342 74M138 187L121 187 132 200"/>
</g>
<g text-anchor="middle">
  <text x="221" y="15">Lunar descent · HR1.15</text>
  <text x="218" y="237">Return · AS11-44-6674</text>
</g>
</svg>'''


def title_split(source):
    # Use the counts in the first paragraph above the breakdown marker. Do not
    # infer matches from the rounded percentage in the section heading.
    chapter = source.split('<!-- breakdown -->')[0].rsplit('\n## ', 1)[-1]
    paragraph = chapter.partition('\n\n')[2].partition('\n\n')[0]
    counts = re.findall(r'(?<![\d.])\b\d+\b(?![.%])', paragraph)
    if len(counts) != 3:
        raise ValueError('Expected total, shared theme and same title counts')
    total, shared, identical = map(int, counts)
    if not total or not 0 <= identical <= shared <= total:
        raise ValueError('Review the title and radio counts')
    rows = [(identical, 'Identical title'),
            (shared - identical, 'Other title, same theme'),
            (total - shared, 'No shared theme')]
    bars = ''.join(f'<rect x="{x}" width="{n}" height="1"/>'
                   for x, (n, _) in zip((0, identical, shared), rows))
    labels = ''.join(f'<li><strong>{n}</strong> {label}</li>' for n, label in rows)
    return f'''<div class="split" role="group" aria-labelledby="split-title">
<p id="split-title">First companion for {total} prints</p>
<svg aria-hidden="true" viewBox="0 0 {total} 1" preserveAspectRatio="none">{bars}</svg>
<ul>{labels}</ul>
</div>'''


def render(source: str, tables: dict) -> str:
    measurements = json.dumps(tables, allow_nan=False, separators=(',', ':')).replace('<', r'\u003c')
    split = title_split(source)
    templates = Path(__file__).with_name('figures.html').read_text(encoding='utf-8')
    figures = re.findall(r'<template id="([a-z]+)">(.*?)</template>', templates, re.S)
    if [key for key, _ in figures] != ['wall', 'comparison', 'alignment', 'coverage', 'signal', 'listening']:
        raise ValueError('Review the interactive figures')
    # Keep raw HTML disabled in the Markdown. Insert the reviewed fragments
    # only after validating its citations and static illustrations.
    for key, _ in figures:
        source = source.replace(f'<!-- {key} -->', f'FIGURE-{key}')
    source = source.replace('<!-- breakdown -->', 'TITLE-SPLIT')
    source = re.sub(r'^<!-- [a-z]+ -->\s*$', '', source, flags=re.M)
    body = check_output(['pandoc', '-f', 'gfm-raw_html', '-t', 'html5', '--wrap=none', '--section-divs'],
                        input=source.encode()).decode()
    opening = re.match(r'<section [^>]+>\s*<h1>([^<]+)</h1>\s*<p><em>([^<]+)</em></p>', body)
    if not opening or not body.rstrip().endswith('</section>'):
        raise ValueError('Expected the paper title and edition line')
    title, edition = opening.groups()
    body = body[opening.end():].rstrip().removesuffix('</section>')
    body = re.sub(r'<a href="([^"]+)"', external, body)
    body = re.sub(r'<p><img src="docs/([a-z]+)\.svg" alt="([^"]+)"\s*/?></p>', diagram, body)
    if sorted(re.findall(r'<img [^>]*src="([^"]+)"', body)) != sorted(f'../docs/{k}.svg' for k in FIGURES):
        raise ValueError('Review the paper illustrations')
    if body.count('<p>TITLE-SPLIT</p>') != 1:
        raise ValueError('Expected one radio theme breakdown')
    body = body.replace('<p>TITLE-SPLIT</p>', split)
    body = body.replace(' style="text-align: right;"', ' class="number"')
    body = body.replace('<th>', '<th scope="col">').replace('<th class=', '<th scope="col" class=')
    body = re.sub(r'<td>AS11-([0-9]{2}-[0-9]{4})</td>', r'<td class="record">AS11-\1</td>', body)
    body = body.replace('<table>', '<div class="table"><table>').replace('</table>', '</table></div>')
    body = body.replace('<blockquote>\n<p>Pair score =', '<blockquote class="formula">\n<p>Pair score =')
    body = body.replace('</blockquote>', '<cite><a href="#hearing-a-line-the-caption-missed">'
                        'HR1.15 · Transcript 102:38:20 <span aria-hidden="true">↓</span>'
                        '</a></cite></blockquote>', 1)
    body = body.replace('frame AS11-44-6674', 'frame <a rel="noreferrer" href="https://eol.jsc.nasa.gov/'
                        'SearchPhotos/photo.pl?mission=AS11&amp;roll=44&amp;frame=6674">AS11-44-6674</a>', 1)
    pattern = r'<section id="([a-z0-9-]+)" class="level2">\s*<h2>([^<]+)</h2>'
    sections = re.findall(pattern, body)
    if len(sections) != body.count('<h2>') or not sections:
        raise ValueError('Section navigation is incomplete')
    links = [('opening', 'Opening'), *sections, ('sources', 'Sources')]
    nav = '\n'.join(f'<li><a href="#{key}"><span aria-hidden="true">{i:02d}</span>{name}</a></li>'
                    for i, (key, name) in enumerate(links))
    body = body.replace('<section ', '</section>\n<section ', 1)
    for i, (key, name) in enumerate(sections, 1):
        body = body.replace(f'<h2>{name}</h2>',f'<h2><span aria-hidden="true">{i:02d}</span>{name}</h2>')
    for section, bookmark in BOOKMARKS.items():
        pattern = rf'(<section id="{section}" class="level[23]">\s*<h[23])>'
        body, count = re.subn(pattern, rf'\1 id="{bookmark}">', body)
        if count != 1:
            raise ValueError(f'Missing destination for #{bookmark}')
    for key, fragment in figures:
        marker = f'<p>FIGURE-{key}</p>'
        if body.count(marker) != 1 or f'<figure id="{key}"' not in fragment:
            raise ValueError(f'Expected one place for figure {key}')
        body = body.replace(marker, fragment.strip())
    display = title.replace('Earth?', '<em>Earth?</em>')
    edition = edition.removeprefix('Soundings · ').replace('Apollo 11', 'Apollo&nbsp;11')
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f7f5ed">
<meta name="description" content="A walk through Soundings, an Apollo 11 museum. Follow one photograph across rooms and test why one recording plays beside it.">
<meta name="referrer" content="no-referrer">
<title>{title} · Soundings</title>
<link rel="icon" href="../mark.svg">
<link rel="stylesheet" href="./paper.css">
<link rel="stylesheet" href="./figures.css">
<link rel="stylesheet" href="../film.css">
<script defer src="./paper.js"></script>
<script type="application/json" id="measurements">{measurements}</script>
<script type="module" src="../figures.js"></script>
<script type="module" src="../listening.js"></script>
<script type="module" src="../film.js"></script>
</head>
<body id="top">
<a class="skip" href="#opening">Skip to the paper</a>
<header class="mast">
<a class="wordmark" href="../">Soundings</a>
<nav aria-label="Project"><a href="../">Project</a><a class="door" href="../museum/">Museum</a><a href="{REPO}" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a></nav>
</header>
<main>
<header class="lead">
<div><p>{edition}</p><h1>{display}</h1></div>{frontispiece()}
</header>
<div class="reader">
<nav class="toc" aria-label="Paper sections">
<details open><summary>Contents<span class="place" aria-hidden="true"></span></summary><ol>{nav}</ol></details>
</nav>
<article aria-label="Research paper"><section id="opening">{body}</article>
</div>
</main>
<footer><a href="../">Project</a><a class="door" href="../museum/">Museum</a><a href="../demo/">Try the listening room <span aria-hidden="true">→</span></a><a href="#top">Back to top <span aria-hidden="true">↑</span></a></footer>
<dialog id="diagram-viewer" aria-labelledby="view-title">
<div class="tools">
<h2 id="view-title">Diagram</h2>
<button type="button" id="zoom" aria-controls="stage">Zoom in</button>
<button type="button" id="close" autofocus>Close</button>
</div>
<div id="stage" tabindex="0" role="region" aria-label="Diagram. Use arrow keys to pan when zoomed."><img alt=""></div>
</dialog>
</body>
</html>
'''
