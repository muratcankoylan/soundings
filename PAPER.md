# How I built a museum from the Apollo 11 archive

*Soundings · Research article · Third edition*

[Soundings](https://muratcankoylan.github.io/soundings/museum/) is a virtual museum I built from the Apollo 11 archive. You can walk among 1,361 photographs, hear the crew talking to Houston and bring a print to a table to compare it with others.

I wanted to know whether an image search could help me decide which photographs to hang together. Take [frame 5930](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5930). A shadow fills the foreground. There’s a sliver of gold at the upper right. Which picture would help you work out what it is?

<!-- exhibit -->

An image search finds another shadow, this time beside some rocks. Including the catalogue text brings up a different shadow. Go forward one frame on the roll and you can see the whole lunar module.

Neither search put that frame in the top hundred. To see why, it helps to go back to the first version of Soundings, before there were walls.

## The first experiment

I started with one minute around touchdown. It begins 102 hours, 45 minutes and 30 seconds after launch. I had 51 records to work with, including radio clips, lines of transcript, photographs and film. Could a search put two accounts of the same moment near each other if I hid the timestamps?

Take the words “Contact light” in the printed transcript. Would the ten closest results include the tape running when the crew said it? Would a search starting with the tape find the printed line? I counted a link in each direction whenever the intervals overlapped, even if the tape held only noise. That gave me 70 links to look for.

I tried two ways to search the radio. One model, Gemini Embedding 2, could take the recording itself. For the other, CLIP, I first turned the speech into text. That let me compare a photograph with the words on a tape.

Gemini found 35 links. CLIP found 36. Combining CLIP and a search for shared wording in equal parts recovered [43 of 70](https://github.com/muratcankoylan/soundings/blob/main/DATA.md#two-one-minute-trials). On a second minute from earlier in the descent, the combination tied with a simple text search. Both found 8 of 18 links. Shuffling the records could do as well.

There was a problem with the test. None of the photographs had a precise enough time to count. I could improve the score without improving a single match between a picture and a voice.

Then I turned an hour of the archive into a place. The program gave each record a position based on its similarity to the others. Of 41,398 records, only 12 were photographs and six were film shots. Those 18 positions fell into two clusters, each less than 15 centimetres across. For each speech clip I measured the distance to the nearest photograph. The median was **19 metres**.

I could walk for a long time hearing Apollo 11 without seeing much of it. I drew the floor plan myself and gave each photograph a place on the wall. The search would help decide which pictures hung together.

## A room for each question

You arrive in *Shadow*. A film plays above two pages of the radio transcript. Beside them hangs a photograph of an astronaut. The crew are talking about the lunar module’s shadow during the landing. The photograph shows one on the surface hours later. Can you tell which parts of the scene belong to the same moment?

From here you can follow the radio into *The Descent*, listen to the first steps on the surface in *The First Step* or browse 1,361 prints in *The Photographs*. The fourth exit leads to *Investigations*, where you can test a connection you found in another room.

![Floor plan showing Shadow’s four exits and how a selection moves through the museum](docs/museum.svg)

Walk up to **5930** in *The Photographs*. A display case rises with the print on the left and a sequence of related pictures on the right. Walk away and the case sinks back into the floor.

The browser remembers the catalogue number, AS11-40-5930. That’s frame 5930 from film magazine 40. Cross *Shadow* to the comparison table in *Investigations*. There’s 5930 again. Here you control the choice on the right. Step sideways to switch between the three results from the opening example.

### Building the rooms

I built the walk in [Three.js](https://github.com/muratcankoylan/soundings/blob/main/walk/walk.js). It runs directly in the browser using WebGL 2. Unity wasn’t part of the build. The rooms share a scene, a camera and a Web Audio clock. A doorway changes which surfaces the browser draws and which recordings you can hear. A voice carries through an open door. Take a few steps behind a wall and it gets quieter and loses high frequencies.

I drew *Shadow* as a 16-metre square with a ceiling 6.2 metres high. Two programs read the same plan. [Three.js builds the room](https://github.com/muratcankoylan/soundings/blob/main/walk/room.js) from parts such as wall panels and beams, bevels their edges and combines pieces that share a material. [Blender Cycles](https://github.com/muratcankoylan/soundings/blob/main/museum/room/SOURCES.md) calculated how light from 26 emitters fell on the 354 fixed parts and bounced between them.

Look down while the projector runs. The light on the wood comes from two textures saved by Blender, one for direct light and one for reflected light. The moving reflection comes from a [shader](https://github.com/muratcankoylan/soundings/blob/main/walk/finish.js) that samples the current film frame and blurs it according to the roughness of the floor.

The gallery has a different problem. You can see hundreds of photographs at once, but you need the grain of the print you’re inspecting. The browser starts with a [single contact sheet](https://github.com/muratcankoylan/soundings/blob/main/walk/photographs.js) of small images and fetches detailed ones as you approach. Move on before a pair arrives and the next pair takes priority.

## How the image search works

To find another picture like 5930, I used [CLIP ViT-B/32](https://proceedings.mlr.press/v139/radford21a.html), a model trained to match images with descriptions. Its image encoder turns each photograph into a list of 512 numbers called an **embedding**. A second encoder puts text in the same space, so a caption and a photograph can be compared.

Think of each list as an arrow. I scale each arrow to a length of one, then compare their directions. The cosine of the angle between them is the similarity score. A score near one means the model sees a close resemblance. It says nothing about how much time passed between exposures.

### Three searches for frame 5930

Here’s how the three pictures from the opening example ranked among the other 1,360 photographs. The first search compares only the pictures. The second also uses the catalogue text. To find 5931, I just added one to the frame number.

| Candidate | What you see | Image rank | With text |
|---|---|---:|---:|
| 5941 | Shadow beside rocks | 1 | 41 |
| 5906 | Photographer’s shadow | 3 | 1 |
| 5931 | Astronaut and lunar module | 259 | 565 |

Why does 5906 move up? Its title begins “The photographer’s shadow”, just like 5930. The mixed search gives that phrase two opportunities to count.

First I add the unit vectors for the picture and its caption, then scale the sum to unit length. That gives a **joint vector**. Separately I count strings of two to four characters within words. TF–IDF gives more weight to fragments that are rare across the catalogue. That gives a vector for **wording**.

Pair score = 0.77 × cosine of joint vectors + 0.23 × cosine of wording vectors

I chose those weights for the gallery. Text contributes to both terms. Dropping the 0.23 term would still leave the caption in the joint vector.

I used CLIP’s pretrained weights to encode the collection ahead of time. The browser gets a table of results. When you step sideways, it looks up a catalogue number and loads the corresponding photograph.

### From a score to a wall

To arrange the gallery I ran a smaller search. I chose three examples for each of twelve subjects and compared every other photograph with those 36 examples. One example in *Through the window*, frame 5779, shows the lunar module’s shadow seen from inside it. Against 5930 it scored 0.8126 on the joint vectors and 0.4418 on wording. The weighted score, **0.7273**, was the highest among the 36 examples. That’s how a picture taken outside ended up in *Through the window*.

Frame 5931 scored highest against frame 5924, a picture of the lunar module in *Sea of Tranquility* (0.7749). I’d put the two subjects on opposite walls. The two prints ended up **7.87 metres apart**. Removing the wording term changed 355 of the 1,361 assignments, but these two stayed apart.

The [ordering code](https://github.com/muratcankoylan/soundings/blob/main/replay.py) worked on 1,436 records, including 47 film records represented by stills and 28 documents grouped by mission phase. Within each subject, the three examples came first. Starting from the first example, the algorithm repeatedly chose the record most like the previous choice, adding a bonus of 0.12 times its best score against the group’s examples.

Only photographs went on the walls. Each side has 17 angled bays, each bay five columns of eight prints. That leaves one of the 1,361 photographs. I reserved the end wall for a view of Earth.

## From 512 dimensions to three

How often can you find a visually similar photograph by looking at the prints next to it? For each print I compared the ten closest images in CLIP with the ten nearest print centres in metres. The two lists shared **2.46 pictures on average**. Frame 5930 kept none of its ten neighbours. Frame 5931 kept two.

<!-- wall -->

### The projection in the film

The cloud of photographs in the [tour](https://github.com/muratcankoylan/soundings/blob/main/docs/film.md) shows another way to build the gallery. Principal component analysis finds directions along which the image vectors vary most. I subtracted the mean vector and kept the first three directions as spatial axes. Together they account for 41.5% of the variance.

Each line in the film connects neighbours in the original 512 dimensions. A long line shows a pair that the projection pulled apart. Try changing the number of neighbours from ten to one.

<!-- comparison -->

| Neighbours per print | Gallery walls | Three principal components |
|---|---:|---:|
| 1 | 326 / 1,361 (24.0%) | 153 / 1,361 (11.2%) |
| 10 | 3,349 / 13,610 (24.6%) | 3,889 / 13,610 (28.6%) |

If you want to find the very closest match, the walls did better. If you’re looking for any of the ten closest, the projection kept more of them. At 1,020 mounts several prints tied for closest. Choosing the lowest mount number gave 24.0%. Choosing uniformly among ties would give 23.3% on average.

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

In *The Photographs*, the display case cycles through three pictures beside each print. I call these its companions. The table in *Investigations* offers a different set of choices, including the next frame on the roll. Try adding **Next frame number** to see how many more pairs that brings within reach.

<!-- coverage -->

The three companions made 192 pairs reachable. Frame order added **102 more pairs**. Adding the top results of both searches after that contributed four more.

![Distinct pairs reached as each comparison is added](docs/access.svg)

| Available choices | Distinct pairs | Starting prints with a hit |
|---|---:|---:|
| First by image | 116 | 160 |
| First by mixed score | 156 | 227 |
| Any of the three original case companions | 192 | 237 |
| Next frame number on the same magazine | 197 | 197 |
| Original case or next number | 294 | 253 |
| All of the above | 298 | 254 |

If A leads to B and B leads back to A, that’s one pair but two starting prints. Only 270 photographs appear in the 516 pairs that passed. I deliberately checked consecutive exposures for overlap, which favours the next-frame rule. These counts measure the choices available to a visitor. I haven’t measured how many pairs people actually find.

## Why a voice plays beside a picture

At the far end of the gallery there’s a half-lit Earth against a dark sky. Stop there and listen to the recording linked to it. Here’s the lunar module pilot’s line in the [printed transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=313).

> Got the Earth right out our front window.

<!-- earth -->

The crew took [frame AS11-44-6674](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=44&frame=6674) **on the way home**. The pilot spoke **on the way down to the Moon**. Hearing the voice as you look at the picture, it’s easy to mistake two moments for one.

For the photograph gallery I chose eleven radio passages and wrote rules to connect them to photograph titles. The Earth rule linked this passage to 144 photographs. It included titles containing “Earth” except for the phrase “burn for Earth”. The link records a shared subject. It can’t date an exposure.

### Three other views of Earth

Back in the gallery, the Earth print stays on the left of the display case. After six seconds a second comparison comes into view. Six seconds later, a third takes its place.

| Frame | Place in the case | Mixed score | Image alone |
|---|---|---:|---:|
| AS11-44-6673 | First companion | 0.9881 | 0.9601 |
| AS11-36-5372 | Second companion | 0.7616 | 0.9685 |
| AS11-36-5325 | Third companion | 0.7741 | 0.9402 |

The first choice is the highest mixed score within the same subject. Frame **6673** shares the title “Light and shadow across the disk of Earth” with 6674. The second choice excludes that print and any with the same title as 6674. Look at the last column. **5372** scores higher than 6673 on the picture alone, so it wins the second place in the case. The crew took it through a window on the outbound flight.

For the third choice I also excluded 5372 and the whole original subject group. The result, **5325**, hangs in *The return*. Its catalogue entry says **outbound**. The wall label describes my arrangement. The catalogue tells you which way the spacecraft was travelling.

Across the gallery, the median distances to those three choices were 45 cm, 5.89 m and 13.12 m.

## When the title predicts the answer

Of 580 photographs linked to radio, 564 shared a theme with their first companion. **496 of those matches had identical titles.**

I was checking a search that used titles against labels I’d assigned from the same titles. Two prints with identical wording were guaranteed to agree. That explains much of the apparent success rate of 97.2%.

<!-- breakdown -->

What if the search had to find a different title? I let the image and mixed searches consider the same photographs across all subjects and excluded the original title.

| Rule for choosing the companion | Shared theme out of 580 |
|---|---:|
| Installed first companion | 564 |
| Installed second companion | 326 |
| Installed third companion | 179 |
| Mixed score, all groups, different title | 473 |
| Image alone, all groups, different title | 332 |

Only the last two rows make a like-for-like comparison. Including text recovered 473 shared themes against 332 from the images alone. The mixed search also returned the same few pictures more often. Across **all 1,361 starting prints**, one photograph came first 112 times with text. The most frequent image-only result came first 20 times. To test historical accuracy I’d need evidence independent of the titles.

## Finding the same call on two tapes

The radio archive has a different kind of duplication. Several channels could record the same transmission. Two recordings of a sentence can sound alike even when only one has a usable caption.

I used [Silero](https://github.com/snakers4/silero-vad) to locate speech and [Whisper](https://github.com/openai/whisper) to transcribe it. Most captions came from Whisper base.en, with a second pass using small.en on selected ground-to-crew recordings. The captions help with search. They’re separate from the printed mission transcript and can miss a whole transmission.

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

## What I’d test next

The next frame explained the sliver of gold. The photograph of Earth leaves a harder question. When you hear the pilot describe Earth, do you assume he’s looking at the view in the photograph?

I’d like to show half the visitors separate timelines for the photograph and the radio, then ask everyone two questions. Which way was the spacecraft travelling when the pilot spoke? Which way was it travelling when the shutter opened? I haven’t run that test yet.

### Sources

The [architecture](https://github.com/muratcankoylan/soundings/blob/main/ARCHITECTURE.md) traces a visit through the rooms. The [methods and data](https://github.com/muratcankoylan/soundings/blob/main/DATA.md) explain the trials and the limits of the public release. You can [repeat the pair count](https://github.com/muratcankoylan/soundings/blob/main/DATA.md#what-you-can-count-from-a-clean-checkout) on four prints. Recomputing all 1,361 placements and 4,083 companions requires the separate research packet.

The Earth remark is on printed page 311 of the [air-to-ground transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=313). NASA Johnson Space Center provided the [recordings](https://archive.org/details/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav), digitized by UT Dallas. Photographs courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center.

[Download the film in 1080p](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.mp4) (89 MB) or the [720p screening package with credits](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings-screening.zip) (30 MB ZIP). [Film notes and credits](https://github.com/muratcankoylan/soundings/blob/main/docs/film.md).
