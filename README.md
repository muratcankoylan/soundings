# Soundings

[**Enter the museum**](https://muratcankoylan.github.io/soundings/museum/) · [Watch the one-minute experiment](https://muratcankoylan.github.io/soundings/#tour) · [Read the interactive paper](https://muratcankoylan.github.io/soundings/paper/) · [Build the museum](CONTRIBUTING.md#build-the-website)

Soundings is a virtual museum of Apollo 11. I built it to explore how image and text embeddings could guide a walk through the mission archive.

In one room you can hold a second of mission time still and walk between desks to hear what each channel recorded. In another, you can pick up a photograph and compare the picture that looks most like it with the one that best fits its title. You can also ask that room for *loneliness* and see which photographs come.

I used **DINOv2** and **SigLIP 2** to arrange and compare the photographs, **Blender** to light the opening room, and **Three.js** and **Web Audio** to bring the five rooms into your browser.

[![Inside the photograph gallery, two banks of prints curve towards a photograph of Earth. Enter the museum.](docs/cover.jpg)](https://muratcankoylan.github.io/soundings/museum/)

The [collection](DATA.md) includes **1,361 photographs, 96 film shots and 167,300 playable radio clips**. The recordings cover 260 selected minutes across 52 channels. Several channels can carry the same conversation.

## Walk with the guide

Press **G** in the [museum](https://muratcankoylan.github.io/soundings/museum/) and type **What’s on our right?** From the starting position, the guide marks the door to *The Photographs*. Try **Tell me more**, then **Turn toward it**. The door is now straight ahead. **Take me there** walks through it.

Try **Show me what you see**. Small marks identify exhibits and give their distance from you. Ask **What’s marked on the right?** or **Hide labels**.

For a quick experiment, ask **Find frame 5930** and follow the light along the floor. **Show me the connections** puts the photograph beside the first result from each search. Try **Take me to the visual match**, **Take me to the title match**, then **Next frame**. You’ll end up at 5931. Ask **Why that one?** to see where it ranked in both searches and how many points the two scans share.

You can also ask **Show me photographs of the team**. The guide starts towards the gallery while you decide which team you meant. Answer **Houston** and three prints come off the wall.

Pick **middle** and ask **Where else is this?** The guide takes you to the same photograph above the tapes in *The Descent*. Try **Can I hear what they heard?** You’ll hear a recording of the crew asking about an alarm. The picture alone can’t tell you who was listening to that channel.

Choose **Directions only** to walk yourself. Move to take over, press **X** to stop, or choose **End** to return to the ordinary exhibits. The public guide understands a [set of requests](walk/guide-intent.js) in English. The [private voice guide](guide-server/README.md) adds conversation using GPT Live 1.2 over WebRTC and GPT 6.3 Astra for ambiguous requests. Both use the same rooms and recordings.

## What should you hear beside a photograph?

Frame **AS11-36-5370** shows Earth through a spacecraft window. Two of its eligible radio passages mention a window. Which one would you play beside the print?

| With the same print and a fresh listening history | Selected passage from the transcript |
| --- | --- |
| Using the exhibit rules alone | “Yes. They finally gave me a window to look out.” |
| Letting SigLIP 2 break the tie | “Got the Earth right out our front window.” |

The second line fits the picture better. But the crew said it **more than a day after** the latest possible time for this photograph. That’s why the easel shows the tape channel, the transcript page and how the recording relates to the photograph’s date.

Of 131 photographs with several eligible station passages, the transcript comparison changed the first choice for **13**. [Repeat this comparison](REPRODUCE.md#which-recording-plays-beside-a-print) · [Listen to the Earth call on two channels](https://muratcankoylan.github.io/soundings/paper/#tapes)

## What do the photographs make of a word?

Press **/** in *The Photographs* and type one. The prints that fit leave the wall and gather around you.

[![Seven prints gather around the word loneliness. The photographer’s own shadow is in front, with Earth small on either side. A line of text asks, Does it fit?](docs/asking.jpg)](ARCHITECTURE.md#asking-the-photographs)

| You ask for | Who comes |
| --- | --- |
| **a footprint** | Three prints of boot marks stop close and hang still. Three more keep their distance and tremble. |
| **loneliness** | Seven prints, led by the photographer’s own shadow. No picture can prove a feeling, so each one asks *Does it fit?* |
| **a full moon** | Eleven prints come close. None of their titles says *full moon*, so they ask *Is this it?* |
| **a ghost** | One print comes halfway, trembles and goes home. *Probably not here.* |

Two models give every print an opinion. **CLIP** looks at the photograph. **BGE** reads its title. The less convinced of the two counts. Each print then compares notes with the eight that look most like it, twelve times over, while you watch. A print is sure only when its title names the thing too.

Near and still means the models and the title agree. It doesn’t mean they’re right. Where they can’t settle a picture, you can. Look at it and nod, or shake your head, and the prints like it think again. Your answers stay in this browser until you choose **Forget them** in the pause menu.

How often is a sure print right? Claude, an AI model, looked at 377 of them. It agreed with **373**, twelve of those on the catalogue’s word alone. In the other four it couldn’t make the thing out. The room is less reliable when it’s only fairly sure. Prints it put between 75% and 90% were right 28 times out of 43. Ask for something from space that Apollo 11 never photographed, such as a rover, and the wrong prints come, because the models measure likeness and not presence. No person has checked these answers yet. [See every answer and both blind tests](DATA.md#what-the-photographs-make-of-a-word)

## How the museum works

I drew the floor plan and used three kinds of evidence to decide what to put within reach of each print.

| Question | Method | Where you encounter it |
| --- | --- | --- |
| Which photographs look alike? | [DINOv2 Small](embed_images.py) compares 384-dimensional image embeddings. The wall layout also uses SigLIP 2 image ranks. | Neighbouring prints and the image search in *Investigations* |
| Which words describe this view? | [SigLIP 2](embed_text.py) embeds images, catalogue titles and eleven printed radio excerpts in a shared 768-dimensional space. | Search by a print’s title, or hear a passage chosen from reviewed candidates |
| Did the camera see the same ground twice? | [RootSIFT matches](https://muratcankoylan.github.io/soundings/paper/#alignment) link details across exposures. The gallery gives verified overlaps priority within each mission phase. | The order on the walls and the companion prints that rise as you approach |

For the radio archive, **Silero** located speech and **Whisper** generated searchable captions. I also tested **Gemini Embedding 2** on recordings directly in [two early retrieval experiments](DATA.md#two-one-minute-trials). The current gallery uses printed transcript embeddings for the tie above. The browser loads the rankings with the gallery.

## Architecture

[Three.js and WebGL 2](walk/walk.js) draw the five rooms in one scene. [Blender Cycles](museum/room/SOURCES.md) baked direct and bounced light for the opening room, *Shadow*. A [shader](walk/finish.js) reflects the moving film on the floor. [Web Audio](walk/acoustics.js) changes the level, direction and tone of a voice as you turn or walk behind a wall.

[![Floor plan of the four exits from Shadow and the five steps that carry a selection through a doorway.](docs/museum.svg)](ARCHITECTURE.md)

1. **Before the visit**, [Python builds the gallery](gallery.py) from the embeddings, mission phases and geometric matches. [The site builder](site/gallery_install.py) connects each wall position to the original scans and recordings.
2. **During the walk**, [the browser remembers](walk/thread.js) which print you lifted. Cross *Shadow* to *Investigations*. Your print stays on the left of the table as you step sideways to change the image on the right.
3. **While you listen**, [six chapters](walk/script.js) follow 26 recordings from liftoff to recovery. An exhibit can interrupt the story. After the last chapter, the [player](walk/programme.js) draws from 41,853 eligible clips and favours channels you haven’t heard recently.

[Architecture and source map](ARCHITECTURE.md) · [Archive and measurement details](DATA.md) · [Model weights and reproduction](REPRODUCE.md)

## What changed on the walls?

The [research film](docs/research-film.md) follows a sliver of gold at the edge of frame **5930**. DINOv2 finds a similar shadow. SigLIP 2 finds an image that fits the title. The next exposure, **5931**, shows the whole lunar module. The two photographs share 41 matching points. They used to hang 7.87 metres apart. Now they’re 45 centimetres apart.

[![Frames 5930 and 5931 aligned along a seam through the lunar module. Inspect the alignment.](docs/alignment.jpg)](https://muratcankoylan.github.io/soundings/paper/#alignment)

At **00:35** in the research film, each point in the DINOv2 projection moves to its place in the gallery. The first three principal components explain 28.6% of the variance. The lines connecting neighbours use all 384 dimensions.

[1080p MP4 · 83 MB](https://github.com/muratcankoylan/soundings/releases/download/v0.4.0/Soundings-Research.mp4) · [720p screening package · 22 MB](https://github.com/muratcankoylan/soundings/releases/download/v0.4.0/Soundings-Research-screening.zip) · [Subtitles](https://github.com/muratcankoylan/soundings/releases/download/v0.4.0/Soundings-Research.srt) · [Shot notes and credits](docs/research-film.md)

| Measure | First layout | Current layout |
| --- | ---: | ---: |
| Known overlapping pairs within one metre | 250 | 299 |
| Pairs reachable through the three companions in each case | 192 | 246 |
| Pairs reachable by case, next frame or either search’s first result | 298 | 317 |
| Prints linked to at least one recording | 580 | 632 |

Each pair counts once if you can reach it from either print. The [516 known overlaps](https://muratcankoylan.github.io/soundings/paper/#coverage) helped determine the new layout. The comparison measures what visitors can reach. Whether they learn more remains an open question.

[Browse all 1,361 cases](https://muratcankoylan.github.io/soundings/paper/#casebook) · [Compare the models](https://muratcankoylan.github.io/soundings/paper/#how-many-pairs-can-you-reach)

## Can you hear the same words on another channel?

The Earth call on channel HR2.28 has no machine caption. I took 1.568 seconds of the call from HR1.15 and looked for the same sound among 98 clips. Six frequency bands set the delay. The other six tested the alignment.

[![Two aligned twelve-band spectrograms. The uncaptioned recording HR2.28 has a held-out correlation of 0.836 with HR1.15.](https://github.com/user-attachments/assets/5b0ebe8e-2515-4d58-8550-32506612d482)](https://muratcankoylan.github.io/soundings/paper/#signal)

After breaking ties, HR2.28 ranked **80th by text**, **eighth by sound** and **seventh by clock**. Two cuts were too short for sound matching. [See the ties and time-shifted controls](https://muratcankoylan.github.io/soundings/paper/#radio).

## Visit or run the museum

In *Shadow*, face the doorway between the screen and the astronaut’s portrait. Straight ahead is *The Descent*. *The First Step* is on the left and *The Photographs* is on the right. Turn around and follow the brass marks between the receivers to *Investigations*.

Walk with **W A S D** and drag to look around. Exhibits respond as you approach. Hold **C** to crouch or **Space** to look closer. Press **Escape** for the floor plan and infographics. On touchscreens, drag on the left to walk and on the right to turn. Hold the top left corner to pause.

In *The Photographs*, press **/** to ask for a word. You can hold **V** and say it if your browser recognises English on the device. Press **X** or walk away to send the prints home. On touchscreens, tap **Ask for something**.

For the **full museum**, follow the [site build instructions](CONTRIBUTING.md#build-the-website). The build uses a 486 MB [installation pack](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11). Additional radio clips stream on demand. An offline option downloads the packs in advance.

<details>
<summary>Run the smaller listening room without the Apollo archive</summary>

Use Node.js 22 or later and a browser with WebGL 2 and Web Audio.

```sh
npm ci --ignore-scripts
npm test
npm start
```

Open [the local room](http://127.0.0.1:8077/demo/). Walk forward (**W**) past the second brass line. Move sideways (**A/D**) to hear the same second on another instrument. Step back (**S**) to resume. On phones, drag on the left to move and on the right to look.

</details>

<details>
<summary>Earlier experiments · CLIP neighbour retention and the first layout</summary>

The first gallery grouped photographs into twelve subjects using 36 examples. [Reconstruct the layout](DATA.md#how-the-frames-reached-opposite-walls) or [inspect the original calculation](replay.py).

[![A projection of the 1,361 image vectors with Earth, a lunar crater and a lunar surface photograph marked.](https://github.com/user-attachments/assets/ba0b5edf-b69f-4783-a02d-817b99244b8f)](https://muratcankoylan.github.io/soundings/paper/#how-the-archive-became-a-room)

The original tour projects the CLIP image vectors onto three principal components that explain 41.5% of their variance. The lines connect neighbours in all 512 dimensions. How many stay close in the projection or on the walls?

[![The gallery seen from above. Frame 5930 kept none of its ten closest visual neighbours. Frame 5931 kept two.](docs/gallery.svg)](https://muratcankoylan.github.io/soundings/paper/#wall)

| Layout | Closest neighbour retained | Share of top ten retained |
| --- | ---: | ---: |
| Gallery walls | **24.0%** | 24.6% |
| Three principal components | 11.2% | **28.6%** |
| Shuffled within subjects | 0.63% | 4.1% |
| Shuffled across subjects | 0.07% | 0.74% |

Each shuffle row averages 256 layouts. We measured agreement with CLIP’s image-only ranking. For 1,020 prints, several mounts tied for closest. Picking uniformly among them gives 23.3% in expectation, compared with 24.0% using the lower mount index.

[Change the neighbourhood size](https://muratcankoylan.github.io/soundings/paper/#comparison) · [Calculation](layout_experiment.py) · [Measurements](site/layout.json)

[![The cases reached 192 pairs. The next frame added 102. Both similarity rankings together added four more. 218 remained out of reach.](docs/access.svg)](https://muratcankoylan.github.io/soundings/paper/#coverage)

The original cases reached 192 of 516 pairs. Adding the next frame brought another 102 within reach. The two searches together added four more. The overlap test deliberately included consecutive exposures, which favours frame order.

</details>

<details>
<summary>Earlier film · the original CLIP layout</summary>

https://github.com/user-attachments/assets/2022ddfc-689f-40f0-88d0-01efd19f83cf

*One minute inside the original layout.* The point cloud appears at **00:22.5**. Watch the photographs move to the walls at **00:25**. The two frames line up at **00:34**.

[Download 1080p · 89 MB](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.mp4) · [720p with credits · 30 MB ZIP](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings-screening.zip) · [English captions](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.srt) · [Shot notes and sources](docs/film.md)

</details>

[Contributing and tests](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Collection credits](museum/CREDITS.md) · [Film credits](docs/research-film.md#credits)

The [MIT license](LICENSE) covers original software. The [paper](PAPER.md), research data, film, captions and third-party materials have [separate terms](DATA.md).
