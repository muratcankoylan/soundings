# Soundings

[**Enter the museum →**](https://muratcankoylan.github.io/soundings/museum/)

Soundings is a virtual museum of Apollo 11. You start in *Shadow*. Listen for the word that gives the room its name. The crew say it twice, 77 seconds apart in the transcript.

The doorway between the film screen and the astronaut’s portrait leads to *The Descent*. Facing that doorway, *The First Step* is on your left and *The Photographs* is on your right. Turn around and follow the brass marks between the receivers into *Investigations*.

Walk with **W A S D** and drag to look around. Exhibits respond as you approach. Hold **C** to crouch or **Space** to look closer. Press **Escape** for the floor plan and infographics. On touchscreens, drag on the left to walk and on the right to turn. Hold the top left corner to pause.

The gallery holds 1,361 photographs. Two consecutive frames show the same patch of lunar ground. Why did a layout based on CLIP and catalogue text place them on opposite walls, **7.87 metres apart**?

[Project](https://muratcankoylan.github.io/soundings/) · [Paper and interactive figures](https://muratcankoylan.github.io/soundings/paper/) · [Listening room](https://muratcankoylan.github.io/soundings/demo/) · [Architecture](#architecture) · [Run locally](CONTRIBUTING.md#build-the-website)

https://github.com/user-attachments/assets/2022ddfc-689f-40f0-88d0-01efd19f83cf

*One minute inside the museum.* The point cloud appears at **00:22.5**. Watch the photographs move to the walls at **00:25**. The two frames line up at **00:34**.

[Download 1080p · 89 MB](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.mp4) · [720p with credits · 30 MB ZIP](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings-screening.zip) · [English captions](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.srt) · [Shot notes and sources](docs/film.md)

## Architecture

[How I built a museum from the Apollo 11 archive](https://muratcankoylan.github.io/soundings/paper/) traces the first one-minute search through the design of the rooms. [Compare three photographs with frame 5930](https://muratcankoylan.github.io/soundings/paper/#exhibit) or [listen to the same transmission on two channels](https://muratcankoylan.github.io/soundings/paper/#tapes).

The gallery and the comparison table share a catalogue number. When you leave *The Photographs*, the display case closes. At the table in *Investigations*, the browser looks up the print you chose and places it on the left. A step sideways changes the picture on the right.

[![Floor plan of the four exits from Shadow and the five steps that carry a selection through a doorway.](docs/museum.svg)](ARCHITECTURE.md)

The [museum client](walk/walk.js) shares one Three.js scene, camera and Web Audio clock across the rooms. Entering *Investigations* interrupts the [six-chapter story](walk/programme.js). The browser keeps your chapter and recent listening history.

| When | What happens |
| --- | --- |
| Before the walk | The installation prepares rankings and radio schedules. Given the [research packet](DATA.md), [replay.py](replay.py) checks 1,361 positions and 4,083 companion choices. |
| At the doorway | [thread.js](walk/thread.js) carries the print’s archive ID. The [table](walk/lab/shelves.js) looks up the next frame, closest image, closest image with text or a verified overlap. |
| While you listen | [The time wall](walk/lab/seconds.js) holds one second while you move across four desks and 52 recording paths. The [scheduler](walk/lab/audio.js) ignores clips that finish loading after you leave. |

The six chapters follow 26 recordings from liftoff to recovery. When the last one finishes, the player can choose from a pool of 41,853 cuts, favouring channels you haven’t heard recently. [How the audio loads](ARCHITECTURE.md#the-connected-museum) · [Collection and credits](museum/CREDITS.md)

To run the museum locally, [build the website](CONTRIBUTING.md#build-the-website). It uses the 486 MB installation pack from the [Apollo 11 dataset](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11). The [listening room](demo/README.md) below runs without the archive.

## Which neighbours stayed together?

We chose three examples for each of twelve subjects. Each photograph joined the subject of its closest example. The [placement score](replay.py) combines two cosine similarities. Joint CLIP ViT-B/32 image and caption vectors contribute **77%**, TF–IDF caption fragments **23%**.

[![A projection of the 1,361 image vectors with Earth, a lunar crater and a lunar surface photograph marked.](https://github.com/user-attachments/assets/ba0b5edf-b69f-4783-a02d-817b99244b8f)](https://muratcankoylan.github.io/soundings/paper/#how-the-archive-became-a-room)

The film projects the image vectors onto three principal components that explain 41.5% of their variance. The lines connect neighbours in all 512 dimensions. How many stay close in the projection or on the walls?

[![The gallery seen from above. Frame 5930 kept none of its ten closest visual neighbours. Frame 5931 kept two.](docs/gallery.svg)](https://muratcankoylan.github.io/soundings/paper/#wall)

| Layout | Closest neighbour retained | Share of top ten retained |
| --- | ---: | ---: |
| Gallery walls | **24.0%** | 24.6% |
| Three principal components | 11.2% | **28.6%** |
| Shuffled within subjects | 0.63% | 4.1% |
| Shuffled across subjects | 0.07% | 0.74% |

Each shuffle row averages 256 layouts. We measured agreement with CLIP’s image-only ranking. For 1,020 prints, several mounts tied for closest. Picking uniformly among them gives 23.3% in expectation, compared with 24.0% using the lower mount index.

[Change the neighbourhood size](https://muratcankoylan.github.io/soundings/paper/#comparison) · [Calculation](layout_experiment.py) · [Measurements](site/layout.json)

## Where image similarity missed an overlap

Given frame **5930**, CLIP ranked **5931** 259th. Adding catalogue text dropped it to 565th. Frame 5930 matched an example in *Through the window* and 5931 matched one in *Sea of Tranquility*. We placed those subjects on opposite walls.

[Dropping the TF–IDF term](DATA.md#how-the-frames-reached-opposite-walls) changed 355 of 1,361 subject assignments. These two stayed apart. The joint CLIP vectors still include the captions.

[![Frames 5930 and 5931 aligned across a visible seam. Matching points cluster near the lunar module.](https://github.com/user-attachments/assets/0c8bf735-aa91-4fa9-a570-a3de6e1fda60)](https://muratcankoylan.github.io/soundings/paper/#what-the-next-frame-knew)

We fitted a projective transform on 30 points. Of 191 new matches, **164** lined up within three pixels, compared with **40** for translation alone. The original matches covered only 5.8% of one frame.

The original display cases made **192 of 516** verified pairs reachable with three companions per print. Offering the next frame on the same magazine added **102** pairs. Offering the top image and mixed matches after that added **four**.

[![The cases reached 192 pairs. The next frame added 102. Both similarity rankings together added four more. 218 remained out of reach.](docs/access.svg)](https://muratcankoylan.github.io/soundings/paper/#coverage)

A pair counts once if either print leads to the other. We deliberately tested consecutive exposures for overlap, which favours frame order. [Try all 16 combinations](https://muratcankoylan.github.io/soundings/paper/#coverage).

## Can you hear the same words on another channel?

Stand beside a photograph of Earth taken on the way home and you hear a voice from the lunar descent. The [catalogue title](https://muratcankoylan.github.io/soundings/paper/#what-972-actually-measured) linked the two.

> Got the Earth right out our front window.

We searched 98 cuts for that line using 1.568 seconds of HR1.15. We estimated the delay on six alternating frequency bands and checked it on the other six.

[![Two aligned twelve-band spectrograms. The uncaptioned recording HR2.28 has a held-out correlation of 0.836 with HR1.15.](https://github.com/user-attachments/assets/5b0ebe8e-2515-4d58-8550-32506612d482)](https://muratcankoylan.github.io/soundings/paper/#signal)

HR2.28 had no machine caption. After breaking ties, it ranked **80th by text**, **eighth by sound** and **seventh by clock**. Two cuts were too short for sound matching. [See the ties and time-shifted controls](https://muratcankoylan.github.io/soundings/paper/#radio).

## Run the listening room

Use Node.js 22 or later and a browser with WebGL 2 and Web Audio.

```sh
npm ci --ignore-scripts
npm test
npm start
```

Open [the local room](http://127.0.0.1:8077/demo/). Walk forward (**W**) past the second brass line. Move sideways (**A/D**) to hear the same second on another instrument. Step back (**S**) to resume. On phones, drag on the left to move and on the right to look.

To check how pairs are counted, run `python3 coverage_pairs.py` with Python 3.11. The [four-print example](examples/pairs.json) yields three directed matches covering two pairs under the mixed score.

[Full replay requirements](DATA.md) · [Tests](CONTRIBUTING.md#check-a-numerical-change) · [Build the site](CONTRIBUTING.md#build-the-website) · [Changelog](CHANGELOG.md)

Film stills from *Soundings*. Photographs courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center. [Full credits](docs/film.md#credits)

The [MIT license](LICENSE) covers original software. The [paper](PAPER.md), research data, film, captions and third-party materials have [separate terms](DATA.md).
