# How the rooms stay connected

The museum runs in the browser. Its five connected spaces share one Three.js scene, one camera and a Web Audio clock. A visitor can pick up a picture in one room and compare it with other photographs in another.

For example, picking up frame 5930 in *The Photographs* saves the catalogue ID `AS11-40-5930`. The comparison table in *Investigations* resolves that ID to the left print. Moving sideways selects the image match (5941), the mixed match (5906) or the next exposure (5931) on the right.

![Plan of the four exits from Shadow and the steps that transfer a visit into Investigations](docs/museum.svg)

The plan faces the passage after a half turn from the starting view. The three comparisons share one open gallery. The 16 receivers in Shadow flank its entrance.

## What runs where

| Part | Responsibility |
| --- | --- |
| [Museum](walk/walk.js) | One Three.js scene, camera, movement controller and Web Audio context serve Shadow, The Descent, The First Step, The Photographs and Investigations. |
| [Collection](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11) | The installation ZIP supplies the original catalogue, geometry links, lighting, film, radio schedules, exhibits and source records. Additional recordings live in 137 audio packs. |
| [Site build](site/installation.py) | Checks the ZIP and the [walk source](tests/walk-hashes.json) against their SHA-256 digests. Restores the lighting corrections, film segment tables and recorded example path. Rewrites module and media paths for static hosting. |
| [Archive reader](site/archive.js) | Resolves room manifests, recording IDs, source information and media files from the browser. |
| [Listening demo](demo/README.md) | Runs separately with `npm start`. Uses generated prints and music so movement and proximity tests can run without the archive. |

[gallery.py](gallery.py) runs offline. It reads the original catalogue and four matrices, then writes a 1,361-row [plan](site/gallery.json). [REPRODUCE.md](REPRODUCE.md) pins the models, inputs, preprocessing and commands. The site needs only the plan and the installation ZIP. The original CLIP experiment remains in [replay.py](replay.py).

## From a room plan to a frame

[Three.js](walk/room.js) assembles Shadow from a plan shared with Blender. The plan describes 354 fixed parts and 26 light sources. [Blender Cycles](museum/room/SOURCES.md) traced up to four diffuse bounces at 64 samples per texel and saved direct and indirect light in two 1,024 × 1,024 textures. The WebGL 2 renderer samples those textures as the visitor moves. A [floor shader](walk/finish.js) adds a reflection from the current film frame. Only that last part of the lighting needs to change with the film.

## One step through a doorway

1. [body.js](walk/body.js) proposes a step in metres. [crossing.js](walk/crossing.js) chooses a collision rule from the previous position. [museum.js](walk/museum.js) opens the rear boundary of Shadow only between the jambs. This lets the walker slide along a wall.
2. At the passage, the museum interrupts foreground playback and blocks the documentary from starting another chapter. On return, the documentary becomes eligible again. [programme.js](walk/programme.js) keeps the chapter cursor and recent listening history in session storage when available.
3. Gallery `(x, z)` maps to world `(−x, 24.6 − z)`. The passage runs from world z 7.26 to 13.52 m, with a 1.26 m walking allowance on either side of centre. Close-up sightlines use the current eye height, including when crouching.
4. [thread.js](walk/thread.js) resolves the primary lifted print or the tape that actually started playing. The print moves to the table once. The tape keeps its outline across changes of order. When related cuts stack together, the outline marks the family.

## What movement computes

| Exhibit | Stays fixed | Changes as the visitor moves |
| --- | --- | --- |
| [Missing voice](walk/lab/missing.js) | A cut from the 98 tapes in The Descent | Its position under caption, clock and sound rankings, then a grouping of possible relays. A close view isolates one trace. |
| [Twenty-three seconds](walk/lab/seconds.js) | A second of mission time once the visitor steps close | Sideways travel selects a desk, then individual paths at closer range. The four desks give way to a bank of 52 paths. The 23-second printed exchange has a three-second tape tail. |
| [Photograph table](walk/lab/shelves.js) | A selected exposure | The companion changes with local feature matches, next frame number, DINOv2 image rank or SigLIP 2 title rank. Crossing the brass line on the way back releases the print. |

### Building a gallery from the plan

[The installer](site/gallery_install.py) indexes the original archive by row. `order[slot]` gives the original row at that mount. The inverse maps every reference back to a mount, including case companions, table ranks, geometric links, next exposures and radio subjects. A scan keeps its ID, crop and SHA-256. The comparison table uses the same scan as the wall. Old shared paths carry their original index through the inverse map. The installer rewrites the manifest digests in the generated client after verifying its source.

The order starts with 5930. Eleven sound anchors stay fixed. Within a catalogue phase the strongest local overlap takes priority. The sum of DINOv2 and SigLIP 2 **image** ranks resolves ties. The table’s **title** search uses a separate SigLIP 2 text-to-image ranking. The archived fields `image` and `mixed` mean DINOv2 and title retrieval when `captionQuery` is set. [Panorama alignment](walk/lab/panorama.js) uses the original matched points.

### Hearing a photograph

[mission.js](walk/mission.js) associates catalogue IDs with broad event bounds, reviewed comparisons and subject rules. Each clip has its own tape interval (±2.5 s), printed turn onset (±1 s), source page and channel. A museum clock comparison reports before, within, after or uncertain. Exposure times remain null. The projector advances independently.

An inscribed print retains its passage. Elsewhere [contact.js](walk/contact.js) tries unheard audio first, merging known copies across channels. The remaining priorities are a reviewed frame link, a station subject before a fallback, a tape inside the event window, a passage shared with the facing print and finally the SigLIP 2 transcript preference. Only approved candidates enter the comparison. The selection tests in [gallery.mjs](tests/gallery.mjs) run against the finished site.

[Investigation questions](walk/lab/investigate.js) use another representation. The browser ranks authored stops by words and character trigrams, checks what the records support and builds a route. It can decline a question. The visitor walks the route using the same controls.

## From image vectors to three dimensions

[The layout experiment](layout_experiment.py) makes two independent comparisons against the same image-only ranking. In the gallery it uses [mount centres in metres](geometry.py). In the film’s point cloud it uses Euclidean distances along three principal axes fitted to centred unit vectors. Projecting onto three axes changes which photographs appear close. We draw the links using the full vectors, then move the photographs from the cloud to their installed positions.

For the original CLIP experiment the layout script writes aggregate results for five neighbourhood sizes and one count per mount to [layout.json](site/layout.json). The [pair counter](coverage_pairs.py) computes unions of reachable pairs. The paper’s wall and projection reproduce the film. Its coverage figure and [catalogue](https://muratcankoylan.github.io/soundings/paper/#casebook) read the current plan. [build.py](site/build.py) generates `cases.json` directly from the mounted rows and deploys `plan.access` as `access.json`. The original [access file](site/access.json) is retained for replay.

## Public website

[The homepage](site/index.html) introduces the project and opens the museum or the film. [The paper](site/paper.py) places the [interactive figures](site/figures.js) next to the experiments they describe. The build embeds the three small results tables in the paper so the charts can take their places before the browser scrolls to a bookmark. The JSON downloads come from the same files. Links to the original homepage figures lead to their new positions in the paper.

[The listening experiment](https://muratcankoylan.github.io/soundings/paper/#listening) and the walkable listening room import the same [synthesizer](demo/score.js). One set of generated samples drives the speaker, the time ruler and the circular waveform. A worker renders a [procedural lunar illustration](site/lunar.js) once. Its relief is invented. The player starts only after a visitor requests sound.

[The Pages build](site/build.py) renders the paper, validates local links beneath a project prefix and copies a fixed set of public files. It serves Three.js and the rounded box geometry module from the same origin. The demo can show the three prints even without WebGL 2. The static site includes three stills from the published film, the subtitle track and a [radio chart](site/bands.json).

### The connected museum

The [walk](walk/walk.js) loads into Shadow with all four passages open. [Six chapters](walk/script.js) follow 26 recordings from liftoff to recovery. The [player](walk/programme.js) keeps track of what the visitor has heard. After the last chapter it cycles through mission minutes and scores eligible cuts by length, channel history and a seeded variation. It skips repeated caption keys.

The site serves 1,244 mounted cuts directly. For other cuts, the [reader](site/archive.js) looks up a pack, offset and length by recording ID. It requests those bytes from the dataset. If a server returns the whole pack, the reader slices out the requested interval. [The player](walk/shuttle.js) checks the recording’s SHA-256 before decoding it. A [local build](CONTRIBUTING.md#build-the-website) can serve every pack from the same origin.

The [question resolver](site/questions.js) runs in the browser. Press **Escape** to type a question. In Shadow, The Descent, The First Step and The Photographs, hold **V** to ask aloud when [on-device English recognition](site/browser-address.js) is available. In Investigations, use **/** to type. The browser records the selected route in the visit history and discards the question text.

## Figures and source notes

The pause menu links to the floor plan, pair counts and radio comparison. The active source note links to the corresponding illustration. The client maps the exhibit type and selection state to a fixed fragment such as `./illustrations/#clock`. Only the fragment changes. The URL contains no visitor pose, question or recording history.

Opening the figure leaves the paused scene in its tab. The installation serves an illustrated paper, a PDF and the [captioned film](docs/film.md). The [film viewer](site/film.js) requests the film from GitHub Releases only when a reader opens it. Opening a chapter stops the synthesized preview. Closing the viewer stops the transfer and returns focus to the link that opened it. The trailer camera follows an edited path through the installation. Its soundtrack shortens the interval between the alarm and Houston’s reply. Use the archive clock for comparisons. The public demo has no dependency on either publication.

## Integrity, interruption and replay

The installation checks all 1,361 print IDs and SHA-256 digests **in order** because table positions refer to row numbers. For the 98 tapes, which change order, it checks the **set** of ID and digest pairs. The three investigations reference 533 distinct clips within the larger radio catalogue.

[Audio scheduling](walk/lab/audio.js) fetches the running comparison in batches of four. Each change of exhibit invalidates pending work. A late decode cannot start the previous cue. A missing cut leaves a gap. The table also discards textures that arrive after the visitor changes selection. The source view reads a separate ledger keyed by ID.

In the running museum, inspect `window.house.snapshot()` to trace a crossing. Compare `location`, `continuation.playing`, `museum.pinned`, `museum.ids` and `museum.failed`. A scheduled cue establishes what the browser requested. Confirming audible output requires a separate measurement.

[A recorded walk](walk/lab/trail.js) stores up to 1,800 samples at 10 Hz in the URL fragment. Each sample packs position, viewing angles, zoom, mute and either a held time or a print index into 12 bytes. Leaving the gallery ends recording. A replay needs the same collection order. It contains no audio, question text or complete history of the visit.
