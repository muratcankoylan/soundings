# The survey behind the ground

The ground of Tranquility Base is not drawn by hand. These programs work it out from what the
crew's photographs show, and write it into the museum. [How the site was
measured](../docs/site-survey.md) explains where the numbers come from and what to doubt.
I used AI to carry out the survey in December 2026. No person has checked the results.

| File | What it holds |
| --- | --- |
| `land.json` | Craters, stones, heights, the line between land and sky, the engine's marks. Every row says how sure it is and which photographs show it |
| `poses.json` | 118 cameras, and the things that several of them saw |
| `relief.json` | Heights as a grid |
| `far.json` | Heights, stones and hollows from 25 metres on, with the photographs that show them |
| `pebbles.json` | The small stones, with the photographs that show them |
| `little_west.json` | 1,400 heights at the crater Armstrong ran to, crossed from seven photographs that he took on its rim. `little_west.py` makes it |
| `shadows.json`, `shapes.json` | What the shadows and the outlines of the stones added later. `make_land.py` calls `shadows.py` and `shapes.py`, which make them |
| `small.json` | 235 stones that one photograph shows, each as a point in that photograph. `make_land.py` lays it where the line of sight meets the ground, so a better ground does not carry it off |
| `bootprints.json` | The crew's boot prints, each as a point in every photograph that shows it, and the ground that the photographs show without any |
| `men.json` | Where a man, his shadow or something he carried hides the ground in a photograph |
| `readings.json`, `proof.json` | How well the picture from above agrees with the survey: what was read off by eye, and the result |

## The ground

It needs Python 3.11 or later with NumPy, SciPy and Pillow, and Node for the museum's own
`ground.js`:

```sh
python3 -m pip install numpy scipy pillow
python3 survey/make_land.py
python3 survey/make_pebbles.py
python3 survey/scour.py write
node survey/planes.mjs
node --test tests/moon-land.test.js tests/moon-pebbles.test.js tests/moon-scour.test.js tests/plan-laid.test.js
```

`make_land.py` writes `walk/moon/land.js` and `tests/moon-land.json`. It takes a minute or two and
prints how well the ground agrees with every measured height, crater and skyline. Without a change
in the data the files come out the same, letter for letter. `make_pebbles.py` packs the small
stones into `walk/moon/pebbles.js`, `scour.py` writes the marks of the engine into
`walk/moon/scour.js`, and `planes.mjs` finds the even piece of ground on which the map page lays
each photograph (`site/laid.json`).

The tests at the end belong to the ground as it is. They hold the stones to the lines of sight of the
photographs, so they fail when somebody corrects the ground and forgets the stones.

If craters or heights change, run `make_land.py` once with `--shadows`. It looks at the shadows in the
scans again. If stones change, run it once with `--stones`: it looks at each stone whose row is new,
and with `--stones --all` at every one. Both need the built museum with its scans in `_site`, and all
of it together takes a quarter of an hour.

`little_west.py` measures the ground at the crater in the east once more. It takes about four
minutes and needs the scans as well. Run `make_land.py` afterwards.

## The boot prints

```sh
python3 survey/make_bootprints.py
node --test tests/moon-bootprints.test.js
```

`make_bootprints.py` packs `bootprints.json` into `walk/moon/bootprints.js`. It needs Python alone. Each
print lies where the lines of sight of its photographs meet the ground. When somebody corrects the
ground by more than a few centimetres, the test fails, and the prints have to go along with it:

```sh
node survey/lay_bootprints.mjs write
python3 survey/make_bootprints.py
```

Without `write` the first program only says how far they would move. The test also fails when a stone
comes to lie in one of the prints.

## The picture from above

```sh
npm run pages
python3 survey/from_above.py
python3 survey/proof.py
```

`from_above.py`, with `from_above.mjs`, lays the photographs flat on this ground, chooses one for each spot and joins them.
It needs the built museum with its scans in `_site`, 2 GB of memory and a quarter of an hour, and
leaves `above.webp`, `above-near.webp`, `above-which.png` and `above.json` beside itself. The map
page takes them from `site/`. `proof.py` measures how far things in the picture lie from their places
in the survey.

It takes the ground, Eagle and the instruments from `walk/moon`, because visitors walk on the picture
there (key P). `above.json` keeps the heights that it was laid on. When the ground of the museum has
moved by more than five centimetres, a test in `tests/plan-laid.test.js` fails: then run the program
again and copy the four files to `site/`. A new run never comes out quite the same, so look at it
before it replaces the old one.

## The pictures in the paper

```sh
npm run pages
node survey/figures.mjs _site
```

Two figures of [the paper](https://muratcankoylan.github.io/soundings/paper/#standing-where-the-camera-stood) show this ground. `figures.mjs` puts
the camera where the crew's camera stood in 5930, 5931 and 5874, at the same second and with the same
lens, and takes our picture. Then it looks through Eagle's window at 43 moments of the landing. It
writes `docs/ours-5930.webp` and the other two, `docs/descent.webp`, `docs/window.webp` and the chart
`site/descent.html`. It needs Playwright with Chromium, and about six minutes without a graphics card.
When the look of the Moon changes, run it again, and look at the pictures before they replace the old
ones.

The terms of [DATA.md](../DATA.md) hold here too.
