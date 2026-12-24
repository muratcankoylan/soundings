# Contributing to Soundings

Start with a walk you can describe. Where did the visitor stand, what changed when they moved, and what should have stayed fixed? A short sequence of steps and a record ID, if relevant, usually make a useful issue.

## Run the public example

Use Node.js 22 or newer and a browser with WebGL 2 and Web Audio. From the repository root, run

```sh
npm ci --ignore-scripts
npm test
npm start
```

`npm test` runs about 1,200 tests in about three minutes. Open [the listening room](http://127.0.0.1:8077/demo/). Walk forward through both brass lines, then sideways between prints. Check that the highlighted interval stays fixed. Step back once to resume, withdraw until the title clears and return for another variation. Restart the server after editing an asset because it reads the files at startup.

The [demo](demo/README.md) shares movement, proximity and level logic with the [museum](ARCHITECTURE.md). Keep fixtures generated locally. If a change needs a new browser asset, add its path to the explicit list in [serve.js](serve.js) and test the route alongside a refused request.

## Change the guide

Run these offline checks from the repository root after installing the main dependencies.

```sh
npm ci --ignore-scripts --prefix guide-server
npm test --prefix guide-server
python3 -B -m unittest -v test_voice_build
```

A new control needs a [named intent](walk/guide-intent.js), a browser handler and a test for what happens when the visitor moves or changes their mind. Add it to [Decisions](guide-server/decisions.js) only if one turn and the control state are enough to identify it. Test a mention or a quotation alongside the direct request. See [the voice harness](docs/voice-harness.md) and [browser checks](guide-server/README.md#reproduce-the-checks).

Use invented dialogue and example IDs in fixtures. Keep access codes, microphone recordings, visit ledgers and local traces outside the repository. When reporting a missed action, include the room, the expected action and the browser outcome. Omit credentials and personal details.

## Check a numerical change

[The pair counter](coverage_pairs.py) uses only the Python standard library. For all public Python tests, use Python 3.11 or 3.12 and the pinned NumPy version.

```sh
python3 coverage_pairs.py
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m unittest -v
```

Three replay tests skip without the [optional research inputs](DATA.md#optional-research-inputs). State which inputs you used when reporting a result. When comparing ranking rules, give both methods the same eligible candidates and report ties and missing matches.

## Build the website

Install the Node dependencies above, Python 3.11 or 3.12 and Pandoc. Start with a clean `_site` directory. The build downloads the 486 MB [installation pack](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11) and verifies its SHA-256. To reuse a copy, set `SOUNDINGS_ARCHIVE` to the path of `installation.zip` before building.

By default, recordings outside the mounted exhibits load on demand. For an offline museum, also set `SOUNDINGS_RADIO` to the dataset’s `radio/` directory containing `0000.bin` through `0136.bin`. This adds 2.72 GB to the build. The research film on the homepage still streams from GitHub.

Run these commands from the repository root.

```sh
npm run pages
python3 -B site/serve.py
```

Open the [local site](http://127.0.0.1:8078/soundings/) and follow **Enter the museum** to [Shadow](http://127.0.0.1:8078/soundings/museum/). Walk through each doorway and back. In The Photographs, press **/**, type *footprint* and check that the prints come to you and go home when you press **X**. Lift a print, turn back through Shadow and follow the two banks of receivers to Investigations. At the comparison table, check that the same print appears. Press **Escape**, open **Floor plan**, then return to the walk.

For a repeatable check, install Python Playwright and Chrome, then run `python3 -B tests/walkthrough.py` after building. It simulates a WebGL failure, checks both recovery links and retries with antialiasing unavailable. A fresh visit then takes all four exits, asks the photographs for a footprint, checks that a selected tape and photograph arrive at their respective tables and walks back to the start. `python3 -B tests/moon_walk.py` goes the other way: through the large photograph onto the Moon, a few steps in the dust, a look at the thirteen missions, the next hour of the walk, and home through the frame. The next three checks need Playwright for Node. `node tests/plan-browser.mjs` uses the map and `node tests/paper-browser.mjs` the figures of the paper, both at three sizes, with a mouse, a finger and the keys. `node tests/refused.mjs` is about a busy host. It refuses files, as GitHub Pages does when too many are asked for at once, and waits for the museum to open all the same.

The [builder](site/build.py) renders the paper from Markdown and checks links and asset paths. When a document in this repository cites a page of the site, or a section on it, the builder checks that too. GitHub Actions runs the JavaScript and Python tests and builds the whole site on pull requests, but keeps no preview of it. Pushes to `main` deploy to Pages.

## Send the robot first

A robot visitor walks the built museum before a person has to. It has the real body and stands on the real floor, so whatever stops it would stop a visitor. It tries every doorway, leans on every wall, turns its head at the wrong moment and walks with a slow computer. Then it goes out onto the Moon, jumps, throws, lands Eagle and turns the clock.

```sh
npm run robot
```

It writes a map of each place, a list of what went wrong and the way to do it again. Exit code 0 means that it found nothing wrong. To walk one of its faults once more, or to look only at the Moon, use

```sh
node tests/robot.mjs _site --replay <folder>/fault-01.json
node tests/robot.mjs _site --where moon --walkers 60 --minutes 10
```

It sees no picture and hears no sound. It can't say whether a room is beautiful, or whether a sentence is kind. Someone has to walk there for that.

## Review a change

- Add a small failing example before fixing a regression. For movement changes, include the reverse path and a pause near a boundary. For playback changes, check a late load after the visitor has moved away.
- The manifest in [tests/walk-hashes.json](tests/walk-hashes.json) pins the reviewed museum source. If a change deliberately updates that snapshot, explain the behaviour change, test it and update only the affected SHA-256 entries.
- Keep additional recordings and scans, model files, credentials, research overlays and personal paths out of the diff. Describe archive-dependent cases using IDs and timings. Check the staged file list before submitting.
- In the change description, list the tests you ran, browser and device where relevant, and anything still unverified. Distinguish a scheduled sound from one you actually heard.

The [MIT license](LICENSE) applies to original software contributions. See [data provenance and scope](DATA.md) before proposing new material.
