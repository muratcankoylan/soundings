# Soundings

*Created by Muratcan Koylan*

[**Enter the museum**](https://muratcankoylan.github.io/soundings/museum/) · [**Walk on the Moon**](https://muratcankoylan.github.io/soundings/museum/#frame=as11-40-5903&from=plan) · [Watch the film](https://muratcankoylan.github.io/soundings/film/) · [Watch the one-minute experiment](https://muratcankoylan.github.io/soundings/#tour) · [Read the interactive paper](https://muratcankoylan.github.io/soundings/paper/) · [Build the museum](CONTRIBUTING.md#build-the-website)

Soundings is a browser museum of Apollo 11. I wanted to know what you could learn by walking between two photographs, or by listening to the same few seconds of radio from different desks in Mission Control.

The museum has five connected rooms, [someone who walks them with you](#someone-to-walk-with) and [a door onto the Moon](#walk-out-onto-the-moon). You can also ask to be taken somewhere, bring photographs into view and play a recording where you’re standing. **Press G to ask.** [Live voice](guide-server/README.md#run-a-private-voice-visit) is an optional service you can host.

[![Inside the photograph gallery, two banks of prints curve towards a photograph of Earth. Enter the museum.](docs/cover.jpg)](https://muratcankoylan.github.io/soundings/museum/)

The [collection](DATA.md) includes **1,361 photographs, 96 film shots and 167,300 playable radio clips**. The recordings cover 260 selected minutes across 52 channels. Several channels can carry the same conversation.

## Someone to walk with

A small green light is waiting by the projector when you arrive. Stand in the beam next to it and there are two shadows on the Moon: yours and your companion’s. It has its own footsteps. It looks at what you look at, says one thing and waits. Now and then it asks you something, and a nod is answer enough. You can hear it: a computer’s voice, recorded before you came, reads its sentences.

[![A small green light hovers beside a film projector in a dark wooden hall and lays a pool of light on the floor. How the green light was made.](docs/friend.jpg)](https://muratcankoylan.github.io/soundings/paper/#somebody-who-walks-with-you)

When it isn’t sure, its light trembles. When it doesn’t know, it says so. Every line written for a room has a [source next to it](docs/companion.md). Its small talk and its short remarks about exhibits, which come from the [exhibit list](walk/guide-map.js), don’t name sources yet. It works without a microphone, a key or a network connection to any AI service. **Walk alone** on the pause page turns it off.

[![Four views. Two rows of tape consoles lead to Earth at the end of a long hall. Round dials ring a drum, and one of them is red. On two walls of Investigations, 98 recordings lie in rows and two photographs join along a seam.](docs/rooms.jpg)](https://muratcankoylan.github.io/soundings/museum/)

*The Descent, The First Step and two walls of Investigations.*

Each room has one thing for the two of you to do.

| Room | What you do |
| --- | --- |
| *Shadow* | Stand in the projector beam. Then hear one remark on one tape after another and see what a machine wrote for each. |
| *The Descent* | Walk along the rail. One sentence comes with you and only the tape changes. Ten tapes have no machine words. Write down what you hear, and that tape moves next to the caption most like yours. |
| *The First Step* | From the wall, twelve tapes say the sentence together. Step up to a dial and one tape has it alone. Then walk the 23 seconds between two lines that the page stamps with the same second. |
| *The Photographs* | Type **loneliness**. Prints leave the wall, and you say which one fits. Then ask **Who is missing?** and look through an empty frame at 79 pictures from the spacecraft he flew. Or type **a riddle**: you get a torn-off piece of a photograph, and your companion’s light tells you how near the rest of it is. |
| *Investigations* | Houston is asked for a reading on the alarm. You answer, go or no go, before you hear theirs. Then step off the edge of a photograph, and listen to a tape with an empty label. |

## Walk out onto the Moon

The large photograph in *Shadow* is a door. Walk up to it and keep walking, or choose **Walk on the Moon** in any room. You come out at Tranquility Base, on the spot where frame **AS11-40-5903** was taken, and the museum is a lit picture frame behind you.

[![A framed picture stands in the grey dust beside a gold landing leg. Inside it is the warm light of the museum. How the place was made.](docs/tranquility.jpg)](docs/tranquility.md)

You weigh a sixth of what you weigh at home. Your boots leave prints, and the only sounds are your breath and the radio of that minute, if the museum has a tape of it.

| Out there | What happens |
| --- | --- |
| Follow the card | Thirteen missions, one step at a time: jump, throw a stone, call the Earth, land Eagle yourself. The card says which key, how far and which way. **M** shows all of them. |
| Step up to a pin | A camera stood here. Its photograph lies on the place that it shows. Five times one of the crew turned on the spot, and there his whole panorama comes up around you. |
| Press **P** | The crew’s own photographs lie flat on the ground, and you walk on them. The rest goes dark. That is our work, and now you can see how much it is. |
| Press **[** or **]** | The mission clock turns. The Sun climbs, and footprints come one at a time, each at the second it was made. After the liftoff comes this very minute. After that comes the next sunset or sunrise at Tranquility Base, eight hours of it in one minute. |
| Press **/** and type a word | The photographs that were taken out there answer from where their cameras stood. |
| Hold **F** and press **Space** | You take a picture. **Escape** turns it into a link, and whoever opens the link can walk into your photograph. At home it hangs to dry in *Shadow*, and you can walk into it as well. |
| Jump | In Houston somebody asked for one jump at 111:24. Nobody passed it on. |
| Come down with Eagle | Walk on at the last console of *The Descent*. You hear the tape as it was, until you take the stick and land it yourself. |

In December 2026, I reconstructed Tranquility Base from 118 of the crew’s photographs. Each label tells you what the photographs show, what I could measure and what I had to reconstruct. I left the astronauts out of the reconstruction. You see them in the photographs, hear them on the tapes and follow their footprints across the ground. No surveyor or historian has reviewed the reconstruction yet. [How the place was made](docs/tranquility.md) · [What is real in the whole museum, and who made it](https://muratcankoylan.github.io/soundings/credits/)

The same place is also a map: **[Tranquility Base, minute by minute](https://muratcankoylan.github.io/soundings/tranquility/)**. Turn the time and both men go their ways over it. Choose a photograph, or press on any spot, and walk into the museum there. You can also lay out a walk for somebody else: up to eight places, with a sentence of yours for each, all in one link. No account, and no server keeps your words. The map needs no fast computer, prints on one sheet, and all its numbers are in [one file](site/tranquility.json).

In the paper you can pull a line between [a photograph of the crew and the same view of our Moon](https://muratcankoylan.github.io/soundings/paper/#standing-where-the-camera-stood). You can also move along [the last minutes before touchdown](https://muratcankoylan.github.io/soundings/paper/#the-last-minutes-before-touchdown) and see Eagle’s window, her height and the words of that second.

## Walk with the guide

In the [museum](https://muratcankoylan.github.io/soundings/museum/), open **Guide** and type **Show me the first steps**. There’s a room called *The First Step*, but it holds 52 clocks. To show you the photographs, the guide walks the other way.

[![A boot, a ladder and a footprint float in front of the gallery walls. Read how the guide selected them.](docs/first-steps.jpg)](docs/voice-harness.md)

*Three separate exposures from magazine 40. Left to right, NASA frames AS11-40-5880, 5866 and 5878. None shows the instant Armstrong stepped onto the Moon.*

| Try this next | What to look for |
| --- | --- |
| **Show me photographs of the team** → **Houston** | The cabin view gives way to the prints that might fit that word. You have the last say. |
| **Find frame 5930** → **Show me the connections** | Compare the closest visual match with the result for the catalogue title. **Next frame** follows the film roll instead. |
| **What’s on my right?** → **Turn toward it** | The guide uses your current position and the direction you’re facing. |
| **Play the Earth call** | The recording plays here. Open **Radio** to hear a possible relay on a second channel. |

Move to take over a walk. **Continue the walk** resumes from your new position. **X** cancels the route. **End** closes the guide and leaves you in the museum.

Each room has a [four-minute instrumental](museum/CREDITS.md#room-music). Cross back through *Shadow* and the piano picks up where you left it. The music recedes under the guide and falls silent for requested tapes. Press **Escape** to change **Background music**, or use **Guide → Radio** to switch music and room radio independently.

### How voice changes the walk

You already walk with [a companion](docs/companion.md). Its words appear beside a small green lamp, and [a computer’s voice](docs/companion.md#its-voice) reads them. They were written and recorded in advance. When you add the live voice, that same companion listens to you and answers. It is an AI and it says so. It says hello once and keeps quiet while a recording plays. When the live voice runs out after five minutes, your walk goes on, and it has its recorded sentences again.

You can interrupt a trip to ask about a photograph, then say “let’s finish that walk.” The guide needs to remember both the photograph you mean and where you were headed. In one early test a glance at another print was enough to lose the route.

GPT Live 1.2 carries the conversation over WebRTC. Decisions checks for a single clear action. GPT 6.3 Astra handles requests that need the recent conversation or evidence from the room. The Three.js scene decides when the walk has ended or the prints are actually visible.

The typed guide runs in the browser without an API key. The button for voice appears only in a museum that is connected to a voice service. To hear it, [run one yourself](guide-server/README.md#run-a-private-voice-visit) or ask a host for an [invitation](guide-server/README.md#invite-a-visitor). Choose **Gleam** or **Delta** before connecting. The host pays for API usage.

With voice on, OpenAI receives your microphone audio, the conversation and notes from the museum. The notes include a short list of what you have seen together. Your camera, your exact position and anything you type stay in the page. [Exactly what gets sent](guide-server/README.md#what-gets-sent)

[Inside the voice harness and five test visits](docs/voice-harness.md) · [Guide controls](guide-server/README.md) · [How the guide sees the room](ARCHITECTURE.md#which-way-is-right)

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

The **/** experiment uses a separate pair of models. CLIP scores the image and BGE scores its title. The lower score sets the starting point. Over twelve rounds, each photograph updates its score using its eight closest visual neighbours. A high-confidence match also needs support from the catalogue title.

The most confident matches settle close to you. If you disagree, look at a print and nod or shake your head. The nearby results change too. Your answers stay in this browser until you choose **Forget them** in the pause menu. Safari, and every browser on an iPhone, also forgets them after a week without a visit.

How often is a sure print right? I used an AI model to check 377 high-confidence matches. It accepted **373**, including 12 on the strength of the catalogue alone. In the other four, it couldn’t make out the object. Among prints that scored between 75% and 90% in the random test, it accepted 28 of 43. Ask for something Apollo 11 never photographed, such as a lunar rover, and you still get results. The search measures resemblance. No person has checked these judgments yet. [See every answer and both blind tests](DATA.md#what-the-photographs-make-of-a-word)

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

[![Floor plan of the four exits from Shadow, the photograph that opens onto Tranquility Base and the five steps that carry a selection through a doorway.](docs/museum.svg)](ARCHITECTURE.md)

1. **Before the visit**, [Python builds the gallery](gallery.py) from the embeddings, mission phases and geometric matches. [The site builder](site/gallery_install.py) connects each wall position to the original scans and recordings.
2. **During the walk**, [the browser remembers](walk/thread.js) which print you lifted. Cross *Shadow* to *Investigations*. Your print stays on the left of the table as you step sideways to change the image on the right.
3. **While you listen**, [six chapters](walk/script.js) follow 26 recordings from liftoff to recovery. An exhibit can interrupt the story. After the last chapter, the [player](walk/programme.js) draws from 41,853 eligible clips and favours channels you haven’t heard recently.

[Architecture and source map](ARCHITECTURE.md) · [Archive and measurement details](DATA.md) · [Model weights and reproduction](REPRODUCE.md)

### Designing the doorways with Taste

[![Two doors in Shadow. A fan of amber rays marks The First Step. Strips of photographs surround Earth above The Photographs.](docs/doorways.jpg)](https://muratcankoylan.github.io/soundings/paper/#reading-the-doorways)

I used [Taste’s MCP server](https://docs.tastelabs.com/ai-tools/mcp) and [skills](https://docs.tastelabs.com/ai-tools/skills) to study museum signs, Apollo graphics and record sleeves. The [drawing code](walk/room-print.js) takes its material from the rooms. Count the amber rays and you get 52 radio dials. Look closely at the other arch and you’ll find all 1,361 photographs. You can [build the museum](CONTRIBUTING.md#build-the-website) without a Taste account.

## What changed on the walls?

The [research film](docs/research-film.md) follows a sliver of gold at the edge of frame **5930**. DINOv2 finds a similar shadow. SigLIP 2 finds an image that fits the title. The next exposure, **5931**, shows the whole lunar module. The two photographs share 41 matching points. They used to hang 7.87 metres apart. Now they’re 45 centimetres apart.

[![Frames 5930 and 5931 aligned along a seam through the lunar module. Inspect the alignment.](docs/alignment.jpg)](https://muratcankoylan.github.io/soundings/paper/#alignment)

The film shows the museum as it was before its rooms were rebuilt. At **00:35**, each point in the DINOv2 projection moves to its place in the gallery. The first three principal components explain 28.6% of the variance. The lines connecting neighbours use all 384 dimensions.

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

Walk with **W A S D** and drag to look around. Exhibits respond as you approach. Hold **C** to crouch or **Space** to look closer. Press **Escape** for the floor plan and infographics. On touchscreens, drag on the left to walk and on the right to turn, and touch a thing to be taken there. **Pause** is at the top left.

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
