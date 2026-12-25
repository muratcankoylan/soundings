"""Public reading edition. Embed only reviewed illustrations and derived charts."""
from html import escape, unescape
from pathlib import Path
from subprocess import check_output
from urllib.parse import urlsplit
import json
import re


REPO = 'https://github.com/muratcankoylan/soundings'
ABOUT = ('How one minute of radio grew into a museum of Apollo 11, and how one of its photographs became a door onto the Moon. '
         'Compare image searches, listen to two tapes and come down with Eagle.')
FIGURES = {
    'museum.svg': ('01', 1080, 702, 'Floor plan', 'Turn around in Shadow to face the passage to Investigations. The dashed arrow leads through the big photograph onto the Moon.'),
    'rooms.jpg': ('01a', 1600, 900, 'Three of the rooms', '<em>The Descent</em> and <em>The First Step</em> above, two walls of <em>Investigations</em> below.'),
    'doorways.jpg': ('01b', 1740, 972, 'Opposite walls of Shadow', 'Look for Earth above the entrance on the right, then again at the far end of the aisle.'),
    'access.svg': ('06', 1080, 240, 'First layout', 'How many overlapping pairs each choice reached before the gallery changed.'),
}


# Preserve both editions of shared links. Pandoc still derives the new URLs
# from the visible headings. Old long links and homepage shortcuts are aliases.
BOOKMARKS = {
    'a-room-for-each-question': ('what-follows-you-out-of-a-room',),
    'three-other-views-of-earth': ('four-photographs-three-decisions',),
    'from-a-score-to-a-wall': ('how-the-archive-became-a-room', 'layout'),
    'the-projection-in-the-film': ('would-three-dimensions-work-better', 'projection'),
    'when-the-title-predicts-the-answer': ('what-972-actually-measured', 'titles'),
    'what-the-next-frame-revealed': ('what-the-next-frame-knew', 'pairs'),
    'how-many-pairs-can-you-reach': ('what-did-the-walk-make-reachable', 'cases'),
    'walking-through-23-seconds': ('how-long-was-houstons-pause',),
    'finding-the-same-call-on-two-tapes': ('hearing-a-line-the-caption-missed', 'radio'),
    'what-plays-on-the-projector': ('what-happens-when-the-film-changes', 'film'),
    'why-the-voices-kept-repeating': ('twenty-prints-two-voices',),
    'deciding-what-comes-next': ('why-i-kept-a-script',),
    'try-holding-the-clock-still': ('what-someone-else-can-test',),
    'what-id-test-next': ('a-question-for-the-next-visit',),
}


def diagram(match):
    filename, alt = match.groups()
    number, width, height, title, caption = FIGURES[filename]
    url = f'../docs/{filename}'
    return f'''<figure id="{Path(filename).stem}">
<a class="enlarge" aria-label="Enlarge figure {number}. {alt}" href="{url}">
<img width="{width}" height="{height}" alt="{alt}" src="{url}" loading="lazy">
<span aria-hidden="true">Enlarge <b>↗</b></span></a>
<figcaption><span>Fig. {number}</span> <strong>{title}.</strong> {caption}</figcaption>
</figure>'''


def external(match):
    href = unescape(match[1])
    if href == '#footprint':
        return match[0]
    parts = urlsplit(href)
    if parts.scheme != 'https' or not parts.hostname or parts.username or parts.password:
        raise ValueError('Expected a public HTTPS citation')
    # The other pages of this site, and the ways into the museum that its own address knows.
    page = re.fullmatch(r'https://muratcankoylan\.github\.io/soundings/((?:museum|demo|tranquility|credits)/(?:#[\w=-]+)?)', href)
    if page:
        return '<a href="../' + page[1] + '"'
    return '<a rel="noreferrer" href="' + escape(href, quote=True) + '"'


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
<p id="split-title">Original first companion for {total} prints</p>
<svg aria-hidden="true" viewBox="0 0 {total} 1" preserveAspectRatio="none">{bars}</svg>
<ul>{labels}</ul>
</div>'''


def render(source: str, tables: dict) -> str:
    measurements = json.dumps(tables, allow_nan=False, separators=(',', ':')).replace('<', r'\u003c')
    split = title_split(source)
    here = Path(__file__)
    templates = here.with_name('figures.html').read_text(encoding='utf-8')
    # site/descent.js draws this chart, and a test compares the two.
    templates = templates.replace('<!-- chart -->', here.with_name('descent.html').read_text(encoding='utf-8'))
    figures = re.findall(r'<template id="([a-z]+)">(.*?)</template>', templates, re.S)
    if [key for key, _ in figures] != [
            'exhibit', 'casebook', 'footprint', 'wall', 'comparison', 'alignment', 'coverage', 'earth', 'tapes', 'signal', 'listening',
            'crossing', 'descent']:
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
    body = re.sub(r'<p><img src="docs/([a-z]+\.(?:svg|jpg))" alt="([^"]+)"\s*/?></p>', diagram, body)
    if sorted(re.findall(r'<img [^>]*src="([^"]+)"', body)) != sorted(f'../docs/{k}' for k in FIGURES):
        raise ValueError('Review the paper illustrations')
    if body.count('<p>TITLE-SPLIT</p>') != 1:
        raise ValueError('Expected one radio theme breakdown')
    body = body.replace('<p>TITLE-SPLIT</p>', split)
    body = body.replace(' style="text-align: right;"', ' class="number"')
    body = body.replace('<th>', '<th scope="col">').replace('<th class=', '<th scope="col" class=')
    body = re.sub(r'<td>AS11-([0-9]{2}-[0-9]{4})</td>', r'<td class="record">AS11-\1</td>', body)
    body = body.replace('<table>', '<div class="table"><table>').replace('</table>', '</table></div>')
    body = body.replace('<p>Pair score =', '<p class="formula">Pair score =')
    if body.count('</blockquote>') != 1:
        raise ValueError('Review attribution for the Earth recording')
    body = body.replace('</blockquote>', '<cite><a href="#radio">'
                        'HR1.15 · Transcript 102:38:20 <span aria-hidden="true">↓</span>'
                        '</a></cite></blockquote>', 1)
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
    for section, aliases in BOOKMARKS.items():
        heading = re.compile(rf'(<section id="{section}" class="level[23]">\s*)(<h[23]>)')
        anchors = ''.join(f'<div class="bookmark" id="{alias}"></div>' for alias in aliases)
        body, count = heading.subn(rf'\1{anchors}\2', body)
        if count != 1:
            raise ValueError(f'Missing destination for {aliases}')
    for key, fragment in figures:
        marker = f'<p>FIGURE-{key}</p>'
        if body.count(marker) != 1 or fragment.count(f'id="{key}"') != 1:
            raise ValueError(f'Expected one place for figure {key}')
        body = body.replace(marker, fragment.strip())
    display = title.replace('Apollo 11 archive', '<em>Apollo&nbsp;11 archive</em>')
    edition = edition.removeprefix('Soundings · ').replace('Apollo 11', 'Apollo&nbsp;11')
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f7f5ed">
<meta name="description" content="{ABOUT}">
<meta property="og:title" content="{title} · Soundings">
<meta property="og:description" content="{ABOUT}">
<meta property="og:type" content="article">
<meta property="og:image" content="https://muratcankoylan.github.io/soundings/docs/cover.jpg">
<meta property="og:image:alt" content="Inside Soundings, rows of photographs line an aisle leading to a view of Earth.">
<meta name="twitter:card" content="summary_large_image">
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
<script type="module" src="./crossing.js"></script>
<script type="module" src="./descent.js"></script>
</head>
<body id="top">
<a class="skip" href="#opening">Skip to the paper</a>
<header class="mast">
<a class="wordmark" href="../">Soundings</a>
<nav aria-label="Project"><a href="../">Project</a><a class="door" href="../museum/">Museum</a><a href="../tranquility/">Tranquility Base</a><a class="repository" href="{REPO}" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a></nav>
</header>
<main>
<header class="lead">
<div><p>{edition}</p><h1>{display}</h1></div>
<a class="research-film" data-film="0" data-research href="https://github.com/muratcankoylan/soundings/releases/download/v0.4.0/Soundings-Research.mp4">
<img data-projection class="gallery-view" src="../docs/cover.jpg" width="1600" height="800" alt="Inside Soundings, rows of photographs line an aisle leading to a view of Earth.">
<span>▶ &nbsp; From embeddings to the gallery &nbsp; · &nbsp; 01:00</span></a>
</header>
<div class="reader">
<nav class="toc" aria-label="Paper sections">
<details open><summary>Contents<span class="place" aria-hidden="true"></span></summary><ol>{nav}</ol></details>
</nav>
<article aria-label="Research paper"><section id="opening">{body}</article>
</div>
</main>
<footer><a href="../">Project</a><a class="door" href="../museum/">Museum</a><a href="../tranquility/">Map of the walk</a><a href="../credits/">What is real here</a><a href="../demo/">Try the listening room <span aria-hidden="true">→</span></a><a href="#top">Back to top <span aria-hidden="true">↑</span></a></footer>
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
