# Soundings

[![A lunar print encircled by the waveform of the first instrument](docs/cover.jpg)](https://muratcankoylan.github.io/soundings/)

**[Enter the listening room](https://muratcankoylan.github.io/soundings/demo/)** · [Project site](https://muratcankoylan.github.io/soundings/) · [Read the paper online](https://muratcankoylan.github.io/soundings/paper/)

Walk up to a photograph. The voice you hear describes Earth. Was the speaker looking at what the photographer saw?

Soundings is a spatial museum about Apollo 11. Walking changes the question you can ask of a recording or a photograph. Take a print out of one room and compare it in another. Hold one second still and walk across the radio channels that carried it.

[Paper source](PAPER.md) · [Architecture and floor plan](ARCHITECTURE.md) · [What the data supports](DATA.md) · [Changes in 0.2](CHANGELOG.md)

## Try the listening room

Use Node.js 22 or later, npm and a browser with WebGL 2 and Web Audio.

```sh
npm ci --ignore-scripts
npm test
npm start
```

Open [the listening room](http://127.0.0.1:8077/demo/). Walk forward with **W** until the cursor stops. Cross to a different print with **A** or **D**. Listen for the same second on another instrument. Step back with **S** to release it. Drag to turn. On a phone, use the left side to move and the right to look.

The [example](demo/README.md) makes its three prints and score in the browser. The camera, proximity and gain controls come from the museum. After installation it needs no network service, API key or microphone. To use another port run `npm start -- 8080`.

## Inside the installation

![Floor plan and shared visitor state](docs/museum.svg)

The [museum source](walk/) includes the original rooms and the three investigations. It expects a separate archive installation with verified scans, audio, film, generated tables and local query services. The example above is the runnable public experience. The full collection and services stay outside this repository.

In the full installation, press **Escape** for **Infographics**. At a comparison wall or with an active print or tape, press **I** and open the related figure. It opens in a separate tab so the museum keeps your place. The illustrated edition and mission media stay with the installation. The diagrams in this repository open directly as [floor plan](docs/museum.svg) and [pair counts](docs/access.svg).

- [The route through Shadow](walk/museum.js) connects one player and one camera to the exhibits. [Record identity](walk/thread.js) keeps the same exposure or radio cut across rooms.
- [Twenty-three seconds](walk/lab/seconds.js) holds the tape clock while the listener changes channels. [The missing voice](walk/lab/missing.js) compares the caption, time and sound of a single recording.
- [The comparison table](walk/lab/shelves.js) changes which photograph appears beside the original. [The seam](walk/lab/panorama.js) shows where two exposures overlap.

## Reproduce the counting method

With Python 3.11 or later, try the four invented prints in [the example data](examples/pairs.json). No packages are needed.

```sh
python3 coverage_pairs.py
python3 -m unittest test_pairs
```

The mixed rule reaches three starting prints but only two distinct pairs. In the full gallery we used the same distinction to ask what a visitor could find after walking out of the original case with one exposure.

![Additional geometric pairs exposed by each choice](docs/access.svg)

To run the NumPy scoring tests, install `requirements.txt` in a virtual environment and run `python3 -m unittest -v`. The complete replay test requires a [separate research packet](DATA.md) and reports a skip when it is absent. The installed results in the paper come from the Apollo collection. The small examples exercise the method independently.

## Build the website

Install the locked Node dependencies above, Python 3.11 or later and Pandoc. Then run

```sh
npm run pages
python3 -m http.server 8080 --bind 127.0.0.1 --directory _site
```

Open [the local website](http://127.0.0.1:8080/). The [site builder](site/build.py) renders the paper from Markdown and stages only the public pages, generated demo, diagrams, licenses and required modules. GitHub Actions runs the tests and builds the site on pull requests. Changes to `main` deploy to Pages.

## Scope and reuse

The [MIT license](LICENSE) covers original code. The paper, research measurements, mission records and third-party dependencies are outside that grant. The client retains identifiers, cue descriptions, source credits and checksums. It contains no mission media, feature archive or model weights. The package is marked private to prevent accidental npm publication.

See [Contributing](CONTRIBUTING.md) for the test and review workflow.
