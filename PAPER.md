# What belongs beside a photograph of Earth?

*Soundings · Walking through the Apollo 11 archive · Second edition*

At the end of the gallery in [Soundings](https://muratcankoylan.github.io/soundings/museum/) hangs a photograph of Earth. The Apollo 11 crew took it on the way home. Stand beside it and you hear a voice from the descent to the Moon.

> Got the Earth right out our front window.

The recording plays beside frame AS11-44-6674 because the title contains the word “Earth”. When you hear that line as you look at the photograph, it’s easy to mistake the two moments for one.

<!-- opening -->

I wanted visitors to be able to check the pairing without leaving the museum.

## What follows you out of a room?

I used to lose my photograph whenever I opened a comparison. Now I can lift AS11-37-5491 in *The Photographs*, cross *Shadow* and find it on the left of the table in *Investigations*.

![A plan of Shadow, its four exits and the transfer of the visitor’s selection](docs/museum.svg)

The museum carries the record ID through the doorway. Walking sideways changes only the right print. I can compare the next frame, the closest image, a caption-assisted match or a photograph with measurable overlap.

## Four photographs, three decisions

At the end wall, 6674 stays on the left. The companion changes every six seconds. The recording keeps playing.

<!-- prints -->

| Frame | Place in the case | Mixed score | Image alone |
|---|---|---:|---:|
| AS11-44-6673 | First companion | 0.9881 | 0.9601 |
| AS11-36-5372 | Second companion | 0.7616 | 0.9685 |
| AS11-36-5325 | Third companion | 0.7741 | 0.9402 |

Each score compares a candidate with 6674.

1. **6673** won on the mixed score within *Looking back*. Both frames share the title “Light and shadow across the disk of Earth.”
2. **5372** was the closest image after we excluded 6673 and every print with the same title as 6674. The crew took it through a window on the outward journey.
3. **5325** won on image alone after we also excluded 5372 and the original subject group. We hung it in *The return*. Its catalogue entry says **outbound**.

Across the gallery, the median distances to the three companions were 45 cm, 5.89 m and 13.12 m.

## How the archive became a room

I chose three examples for each of twelve subjects. We encoded 1,436 records with [CLIP ViT-B/32](https://proceedings.mlr.press/v139/radford21a.html), adding the unit vectors for caption and image when available, then normalizing the sum. Film posters supplied the images for films. We also weighted two- to four-character caption fragments with TF–IDF.

> Pair score = 0.77 × cosine of joint vectors + 0.23 × cosine of caption fragments

Both terms use text. We grouped documents by time and other records by their closest example. Each group opens with its three examples. We ranked the remaining records against the first example, then against the last record chosen. Each candidate earned a bonus of 0.12 times its best score against any example in the group. We kept 1,361 photographs, hung 680 on each wall and placed Earth at the end.

<!-- map -->

For each print I made two lists. One held the ten photographs that looked most like it to CLIP, ranked by cosine similarity between 512-dimensional image vectors. The other held the ten nearest prints on the walls, measured in a straight line. On average, the lists shared **2.46 photographs**.

<!-- wall -->

### Would three dimensions work better?

In the [film](https://github.com/muratcankoylan/soundings/blob/main/docs/film.md), the photographs float in a cloud before they move to the walls. Each line connects two neighbours in the original 512 dimensions. Some lines already stretch across the cloud. How much of the original neighbourhood survived the projection onto three principal components?

<!-- comparison -->

| Neighbours per print | Gallery walls | Three principal components |
|---|---:|---:|
| 1 | 326 / 1,361 (24.0%) | 153 / 1,361 (11.2%) |
| 10 | 3,349 / 13,610 (24.6%) | 3,889 / 13,610 (28.6%) |

The walls kept more first choices. For 1,020 prints, several mounts tied for closest. We chose the lowest mount number. Choosing uniformly among ties gives 23.3% in expectation. The projection kept more of the top ten. Its axes explain 41.5% of the variance in the centred unit vectors.

## What 97.2% actually measured

Of 580 photographs linked to radio, 564 shared a theme with their first companion. **496 of those matches had identical titles.**

We had assigned eleven radio passages by title. Identical titles guaranteed identical themes. The Earth rule alone linked 144 photographs to one passage. It excluded “burn for Earth.” Another rule linked 84 crater photographs to a landing hazard the astronaut recalled. Which crater he saw remains unknown.

<!-- breakdown -->

| Rule for choosing the companion | Shared theme out of 580 |
|---|---:|
| Installed first companion | 564 |
| Installed second companion | 326 |
| Installed third companion | 179 |
| Mixed score, all groups, different title | 473 |
| Image alone, all groups, different title | 332 |

Only the last two rows use the same candidates. Text helped recover labels we wrote from text. It also concentrated the choices. One print came first 112 times under the mixed rule. The most popular image-only choice came first 20 times.

To judge historical accuracy, we’d need identifications independent of the titles.

## What the next frame knew

Look at the upper right corner of [AS11-40-5930](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5930). That sliver of gold belongs to the lunar module. In [5931](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5931) it fills the centre. Switch to **Aligned frames** and follow the ground from one picture into the other.

<!-- alignment -->

If I want to know what that sliver is, the next exposure is exactly the photograph I need. A search by image ranks it **259th**. Adding catalogue text drops it to **565th**. The prints hang 7.87 metres apart.

Frame 5930 scored highest against AS11-39-5779 in *Through the window* (0.7273). Frame 5931 matched AS11-40-5924 in *Sea of Tranquility* (0.7749). I’d put those groups on opposite walls. In the wall map above, the first frame kept none of its ten visual neighbours. The second kept two. Rerunning the assignment with joint vectors alone changed 355 of 1,361 assignments. This pair stayed apart. The joint vectors still contain caption information.

<!-- overlap -->

We fitted a projective transform on 30 matching points and held out 11. All 41 aligned within three pixels, but they covered only 5.8% of one frame. A second detector excluded those points and found 191 new matches in the same photographs.

| Alignment on 191 new correspondences | Within 3 pixels | Median error |
|---|---:|---:|
| Translation | 40 | 4.88 px |
| Original projective fit | 164 | 0.935 px |

The fit tells us little about depth outside that patch. We left the seam visible and the unmatched corners empty.

## What did the walk make reachable?

Of 516 pairs with verified overlap, how many could you find by picking up one print and looking at the options beside it? Try adding **Next frame number** to the three original choices. That’s the option that takes you from the shadow to the lunar module.

<!-- coverage -->

Offering the next frame exposed **102 more overlapping pairs**. Adding the top image and mixed matches after that exposed four more.

![The extra pairs reached by adding choices in sequence](docs/access.svg)

| Available choices | Distinct pairs | Starting prints with a hit |
|---|---:|---:|
| First by image | 116 | 160 |
| First by mixed score | 156 | 227 |
| Any of the three original case companions | 192 | 237 |
| Next frame number on the same magazine | 197 | 197 |
| Original case or next number | 294 | 253 |
| All of the above | 298 | 254 |

A pair counts once if either print leads to the other. Only 270 prints appear in the 516 pairs we verified. We deliberately tested consecutive exposures, which favours the next-frame rule. These counts describe what the cases offer. We haven’t measured what visitors find.

## How long was Houston’s pause?

The transcript puts “1202” at 102:38:30 and the start of Houston’s reply at 102:38:53. The brass marks span those **23 seconds**. How long the controllers spent deciding is unknown.

<!-- clock -->

The [mission report](https://sma.nasa.gov/SignificantIncidents/assets/apollo-11-mission-report.pdf#page=62) places the computer event at 102:38:22. The transcript records the alarm at :26 and a request for a reading at :48. Tape alignment is uncertain by ±2.5 seconds.

Step close to hold one second. Walk sideways to switch desks. Of 52 paths, 46 carry sound, two carry timing signals and four lack audio.

In one walk, the clock held at +11.594 seconds across four desks and one path. With the clock running, it advanced 8.699 seconds.

## Hearing a line the caption missed

The transcript places the Earth remark at 102:38:20. We took 1.568 seconds from HR1.15 and searched 98 nearby cuts. Two were too short.

Could the sound itself lead me to a recording with no machine caption? Select **Fit** to see the six alternating frequency bands used to estimate the delay between the tapes. Then select **Check**. Do the bright patches in the other six bands still line up at that delay?

<!-- signal -->

<!-- sound -->

| Search | Rank of the uncaptioned cut on HR2.28 | Cuts compared |
|---|---:|---:|
| Caption | Tied for 48–80 | 98 |
| Tape clock | Tied for 5–7 | 98 |
| Sound | 8 | 96 |

Recording ID put HR2.28 last in each tie. The clock alone put it in the top seven. The sound gives a second reason to think it carries the same call. The correlation was 0.865 on the six bands used to fit the delay and 0.836 on the other six. The lower of the two determined the rank.

We set the threshold at 0.454 using 98 displaced recordings. Of 96 cuts, 34 passed, including the reference and ten uncaptioned cuts. Several circuits can carry the same voice.

How often would we get a match at the wrong time? We searched five more clips per cut from the same channel, each of similar length. Of 480 controls, 15 passed. Twelve of those matches fell within the same two seconds. In the 200 longest remaining clips, 26 passed. A longer recording gives the search more chances to line up unrelated sounds. We kept the search window narrow.

### What happens when the film changes?

The projector plays 96 muted shots across twelve reels. We chose the radio pairings by hand. Individual frames lack verified mission times.

Would a visual search give us a smoother cut? For 22 shots the search used features averaged over nine frames. For 29 others it used neighbours from an earlier layout within the same activity and time interval. One reviewer labelled the number of people, brightness and dominant colour in one still per shot.

The search matched all three withheld labels 13 times in 51 comparisons. The next shot on the reel matched 18 times. Requiring only two labels would reverse the result, 45 to 42. I kept the original three-label test and dropped the model’s choices. The test covered appearance alone.

## Twenty prints, two voices

“The voices are so repetitive.”

The archive had 167,300 playable intervals. The exhibits and follow-ups referenced 882. In the gallery, 716 links led to just eleven clips.

Lifting a print bypassed the repeat check. A scripted walk past twenty prints at 750 ms each started the same two recordings twenty times in total. We added a history check and a 900 ms dwell time. The same pass triggered none. Longer stops yielded three different clips.

<!-- gallery -->

### Why I kept a script

After the alarm I want to hear Houston’s answer. A similarity search might find another copy of the question.

Six chapters follow 26 reviewed cuts from liftoff to recovery. Approaching an exhibit interrupts the story, sometimes mid-sentence. The three investigations draw from 533 recordings.

After splashdown, 41,853 of 67,348 speech-tagged intervals qualify. The player rotates through minutes, favours longer cuts, penalizes recent channels and skips captions already heard. A seed varies the order.

## What someone else can test

In the [public listening room](https://muratcankoylan.github.io/soundings/demo/), cross the second brass line. Walk sideways to hear the same second on a different instrument. Step back to resume. The browser generates the prints and score.

<!-- listening -->

In the full museum, a test walk triggered 16 distinct playback starts along the receiver wall. The same camera and audio context followed the visitor through the doorways. The test records what the browser scheduled.

You can [repeat the pair count](https://github.com/muratcankoylan/soundings/blob/main/DATA.md#what-you-can-count-from-a-clean-checkout) on four prints. The [example](https://github.com/muratcankoylan/soundings/blob/main/examples/pairs.json) illustrates why counting pairs gives a different answer from counting starting prints. Replaying all 1,361 placements and 4,083 companion choices requires the [research packet](https://github.com/muratcankoylan/soundings/blob/main/DATA.md).

The [museum software](https://github.com/muratcankoylan/soundings/blob/main/ARCHITECTURE.md) reads prepared tables in the browser. The radio catalogue contains 168,598 entries. The gallery uses image and text features, omitting the 32 spectral features in the original 76,410-row index.

### A question for the next visit

Where was the spacecraft when the astronaut spoke about Earth? Where was it when the shutter opened?

I’d like to give half the visitors separate timelines for the voice and photograph, then ask both groups those questions. We haven’t run that test.

### Sources

The [transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=313) places the Earth remark on printed page 311. [NASA Johnson Space Center audio](https://archive.org/details/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav) digitized by UT Dallas. Photographs courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center.

[Download the film in 1080p](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.mp4) (89 MB) or the [720p screening package with credits](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings-screening.zip) (30 MB ZIP). [Film notes and credits](https://github.com/muratcankoylan/soundings/blob/main/docs/film.md).
