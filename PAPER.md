# How I built a museum from the Apollo 11 archive

*Soundings · Muratcan Koylan · Research article · Fifth edition · 24 December 2026*

[Soundings](https://muratcankoylan.github.io/soundings/museum/) is a virtual museum I built from the Apollo 11 archive. You can walk among 1,361 photographs, hear the crew talking to Houston and bring a print to a table to compare it with others. One of the photographs is a door. Keep walking towards it and you stand on the Moon, where its photographer stood.

At first I wanted to know which photograph should hang beside another. Then I built a room where the photographs could move. That gave me a problem in human–computer interaction. **How do you let someone change the question without losing sight of the photograph that made them ask it?**

Take [frame 5930](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5930). A shadow fills the foreground. There’s a sliver of gold at the upper right. Keep an eye on it as you switch between the three searches below. Which picture helps you work out what it is?

<!-- exhibit -->

DINOv2 finds another shadow, this time beside rocks. Give SigLIP 2 the title, “The photographer’s shadow beside Eagle”, and it finds the shadow of Eagle itself. Go forward one frame on the roll and the whole lunar module comes into view.

I originally hung those two consecutive frames on opposite walls. Today they’re 45 centimetres apart. The clue that brought them together was a small patch of ground. Near the end of this article you can stand on that ground yourself. To explain why I missed the clue, I’ll start with the radio.

## The first experiment

I started with one minute around touchdown. It begins 102 hours, 45 minutes and 30 seconds after launch. I had 51 records to work with, including radio clips, lines of transcript, photographs and film. Could a search put two accounts of the same moment near each other if I hid the timestamps?

Take the words “Contact light” in the printed transcript. Would the ten closest results include the tape running when the crew said it? Would a search starting with the tape find the printed line? I counted a link in each direction whenever the intervals overlapped, even if the tape held only noise. That gave me 70 links to look for.

I used [Silero](https://github.com/snakers4/silero-vad) to find speech and kept the recorder channel, starting sample and duration of each audio segment. Gemini Embedding 2 could take the sound itself. To try CLIP, I used [Whisper](https://github.com/openai/whisper) to turn the speech into text. I kept those machine captions separate from the printed mission transcript. Sometimes the two disagree.

Gemini found 35 links. CLIP found 36. Combining CLIP and a search for shared wording in equal parts recovered [43 of 70](https://github.com/muratcankoylan/soundings/blob/main/DATA.md#two-one-minute-trials). On a second minute from earlier in the descent, the combination tied with a simple text search. Both found 8 of 18 links. Shuffling the records could do as well.

There was a problem with the test. None of the photographs had a precise enough time to count. I could improve the score without improving a single match between a picture and a voice.

Then I turned an hour of the archive into a place. The program gave each record a position based on its similarity to the others. Of 41,398 records, only 12 were photographs and six were film shots. Those 18 positions fell into two clusters, each less than 15 centimetres across. For each speech clip I measured the distance to the nearest photograph. The median was **19 metres**.

I could walk for a long time hearing Apollo 11 without seeing much of it. I drew the floor plan myself and gave each photograph a place on the wall. The search would help decide which pictures hung together.

### Where the labels came from

The scan of 5930 came with a frame number. That let me look up its place on the roll in [NASA’s photographic index](https://ntrs.nasa.gov/citations/19720010771). I wrote short descriptions from the frame sheets, sometimes giving a whole sequence the same title. I also assigned broad time windows from the mission timeline. For 5930 I could say *during the moonwalk*. I couldn’t give you the second the shutter opened. Today I have an estimate: 110 hours, 55 minutes and 49 seconds after launch, good to about 12 seconds. It comes from the tapes and the television picture. The photograph itself still doesn’t say.

Across [1,361 prints](https://muratcankoylan.github.io/soundings/cases.json) I used **422 distinct titles**. I’ve corrected 19 of them since, so the list has 423 today. I called frames 5877, 5878 and 5879 “A boot print in lunar dust”. You can find all three by searching for [a footprint](#footprint). To tell them apart, I need the frame numbers. To compare the ridges in the dust, I need the pictures.

## A room for each question

You arrive in *Shadow*. A film plays above two pages of the radio transcript. Beside them hangs a photograph of an astronaut. The crew are talking about the lunar module’s shadow during the landing. The photograph shows one on the surface hours later. Can you tell which parts of the scene belong to the same moment?

A small green light waits beside the projector. It walks with you, and when you stop to look at something, it may tell you one thing about it.

From here you can follow the radio into *The Descent*, listen to the first steps on the surface in *The First Step* or browse 1,361 prints in *The Photographs*. The fourth exit leads to *Investigations*, where you can test a connection you found in another room. There’s one more way out, and it isn’t a doorway. The photograph of the astronaut opens when you walk up to it.

![Four views. Two rows of tape consoles lead to Earth at the end of a long hall. Round dials ring a drum, and one of them is red. On two walls of Investigations, 98 recordings lie in rows and two photographs join along a seam.](docs/rooms.jpg)

![Floor plan showing Shadow’s four exits, the photograph that opens onto Tranquility Base and how a selection moves through the museum](docs/museum.svg)

Walk up to **5930** in *The Photographs*. A display case rises with the print on the left and a sequence of related pictures on the right. Walk away and the case sinks back into the floor.

The browser remembers the catalogue number, AS11-40-5930. That’s frame 5930 from film magazine 40. Cross *Shadow* to the comparison table in *Investigations*. There’s 5930 again. Here you control the choice on the right. Step sideways to switch between the three results from the opening example.

### Following a photograph into another room

If you ask to see “the team”, do you mean the astronauts or the people in Houston? Either answer takes you to the same gallery. That gave me a useful rule for the guide. It can start walking while you decide.

Press **G** and type **Show me photographs of the team**. Then try **Show me photographs of the team in Houston**. I limited this search to three photographs I could verify in the catalogue. The gallery ranks them using the terms *mission control* and *controllers*. Look at the middle print, S69-39600. Who would you expect to see at Mission Control during the landing? The catalogue identifies members of the Apollo 12 crew watching from Houston.

Choose **middle** and ask **Where else is this?** The print comes with you to *The Descent*. There’s a second copy above the tapes. Now ask **Can I hear what they heard?** You’ll hear the crew request a reading on the 1202 alarm. I can trace that recording to a channel and a transcript page. I can’t tell you from the photograph which channel any one of those people heard.

What you type is answered in your browser, without a language model. Talking is an extra that somebody has to host. With the [voice guide](https://github.com/muratcankoylan/soundings/blob/main/docs/voice-harness.md), timing matters too. GPT Live 1.2 handles the conversation over WebRTC. GPT-6 Luna decides whether you gave a clear command. For a request that needs context, GPT-6.3 Astra can use the conversation and the room to choose an action. Only the browser knows when you can see the result.

In one Chrome test I used synthetic speech to ask for “the first steps”. The camera stopped **2.94 seconds** before all three prints were ready. Before the guide describes them, the browser checks that each image has loaded and that the centre and four points near the corners are in view. That tells me you *could* see the prints. I still don’t know which one caught your eye.

### What counts as “there”?

In one voice test I asked what was on my right. The guide named the door to *The Photographs*. I said “Tell me more” and it started explaining a computer alarm. When I asked it to take me there, it had lost the door altogether.

The voice had enough information to answer the first question by itself. The browser never learned which exhibit we were talking about. I changed the guide so a question about a direction also sets a reference in the room. The marker fades after eight seconds. The reference lasts until we change subjects, leave the room or end the visit.

Try “Turn toward it”. The door is straight ahead now. Say “Take me there” and you’ll walk through it. Ask what’s on your right again and you’ll get a different answer. The browser works out directions from a map of 141 landmarks. For a particular print it traces a line from your viewpoint to the surface of the picture.

There’s a harder version of this problem on the gallery wall. Suppose you’re facing one picture and ask about the one on your left. In an early test, “Tell me more” went back to the picture in the middle. The guide had taken the direction of the camera as a change of subject, even though the camera hadn’t moved.

I now keep track of those two pictures separately. A third can matter too. Say “Find frame 5930”, then “Show me the connections”. You can walk over to the closest image and ask for the title match from there. Both searches still start at 5930. If the second search started from the picture you’d just walked to, you’d be comparing two different questions.

### Somebody who walks with you

The guide waits until you ask. I wanted somebody who walks along, sees what you’re looking at and knows when to keep quiet. That’s the green light. It has footsteps of its own and, in the projector beam, a shadow next to yours. The museum calls it your companion. I’ll stay with *the green light* here, because further down a companion is a photograph.

Most of its work is deciding not to speak. You have to stand still for four seconds, with no tape playing, before it offers a remark about what you’re looking at. Then it waits at least 24 seconds before the next one.

Its 383 lines were written in advance, with an AI’s help. [Next to each one](https://github.com/muratcankoylan/soundings/blob/main/docs/companion.md) stands its source, or a mark that it claims nothing about the archive. Its small talk and its short remarks about the exhibits aren’t on that list, and they have no sources yet. For 20 of the lines the evidence is thin. When it says one of those, its lamp trembles.

You can hear it. A computer read most of these sentences before you came, so its voice needs no microphone and no server. The browser finds each recording by the words of the sentence. Change one letter, and the line is only written until somebody records it again. Nobody’s words of 1969 are spoken anew. When a sentence quotes more than a single word of theirs, you read it in silence. And while a tape is playing, the green light waits.

You can nod or shake your head to answer it. Ask whether it was on the Moon and it says, “No. I only know the pictures and the voices, like most people.” Walk out there and it stays on Earth. You can call it, but in July 1969 light took 1.3 seconds for the way, and its answer takes as long again.

### Building the rooms

I built the walk in [Three.js](https://github.com/muratcankoylan/soundings/blob/main/walk/walk.js). It runs directly in the browser using WebGL 2. Unity wasn’t part of the build. The five rooms share a scene, a camera and a Web Audio clock. A doorway changes which surfaces the browser draws and which recordings you can hear. A voice carries through an open door. Take a few steps behind a wall and it gets quieter and loses high frequencies. The Moon has a scene of its own, and it loads later than the rooms. On a fast computer that happens after a few quiet seconds in *Shadow*, on a phone when you come near the photograph that opens onto it.

I drew *Shadow* as a 16-metre square with a ceiling 6.2 metres high. Two programs read the same plan. [Three.js builds the room](https://github.com/muratcankoylan/soundings/blob/main/walk/room.js) from parts such as wall panels and beams, bevels their edges and combines pieces that share a material. [Blender Cycles](https://github.com/muratcankoylan/soundings/blob/main/museum/room/SOURCES.md) calculated how light from 26 emitters fell on the 354 fixed parts and bounced between them.

Look down while the projector runs. The light on the wood comes from two textures saved by Blender, one for direct light and one for reflected light. The moving reflection comes from a [shader](https://github.com/muratcankoylan/soundings/blob/main/walk/finish.js) that samples the current film frame and blurs it according to the roughness of the floor.

The gallery has a different problem. You can see hundreds of photographs at once, but you need the grain of the print you’re inspecting. The browser starts with a [single contact sheet](https://github.com/muratcankoylan/soundings/blob/main/walk/photographs.js) of small images and fetches detailed ones as you approach. Move on before a pair arrives and the next pair takes priority.

### Reading the doorways

From the middle of *Shadow*, can you tell what’s in a room before you can read its name? I tried three designs for the signs. I used [Taste’s MCP server](https://docs.tastelabs.com/ai-tools/mcp) and [design skills](https://docs.tastelabs.com/ai-tools/skills) to look through Apollo exhibition graphics, museum signs and late-1990s record sleeves. I liked the streaks of light on the sleeves, but they looked much the same above every door.

![Two entrances in Shadow. A fan of amber rays marks The First Step. Strips of photographs surround Earth above The Photographs.](docs/doorways.jpg)

I kept the light and let the contents of each room give it a shape. Above *The First Step*, each ray stands for one of the 52 dials. Across the room, each pair of strips holds the 40 photographs from one bay. That accounts for 1,360 prints. The last one, Earth, hangs alone at the end of the aisle.

In *The Photographs*, ask the guide to take you to *Investigations*. The first doorway to light up leads back to *Shadow*. As you cross the room, the light moves to the entrance you need next.

## How the image search works

Two people looking at 5930 might ask quite different questions. Where else does a shadow fall across the soil like that? Can you show me Eagle’s shadow? I wanted to let you try both searches on the same print.

For the first, [DINOv2 Small](https://huggingface.co/facebook/dinov2-small) turns the photograph into 384 numbers. Together they form an **embedding**. I keep the edges of each print by fitting it inside a square and padding the gaps. I scale each vector to unit length and rank the other photographs by the dot product, or cosine similarity, between their vectors.

For the second, [SigLIP 2 Base/16](https://huggingface.co/google/siglip2-base-patch16-224) puts words and pictures in a common space of 768 dimensions. I compare the title of the starting print with the **images** of the other 1,360 prints. A candidate’s own title never enters that score. This matters when dozens of photographs have the same title. For the 19 prints whose titles I corrected later, the search still uses the old one.

### Three searches for frame 5930

| Photograph | DINOv2 from image | SigLIP 2 from title |
|---|---:|---:|
| 5941 · Shadow beside rocks | 1 | 3 |
| 5502 · Eagle’s shadow | 14 | 1 |
| 5931 · The next frame | 725 | 292 |

You can check these ranks in the room. After “Show me the connections”, ask for “Next frame”, then “Why that one?” The two rows beneath each print give its position among the other 1,360 photographs. A rank of 1 means it came first.

The next exposure fell well down both lists. A comparison of whole images can miss the few pixels that explain the photograph. So the case in *The Photographs* starts with a different question. **Can I line up part of this print with another one?**

The case shows three photographs beside each print, one after the other. I call them its companions. When I have a measured overlap, the first companion is the print with the most matching points. Otherwise I try the next frame on the same roll, then the closest DINOv2 result. The other two places go to the best remaining DINOv2 and SigLIP 2 results, in that order. The three are always different. The table in *Investigations* lets you see each search’s first choice even when two rules agree.

<!-- casebook -->

I [ran the encoders ahead of time](https://github.com/muratcankoylan/soundings/blob/main/REPRODUCE.md). Your browser downloads the choices and fetches the scans as you approach. These comparisons run without an inference service.

### Does a boot count as a footprint?

In *The Photographs*, press **/** and type **footprint**. Six photographs come off the wall on a first search. In 5878 you can see the tread pressed into the dust. In 5880 you can see the boot. Would you keep both?

I used distance and movement to show how well a print fits the word. A strong match comes close and holds still. A weaker one hangs back and trembles. In the museum, centre the boot in your view and press **Y** or **N**. You can also nod or shake your head, with a mouse, a trackpad or a finger. My first version expected one size and one speed, and it ignored my nods. Now two nods mean yes, large or small, and two shakes mean no. Here, try **No** and watch the score under the *other* photograph.

<!-- footprint -->

A “no” sends the boot back. Why does the clear imprint start to tremble too? Part of your answer applies to the word across the collection. The rest spreads to photographs that look alike. That pulls the imprint’s score down from 0.934 to 0.841, below the 0.90 cutoff for holding still. You can disagree with one result and make a good one look doubtful.

The museum remembers your answers in this browser. Choose **Forget them** on the pause screen to start fresh. The example here saves nothing.

Where did the original scores come from? I built a [table of 9,742 words](https://github.com/muratcankoylan/soundings/blob/main/ARCHITECTURE.md#asking-the-photographs). CLIP compares each word with the image. BGE Small compares it with the title. Over twelve rounds, each print draws on the scores of its eight closest visual neighbours according to DINOv2.

I combined the weaker of the two scores with a rule I wrote to check whether the title names the object. I fitted the weights by logistic regression on 1,056 word and photograph pairs. For a search like *footprint*, the title has to pass that check before a print can hold still on its own.

How much trust does a steady photograph deserve? I [drew 36 words at random](https://github.com/muratcankoylan/soundings/blob/main/DATA.md#how-often-is-the-room-right) and used an AI model to judge whether each photograph showed the thing named by the word. I kept the scores hidden from the model. It marked 63 of the 97 pairs that scored at least 0.90 as matches. One mistake was easy to explain. *Engine* matched *Engineers*.

I tightened the title rules and revised the word list. Now 64 pairs cleared the cutoff and 62 of those matched. By the model’s count, the change removed 32 false matches and one correct match. I reused the same examples and the same AI judgments, so I still need a fresh test with human readers.

When you ask the guide to “show me the first steps”, I’ve made a different choice. I picked three groups of photographs in advance. The guide ranks the prints within each group and brings you a view of the ladder, an imprint and a boot. None of those exposures shows the instant Armstrong first stepped onto the Moon.

The lookalikes also make a game. Type **a riddle** and you get a torn-off piece of one photograph. The rest of it hangs somewhere on these walls. Walk, and watch the green light. It’s restless where the prints around you are far from yours, and it grows calm as you come closer. It counts the metres, and it counts the steps from one lookalike to the next. There are [24 pieces](https://github.com/muratcankoylan/soundings/blob/main/walk/riddles.js).

### From a score to a wall

My first layout used [CLIP ViT-B/32](https://proceedings.mlr.press/v139/radford21a.html) and catalogue text. I chose three reference photographs for each of twelve subjects. Each print joined the subject of its closest reference. A photograph taken outside, 5930, joined *Through the window* because of a shadow seen through the lunar module window. Frame 5931 joined *Sea of Tranquility*. I had placed those subjects **7.87 metres apart** at these two mounts.

For the [new layout](https://github.com/muratcankoylan/soundings/blob/main/gallery.py) I kept the room. Seventeen bays on either side each hold five columns of eight prints. Earth takes the last place straight ahead. Eleven prints stay beside their listening stations. The remaining prints follow groups of catalogue events, starting with the moonwalk. Within a group I follow the strongest measured overlap still available. To break ties or continue without an overlap, I add the two image ranks and take the lowest sum. Here both models look at pixels.

I deliberately started with 5930. Its neighbour 5931 was an easy win. What happened to the rest of the room?

| Same 1,361 mounts | Original | Current |
|---|---:|---:|
| Known overlapping pairs within one metre, out of 516 | 250 | 299 |
| Median distance between overlapping prints | 1.026 m | 0.900 m |
| Prints with none of their ten closest DINOv2 results among their ten nearest mounts | 165 | 83 |
| DINOv2 neighbours retained, out of 13,610 | 3,260 | 4,191 |

Both overlap and DINOv2 helped decide the order. These counts tell me what I put within reach. An independent test would ask a visitor to explain a photograph using what they found nearby.

## From 512 dimensions to three

In my [first gallery](https://github.com/muratcankoylan/soundings/blob/main/docs/film.md), CLIP described every photograph with 512 coordinates. How much of that neighbourhood could I keep on two walls? For each print I compared the ten closest images in CLIP with the ten nearest print centres in metres. The two lists shared **2.46 pictures on average**. Frame 5930 kept none of its ten neighbours. Frame 5931 kept two.

<!-- wall -->

### The projection in the film

I also tried placing each picture at a point in space. I subtracted the mean vector and used principal component analysis to find the three directions along which the CLIP vectors varied most. Those axes capture 41.5% of the variance.

In the original tour, each line connects neighbours in CLIP’s full 512 dimensions. A long line shows a pair that the projection pulled apart. Try changing the number of neighbours from ten to one.

<!-- comparison -->

| Neighbours per print | Gallery walls | Three principal components |
|---|---:|---:|
| 1 | 326 / 1,361 (24.0%) | 153 / 1,361 (11.2%) |
| 10 | 3,349 / 13,610 (24.6%) | 3,889 / 13,610 (28.6%) |

If you want to find the very closest match, the walls did better. If you’re looking for any of the ten closest, the projection kept more of them. At 1,020 mounts several prints tied for closest. Choosing the lowest mount number gave 24.0%. Choosing uniformly among ties would give 23.3% on average.

At 35 seconds in the [current research film](https://github.com/muratcankoylan/soundings/blob/main/docs/research-film.md), you can see the same transition with the new gallery. Each point starts in a projection of a 384-dimensional DINOv2 vector and lands on its assigned mount. The first three axes capture 28.6% of the variance. The identical percentage in the table above is a coincidence. It counts neighbours retained by the earlier CLIP projection.

## What the next frame revealed

Look again at the gold in [5930](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5930). Is it actually part of the scene in [5931](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5931)? Switch to **Aligned frames** and follow the ground across the seam.

<!-- alignment -->

I used RootSIFT to match 41 small patches of detail across the two pictures. I used 30 of them to estimate a perspective transformation from one image to the other and held back 11 to check it. All 41 landed within three pixels of their counterparts. They covered just 5.8% of one frame.

I then excluded points within five pixels of the originals and used a second detector, AKAZE, to find 191 new matches in the same two pictures. Would sliding one picture sideways and up or down work just as well?

| Alignment on 191 new correspondences | Within 3 pixels | Median error |
|---|---:|---:|
| Translation | 40 | 4.88 px |
| Original projective fit | 164 | 0.935 px |

The same transformation still aligned most of the new points. The check uses the same scene, so it tells us little about depth outside the shared patch. I left the seam visible.

### How many pairs can you reach?

Of 1,282 candidate pairs, 516 passed a geometric test for shared features. None of 40 unrelated controls passed. How many of the 516 could you reach in the museum?

In *The Photographs*, the display case shows you the three companions of a print. The table in *Investigations* offers a different set of choices, including the next frame on the roll. Try adding **Next frame number** to see how many more pairs that brings within reach.

<!-- coverage -->

The current cases cover **246 pairs**. Adding the next number brings 71 more into reach. The image and title searches add no further pairs because their first choices already appear in the cases. I left out the table’s geometry view because it lets you browse the very links I was testing for.

| Choice | Distinct pairs | Starting prints with a hit |
|---|---:|---:|
| DINOv2 from the image | 110 | 154 |
| SigLIP 2 from the title | 8 | 9 |
| Next frame on the roll | 197 | 197 |
| Any companion in the case | 246 | 270 |
| Case or next number | 317 | 270 |

The original layout reached 298 pairs with all four choices. Here is how they accumulated.

![Pairs available in the original CLIP layout](docs/access.svg)

If A leads to B and B leads back to A, that’s one pair but two starting prints. Only 270 photographs appear in the 516 known pairs. I deliberately tested consecutive exposures, which favours frame order. Using these same overlaps to choose companions gives the new cases an even more direct advantage.

Did newer image models find more overlaps on their own? For the first result from pixels alone, CLIP found 116 pairs, DINOv2 with padding found 110 and SigLIP 2 with its standard crop found 100. The title search poses a different question. A picture can illustrate “shadow” perfectly and share no ground with the original. The gain in the cases came from putting geometry first.

## Why a voice plays beside a picture

At the far end of the gallery there’s a half-lit Earth against a dark sky. Stop there and listen to the recording linked to it. Here’s the lunar module pilot’s line in the [printed transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=313).

> Got the Earth right out our front window.

<!-- earth -->

The crew took [frame AS11-44-6674](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=44&frame=6674) **on the way home**. The pilot spoke **on the way down to the Moon**. Hearing the voice as you look at the picture, it’s easy to mistake two moments for one.

The time printed next to a call is **mission elapsed time**, counted from launch. The transcript marks the beginning of a turn, with about one second of uncertainty. The tape has a channel, a sample offset and its own clock, uncertain by about 2.5 seconds. The catalogue bounds the event in which a photograph was taken. It gives no exposure time for any of the 1,361.

Take 5930 again. “Watch your shadow out there” appears at 102:44:04 on [scan 317](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=317). The HR1.15 cut starts at 102:44:04.800. The clip comes from the descent, hours before the moonwalk. Look for the three separate pieces of evidence when you stop at a print. On its own, even a radio call inside the photograph’s event window can’t tell us when the shutter opened.

Eleven listening stations keep their original passages. For other prints the [radio selector](https://github.com/muratcankoylan/soundings/blob/main/walk/mission.js) favours unheard passages, individually reviewed links and then subject matches. It considers the event window and the picture facing yours. I embedded the eleven stations’ printed passages with the same SigLIP 2 text encoder I used for the catalogue titles. For 131 photographs with several eligible station passages, the closest passage in that shared image and text space can break a remaining tie.

I ran the selector twice for each print, with a fresh listening history each time. Turning on the tie-break changed the recording for **13 of the 131**.

[Frame 5370](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=36&frame=5370) shows Earth through a spacecraft window. Without the tie-break, the selector chose “Yes. They finally gave me a window to look out.” With it, the choice was “Got the Earth right out our front window.” That second call fits the view, but it came more than a day after the latest possible date for the photograph. [Try both choices](https://github.com/muratcankoylan/soundings/blob/main/REPRODUCE.md#which-recording-plays-beside-a-print).

In a [separate check](https://github.com/muratcankoylan/soundings/blob/main/tests/gallery.mjs), ignoring the event window changed seven first choices.

Across the gallery, **632 photographs** have at least one radio link, up from 580. The choices draw on 37 cuts, including three pairs of channels carrying the same speech. The rest of the museum has its own listening programme.

### Three other views of Earth

Stay by frame 6674. The picture facing it changes twice, six seconds apart. Here are the three choices in order.

| Frame | How it got here | Catalogue event |
|---|---|---|
| AS11-44-6675 | Next number on the roll | Return to Earth |
| AS11-44-6673 | DINOv2 from the photograph | Return to Earth |
| AS11-36-5293 | SigLIP 2 from the title | Earth departure |

The title of 6674 is “Light and shadow across the disk of Earth”. A view of clouds taken on the way out can fit those words just as well as a view taken on the way home. To tell the two journeys apart I still need the catalogue.

## When the title predicts the answer

In my first layout, 580 prints had a radio link. Of those, 564 shared a theme with their first companion. **496 of those matches had identical titles.**

I was checking a search that used titles against labels I’d assigned from the same titles. Two prints with identical wording were guaranteed to agree. That explains much of the apparent success rate of 97.2%.

<!-- breakdown -->

What if the search had to find a different title? I let the image and mixed searches consider the same photographs across all subjects and excluded the original title.

| Rule for choosing the companion | Shared theme out of 580 |
|---|---:|
| Original first companion | 564 |
| Original second companion | 326 |
| Original third companion | 179 |
| Mixed score, all groups, different title | 473 |
| Image alone, all groups, different title | 332 |

Only the last two rows make a like-for-like comparison. Including text recovered 473 shared themes against 332 from the images alone. The mixed search also returned the same few pictures more often. Across **all 1,361 starting prints**, one photograph came first 112 times with text. The most frequent image-only result came first 20 times. To test historical accuracy I’d need evidence independent of the titles.

## Finding the same call on two tapes

The radio archive has a different kind of duplication. Several channels could record the same transmission. Two recordings of a sentence can sound alike even when only one has a usable caption.

I used Whisper base.en for most captions, with a second pass using small.en on selected ground-to-crew recordings. What happens when the caption misses a whole transmission?

Take the Earth remark again. Its printed time is 102:38:20, measured in hours, minutes and seconds since launch. I took 1.568 seconds from recorder channel HR1.15 and searched 98 nearby clips, including the reference. Two were too short. One candidate, HR2.28, had no machine caption. Listen for “Earth” and “window” on both channels. These are the full cuts. The plot below uses only the short passage they share.

<!-- tapes -->

To search by sound I split each recording into twelve frequency bands. I used six alternating bands to slide the recordings into alignment. Select **Fit** to see them. Then select **Check**. The other six bands had no say in the timing. Do the bright patches still line up?

<!-- signal -->

| Search | Rank of the uncaptioned cut on HR2.28 | Cuts compared |
|---|---:|---:|
| Caption | Tied for 48–80 | 98 |
| Tape clock | Tied for 5–7 | 98 |
| Sound | 8 | 96 |

Recording ID put the clip last in each tie. The clock alone put it in the top seven. The sound gives a second reason to think it carries the call. Correlation was 0.865 in the bands used for alignment and 0.836 in the other six. I ranked each candidate by its lower score.

### How often can unrelated sounds line up?

I set a threshold of 0.454 using 98 recordings shifted in time. Of 96 eligible clips, 34 passed, including the reference and ten without captions. In *Investigations*, you can watch the same 98 clips change places as you switch between caption, time and sound.

I also searched five other clips per candidate, from the same channel at different times and of similar length. Fifteen of 480 passed. Twelve of those matches fell within the same two seconds. In a separate check of the 200 longest remaining clips, 26 passed. Longer recordings give a search more chances to find accidental agreement. That’s why I kept the time window narrow.

## Walking through 23 seconds

Ten seconds after the printed Earth remark, the crew called out “1202”, an alarm from the lunar module’s guidance computer. Houston’s reply starts 23 seconds later in the transcript. I wanted to hear what was happening at different desks during that gap.

The brass marks in *Investigations* turn those seconds into a distance you can walk. Step close to hold the clock still. Move sideways to switch desks, then closer to inspect individual channels. Of 52 recording channels, 46 carry sound, two carry timing signals and four lack audio. The tapes tell us what each channel carried. They can’t tell us which channels a controller had in their headset.

The [mission report](https://sma.nasa.gov/SignificantIncidents/assets/apollo-11-mission-report.pdf#page=62) puts the computer event at 102:38:22. The transcript records the alarm at :26, the number at :30, a request for a reading at :48 and the reply at :53. The tape clocks are uncertain by ±2.5 seconds. The interval between two printed lines can’t tell us how long the controllers spent making a decision.

### Try holding the clock still

The [listening room](https://muratcankoylan.github.io/soundings/demo/) uses three instruments playing a short score so you can hear precisely what changes. Cross the second brass line, walk sideways, then step back. Here’s the same idea at your desk.

<!-- listening -->

In a scripted walk through the museum the display held at 11.594 seconds across four desks and one individual channel. With the clock running, it advanced 8.699 seconds over the route. That test checks the clock. Whether the interaction helps someone understand the alarm is still an open question.

## Why the voices kept repeating

The [collection](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11) covers 260 selected minutes of the mission on 52 channels. Of 168,598 intervals, 167,300 contain playable audio. Some are noise. Some are copies of the same call. Only 67,348 were labelled as speech.

In one early build, the fixed exhibits and their follow-up cues referenced just 882 distinct clips. The photographs drew on eleven. Lifting a print bypassed the check for recent playback. A scripted walk past twenty prints, stopping for three quarters of a second at each, started the same two recordings twenty times.

I made a lifted print wait 900 milliseconds and check the listening history. The same quick pass went quiet. Longer stops produced three different clips.

### Deciding what comes next

After “1202” I want to hear the reply. A search for similar sounds can give me another copy of the question. I arranged 26 reviewed excerpts into six chapters, from liftoff to recovery. Approaching an exhibit can interrupt a chapter, even mid-sentence.

After splashdown, 41,853 clips qualify for the [open archive](https://github.com/muratcankoylan/soundings/blob/main/walk/programme.js). The player rotates among minutes, favours longer clips and less recently heard channels, and skips repeated captions. The browser can fetch a single MP3 by byte range from one of 137 packs.

In *Investigations*, the [question box](https://github.com/muratcankoylan/soundings/blob/main/walk/lab/investigate.js) searches descriptions of stops I wrote. It compares words and strings of three characters, checks which records can support an answer, then offers a route or declines the question. The answers come from reviewed material. The browser runs the search locally without calling a language model.

## What plays on the projector

The projector runs 96 muted shots from twelve reels. The radio can continue through a cut. I paired the footage and calls by hand because I couldn’t verify each film frame’s mission time.

I tried using visual similarity to pick the next shot. For 22 shots the search used features averaged over nine frames. For 29 it used neighbours from an earlier layout within the same activity and time interval. One reviewer labelled the number of people, brightness and dominant colour in one still per shot.

I kept those labels out of the search. Its choices matched all three labels 13 times in 51 comparisons. The next shot on the reel did so 18 times. Counting at least two labels would reverse the result, 45 to 42. I kept the original test and dropped the model’s choices. This measured resemblance between stills. It tells me little about how a cut feels in motion.

## Standing where the camera stood

I’ve asked 5930 what it looks like, what its title means and what comes next on the roll. One question was missing. Where did the photographer stand?

The stones can tell you. If two photographs show the same stone, it lies where two lines of sight cross. With enough of them you can work out both at once, where the stones lie and where the cameras were.

In December 2026 I used AI to help reconstruct Tranquility Base from the photographs on film magazine 40. Of the 125 photographs the crew took there, **118 now have a place and a direction**. They share 30,490 points. I used the dimensions of Eagle in NASA’s drawings to set the scale. With those measurements I could put the stones, the ground and Eagle back in place. I call the result our Moon. I also used AI to help write the code for the walk outside, the landing and the green light.

So what is the gold in 5930? It’s the foot of Eagle’s south leg, **16.7 metres** from the camera. The picture ends two degrees to the right of it. The next frame was taken 14 centimetres away, by our estimate about seven seconds later. The photographer had only turned, 34.5 degrees to the right. I once hung those two prints 7.87 metres apart.

And 5941, the photograph that DINOv2 put first? It comes from the same spot too, a little over a minute later and turned 5.6 degrees to the left. That makes three photographs from one place. The search ranked one of the other two first and the other 725th. It compared what they show. Where they were taken never entered the score.

Once a camera has a place, a direction and a lens, the museum can draw what stood in front of it. Pull the line across. Where does the photograph end, and who is missing on the other side?

<!-- crossing -->

### How far can you trust the place?

The survey puts the estimated error in camera position at 15 centimetres or less for half the photographs. For 5930 the estimate is 25 centimetres, and that may be too good. The small stones suggest that it was taken 30 to 40 centimetres farther south. The whole map may be 4 percent too large or too small. On it, the seismometer stands 28.3 metres from Eagle. Pictures from orbit give 28.5.

I used separate runs of the same AI model to write new code to check the survey for errors. One camera looked two degrees past its true direction. The twelve pictures that begin with 5930 should have closed a full circle and missed it by 1.3 degrees. Two small craters turned out to be boot marks. All of that is repaired. No surveyor and no historian has checked the rest. Vladislav Pustynski and Eric Jones [measured 116 cameras of this walk](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11Photogrammetry.html) in 2014. I haven’t compared the two lists yet. [The data and the programs](https://github.com/muratcankoylan/soundings/blob/main/survey/README.md) are open to anybody who wants to.

Seven photographs still have no place. Four of them are 5877 to 5880, the boot prints and the boot from your search for a footprint. They share points with each other, but with none of the 118. The moment when Buzz Aldrin made the best-known print is known to within four seconds. The place is known only to within 1.6 metres. So that print is missing from our Moon.

Could you mistake our ground for the real one? AI judges looked at 40 pairs, a piece of a photograph beside the same piece of our Moon, and had to find the photograph. In the first round they were right 38 times. Then the stones were made anew, and one more judge got 40 other pairs. With far ground it was right eight times out of eight. With stones it was right 17 times out of 32, hardly better than tossing a coin. But that judge had worked on the stones itself, and no person took part. I take it as a hint.

## A photograph you can walk into

The big photograph in *Shadow* is frame 5903, with Buzz Aldrin in it and the photographer reflected in his visor. Walk up to it and don’t stop. The photograph opens, and you stand where the camera was, 3.2 metres west and 4 metres north of the middle of Eagle.

Nobody is there. The museum never draws a member of the crew. You meet them in their photographs, on the tapes and in their footprints. **422 boot prints** lie where a photograph shows one, and each appears when somebody came by. About 2,600 more fill the way in between, and those are made up.

How can you tell the two apart? Press **P**, or touch “Real ground”. The crew’s own photographs unroll flat over the ground they show, and everything else goes dark. The dark part is ours.

You can turn the mission clock, too. The hatch was open for 152 minutes. The museum has tape for 67 of them, and somebody speaks for about 17. The rest is silent, apart from your own breath. Turn the clock further and it runs through the years to this very minute. Your boots leave no prints then, because nobody has been back. The Sun stands where it stands over the real Tranquility Base, and for two weeks of every month that’s below the horizon.

### What I got wrong outside

The first time I tried it, I couldn’t find the way in. Once I was out, a list of everything I could do hung on my arm, like the one the crew had sewn onto their gloves. I found it confusing.

Now there’s a sign over the photograph, and a card gives you one thing to do at a time. Jump. Stand where a photograph was taken. Throw a stone. Call the Earth. There are thirteen of these small missions, and the last one is to land Eagle yourself. I haven’t tested yet whether that’s clearer for anybody else.

### A place you can send

Take a picture out there and you can send it as a link. The link holds no image. About twenty letters give the second, the place and the direction of your camera, and your last footprints travel along. Whoever opens it finds your photograph on an easel in *Shadow* and can walk into it.

On the [map of Tranquility Base](https://muratcankoylan.github.io/soundings/tranquility/) you can lay out a whole walk for somebody, up to eight places with a sentence of yours at each. No server keeps your words.

## The last minutes before touchdown

The last console in *The Descent* plays the 1202 alarm. Keep walking towards it and you stand at Eagle’s left window, 102 hours, 42 minutes and 57 seconds after launch. The first voice is Houston, answering the last of the alarms. For 222 seconds you hear HR1.15 without a break. The minute from my first experiment is in there. This time “Contact light” comes with a view.

How did Eagle come down between the words? The recordings of its flight data are lost. But the crew read their height out loud, 18 times in the last 160 seconds, and the archive has the tape. A smooth curve through those numbers fills the seconds in between. It passes within seven feet of every height but the first two. Aldrin calls 750 feet and then, 4.4 seconds later, 700. At the speed he gives, they would have lost nearly 100 feet. His heights and his speeds don’t fit each other there. Our curve keeps his speeds and misses both heights. It passes at 786 and 690.

Remember “Watch your shadow out there”? It turned up beside 5930, hours too early. Here it has its own second. Go to 102:44:04 and look for a small grey dot beside the scale on the glass, between 20 and 30. Then keep your eye on it while Eagle comes down.

<!-- descent -->

Listen to that line again. NASA printed “Watch your shadow out there”. On the tape it could also be “Got the shadow out there”. What do you hear?

### Taking the stick

At almost any second you can press **E**, or touch “Fly it yourself”, and take the stick. The tape stops at once, because its voices belong to the crew’s landing. From then on it’s yours. The rules follow the program Armstrong used. You lean the ship to change its speed over the ground. Each click changes the descent by one foot a second. Take over at 400 feet, touch nothing, and you hit the ground 40 seconds later, still going 55 kilometres an hour across it.

What do we know of the real landing? The heights and the words are on the tape. The last 2.4 metres across the ground are in a photograph, because one of Eagle’s probes left a furrow in the soil as it slid. The rest of the way, the cabin and the dust are reconstructed.

## What I’d test next

At the start I asked how you can change the question without losing sight of the photograph. In *Investigations*, 5930 stays where it is and the picture beside it changes. On the Moon you stand in its place. The sliver of gold has its answer. The photograph of Earth leaves a harder question. When you hear the pilot describe Earth, do you assume he’s looking at the view in the photograph?

I’d show half the visitors separate timelines for the photograph and the radio, then ask everyone two questions. Which way was the spacecraft travelling when the pilot spoke? Which way was it travelling when the shutter opened?

I’d also give two groups the same photographs in the same positions. One group would see uncertain prints tremble. The other would see them hold still. Before explaining the motion, I’d ask which match the system doubts and which photograph they would keep. I want to know whether the movement helps people read the score and whether it makes them more likely to discard a clear imprint.

The Moon needs a third test. A place you can walk around in is easy to believe. I’d show one group 5930 on the wall and let another stand where its camera stood, then ask both what the gold is. Afterwards I’d ask the second group which parts of the ground were photographed and which were made up. If they can’t tell, the labels have failed, however real it looks.

I haven’t run any of these visitor studies. AI agents have played visitors, and a robot walks the museum before each release. They find faults. They can’t tell me what a person understands. The experiments above measure what the software retrieves, where it puts things and when it responds.

### Sources

The [architecture](https://github.com/muratcankoylan/soundings/blob/main/ARCHITECTURE.md) traces a visit through the rooms. The [methods and data](https://github.com/muratcankoylan/soundings/blob/main/DATA.md) explain the trials and the limits of the public release. You can [repeat the pair count](https://github.com/muratcankoylan/soundings/blob/main/DATA.md#what-you-can-count-from-a-clean-checkout) on four prints. The [reproduction guide](https://github.com/muratcankoylan/soundings/blob/main/REPRODUCE.md) covers the current layout, model revisions, inputs and 4,083 companion choices. The original CLIP replay uses a separate research packet.

Two documents belong to the Moon. One says [how it was measured](https://github.com/muratcankoylan/soundings/blob/main/docs/site-survey.md), with every error found so far. The other says [how it was made](https://github.com/muratcankoylan/soundings/blob/main/docs/tranquility.md) and what is reconstructed. [What is real here](https://muratcankoylan.github.io/soundings/credits/) sorts the whole museum into five kinds and names the people whose work it uses. Most times of the photographs outside were set by hand by Ben Feist and Robin Wheeler for [Apollo in Real Time](https://apolloinrealtime.org/11).

The Earth remark is on printed page 311 of the [air-to-ground transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=313). NASA Johnson Space Center provided the [recordings](https://archive.org/details/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav), digitized by UT Dallas. Photographs courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center.

[Download the research film in 1080p](https://github.com/muratcankoylan/soundings/releases/download/v0.4.0/Soundings-Research.mp4) (83 MB) or the [720p screening package with credits](https://github.com/muratcankoylan/soundings/releases/download/v0.4.0/Soundings-Research-screening.zip) (22 MB ZIP). The film was made before the Moon was added. [Research film notes](https://github.com/muratcankoylan/soundings/blob/main/docs/research-film.md) · [Original CLIP tour and credits](https://github.com/muratcankoylan/soundings/blob/main/docs/film.md).
