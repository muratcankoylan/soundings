# Soundings

**[Read the experiment](https://muratcankoylan.github.io/soundings/)** · [Enter the listening room](https://muratcankoylan.github.io/soundings/demo/) · [Read the paper](https://muratcankoylan.github.io/soundings/paper/) · [Download the one-minute film](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.mp4)

Soundings is a virtual museum of Apollo 11. We arranged 1,361 photographs using CLIP and catalogue text.

Frames 5930 and 5931 overlap. CLIP ranked 258 other photographs closer to 5930. Adding catalogue text dropped 5931 to 565th. On the walls, the two prints hang **7.87 metres apart**.

[![The gallery seen from above. Frame 5930 kept none of its ten closest visual neighbours. The next frame kept two.](docs/gallery.svg)](https://muratcankoylan.github.io/soundings/#wall)

## What did the walls preserve?

We found each print’s ten nearest neighbours in CLIP’s 512-dimensional image space. How many stayed in its top ten on the wall?

| Where we measured distance | Share of the original ten neighbours retained |
| --- | ---: |
| Three principal components of the image vectors | 28.6% |
| Mounts in the museum | 24.6% |
| Same walls, shuffled within each subject | 4.1% |
| Same walls, shuffled across subjects | 0.74% |

With **one neighbour**, the walls kept 24.0% of links and the projection kept 11.2%. [Change the neighbourhood size](https://muratcankoylan.github.io/soundings/#comparison) · [Calculation](layout_experiment.py)

CLIP helped arrange the prints. We haven’t tested how visitors would group them.

## Watch the walk

[1080p film · 89 MB](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.mp4) · [720p screening ZIP · 30 MB](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings-screening.zip) · [Captions](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.srt) · [Shot notes and credits](docs/film.md)

At **00:22.5**, the photographs move into place. At **00:31**, follow the right edge of 5930 as the frames align.

## Run the listening room

In the [public room](https://muratcankoylan.github.io/soundings/demo/), walk forward (**W**) to hold one second of music. Move sideways (**A/D**) to hear it on another instrument. Step back (**S**) to resume. On phones, drag on the left to move and on the right to look.

To run it locally, use Node.js 22 or later and a browser with WebGL 2 and Web Audio.

```sh
npm ci --ignore-scripts
npm test
npm start
```

Open [the demo](http://127.0.0.1:8077/demo/). It [generates three prints and a score](demo/README.md) locally. The [full museum](walk/) requires a separate archive and services.

## Check the experiments

- [Photograph pairs](https://muratcankoylan.github.io/soundings/#coverage) · Adding the next frame made 294 of 516 overlapping pairs reachable, up from 192. Run `python3 coverage_pairs.py` on [four example prints](examples/pairs.json).
- [Radio search](https://muratcankoylan.github.io/soundings/#radio) · An uncaptioned clip ranked eighth by sound and seventh by clock.
- [Gallery layout](DATA.md) · [Published counts](site/layout.json) and [tests](CONTRIBUTING.md#check-a-numerical-change). The [full replay](replay.py) needs a separate feature packet.

[Architecture and floor plan](ARCHITECTURE.md) · [Paper source](PAPER.md) · [Build the site](CONTRIBUTING.md#build-the-website) · [Changelog](CHANGELOG.md)

The [MIT license](LICENSE) covers the original software. The paper, research data, film, captions and third-party materials have separate terms. See [data provenance](DATA.md) and [film credits](docs/film.md).
