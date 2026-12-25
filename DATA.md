# Data and reproduction

The [museum](https://muratcankoylan.github.io/soundings/museum/) uses two parts of the [Apollo 11 dataset](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11). The [site build](CONTRIBUTING.md#build-the-website) checks the installation pack against its SHA-256 before opening it. The [archive reader](site/archive.js) retrieves additional audio as you explore.

| Download | Contents |
| --- | --- |
| `installation.zip` · 486 MB | The room plans, 1,361 photographs, 96 film shots, documents, lighting, comparison tables, story cues, source records and 1,244 individual radio cuts mounted in the exhibits. |
| `radio.json.gz` and `radio/*.bin` · 2.73 GB | The full listening index and 137 packs of MP3 excerpts. The index gives each recording’s source, clock uncertainty, pack number, offset, byte length and SHA-256. The [dataset card](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11) shows how to extract a single cut. |

The packs include the mounted cuts. Across 52 channels and 260 selected mission minutes, the index contains **167,300 playable excerpts** and **1,298 intervals marking silence or timing signals**. Several channels can carry the same exchange. The six scripted chapters use 26 cuts. Once they finish, 41,853 intervals qualify for the [open archive](walk/programme.js).

[Collection credits](museum/CREDITS.md) include the sources for the seven opening-room exhibits also retained in Git with their [file hashes](museum/checksums.json). The separate [listening room](demo/README.md) generates three prints and a score in the browser.

The [research film](docs/research-film.md) and its credited screening package are attached to [release 0.4.0](https://github.com/muratcankoylan/soundings/releases/tag/v0.4.0). The film shows the updated gallery on `main`. The source ZIP for that tag predates the new layout. The [original tour](docs/film.md) remains available on [release 0.3.0](https://github.com/muratcankoylan/soundings/releases/tag/v0.3.0).

The [MIT license](LICENSE) covers the original software. No separate redistribution license has been selected for the paper or derived research data. Original recordings, images and third-party dependencies retain their own terms.

## Current installation

Use [REPRODUCE.md](REPRODUCE.md) to build the DINOv2 and SigLIP 2 matrices. The site uses the checked-in [gallery plan](site/gallery.json) and [projection](site/projection.json) with the [installation pack](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11). A normal site build needs no model weights. [gallery.py](gallery.py) records each array digest, original row order, ranks, case companions, the transcript preferences and reachability totals. The [four-print example](examples/pairs.json) and optional research packet below describe the earlier experiment.

### What the audio counts describe

| Count | Unit and scope |
| ---: | --- |
| 167,300 | Playable radio excerpts across the archive, including noise and repeated transmissions |
| 67,348 | Archive intervals labelled as speech |
| 41,853 | Cuts eligible for playback after the six chapters |
| 632 | Photographs with at least one radio candidate in the gallery |
| 37 | Distinct cuts linked to those prints, representing 34 exchanges after merging three reviewed channel pairs |
| 11 | Printed passages at fixed listening stations, each encoded as a SigLIP 2 text vector |

These counts refer to overlapping sets and different units. A recording can play beside many photographs. Silero detected speech and Whisper supplied machine captions for search. The [eleven text inputs](embed_text.py) come from the printed mission transcript. The resulting vectors describe the words on the page. They carry no acoustic features from the speaker’s voice.

[The selection test](tests/gallery.mjs) takes each print’s first companion and resets the listening history. Of 632 print selections, 372 choose a recording within the event bounds, 135 before and 125 after. Exact shutter times are unknown. Disabling the transcript preference changes 13 choices among 131 prints with multiple station candidates. Separately disabling the timing preference changes seven choices. [Repeat the test on one photograph](REPRODUCE.md#which-recording-plays-beside-a-print).

### How to read the comparison counts

The [current plan](site/gallery.json) stores `access` for four routes. The display case offers three companions, `next` follows the magazine, `image` gives the first DINOv2 match and `mixed` gives the first SigLIP 2 title-to-image match. The field name `mixed` survives from the CLIP layout. Each pair counts once if either photograph leads to the other.

Cases reach 246 verified pairs. Adding the next frame reaches 317. The first image and title results already appear in the cases. The table’s separate geometry mode lets a visitor inspect the stored links directly. Including that mode would give the search methods the answers to the test.

### What the photographs make of a word

[words.bin](site/words.bin) stores what two models made of every print for 9,742 words. [words.py](words.py) builds it offline and [REPRODUCE.md](REPRODUCE.md#4-rebuild-the-word-table) has the commands. [Asking the photographs](ARCHITECTURE.md#asking-the-photographs) explains how the museum combines the opinions.

| Opinion | Model file | SHA-256 |
| --- | --- | --- |
| The photograph | [CLIP ViT-B/32](https://huggingface.co/openai/clip-vit-base-patch32/tree/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268) `pytorch_model.bin` | `a63082132ba4f97a80bea76823f544493bffa8082296d62d71581a4feff1576f` |
| Its title | [BGE Small v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5/tree/5c38ec7c405ec4b44b94cc5a9bb96e735b38267a) `model.safetensors` | `3c9f31665447c8911517620762200d2245a2518d6e7208acc78cd9db317e21ad` |

[The word list](site/vocabulary.txt) starts from words that both models store as a single token and that the dictionary shipped with macOS contains in some form. Others come from the titles or were added by hand. A question mark follows the 5,880 words that name nothing you can point at, such as *loneliness*, *journey* and *north*. A plus sign follows the 291 that may call up somebody’s portrait. Slurs, insults, sexual words, graphic violence, labels for groups of people and most proper names were left out. So were words that question the landing or vouch for it.

#### How often is the room right?

[judged.json](site/judged.json) records the judgments for 2,009 word and photograph pairs. **I used an AI model to judge every pair. No person has checked the answers.** The model was asked to count a match only if the photograph showed the thing named by the word.

| Test | Chance 0.9 or more | 0.75 to 0.9 | 0.25 to 0.5 | Below 0.25 |
| --- | ---: | ---: | ---: | ---: |
| 36 words fixed in advance | 23 of 26 | 12 of 13 | 14 of 52 | 2 of 188 |
| 36 words drawn at random, first version | **63 of 97** | 28 of 48 | 15 of 41 | 10 of 100 |
| The same pictures after the corrections below | 62 of 64 | 28 of 43 | 15 of 73 | 10 of 106 |
| Every word the room can be sure of, up to four prints each | 373 of 377 | | | |

I withheld the scores from the model for the first two sets. The table of that day was right 25 times in 28 when it was sure about the first set. The random set exposed a fault. The first version took a mention for a sighting. *Base* brought every view titled *Tranquility Base*, and *engine* matched *Engineers*. For six words, such as *crescent earth*, both models were sure with no title behind them. The title rules were corrected, 50 words were marked as impossible to point at, and a print can now be sure only when its title names the thing. The third row scores those same pictures again, so it’s no longer a blind test. The last row covers 138 words. For this test I told the model that the room had rated every match as a sure one. Twelve of the 373 matches rest on the catalogue alone. The model couldn’t identify a telephoto lens, the far side or the landing site from the picture alone.

The model judged the photographs from thumbnails. At full size, five of the high-confidence matches marked wrong in the first three rows show the object. The table retains the original judgments.

The middle of the scale promises too much. In the random test, prints given a chance between 0.75 and 0.9 were right 28 times in 43. The room also misses things. The word fitted ten of the 106 pictures it had placed below 0.25. And it can’t know better than its titles. Frame AS11-36-5362 is called *Clouds across Africa*, so the room is sure of it when you ask for Africa. The picture shows the Americas.

Likeness isn’t presence. The room was asked for 24 things from spaceflight and astronomy that Apollo 11 didn’t photograph, such as *rover*, *Mars* and *telescope*. Every one brought at least three prints, and for 12 of them a print reached 0.5 or more. Everyday things fared better: 60 of 63 sent one print or none. The room also drops *no* and *not*, so *no people* brings people. Feelings carry the habits of CLIP’s training pictures. Ask for *freedom* and five of the seven prints show the American flag.

Three weights combine the opinions. A logistic regression on 1,056 other pairs set them at 1.142 for the weaker opinion, 3.239 for a title that names the thing and −2.718 for the offset. Fitting again after the corrections gives 1.22, 3.93 and −2.62. The first weights stayed, because the random test had been read by then. `python3 -B -m unittest -v test_words` recomputes the other three rows from the table as it ships. The row marked first version is a record.

## Tranquility Base

[tranquility.json](site/tranquility.json) holds one walk: where Neil Armstrong and Buzz Aldrin were on the Moon on 21 July 1969, Universal Time, from the opening of the hatch to its closing, what happened when, and what stood around them. The museum walks on these numbers. The page [Tranquility Base, minute by minute](https://muratcankoylan.github.io/soundings/tranquility/) draws them.

The switch *Real ground* on that page lays the photographs themselves under the chart, flat, each from the place of its camera in this file. Those pictures, [above.webp](site/above.webp) and [above-near.webp](site/above-near.webp), hold no new measurement. [How they were made](docs/site-survey.md#the-ground-from-above)

| Part | What it holds | How sure it is |
| --- | --- | --- |
| `paths` | 95 stops of Neil Armstrong and 92 of Buzz Aldrin: from when until when, where, and what he did | Half are good to 0.55 m, the weakest to 3 m |
| `events` | 56 moments | Half are good to 3 seconds, the weakest to 20 |
| `cameras` | 118 photographs: the place of the lens, its direction and how much it took in | Half are good to 0.15 m, the weakest to 0.8 m |
| `things` | 30 things that stood or lay there, and for how long | Half are good to 0.25 m, one only to 1.6 m |
| `ground` | 215 craters and stones | Half are good to 0.3 m. West Crater, 550 m away, is good to 60 m |
| `radio`, `sun` | The minutes of which the museum has a tape, and the place of the Sun | 2.5 seconds, and a hundredth of a degree |

Every row has its own `sure`, in metres or in seconds, and a `source` in plain words. The last part, `fields`, explains every name in the file.

### How it was made

The seconds come from NASA’s transcript, the Mission Control tapes and the photograph times of [Apollo in Real Time](https://apolloinrealtime.org/11). The places come from the photographs. What several of them show fixes the cameras and the things together. Eagle gives the scale, because its size is known from the drawings. The scale may be 4 percent off. Known lengths in the photographs come out between 0.92 and 1.04 of their true size. The Earth in two pictures and the photographers’ own shadows in seven others give north. Where a man was between two photographs was read from the words, the television picture and the film from Eagle’s window. The last two were read through the notes of the Lunar Surface Journal.

Then the place was rebuilt from these numbers, drawn from all 118 cameras, each at its own second, and laid over the photographs. Thirteen cameras stood a little askew and were moved, by 3 to 19 centimetres, ten of them together with the neighbours whose points they share. Their `source` says so. Now the horizon is right to 0.1 degrees in half of the photographs. Eagle’s outlines lie within 4 pixels of the scan in half of them, which is 3 centimetres at a distance of ten metres. Chance alone would give 19 pixels.

**I used AI to derive these measurements in December 2026. No person has checked them.** [How the photographs were measured](docs/site-survey.md) is written down step by step. The programs that turn these numbers into the museum’s ground, and what they read off each photograph, are in [`survey/`](survey/README.md). This is how it compares with what others found:

| Distance | Here | Others |
| --- | ---: | --- |
| Seismometer to the middle of Eagle | 28.3 m | 28.5 m, [from orbit](https://doi.org/10.1016/j.icarus.2016.05.011) |
| Laser reflector to the middle of Eagle | 21.2 m | 21.6 m, [from orbit and by laser](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html) |
| Farthest point of the walk | 59.2 m | 61 m, [NASA](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-30_Extravehicular_Activity.htm) |
| All ways of both men together | About 940 m | About 1,000 m, NASA, the same table |

Vladislav Pustynski and Eric Jones [measured 116 cameras of this walk](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11Photogrammetry.html) long before us. The two lists have not been laid side by side yet.

Nobody knows every step. Between two stops the file has the shortest way round what stood there. The seconds of the photographs are often estimates: that of 5903 is good to 15 seconds, others may be worse. `speed`, `pace` and `most` are estimates that the museum needs for its boot prints. The weakest camera is that of 5882. Those at the seismometer and at Little West Crater, 5946 to 5961, are good to half a metre. Six photographs of the walk have no place: 5876 to 5880 show only soil and a boot print, and 5904 is blurred.

### How to use it

Places are metres east and south of the middle of Eagle, headings are degrees clockwise from true north, and times are seconds since launch. Eagle stands here as the photographs show it, with the ladder toward 255.4 degrees, on ground that falls to the east. The museum stands on the same numbers.

```sh
python3 tranquility.py --geojson moon.geojson
python3 tranquility.py new
node --test tests/tranquility-data.test.js
```

The first line writes every place as longitude and latitude on the Moon, for QGIS and other map programs. If yours shows the Earth, set it to `IAU_2015:30100`, the Moon as a sphere. The zero is Eagle at 0.67416° N, 23.47314° E, [measured from orbit](https://doi.org/10.1016/j.icarus.2016.05.011) to a third of a metre. The second line writes the museum’s `crew.js` and `poses.js` into the folder `new`, and the third checks the file. Correct a number in the JSON file and nowhere else, then make the modules again.

The terms at the top of this page hold here too. No redistribution license has been selected for this file. The photographs, the tapes, the transcript and the works named under `sources` retain their own terms.

## Two one-minute trials

The [first experiment](https://muratcankoylan.github.io/soundings/paper/#the-first-experiment) asked whether a search could recover relationships in time. The touchdown sample covers mission elapsed time 102:45:30 to 102:46:30 (51 records). The second sample comes from earlier in the approach, 102:31:00 to 102:32:00 (14 transmissions, 11 stretches of noise, four printed lines and one document).

I hid the times during retrieval. To score a result, both records had to have a clock uncertainty of at most three seconds, overlap in time and belong to different media. A clip and a printed line could earn two hits, one for each direction of search. For each starting record I took the ten nearest other records. Forty starting records contributed 70 eligible links at touchdown. Eleven contributed 18 on approach.

| Ranking | Touchdown | Approach |
| --- | ---: | ---: |
| CLIP and wording | 43 / 70 | 8 / 18 |
| Wording alone | 36 / 70 | 8 / 18 |
| CLIP alone | 36 / 70 | 8 / 18 |
| Gemini Embedding 2 | 35 / 70 | 6 / 18 |
| Gemini Embedding 2 and wording | 38 / 70 | 8 / 18 |

CLIP used captions and, when present, an image or still. For audio, it saw only the text. Gemini Embedding 2 could take the recording itself. The wording score uses term frequency–inverse document frequency (TF–IDF) on two- to four-character fragments within words. The trials gave the two scores equal weight. The first CLIP gallery used 0.77 and 0.23. The current layout combines ranks after checking geometric overlap.

At touchdown, 40 of the 43 hits from CLIP and wording were between speech and printed lines (56 eligible). The other three were between noise and printed lines (14 eligible). Overlap alone says little about the content of the recording. I shuffled the assignments 99 times for each method, with seed 11. On the approach sample no method exceeded the 95th percentile of its own shuffle.

### The first floor plan

The next test placed an hour of material in one space. The 41,398 records included 24,798 speech clips, 16,320 stretches of noise, 244 transcript lines, 18 document pages, 12 photographs and six film records. The two clusters containing the photographs and film measured 14.5 and 12.7 cm across. For 19,786 speech clips the nearest photograph lay more than ten metres away. The median distance was 19.095 m.

These are measurements from early prototypes. The source release includes the results here. The original pilot inputs and model runs are outside the release. The gallery replay described below uses a different collection.

## What you can count from a clean checkout

Run `python3 coverage_pairs.py` with Python 3.11. The [four-print example](examples/pairs.json) is invented. To check a different collection, pass a JSON file as the first argument. Each row represents a starting print. All fields are arrays of zero-based row numbers.

| Field | Meaning |
| --- | --- |
| `mixed`, `image` | First companion under each ranking, at most one per method |
| `next` | Next frame number on the same magazine, empty if absent |
| `case` | Companions offered by the original display case |
| `links` | Accepted geometric neighbours, listed in both directions |

The example's mixed ranking reaches **three directed links from three starts, covering two distinct pairs**. From print 0 it reaches print 1, and from print 1 it reaches print 0. Those two choices count as one pair. Print 2 reaches print 0 in only one direction under this ranking.

[coverage_pairs.py](coverage_pairs.py) compares choices with a fixed set of accepted links. It cannot discover a previously missed overlap or estimate how often a visitor notices one.

## How the frames reached opposite walls

Run `python3 replay.py --frame AS11-40-5930` with the research packet, then repeat for `AS11-40-5931`. The `grouping` field reports the closest example in the assigned subject and its mixed cosine score. We fixed all 36 examples and recomputed subject membership after dropping the lexical term. This changed 355 assignments. The joint CLIP representation still includes captions. The comparison isolates the caption fragments alone.

## Neighbour retention and pair coverage

[Figure 2](https://muratcankoylan.github.io/soundings/paper/#wall) draws a square for each mount. [layout.json](site/layout.json) stores the number of neighbours in common at each mount for *k* = 10, the locations of three examples and totals for five neighbourhood sizes. The first 680 values follow the first bank, then 680 on the other bank, then the single end mount. Each column holds eight photographs. The order alternates up and down the columns. Summing the counts gives 3,349 directed links. There are 179 zeros.

For each print, rank the other prints by cosine similarity of their image-only CLIP vectors. Separately, rank the other mounts by Euclidean distance between their centres. [geometry.py](geometry.py) rounds distances in metres to six places. A tie goes to the lower print or mount index respectively. The score is the size of the intersection of the two top-*k* sets, summed over prints and divided by 1,361 × *k*. Nearest-neighbour relations can be asymmetric. A mutual link contributes twice.

The `ties` check holds the image ranking fixed. `mounts` counts prints where equally distant mounts compete for the last places. For each print, fill those places with matches last (`low`) or first (`high`). These bounds allow a different choice at each print. They describe sensitivity to ties. For `expected`, count each tied match with weight *places left / tied candidates*. This gives the mean link count under uniform tie breaking without simulation.

[Figure 3](https://muratcankoylan.github.io/soundings/paper/#comparison) compares the installation to two ways of reassigning the photographs to the same mounts. Both leave AS11-44-6674 at the end. One permutes the other photographs within their assigned subjects, including the example prints. The other permutes them across the entire gallery. We used 256 draws for each condition with NumPy’s default generator seeded at 361. The file gives the mean, minimum and maximum **counts** for each. We reused each permutation across all five values of *k*. The main comparison uses ten neighbours, as in the paper.

The [original CLIP tour](docs/film.md) shows a second arrangement. We normalized the 512 coordinates of each image to unit length, subtracted the across-image mean and kept the three leading principal components. We kept their relative scales. The axes explain 23.70%, 11.22% and 6.57% of the variance. To measure neighbourhoods, we ranked the other points by Euclidean distance in that 3D space before the camera projection. The same index rule breaks ties. At ten neighbours, 3,889 of 13,610 directed links survived. The JSON field `projection.retained` gives those counts by neighbourhood size. `projection.variance` gives fractions of total centred variance.

The ordering and the evaluation both depend on image features. This is a test of how well the physical layout preserves image similarity. It does not isolate one step in placement or measure visitor behaviour.

[Figure 5](https://muratcankoylan.github.io/soundings/paper/#coverage) uses [the deployed counts](https://muratcankoylan.github.io/soundings/access.json), which [the plan builder](gallery.py) computes with [coverage_pairs.py](coverage_pairs.py) on the current gallery. Each combination counts distinct pairs once across all the selected methods. Only 270 starting prints participate in any of the 516 accepted pairs. The second count uses those 270 as its denominator.

With NumPy installed, `python3 -B -m unittest -v test_layout` checks the calculation on four invented prints, including a permutation that gives a different answer when reversed. The full replay test compares every value in the figure data with a new run when the packet below is present.

The repository file [site/access.json](site/access.json) preserves the counts for the CLIP gallery in the earlier tour. Its first case reached 192 pairs. The current cases reach 246.

## Optional research inputs

The following paths describe a separate research packet. They are absent from a clean checkout. If you have that packet, place its `data/`, `walk/` and `tests/` entries at the corresponding paths in a disposable copy of this version. Keep them outside commits. They are sufficient to replay the analyses below. You can [build the museum](CONTRIBUTING.md#build-the-website) without this research packet. The installation ZIP supplies the prepared comparison and programme tables for the walk.

| Inputs relative to the checkout | What they support |
| --- | --- |
| `data/pairs.json` | Run `python3 coverage_pairs.py data/pairs.json` to count access to 516 accepted pairs among 1,361 prints. |
| `data/catalogue.json`, `data/features.npz` | Run `python3 replay.py --frame AS11-44-6674` with the pinned NumPy dependency to reconstruct placement and all 4,083 companion choices. |
| `data/catalogue.json`, `data/features.npz` | Run `python3 -B layout_experiment.py --data data` to reconstruct the wall counts, PCA comparison and both shuffle controls. |
| `walk/comparison.json` | Holds the second and third choices per print for the museum client. The numerical replay independently derives them. |
| `walk/programme.json`, `tests/archive.test.js` | Exercise the radio selector on the full candidate index using surrogate recording IDs. |
| `data/evidence.json`, `tests/evidence.test.js` | Recheck the Earth call and film comparison from saved measurements. Run `npm test` for both additional test files when the packet is present. |

### Feature provenance

[replay.py](replay.py) verifies the feature file's SHA-256 against the catalogue and loads the arrays with pickling disabled. Record order and print order differ. The catalogue maps each print to a record row.

| Array | Shape | Construction |
| --- | --- | --- |
| `joint` | 1,436 records × 512 | Unit caption and available image projections from [CLIP ViT-B/32](https://huggingface.co/openai/clip-vit-base-patch32/tree/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268), added and normalized again |
| `lexical` | 1,436 records × 3,073 | Character TF–IDF within word boundaries, 2–4 characters per term, up to 3,072 terms plus an empty-input coordinate |
| `image` | 1,361 prints × 512 | CLIP applied to photograph pixels alone |

The original fit used 76,410 records. The gallery analysis omits its 32 audio coordinates. Rebuilding the embeddings requires the original inputs and fitted vocabulary. The replay starts at the saved vectors.

The 36 landmarks, document overrides and eleven radio themes are editorial choices. Numeric keys preserve equality across 422 titles. The export checked 716 print-to-theme memberships. Theme agreement depends on title wording, which also affects the mixed ranking. The 256 seeded permutations shuffle theme sets globally and within groups. Neither control tests whether the voice describes the event in a picture.

### Recording and film limits

The open archive selector reads `programme.json`. Each tuple within a minute contains a recorder index, an onset offset from the minute in milliseconds, a duration in milliseconds and an opaque caption key. Tape alignment carries ±2.5 seconds of uncertainty. Printed times use mission elapsed seconds. Page references count PDF pages.

For the Earth call, the audio score takes the lower of the fit and held-out band correlations. Only 96 of 98 cuts were long enough to test. The caption score for HR2.28 ties with other cuts, so its displayed position depends on ID order. We set the threshold 0.02 above the largest score in 98 displaced recordings (minimum threshold 0.45). The resulting cutoff was 0.453733. We tested five other clips per candidate, matched by channel and approximate duration, excluding 20 seconds on either side of the printed time. Of 480 controls, 15 passed. Of the 200 longest remaining cuts (15.840–19.968 seconds), 26 passed. These controls lack independent human labels and several contain copies of the same exchange. Generalization to other calls is unmeasured.

One reviewer labelled people count, brightness and hue on a single still per shot. The fitted comparison and next-on-reel baseline used the same 51 supported starting shots. A separate retrieval check on 50 transcript lines and 32,169 candidates used a ±10 second window. It tests temporal proximity only.

## Source records

The Earth exchange appears on printed page 311 of the [NASA air-to-ground transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=313). The [recording on HR1.15](https://archive.org/details/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav) comes from NASA Johnson Space Center audio digitized by UT Dallas. Photographs come from the [Earth Science and Remote Sensing Unit at NASA Johnson Space Center](https://eol.jsc.nasa.gov/). Soundings is independent of those organizations.

## Film and radio figures

The [film about the walk](https://muratcankoylan.github.io/soundings/film/) shows the museum and the Moon. The [current research film](docs/research-film.md) opens with DINOv2 embeddings. [research.vtt](site/research.vtt) captions its four radio excerpts. The [project page](https://muratcankoylan.github.io/soundings/) and [paper](https://muratcankoylan.github.io/soundings/paper/) animate the [projection coordinates](site/projection.json) before a reader requests the film, and the museum opens with them. [cloud.py](site/cloud.py) packs them for this, with a small copy of every photograph.

The [original tour](docs/film.md) supplies the link preview at 27.50 seconds and the two [Figure 4](https://muratcankoylan.github.io/soundings/paper/#alignment) stills at 32.85 and 35.10 seconds. All three omit the letterbox bars. [dialogue.vtt](site/dialogue.vtt) captions that tour’s eight radio excerpts.

[Figure 7](https://muratcankoylan.github.io/soundings/paper/#signal) uses the [display values](site/bands.json) from the original tour. Each of the two 1.568-second traces has 97 Hann windows, 32 ms wide at 16 ms intervals. The twelve columns of each window give log power in ascending 250 Hz bands starting at 250 Hz. We mapped the pooled first and 99th percentiles to 0 and 255 and clipped only for display.

The correlations use the original per-band centred values before display scaling. Alternating bands starting at the lowest set the delay. The others test that same delay. These saved display values cannot reproduce the full 98-cut search.
