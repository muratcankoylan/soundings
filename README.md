# Soundings

**[Read the experiment](https://muratcankoylan.github.io/soundings/)** · [Enter the listening room](https://muratcankoylan.github.io/soundings/demo/) · [Read the paper](https://muratcankoylan.github.io/soundings/paper/) · [Download the one-minute film](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.mp4)

We built a museum around 1,361 photographs from Apollo 11. We wanted to know what it would feel like to walk through an embedding space. The first surprise was how far we had to walk to find the next frame.

In frame 5930, a sliver of the lunar module appears at the edge of the photograph. In 5931, it fills the centre. The two pictures overlap. CLIP ranked 258 other pictures ahead of 5931. Adding the catalogue text pushed it down to 565th. We hung the two prints **7.87 metres apart**.

[![The gallery seen from above. Frame 5930 kept none of its ten closest visual neighbours. The next frame kept two.](docs/gallery.svg)](https://muratcankoylan.github.io/soundings/#wall)

## What did the walls preserve?

For each photograph we made a list of its ten closest neighbours using the full 512-dimensional image vectors. Then we asked how many of those neighbours we could still find by measuring distances in three dimensions.

| Where we measured distance | Share of the original ten neighbours retained |
| --- | ---: |
| Three principal components of the image vectors | 28.6% |
| Mounts in the museum | 24.6% |
| Same walls, shuffled within each subject | 4.1% |
| Same walls, shuffled across subjects | 0.74% |

The answer changes if you care about just the **closest** photograph. The walls kept 24.0% of those links and the projection kept 11.2%. [Change the number of neighbours](https://muratcankoylan.github.io/soundings/#comparison) or [inspect the calculation](layout_experiment.py).

We used CLIP to help arrange the prints. These numbers measure how much of that ordering survived. Whether visitors would put the same pictures together is an open question.

## Watch the walk

[1080p film · 89 MB](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.mp4) · [720p screening ZIP · 30 MB](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings-screening.zip) · [Captions](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.srt) · [Shot notes and credits](docs/film.md)

At **00:10**, listen for the remark about Earth. Two seconds later, watch the pattern reappear on a channel with no machine caption. At **00:22.5**, the photographs move from the projection to their places in the gallery. At **00:31**, watch the right edge of frame 5930 as the two pictures slide into alignment.

## Run the listening room

The [public room](https://muratcankoylan.github.io/soundings/demo/) runs in a browser. Walk forward with **W** until the music holds one second. Cross to another print with **A** or **D**. The instrument changes while the second stays fixed. Step back with **S** to resume. On a phone, drag on the left to move and on the right to look.

To run it locally, use Node.js 22 or later and a browser with WebGL 2 and Web Audio.

```sh
npm ci --ignore-scripts
npm test
npm start
```

Open [localhost on port 8077](http://127.0.0.1:8077/demo/). The [demo](demo/README.md) generates three prints and a score in the browser. It shares the museum’s movement and audio controls. The [full museum client](walk/) needs a separate collection and local archive services.

## Check the experiments

- **[Photograph pairs](https://muratcankoylan.github.io/soundings/#coverage)** · Of 516 pairs with geometric evidence of overlap, the original cases exposed 192. Adding the next frame number brought the count to 294. Run `python3 coverage_pairs.py` on [four invented prints](examples/pairs.json) to see how we count a pair just once.
- **[Radio search](https://muratcankoylan.github.io/soundings/#radio)** · We matched an uncaptioned recording using six frequency bands and checked the delay on the other six. The clock alone ranked this recording one place higher.
- **[Gallery layout](DATA.md)** · The public [counts](site/layout.json) include five neighbourhood sizes and two shuffle controls. The [placement replay](replay.py) requires a separate feature packet. The [test instructions](CONTRIBUTING.md#check-a-numerical-change) cover both cases.

[Architecture and floor plan](ARCHITECTURE.md) · [Paper source](PAPER.md) · [Build the site](CONTRIBUTING.md#build-the-website) · [Changelog](CHANGELOG.md)

The [MIT license](LICENSE) covers the original software. The paper, research data, film, captions and third-party materials have separate terms. See [data provenance](DATA.md) and [film credits](docs/film.md).
