# How the rooms stay connected

Soundings has two kinds of spatial relationships. The layout determines what you can see from where you stand. The audio engine determines what carries through a doorway. The browser can change the sound as you turn your head without rerunning a search.

Take **AS11-40-5930** from *The Photographs* to *Investigations*. [The client](walk/thread.js) resolves the active print’s archive ID, `record-photo-as11-40-5930`, to a position in the table’s index. The left print stays fixed. On the right, [moving sideways](walk/lab/shelves.js) lets you compare the DINOv2 image result (5941), the SigLIP 2 title result (5502), the next exposure (5931) and any verified overlaps. Here 5931 is also the only geometric match.

![Plan of the four exits from Shadow, the photograph that opens onto Tranquility Base and the steps that transfer a visit into Investigations](docs/museum.svg)

The plan faces the passage after a half turn from the starting view. The three comparisons share one open gallery. The 16 receivers in Shadow flank its entrance. The dashed arrow leads through the large photograph onto the Moon.

## What runs where

| Part | Responsibility |
| --- | --- |
| [Museum](walk/walk.js) | One Three.js scene, camera, movement controller and Web Audio context serve Shadow, The Descent, The First Step, The Photographs and Investigations. |
| [Tranquility Base](docs/tranquility.md) | The walkable Moon and the last minutes of the landing, in `walk/moon/`. It loads later than the rooms: on a fast computer after four quiet seconds in *Shadow*, otherwise when somebody comes near the photograph that opens. The ground comes from [the survey](survey/README.md). |
| [Companion and typed guide](docs/companion.md) | Run in the page, without a key or a server. |
| [Map of the walk](docs/tranquility.md#the-map) | [plan.py](site/plan.py) writes the page from [one data file](site/tranquility.json). It needs no WebGL. |
| [Voice service](guide-server/README.md) | Optional and hosted apart from the site. |
| [Collection](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11) | The installation ZIP supplies the original catalogue, geometry links, lighting, film, radio schedules, exhibits and source records. Additional recordings live in 137 audio packs. |
| [Site build](site/installation.py) | Checks the ZIP and the [walk source](tests/walk-hashes.json) against their SHA-256 digests. Restores the lighting corrections, film segment tables and recorded example path. Rewrites module and media paths for static hosting. |
| [Archive reader](site/archive.js) | Resolves room manifests, recording IDs, source information and media files from the browser. |
| [Listening demo](demo/README.md) | Runs separately with `npm start`. Uses generated prints and music so movement and proximity tests can run without the archive. |

### What the encoders decide

[Python builds the plan](gallery.py) before publication. The model weights and full feature matrices stay outside the browser. At runtime the client reads ranks, comparison IDs, transcript preferences and a table of words. The [reproduction guide](REPRODUCE.md) gives the checkpoint revisions, preprocessing and commands.

| Offline comparison | Output used in the museum |
| --- | --- |
| DINOv2 Small image against image, 384 dimensions | Visual neighbours, including the image choice at the table |
| SigLIP 2 Base/16 image against image, 768 dimensions | A second ranking for the walls. The placement algorithm adds the two image **ranks** after checking shared features. |
| SigLIP 2 catalogue title against other images | A separate title search. Only the starting print contributes text. |
| SigLIP 2 image against printed transcript excerpts | A preferred passage when several listening stations already cover the print. The selector can override it. |
| CLIP image, and BGE Small catalogue title, against 9,742 words | [What each print makes of a word](#asking-the-photographs). The less convinced of the two counts. |

Each comparison uses dot products of unit vectors within one model’s space. The two encoders never need to agree on coordinates. The plan combines their rankings and keeps the local feature matches, frame order and dates as separate evidence.

The [first trials](DATA.md#two-one-minute-trials) compared Gemini Embedding 2 on recordings with CLIP on captions. The published walk needs neither model to play a recording.

## From a room plan to a frame

[Three.js](walk/room.js) assembles Shadow from a plan shared with Blender. The plan describes 354 fixed parts and 26 light sources. [Blender Cycles](museum/room/SOURCES.md) traced up to four diffuse bounces at 64 samples per texel and saved direct and indirect light in two 1,024 × 1,024 textures. The WebGL 2 renderer samples those textures as the visitor moves. A [floor shader](walk/finish.js) adds a reflection from the current film frame. This lets the reflection follow the projector without baking a new room for every frame.

### From light to a picture

The five rooms are drawn in linear light into one half-float target, where a lamp may be brighter than white paper. [develop.js](walk/develop.js) turns that into the picture you see, once for each frame. It darkens the corners where two surfaces meet, lets lamps glow, and rounds off what is brighter than paper. A last touch of grain keeps dark walls from falling into bands. The curve leaves everything below 72 % alone, so words and photographs keep their colours. One rule holds in every room: nothing that you read is brighter than paper, so only lamps glow. A slow computer keeps the light and leaves out the corners. There the floors paint a dark seam along their walls themselves ([light.js](walk/light.js)). The two largest prints hang without the teal cast of their scans ([teal.js](walk/teal.js)).

[patina.js](walk/patina.js) makes one small tile of blotches, scratches, dust and hand marks when the museum opens. Floors are worn where people walk, edges are rubbed, and dust lies where nobody reaches. *Investigations* and the passage to it are drawn by [one surface shader](walk/lab/hall.js) that knows where their lamps are. All its standing boxes go to the graphics card as one mesh for each finish. In *The Descent* every mark has a cause: [descent-wear.js](walk/descent-wear.js) knows where people walk, where hands rest and what nobody reaches. What stands round the tapes is in [descent-fittings.js](walk/descent-fittings.js).

The same target serves [Tranquility Base](docs/tranquility.md), which loads later than the rooms.

### What loads first

The first view of Shadow waits for its film, its large prints, its surfaces and the baked light. Everything else that hangs on a wall goes through [one shelf](walk/media.js). A room is built around mounts of the right size, which show grey card, and its pictures follow, the nearest door first. Each scan is downloaded, checked and sent to the graphics card once, even when it hangs in two rooms. A picture that arrives while you are looking comes up over 0.9 seconds.

[The reader](walk/records.js) checks every byte against its SHA-256 digest, whether a room asked early or late. The [site build](site/installation.py) packs the 8.4 MB of baked light into 1.1 MB without loss, and the check runs on the unpacked file. A frame draws only the rooms that show [through a doorway](walk/view.js).

### How a voice moves through a doorway

[acoustics.js](walk/acoustics.js) traces a path from the listener to the source through the openings. It uses the first leg to pan the sound and the total path length to set delay and attenuation. A detour around a wall or an obstruction from a cabinet reduces transmission and lowers the cutoff of a low-pass filter. Short delays approximate reflections from the floor and ceiling.

Turning in place changes stereo balance. Stepping behind the wall can make the same voice quieter and less distinct. These are acoustic approximations for the virtual rooms. The archive preserves the original channel and clip identity.

### As loud as the next one

The archive cut its channels at very different levels. The sleeves in *The Descent* differed by 20 decibels. Every player measures a tape after decoding and sets its volume. The loudest crack on the tape limits how far it may go, and nothing but the volume changes. Receivers, sleeves, prints and the room radio share [one rule](walk/programme.js). Close to a dial in *The First Step* a tape runs on through its pauses. There it keeps one volume, because hiss that was raised by itself was as loud as a voice.

Every tape file has 69 thousandths of a second of nothing at its head, and a little more at its end. The coder put them there. The players leave them out, and fade the first and the last twelve thousandths of the tape itself. Without that, a tape begins and ends with a click.

The browser makes the footsteps, the projector, the tape deck and the little air that every room has. [A test](tests/sound.test.js) looks for what a visitor with headphones notices first: a seam in a loop, a hum, a step that begins with a click, a voice in one ear alone.

### Room music

[The score](walk/music.js) shares the walk’s audio clock and has its own gain control. Each visited room streams one four-minute MP3. The passage and the three comparison stations share the Investigations track. On crossing a threshold the old piece fades for four seconds and pauses. A return resumes playback. After a complete play the room rests for 18, 32 or 46 seconds in rotation.

The player uses the measured loudness of each file to aim for −40 LUFS before mixing. The programme lowers the music by 6 dB, a connected voice session by 12 dB and guide speech by 22 dB. The largest reduction wins. A foreground recording silences the music. A fast fade down and slower recovery keep short gaps in speech quiet. The music switch is per tab. Exhibit-only and original-channel listening override it.

The build checks the [five files](museum/CREDITS.md#room-music) against [SHA256SUMS](site/SHA256SUMS) independently of the Apollo installation pack. Playback needs no generation service. A failed track leaves the other rooms and the archive available. Inspect `house.snapshot().music` for the room, playback position, rest time, mix target, gain and failure state.

## One step through a doorway

1. [body.js](walk/body.js) proposes a step in metres. [crossing.js](walk/crossing.js) chooses a collision rule from the previous position. [museum.js](walk/museum.js) opens the rear boundary of Shadow only between the jambs. This lets the walker slide along a wall. Before a photograph that opens nobody slides: [stepin.js](walk/stepin.js) holds whoever walks on against it, up to 40 degrees from the side.
2. At the passage, the museum interrupts foreground playback and blocks the documentary from starting another chapter. On return, the documentary becomes eligible again. [programme.js](walk/programme.js) keeps the chapter cursor and recent listening history in session storage when available.
3. Gallery `(x, z)` maps to world `(−x, 24.6 − z)`. The passage runs from world z 7.26 to 13.52 m, with a 1.26 m walking allowance on either side of centre. Close-up sightlines use the current eye height, including when crouching.
4. [thread.js](walk/thread.js) resolves the primary lifted print or the tape that actually started playing. The print moves to the table once. The tape keeps its outline across changes of order. When related cuts stack together, the outline marks the family.

## What movement computes

| Exhibit | Stays fixed | Changes as the visitor moves |
| --- | --- | --- |
| [Missing voice](walk/lab/missing.js) | A cut from the 98 tapes in The Descent | Its position under caption, clock and sound rankings, then a grouping of possible relays. A close view isolates one trace. |
| [Twenty-three seconds](walk/lab/seconds.js) | A second of mission time once the visitor steps close | Sideways travel selects a desk, then individual paths at closer range. The four desks give way to a bank of 52 paths. The 23-second printed exchange has a three-second tape tail. |
| [Asked photographs](walk/flock.js) | The word and the place where the visitor asked for it | Looking at a print brings up its title. A nod or a shaken head changes how sure that print and its lookalikes are, which moves them nearer or farther. Walking away sends every print home. |
| [Photograph table](walk/lab/shelves.js) | A selected exposure | The companion changes with local feature matches, next frame number, DINOv2 image rank or SigLIP 2 title rank. Crossing the brass line on the way back releases the print. |

### Building a gallery from the plan

[The installer](site/gallery_install.py) indexes the original archive by row. `order[slot]` gives the original row at that mount. The inverse maps every reference back to a mount, including case companions, table ranks, geometric links, next exposures and radio subjects. A scan keeps its ID, crop and SHA-256. The comparison table uses the same scan as the wall. Old shared paths carry their original index through the inverse map. The installer rewrites the manifest digests in the generated client after verifying its source.

The order starts with 5930. Eleven sound anchors stay fixed. Within a catalogue phase the strongest local overlap takes priority. The sum of DINOv2 and SigLIP 2 **image** ranks resolves ties. The table’s **title** search uses a separate SigLIP 2 text-to-image ranking. The archived fields `image` and `mixed` mean DINOv2 and title retrieval when `captionQuery` is set. [Panorama alignment](walk/lab/panorama.js) uses the original matched points.

### Hearing a photograph

[mission.js](walk/mission.js) associates catalogue IDs with broad event bounds, reviewed comparisons and subject rules. Each clip has its own tape interval (±2.5 s), printed turn onset (±1 s), source page and channel. A museum clock comparison reports before, within, after or uncertain. Exposure times remain null. The projector advances independently.

[missionIndex](walk/mission.js) builds a list of eligible passages per print from eleven station lists and additional reviewed comparisons. An inscribed station always keeps its own passage. Elsewhere the following priorities apply in order, with each one breaking ties left by the last.

1. Prefer an unheard cut. [contact.js](walk/contact.js) treats reviewed copies on parallel channels as the same exchange.
2. Prefer a comparison reviewed for this frame, then a station’s subject link, then a fallback.
3. Prefer a tape interval that falls entirely within the catalogue event window, including clock uncertainty.
4. Prefer a passage that also applies to the facing print.
5. Use the SigLIP 2 preference among eligible station passages. Equal choices keep their original order.

For example, with **5370** facing **5371** and no listening history, one eligible passage precedes the photograph’s event window and the other follows it. Neither wins on time. The transcript preference chooses the passage about Earth. [Run the comparison with and without that preference](REPRODUCE.md#which-recording-plays-beside-a-print).

Selection and playback are separate. The gallery waits for a visitor to linger for 900 ms at a lifted pair or 1.25 seconds by a station before starting a request. [The built-site test](tests/gallery.mjs) checks the choices before playback.

[Investigation questions](walk/lab/investigate.js) use another representation. The browser ranks authored stops by words and character trigrams, checks what the records support and builds a route. It can decline a question. The visitor walks the route using the same controls.

### Asking the photographs

A word typed in *The Photographs* calls prints off the wall. No model runs in the browser. [words.py](words.py) ran CLIP and BGE before publication and packed their opinions of 9,742 words into [one table](site/words.bin) of 1.3 MB. [words.js](walk/words.js) answers from that table, [flock.js](walk/flock.js) moves the prints and [asking.js](walk/asking.js) waits for the word, the nod and the shaken head.

The chance that a print shows a thing comes from six steps.

1. CLIP compares the photograph with the word. BGE compares the museum’s title with *a photograph of* the word. Both scores say how far the word stands out from a fixed sample of ordinary words.
2. Each print asks its eight closest prints in DINOv2 space, and a closer likeness counts for more. After twelve rounds its opinion is a mix of its own and theirs. The room plays a round every 0.14 seconds. Prints in the crowd turn towards a lookalike while they ask.
3. The less convinced of the two opinions counts.
4. A title that names the thing adds certainty. Hand-written rules decide what a title names. The lander’s shadow isn’t the lander, and a flight *from* the Moon isn’t the Moon.
5. Without such a title the chance stops at 0.89. Two models can share a mistake, and a print counts as sure only from 0.9.
6. A visitor outranks the models. A yes lifts the print to 0.98 and a no drops it to 0.02. Part of that change applies to the word as a whole. The rest spreads through the prints that look alike.

| What you see | What it means |
| --- | --- |
| Up to 1.3 m away and still | A chance of 0.9 or more. The models and the title agree, or a visitor said yes. |
| 1.3 to 2.3 m away, trembling more with distance | A chance between 0.25 and 0.9. The label asks *Is this it?* |
| One print that comes halfway and goes home | No print reached 0.25. This one came closest. |

A word such as *loneliness* names nothing you can point at. Only the picture’s opinion counts then. Up to seven prints come, they ask *Does it fit?* and none is sure unless a visitor says yes. Colours skip the models. The table stores how much of each photograph has that colour. Names are answered by the titles alone. No model is asked to recognise anyone. The 37 prints that show somebody recognisable answer only to their titles and to 291 neutral or kind words.

The game *Find a photograph* reads the same table for something else. It counts how many lookalikes lie between any print and the one that a torn piece belongs to, and how many metres away that one hangs. The companion’s light shows whether the visitor comes nearer. [riddle.js](walk/riddle.js) holds its rules and [slip.js](walk/slip.js) the piece in the visitor’s hand. [How it is played](docs/companion.md#the-photographs)

Some requests are declined. *Fake*, *real* and other words that question the landing or vouch for it get the same reply, because looking alike can settle neither. [The word list](DATA.md#what-the-photographs-make-of-a-word) describes what else is missing.

Prints go home when the visitor presses X, walks 4.6 m away, leaves the room or stays still for two minutes. Until they’re back, the display case and its radio wait. No print comes within 0.74 m of the visitor’s head. With reduced motion the chosen prints appear in place, the others dim on the wall and nothing trembles.

Answers stay in local storage under `soundings.words` as a word, a frame and the number of times a visitor said yes and no. The pause menu can save them to a file or forget them. The visit history records that a word was asked. It never records which one.

## Following a photograph with the guide

Press **G** to start a visit. [The panel](walk/guide-panel.js) accepts typed requests on the static site. [The visitor controller](walk/guide.js) owns the current destination, selection, playback and visit history. Both the text and voice paths can request the same [named actions](walk/guide-intent.js). Only the browser resolves those names into objects in the scene.

1. **Find.** “The team” brings forward the highest ranked print from each of three reviewed sets covering the cabin, the controllers and Houston. “Houston” narrows the results to three reviewed records. [The catalogue](walk/guide-catalog.js) interleaves the gallery’s rankings for *mission control* and *controllers* within that set. Asking for *earthrise* uses the word table across the gallery. Asking to compare 5930 switches to the measured image, title and film sequence results.
2. **Walk.** [The route](walk/guide-route.js) feeds steering into the same [body](walk/body.js) and collision checks as keyboard movement. Movement pauses the walk and preserves its destination, source print and comparison method. “Continue” computes a route from the current pose. Stop discards it. In directions mode the route supplies floor marks and a bearing while the visitor moves. A changed destination cancels work waiting at the old one.
3. **Check.** The travelling print must match the other mount by record, frame number and file digest. For frames 5930 and 5931, the browser projects a measured pair of image coordinates onto the moving prints each frame. The ring stays on the same physical detail as the viewer turns.
4. **Listen.** [The audio controller](walk/guide-floor.js) keeps the continuous room programme audible while the guide is open. Its gain follows the mix, from 0.62 for typing to 0.32 for a connected visit and 0.09 under narration. A requested cut plays alone. The controller verifies the recording, waits briefly for speech to finish and closes the microphone during playback. It restores the previous microphone and radio choices afterward. Exhibits beside you keep playing while the guide is open. They drop under speech and stop for a requested recording. In *Investigations* the studies use the room’s sound, so the programme waits outside.

The optional [voice service](guide-server/README.md) accepts a local access code on loopback or a single-use invitation through a separate [HTTPS gateway](guide-server/shared.js). Only the public origin and the browser WebRTC modules enter a voice-enabled Pages build. The browser sends microphone audio to GPT Live over WebRTC. The [director](guide-server/director.js) receives transcript fragments and delegation events over a server connection. It keeps the scene at speech onset as well as the current view.

For a single clear control, [Decisions](guide-server/decisions.js) can select an action from a fixed list. For a request like “show me the one you mentioned,” Astra gets up to three recent exchanges, the latest result, the current view and a [possible connection](guide-server/companion.js) to another exhibit. Only a spoken offer counts when interpreting “yes.” A conversational answer leaves the scene alone. Typed requests use the browser’s English interpreter.

The browser checks the action sequence and its target before acting. It reports movement, arrival, visibility and playback separately. The server never gets camera controls, arbitrary URLs or file paths. [Follow one request from speech to the gallery](docs/voice-harness.md).

A stopped walker has a specific paused route. A glance at another photograph changes the scene revision. It leaves the pause ID intact. The server checks that ID from the first words of a resume request and the browser checks it again on delivery. Stop, a different trip or a later pause invalidates the old request. Relative print comparisons still require the same scene. The [room notes](guide-server/knowledge.js) supply facts for the current room and visible objects. The planner gets the radio channel from the start of a question, even if the programme advances mid-sentence.

A visitor can ask what’s on their right while photographs are still loading. The director keeps the last committed task alongside the new turn. The room can report the two results in either order. A late photograph updates the guide’s memory silently. A change of destination, **Stop** or **End** retires pending work. A listening sound from Live leaves space for a substantive answer. The director holds suggestions for the next relevant exchange so a future stop cannot interrupt the current answer.

At the start of a visit the server includes the validated opening view in Live’s initial context. When a print holds your attention, [the browser](walk/guide-sight.js) looks up the first image and title results, the next exposure and any measured overlap in [the same atlas](walk/guide-atlas.js) as the chart. The server checks the source and frame formats, then sends the facts through the silent context channel. This lookup makes no additional model request and leaves the camera alone. While a comparison is open its source stays fixed.

On the Moon the guide has no route, no prints and no recordings of its own. [guide-abroad.js](walk/guide-abroad.js) answers from [one closed list](walk/guide-outside.js), and [guide-line.js](walk/guide-line.js) holds the voice and its captions for as long as light needs there and back. These files are fetched when somebody goes outside. [What becomes of words in the air](docs/voice-guide.md#while-you-are-on-the-moon).

A request to see the first steps illustrates how retrieval works. The [catalogue](walk/guide-catalog.js) runs three searches within reviewed groups of Magazine 40 exposures. The first ranked result for each supplies a different piece of evidence. Frame 5866 shows the ladder, 5878 a footprint and 5880 a boot. For other subjects, Astra can propose up to three catalogue words. [The search](walk/guide-search.js) checks support for every concept and uses the gallery’s precomputed scores and visual neighbours to rank eligible prints. A request for a room takes a separate path through the navigator.

### Walking beside someone

[The companion](walk/friend.js) is a position on the floor, a line of text and at most one open question. It has no figure. You see [a lamp, a pool of light and a second set of footprints](walk/friend-presence.js), and in the projector beam a second outline. It stays in view, a little ahead and to one side, checks its place against the same floor plan as you, and comes closer when you stop. Its footsteps go through the room’s sound with their own direction.

It decides when to talk from your body. Stand still in front of something for a few seconds and it may say one sentence about it. Walk away and it drops the sentence. It never speaks over a recording. A question can be answered with **Y**, **N**, a button, a nod, a typed sentence or a spoken one. All of these reach the same function.

[Its voice](walk/friend-aloud.js) comes from its lamp and goes through the room like any other source. The recordings lie in small files, and [one table](museum/companion/lines.json) finds them by the words of the sentence, so text and sound can’t drift apart. Before it says anything, the museum measures how loud the tapes are at your ear at that moment. [What it says aloud, and what it only writes](docs/companion.md#its-voice)

[Its memory](walk/friend-walk.js) holds the rooms you visited, where you stood, what you heard to the end and which exhibits have come into view. “Where have we been?” draws it on the floor. “Goodbye” sends the lamp to something that never came into view. What an outing on the Moon leaves behind is kept [next to it](walk/friend-trip.js) and goes when you smooth out your footprints. All of it lives in the page and is gone when you reload.

Each room adds [one scene](docs/companion.md#writing-a-scene). Its lines are [written in advance with their sources](walk/friend-lines.js), and a [test](tests/friend.test.js) checks that no line lacks one. Its short remarks about exhibits are the facts in the [exhibit list](walk/guide-map.js), which doesn’t name sources yet.

### Which way is right?

[Ten sign faces](walk/guide-doors.js) cover the four exits from Shadow, four return approaches and both views inside the passage. Investigations holds three studies in one hall. The [room geometry](walk/passage.js) and [guide](walk/guide-map.js) share the sign text, dimensions and orientation. A ray through the centre of the view can hit the sign above an opening. The destination remains on the floor. A visitor who looks up can ask about the inscription and say “take me there” without losing that reference.

The [map](walk/guide-map.js) holds 141 landmarks in museum coordinates. Each pairs a place to look with a place to stand. In *The First Step* the face of a dial is 4.8 metres from the centre of the drum. The walking target is on a circle of radius 6.4 metres. Points along the arc pass through the same floor checks as an ordinary walk.

“On my right” asks for a direction. The browser rotates the offsets of nearby landmarks into the visitor’s frame of reference. It ranks candidates in four sectors by angle, elevation and distance. It excludes lines through the drum and the folds of the photograph walls. A marker on the edge of the screen can point to a door outside the view. These are approximate bearings. A desk or another object can still get in the way.

“What am I looking at?” asks about a surface. [The reader](walk/guide-focus.js) casts a ray into the current room. On the comparison table it checks which exposure is visible at the moving join. In the contact sheet it inverts the rack transform and checks the bounds of the individual print. When it can’t identify a print, the guide can still give a bearing to a nearby landmark. A touch or a click that is no drag asks the same reader. [touch.js](walk/touch.js) then has the route walk there, also when nobody has opened the guide. Any further touch, drag or key ends that walk.

[The conversation](walk/guide-story.js) keeps the subject, the last direction, facts already used and the next stop in a story for this visit. Asking for directions can select a nearby door while keeping a more distant destination. Turning updates the bearings without losing that destination. Asking for a new exhibit changes the subject. Ending the visit clears the history.

### Lighting the next doorway

The [floor light](walk/guide-path.js) follows the first 12 metres of the route. For each segment, it checks which sign planes the visitor would cross from the front, within 1.5 metres of the centre of the opening. The first crossing along the path wins. This matters in the passage to *Investigations*, where there are signs facing both ways. One depth-tested plane lights the selected opening. Pausing, stopping or arriving hides it. Reduced motion holds the floor light steady.

The [artwork](walk/room-print.js) above *The Photographs* uses the same decoded [contact sheet and end-wall print](walk/photographs.js) as the gallery. Each of 34 bays contributes two strips of 20 prints. The larger image in the centre is AS11-44-6674. The sign fills in when those two pictures arrive and adds no selectable copies or image requests. [Taste](https://docs.tastelabs.com/ai-tools/mcp) supplied visual references during design. The build and the running museum use only the local renderer and collection assets.

[Door tests](tests/guide-doors.test.js) check that every print appears exactly once in the arch. [Route tests](tests/guide-path.test.js) check both travel directions, a turn, a near miss and when the light should switch off.

### Clearance in the five rooms

All dimensions are in metres. In [The Photographs](walk/photographs.js), each of the four overhead reels has one tilted axis. Every row, rail and photograph shares that axis. Six rods rise from the upper rim through gaps in the arches. The lowest metalwork sits at 4.99 m above the floor and the tallest case post reaches 4.79 m. The floor shader projects each rim onto the tiles using the same tilt and radius.

The comparison track follows both banks of cases. Each pair of neighbouring bays shares a mitre. The carriage stops short of the narrower side of each bend so that the whole panel can rise through its slot. The original wall positions still control the gallery index, guide targets and print selection.

The Pages build checks the [installed gallery](tests/guide-mounts.mjs) with oriented boxes, expanding each reel part by 12 cm along each local axis. Only the ceiling is exempt, and six plates per reel must meet it. The same test checks the carriage corners at both extremes of each bay. [Ray tests](tests/architecture-wings.mjs) measure the distance from the walking limit to the pilasters in The First Step and check the hangers, print mounts and aisle in The Descent.

The [Shadow tests](tests/architecture-shadow.test.js) check cable runs, supports, receiver cabinets and door trim against the room layout. The [Investigations tests](tests/architecture-annex.test.js) check the passage, the space around the entrance sign, and the mountings for the displays and lights. These checks cover specific joints and clearances. Inspect new geometry from both directions at eye height as well.

### Following the same print across searches

The [print index](walk/guide-atlas.js) joins each catalogue ID to its permanent mount in the gallery. A short number works only if it identifies one print. For a model result the index checks the catalogue ID, scan digest, query method and rank against the study. For a neighbouring exposure it looks up the adjacent number in the same magazine. A gap ends that sequence. The gallery’s companion can also come from a measured overlap, which has its own point count.

When you pause in the open aisle on your first visit, frame 5930 comes off the wall with two neighbours. Asking for a particular subject or wall mount takes precedence. “Show me similar photographs” uses the print in focus. For cabin frame 5396, the DINOv2 image search returns 5390 and the SigLIP 2 search using 5396’s catalogue title returns 5529. [The catalogue](walk/guide-catalog.js) checks both first-place ranks and combines the labels if they refer to the same scan. Frame 6674 stays on the end wall.

The [flight controller](walk/flock.js) follows changes to the visitor’s pose while the prints approach. Once they settle, they stay in the room so you can move between them. The catalogue reports a visible set only when every requested print has loaded and its centre and four inset corners project inside the view. A failed scan or timeout cancels the set. This check cannot detect every possible occlusion by another object.

The [sight controller](walk/guide-sight.js) samples the centre of the view at most about six times a second and waits at least 240 ms before remembering a new print. A direct question can read the surface immediately. The last sustained view, the subject of a question, the starting print for a comparison and the destination can all be different. Image and title searches keep the comparison fixed. Repeating “Next frame” steps along the roll. Leaving a room on foot releases the comparison. None of these references survives the visit.

“Show me what you see” turns on [labels](walk/guide-vision.js). Candidate rays pass through the centre, the sides and projected landmarks. A label needs a measured surface hit. The browser reprojects that point between samples and checks it again on a question about a label. It draws at most three marks, so a missing label says little about what else is in view. The comparison uses crops from the same contact sheet as the wall. When two methods return one photograph, they share a column.

The [floor light](walk/guide-path.js) follows the first 12 metres of the remaining route. The depth buffer hides it behind furniture. Reduced motion gives a steady line and leaves steering to the visitor. During the Pages build, `node tests/guide-mounts.mjs` walks to every mount in display order and checks the centre ray against the actual gallery mesh. The browser test covers a shorter route through the connected rooms.

### When Live answers before a delegation

After 850 ms without a new transcript fragment or delegation, the director can check whether the visitor wants control back. That check can pause an active walk or give steering to the visitor. It cannot start a walk, play audio or close the session. A late delegation can reuse the same decision.

In *The Photographs*, an early observation can also bring prints into the aisle. The browser refuses this preview during a walk, a pause, playback or a turn, or when there is too little room. Starting motion or playback requires a delegation. A late delegation can reuse the preview result or retry a refused preview once in the same scene.

A named destination survives a glance. A relative request such as “Take me to the visual match” depends on the scene when speech began. A changed exhibit revision invalidates it, even if the change came before delegation. Typing or pressing Stop suppresses further voice commands until the server acknowledges cancellation.

## From image vectors to three dimensions

The current film and the earlier tour use different encoders. Both draw neighbour links from the full image vectors. A point’s final position comes from its mount in the gallery.

| View | Input | Variance in three principal components | Source |
| --- | --- | ---: | --- |
| [Research film](docs/research-film.md) and opening animation | DINOv2 Small, 384 dimensions | 28.6% | [Projection and mount coordinates](site/projection.json) |
| [Original tour](docs/film.md) and the paper’s historical wall comparison | CLIP, 512 dimensions | 41.5% | [Neighbourhood measurements](site/layout.json) |

[gallery.py](gallery.py) centres the unit DINOv2 vectors, projects them onto the first three principal axes and saves each frame ID with its mount and two full-space neighbours. [cloud.py](site/cloud.py) packs these numbers and a sheet with a small copy of every photograph into two files, 148 KB together. [build.py](site/build.py) checks both against the frame order of the gallery. [projection.js](site/projection.js) animates the transition once. Readers who prefer reduced motion see the gallery still.

The museum opens with the same two files. While the first room comes in, [cloud.js](walk/cloud.js) shows all 1,361 photographs on one sheet, in the order of their frame numbers. AS11-40-5903 leaves it first, and then always the photograph whose point is nearest to any that have left. So the cloud grows from one place, with the Earths on one side and the craters on another. It follows the bytes that [opening.js](walk/opening.js) counts, or the time where no bytes come. When the room has drawn its first picture, it tells the cloud what its camera sees. Every photograph then flies to its own mount in the gallery, past the visitor, and 5903 to its place on the wall, where it is the door to the Moon. This takes a second. The visitor can already walk.

This may cost a moment and no more. In Chrome on a computer without a graphics card the room came into sight 0.7 seconds later than without the photographs. A third of a second of that is their flight. On a line of 1.6 Mbit/s the two files take another 0.7 to 0.8 seconds. The script stands in the page, and both files are asked for before the museum’s modules. It draws in a worker and by the processor, because the graphics card has the museum to build. A quick processor draws some 60 pictures a second. The longer a picture takes, the fewer of them it draws, never on more than half of one core while files come in, and the museum has the rest. The canvas has 1.1 megapixels at most. The museum never waits for it. Without the files, or in a browser that cannot draw in a worker, the page stays black with its line and its bar. Whoever has asked their system for less motion sees the photographs brighten where they stand. `tests/cloud.test.js` checks where each of them goes.

[The earlier layout experiment](layout_experiment.py) measured how many CLIP neighbours survived in three dimensions and on the original walls. The [case catalogue](https://muratcankoylan.github.io/soundings/paper/#casebook) and [coverage figure](https://muratcankoylan.github.io/soundings/paper/#coverage) use the current plan. The build generates `cases.json` from the mounted rows and serves `plan.access` as `access.json`. The repository’s [site/access.json](site/access.json) preserves the original results.

## Public website

[The homepage](site/index.html) introduces the project and opens the museum, the Moon, the landing or the film. [The map](docs/tranquility.md#the-map), [What is real here](site/credits.html) and [the film](site/watch.html) have pages of their own. [lists.py](site/lists.py) writes the plain lists of every photograph, recording and film shot behind the second one. [The paper](site/paper.py) places the [interactive figures](site/figures.js) next to the experiments they describe. The build embeds the three small results tables in the paper so the charts can take their places before the browser scrolls to a bookmark. The JSON downloads come from the same files. Links to the original homepage figures lead to their new positions in the paper.

Two of the figures show the Moon. In [the first](site/crossing.js) a reader pulls a line between three photographs of the crew and the same views of ours. In [the second](site/descent.js) a marker moves along the tape of the landing, and Eagle’s window, the words and the clock follow it. [figures.mjs](survey/figures.mjs) takes the pictures for both inside the museum’s own Moon and writes the [chart](site/descent.html) from [the course of the landing](walk/moon/landing.js), so the chart stands there without a script and in print. The tape comes through [deck.js](site/deck.js), which the map uses as well.

[The listening experiment](https://muratcankoylan.github.io/soundings/paper/#listening) and the walkable listening room import the same [synthesizer](demo/score.js). One set of generated samples drives the speaker, the time ruler and the circular waveform. A worker renders a [procedural lunar illustration](site/lunar.js) once. Its relief is invented. The player starts only after a visitor requests sound.

[The Pages build](site/build.py) renders the paper, validates local links beneath a project prefix and copies a fixed set of public files. It serves Three.js and the rounded box geometry module from the same origin. A browser keeps every file from GitHub Pages for ten minutes, so the build marks each script and style in a page with the start of its digest, as in `walk.js?v=3f2a9c01`, and an import map carries these names to the modules. A page never runs the scripts of another release. The demo can show the three prints even without WebGL 2. The static site includes three stills from the original tour, two subtitle tracks and a [radio chart](site/bands.json).

GitHub Pages refuses files to an address that asks for too many at once. One visit asks for about 290, and for more as the companion speaks. A whole school class can stand behind one address. So every page carries [a few lines](site/patience.js) that change nothing until a file is refused. Then the page stops asking that host for half a second, and for twice as long each time it is refused again, up to twelve seconds. Each file waits on its own as well, up to thirty. For the next 200 files the page asks for six at a time. It gives up on a file after eleven refusals, which takes two and a half minutes, and on all of them after four minutes without a single answer. Somebody who has touched a tape hears within seconds that it does not come. The museum cannot open while one of its 144 modules is missing, so [its start](site/start.js) fetches them all in this way and opens then. Meanwhile the opening page says that the archive is busy, and for how long that can be. Some browsers remember that a module was refused and never ask again. For them the page loads itself anew, once, from the files that the browser now has. The [Moon’s modules](walk/outside.js) are fetched before they run, for the same reason. `node tests/refused.mjs _site` plays such a host and waits for the door to open. [A test](tests/patience.test.js) seats a class of thirty behind one address, on a host that answers 3,200 requests and then refuses all of them for a minute or longer. All thirty come in.

### The connected museum

The [walk](walk/walk.js) loads into Shadow with all four passages open. [Six chapters](walk/script.js) follow 26 recordings from liftoff to recovery. The [player](walk/programme.js) keeps track of what the visitor has heard. After the last chapter it cycles through mission minutes and scores eligible cuts by length, channel history and a seeded variation. It skips repeated caption keys.

The site serves 1,244 mounted cuts directly. For other cuts, the [reader](site/archive.js) looks up a pack, offset and length by recording ID. It requests those bytes from the dataset. If a server returns the whole pack, the reader slices out the requested interval. [The player](walk/shuttle.js) checks the recording’s SHA-256 before decoding it. A [local build](CONTRIBUTING.md#build-the-website) can serve every pack from the same origin.

The [question resolver](site/questions.js) runs in the browser. Press **Escape** to type a question. In Shadow, The Descent, The First Step and The Photographs, hold **V** to ask aloud when [on-device English recognition](site/browser-address.js) is available. In Investigations, use **/** to type. In The Photographs, **/** [asks the prints for a word](#asking-the-photographs). Requests to hear something, and longer questions with a reviewed recording, still go to the archive. The browser records the selected route in the visit history and discards the question text.

## Figures and source notes

The pause menu links to the paper, the map and *What is real here*. Under *Original study* it keeps the floor plan, pair counts and radio comparison. The active source note links to the corresponding illustration. The client maps the exhibit type and selection state to a fixed fragment such as `./illustrations/#clock`. Only the fragment changes. The URL contains no visitor pose, question or recording history.

Opening the figure leaves the paused scene in its tab. The [film viewer](site/film.js) streams from GitHub Releases when a reader opens a film. The homepage and paper header select the [current experiment](docs/research-film.md). The paper’s historical figure links open the [earlier tour](docs/film.md) at the corresponding timestamps. Each cut has its own chapters, notes, credits and subtitles. Closing the viewer stops the transfer and returns focus to the link that opened it.

## Integrity, interruption and replay

The installation checks all 1,361 print IDs and SHA-256 digests **in order** because table positions refer to row numbers. For the 98 tapes, which change order, it checks the **set** of ID and digest pairs. The three investigations reference 533 distinct clips within the larger radio catalogue.

[Audio scheduling](walk/lab/audio.js) fetches the running comparison in batches of four. Each change of exhibit invalidates pending work. A late decode cannot start the previous cue. A missing cut leaves a gap. The table also discards textures that arrive after the visitor changes selection. The source view reads a separate ledger keyed by ID.

In the running museum, inspect `window.house.snapshot()` to trace a crossing. Compare `location`, `continuation.playing`, `museum.pinned`, `museum.ids` and `museum.failed`. `asked` holds the current word, the print in view and whether the prints are still consulting. A scheduled cue establishes what the browser requested. Confirming audible output requires a separate measurement.

[A recorded walk](walk/lab/trail.js) stores up to 1,800 samples at 10 Hz in the URL fragment. Each sample packs position, viewing angles, zoom, mute and either a held time or a print index into 12 bytes. Leaving the gallery ends recording. A replay needs the same collection order. It contains no audio, question text or complete history of the visit.
