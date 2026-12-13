"""Static reading edition. Only the two diagrams in the public source may be embedded."""
from html import escape, unescape
from subprocess import check_output
from urllib.parse import urlsplit
import re


REPO = 'https://github.com/muratcankoylan/soundings'
FIGURES = {
    'museum': ('01', '702', 'Floor plan', 'The view after turning around in Shadow.'),
    'access': ('02', '240', 'Pair coverage', 'Each pair counts once, from either end.'),
}


def diagram(match):
    key, alt = match.groups()
    number, height, title, caption = FIGURES[key]
    url = f'../docs/{key}.svg'
    return f'''<figure>
<a class="enlarge" aria-label="Enlarge figure {number}. {alt}" href="{url}">
<img width="1080" height="{height}" alt="{alt}" src="{url}">
<span aria-hidden="true">Enlarge <b>＋</b></span></a>
<figcaption><span>Fig. {number}</span> <strong>{title}.</strong> {caption}</figcaption>
</figure>'''


def external(match):
    href = unescape(match[1])
    parts = urlsplit(href)
    if parts.scheme != 'https' or not parts.hostname or parts.username or parts.password:
        raise ValueError('Expected a public HTTPS citation')
    return '<a rel="noreferrer" href="' + escape(href, quote=True) + '"'


def frontispiece():
    # An original line drawing. Its concentric ticks and grain are decorative.
    return '''<svg class="globe" viewBox="0 0 326 274" aria-hidden="true">
<defs>
<pattern id="hatch" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(19)">
<path d="M1 0V4" stroke="currentColor" stroke-width="1.3"/></pattern>
<clipPath id="face"><circle cx="163" cy="137" r="96"/></clipPath>
<path id="mark" d="M-7 0H7M0 -7V7"/>
</defs>
<g fill="none" stroke="currentColor" stroke-width=".9">
<circle cx="163" cy="137" r="121" stroke-dasharray="1.1 5.235"/>
<circle cx="163" cy="137" r="115" stroke-opacity=".4"/>
<circle cx="163" cy="137" r="96" fill="url(#hatch)"/>
<use href="#mark" x="49" y="24"/><use href="#mark" x="277" y="24"/>
<use href="#mark" x="49" y="250"/><use href="#mark" x="277" y="250"/>
</g>
<g clip-path="url(#face)" transform="rotate(24 163 137)">
<path fill="currentColor" d="M163 41a96 96 0 1 0 0 192A54 96 0 0 0 163 41Z"/>
<g stroke="#f6f3e9" fill="none" stroke-width=".7" stroke-opacity=".65">
<ellipse cx="163" cy="137" rx="83" ry="96"/><ellipse cx="163" cy="137" rx="33" ry="96"/>
<path d="M163 41V233M67 137H259M76 97H250M76 177H250M98 66H228M98 208H228"/>
</g></g>
<path fill="none" stroke="#9a3e20" stroke-width="1.4" d="M70 108C-89 219 116 212 243 139S312 61 259 70"/>
<circle cx="253" cy="133" r="5.5" fill="#9a3e20" stroke="#f6f3e9" stroke-width="2"/>
</svg>'''


def render(source: str) -> str:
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
    body = body.replace(' style="text-align: right;"', ' class="number"')
    body = body.replace('<th>', '<th scope="col">').replace('<th class=', '<th scope="col" class=')
    body = body.replace('<table>', '<div class="table"><table>').replace('</table>', '</table></div>')
    body = body.replace('<p>Pair score =', '<p class="formula">Pair score =')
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
    display = title.replace('Earth?', '<em>Earth?</em>')
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f6f3e9">
<meta name="description" content="A walk through Soundings, an Apollo 11 museum. Follow one photograph across rooms and test why one recording plays beside it.">
<meta name="referrer" content="no-referrer">
<title>{title} · Soundings</title>
<link rel="icon" href="../mark.svg">
<link rel="stylesheet" href="./paper.css">
<script defer src="./paper.js"></script>
</head>
<body id="top">
<a class="skip" href="#opening">Skip to the paper</a>
<header class="mast">
<a class="wordmark" href="../">Soundings</a>
<nav aria-label="Project"><a href="../demo/">Listening room</a><a href="{REPO}" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a></nav>
</header>
<main>
<header class="lead">
<div><p>{edition}</p><h1>{display}</h1></div>{frontispiece()}
</header>
<div class="reader">
<nav class="toc" aria-label="Paper sections">
<details open><summary>Contents</summary><ol>{nav}</ol></details>
</nav>
<article aria-label="Research paper"><section id="opening">{body}</article>
</div>
</main>
<footer><a href="../">Soundings</a><a href="../demo/">Try the listening room <span aria-hidden="true">→</span></a><a href="#top">Back to top <span aria-hidden="true">↑</span></a></footer>
<dialog aria-labelledby="view-title">
<div class="tools">
<h2 id="view-title">Diagram</h2>
<button type="button" id="zoom">Zoom in</button>
<button type="button" id="close" autofocus>Close</button>
</div>
<div id="stage" tabindex="0" role="region" aria-label="Diagram. Use arrow keys to pan when zoomed."><img alt=""></div>
</dialog>
</body>
</html>
'''
