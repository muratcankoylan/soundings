# What belongs beside a photograph of Earth?

*Soundings · Walking through the Apollo 11 archive · Second edition*

I wanted to know what it would feel like to walk through an embedding space. I got stuck on a smaller question. When I stand in front of a photograph, whose voice should I hear?

At the end of the gallery hangs AS11-44-6674. The astronauts took it on the way home. One of the recordings I can hear beside it comes from the descent, before they landed.

> Got the Earth right out our front window.

Six seconds later in the printed transcript, the crew reports a program alarm.

<!-- opening -->

Put a voice beside a picture and I start to believe the speaker saw what the camera saw. Here the two records belong to different legs of the journey.

I built the first room to ask how those two records ended up together. The next problem was how to let someone walk away with the evidence and try a different answer.

## What follows you out of a room?

I used to leave the museum to test an idea. The experiment opened in a new window, and the photograph I’d been looking at stayed behind.

Now I can approach AS11-37-5491 in *The Photographs*, watch the case rise, and walk away. The case closes. Back in *Shadow*, there’s a passage between the receivers. At the far end, I turn right. The same photograph is waiting on the left of the table.

![A plan of Shadow, its four exits and the transfer of the visitor’s selection](docs/museum.svg)

When I move sideways, only the right print changes. I can ask for the next frame number, the nearest image, a match that includes the catalogue title, or an overlap supported by points in both images. The left print survives because we kept its record ID. Similarity only gets to choose its neighbour.

## Four photographs, three decisions

Stand still at the end wall. The left print stays put. The right print changes twice, at six-second intervals once the case has opened. Changing the companion doesn’t restart the recording.

<!-- prints -->

| Frame | Place in the case | Mixed score | Image alone |
|---|---|---:|---:|
| AS11-44-6673 | First companion | 0.9881 | 0.9601 |
| AS11-36-5372 | Second companion | 0.7616 | 0.9685 |
| AS11-36-5325 | Third companion | 0.7741 | 0.9402 |

The first two exposures, 6674 and 6673, share the title “Light and shadow across the disk of Earth.” Their title vectors point in exactly the same direction. They also look alike. The first companion wins within the group called *Looking back*.

For the next comparison I wanted to see what the camera could tell me on its own. We excluded the first companion and every picture with the same title as the left print. The closest image was taken through a spacecraft window on the outward journey.

For the third view we also excluded the second companion and the entire original group. The resulting picture, 5325, hangs in *The return*. Its catalogue record says **outbound**. A room name can be a poor guide to a photograph’s history.

All scores are relative to 6674. A cosine of 0.96 measures the alignment of two feature vectors. It cannot date an exposure.

## How the archive became a room

I chose twelve subjects and three landmarks per subject from the photographs, film stills and documents.

For each of 1,436 visual records, the pipeline encoded the caption with [CLIP ViT-B/32](https://proceedings.mlr.press/v139/radford21a.html). Where pixels were available it added a unit image vector to the unit text vector and normalized the sum. A film contributed a poster. Another vector represented the caption using character fragments two to four letters long, weighted by TF–IDF.

> Pair score = 0.77 × cosine of joint vectors + 0.23 × cosine of caption fragments

We compute these scores offline. Because the caption enters twice, even the 0.77 term depends on language.

Each unpinned picture joined the group of its closest landmark. Documents had a time-based override. We began with each group’s first landmark. At each step we chose the remaining item with the highest similarity to the last choice plus 0.12 times its best affinity to a group landmark. Then we kept the photographs, filled two banks of 680 mounts, and reserved Earth for the end.

<!-- map -->

**What survived?** I compared each print’s ten closest images by image-only cosine with its ten nearest mounts. Just 3,349 of 13,610 directed links survived, or 24.6%. For 179 prints the two lists had nothing in common.

For the [film](https://github.com/muratcankoylan/soundings/blob/main/docs/film.md), I wanted to show the points before they became a room. The first three principal components of the centred unit image vectors accounted for 41.5% of the variance. I checked how many of the same ten neighbours stayed close in that view, using straight-line distance before applying the camera angle. The answer was 3,889 of 13,610 links, or 28.6%.

When I kept only the single closest image, the order reversed. The wall kept 326 of 1,361 links (24.0%) and the projection kept 153 (11.2%). The choice of the previous print mattered in building the wall. PCA had no such instruction. You can [vary the neighbourhood size](https://muratcankoylan.github.io/soundings/#comparison) to see how the two change.

The visitor can reach across that gap without walking it. Median distances to the three companions are 45 cm, 5.89 m and 13.12 m, respectively.

## What 97.2% actually measured

Of 1,361 photographs, 580 can call up a related voice. For 564 of those 580, the first companion shares at least one radio theme with the left print. That’s 97.2%. It sounds like a very good result for the embeddings.

We selected eleven radio passages, checked them against printed transcript pages and wrote rules over catalogue titles. The Earth rule links 144 photographs with Earth in the title, excluding titles containing “burn for Earth.” The crater rule reaches 84 photographs. The astronaut is recalling a landing hazard. There is no evidence that any particular crater in those pictures is the one he saw.

<!-- breakdown -->

**496 of the 564 agreements are between identical titles.** Identical titles get identical theme sets by construction. And the ranking already rewards the same words twice.

| Rule for choosing the companion | Shared theme out of 580 |
|---|---:|
| Installed first companion | 564 |
| Installed second companion | 326 |
| Installed third companion | 179 |
| Mixed score, all groups, different title | 473 |
| Image alone, all groups, different title | 332 |

Only the last two rows give both scores the same eligible pictures. Language helps recover a label defined by language. The mixed score also sends 112 prints to one popular companion. Image-only scoring caps out at 20 in this comparison.

I would keep the first match for inspecting adjacent exposures. I would use the second to ask what a picture resembles when its title stops helping. To judge either as history, I’d want an independent set of identifications.

## What the next frame knew

At the edge of AS11-40-5930 there’s a small glint of gold. Moving to the right brings the lunar module into view. The second exposure is AS11-40-5931.

<!-- overlap -->

Those frames hang 7.87 metres apart. From 5930, image similarity ranks 5931 at **259**. With the titles, it falls to **565**. A person turning the page would have found it straight away.

Knowing which frame to try still leaves the question of where to put it. We found 41 matches. We fitted a projective transform on 30 and checked it against the other 11. All 41 fell within three pixels. On the smaller side, they cover just 5.8% of the frame. A second detector looked elsewhere for features, excluding the original keypoints.

| Alignment on 191 new correspondences | Within 3 pixels | Median error |
|---|---:|---:|
| Translation | 40 | 4.88 px |
| Original projective fit | 164 | 0.935 px |

The overlap gives us a way to check the fit. It tells us little about depth beyond that small patch. The moving seam lets the visitor see where each photograph ends. The dark corners stay empty.

## What did the walk make reachable?

I could see why the next number worked for 5930. I wanted to know how often that one step would give me something the original case had missed.

We had 516 pairs of photographs with accepted geometric links. I counted how many of these pairs a visitor could encounter by starting from either print and using a particular rule. A pair counts once even when both directions work.

![The extra pairs reached by adding choices in sequence](docs/access.svg)

| Available choices | Distinct pairs | Starting prints with a hit |
|---|---:|---:|
| First by image | 116 | 160 |
| First by mixed score | 156 | 227 |
| Any of the three original case companions | 192 | 237 |
| Next frame number on the same magazine | 197 | 197 |
| Original case or next number | 294 | 253 |
| All of the above | 298 | 254 |

Adding the next number to the original case exposed **102 additional pairs**. Adding the two first-place similarity choices after that exposed **four more**. We already used image and language features in the case. Much of what those choices could find was already there.

Only 270 prints participate in the 516 pairs. The geometric search tested a subset of possible pairs, and consecutive exposures have an advantage in that set. A missed pair here says little about the artistic value of the picture a visitor found instead.

## How long was Houston’s pause?

If I walk from Guidance to Flight, I change desks and lose a few seconds. I wanted to hear what was on both channels at the moment I left the first one.

<!-- clock -->

The [mission report](https://sma.nasa.gov/SignificantIncidents/assets/apollo-11-mission-report.pdf#page=62) records a computer event at 102:38:22. The printed transcript puts the spoken alarm at :26, the number 1202 at :30, a request for a reading at :48 and the beginning of the reply at :53.

The brass marks in the passage count those last **23 seconds** from number to reply. They cannot tell us how long anyone spent deliberating. On the archive clock, the earlier alarm clip stops 0.24 seconds before the display begins. Tape alignment is uncertain by ±2.5 seconds.

Walk close to the wall and it holds a second of tape. Move sideways to change desks. Move closer to isolate one of 52 paths. In the wider window 46 carry sound, two are timing references and four lack retained audio.

In a recorded traversal, the held clock stayed at +11.594 s across four desks and a path. In the comparison walk the clock advanced 8.699 s. The integrated museum repeated the hold across two desks and two individual paths. A gap on a tape stays a gap.

## Hearing a line the caption missed

The transcript puts the Earth remark at mission time 102:38:20. The radio cut on HR1.15 starts at 102:38:18.912 with a clock uncertainty of ±2.5 seconds. That is a useful lead for finding speech. It tells us nothing about the shutter.

In *The Descent* there are 98 cuts around that line. One of them, HR2.28, has no machine caption. In the comparison with the printed line it lands in a 33-way tie. Sorting ties by recording ID puts it 80th.

We took 1.568 seconds of the reference recording and looked for the same pattern of sound on each channel. We split the spectrum into twelve bands, used alternating bands to find the best delay and checked that delay on the remaining six. The lower of the two correlations determines the order.

<!-- sound -->

**HR2.28 moved to eighth.** The clock alone put it seventh. The acoustic test tells us which part of the signal resembles the line. Of 96 cuts long enough to test, 34 cleared the threshold, including the reference. A single exchange can travel over many circuits. Ten of those cuts lack captions. The same rule also accepted 15 of 480 time-displaced controls. Treating the cuts as a single family is one hypothesis. The blue outline lets me follow the tape I heard in *The Descent* through each change of order.

### What happens when the film changes?

The projector runs 96 muted shots on twelve reels. Walking under a hanging frame can change the film while the same call continues. The projection uses authored and reviewed comparisons. We have no verified mission time for an individual film frame in this set.

An earlier model proposed comparisons for 51 shots. On three withheld still-image labels together, it matched 13 times. The next shot on the same reel matched 18 times. We dropped the fitted links. One reviewer judged people count, brightness and hue. The test says little about movement and nothing about sound synchronization.

## Twenty prints, two voices

“The voices are so repetitive.” At the time of that complaint the archive had 167,300 playable intervals. I wanted to know how many a walk could reach.

The old exhibits and automatic follow-ups referenced 882 distinct recordings. In the gallery, 716 links led to eleven clips. Lifting a print bypassed the repeat check. A scripted pass over twenty prints started the same two recordings twenty times.

We set a 900 ms dwell time and checked listening history before playback. The same pass, at 750 ms per print, now started no gallery clips. Longer stops yielded three different ones.

<!-- gallery -->

### Why I kept a script

I want to hear what Houston decides after the alarm. A nearby vector might give me another copy of the question. So the walk follows 26 reviewed cuts in six chapters, from liftoff to recovery. Approaching a recording gives the exhibit priority. Walking away can cost the end of a sentence.

After splashdown the order opens up. Of 67,348 speech-tagged intervals, 41,853 pass the filters for this selection. The player rotates through minutes, favors longer cuts, penalizes recent channels and skips previously heard caption keys. A random seed varies the ranking inside that pool.

The three investigations draw from 533 distinct recordings. That smaller count is intentional. I want to hear the consequences of changing one thing. I’m quite happy for a photograph to be quiet the second time I pass it.

## What someone else can test

The source release starts with a short original score. Walk through the first brass line to hear it. Walk through the second to hold one second. Move sideways, then step back and listen for the clock to resume. The pitches, prints and audio are generated locally. This lets a reader test the interaction without the archive.

**The room.** In a clean browser test of the full installation, one turn and a walk along the receiver wall triggered 16 distinct playback starts. The visitor then crossed into Investigations. We also walked through each of the three earlier doorways and back. The same camera and audio context served the walk. An automated test can verify which recording was scheduled. It cannot say whether the visitor understood why.

**The numbers.** The numerical replay uses a separate research packet. It reconstructed 1,361 positions and 4,083 companion choices. The access counts were checked a second way from frame identifiers, feature maxima and the accepted point tracks. The public code includes a four-print example that shows why counting starting prints and counting pairs give different answers.

**The limits.** The original 76,410-row feature index has 512 joint, 3,073 lexical and 32 spectral coordinates. The photo case omits the spectral block. The wider radio catalogue has 168,598 entries. The browser reads prepared tables. It never reranks that entire catalogue at each step.

### A question for the next visit

Give someone the photograph of Earth. After they leave, ask where the spacecraft was when the voice spoke. Then ask where it was when the shutter opened. If those two answers collapse into one, we’ve learned something important about the room.

### Sources

The [air-to-ground transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=313) places the Earth line on printed page 311. The [radio source](https://archive.org/details/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav) is NASA Johnson Space Center audio digitized by UT Dallas. Photographs are credited to the Earth Science and Remote Sensing Unit, NASA Johnson Space Center. The [CLIP paper](https://proceedings.mlr.press/v139/radford21a.html) describes the model.
