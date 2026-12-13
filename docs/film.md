# The Soundings research film

[Download the 1080p film](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.mp4) · [English subtitles](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings.srt) · [720p screening package](https://github.com/muratcankoylan/soundings/releases/download/v0.3.0/Soundings-screening.zip)

The film runs one minute. We recorded a walk through the Apollo 11 installation and used the underlying measurements to show how we arranged the photographs. The eight radio excerpts are continuous within each cut. We shortened the time between them.

At 16 seconds, listen for “1202.” Houston’s reply comes just over four seconds later in the film. In the printed mission record, the calls are **23 seconds apart**. In Soundings, you can hold one of those seconds still and walk from desk to desk to hear what each recorder picked up.

At 31 seconds we reach frames 5930 and 5931. Look at the small piece of the lunar module in the upper right of 5930. In 5931 it fills the centre of the picture. We can fit the ground in one frame to the ground in the other. Why did we hang the prints almost eight metres apart?

## Reading the film

**00:12.5 · A second recording.** The Earth remark you just heard came from HR1.15. Below it is [HR2.28, a recording with no machine caption](https://archive.org/download/A11_T885_HR2U_CH28_19-10-57_03-10-57-2015-09-21Recording.wav/A11_T885_HR2U_CH28_19-10-57_03-10-57-2015-09-21Recording.wav). Each row shows how power in one frequency band changes over 1.568 seconds. We used six alternating bands to find a delay, then checked the other six at that delay. Their correlation was 0.836. HR2.28 ranked eighth of 96 by sound. The clock alone put it seventh after breaking a tie. The sweep traces the two recorded signals in slow motion. Only HR1.15 is in the mix here. [Compare the search methods.](https://muratcankoylan.github.io/soundings/#radio)

**00:22.5 · The photographs.** Each of the 1,361 prints starts at a point computed from its 512-dimensional CLIP image vector. The three principal components in view capture 41.5% of the variance. Some prints look close together from this angle and lie far apart in the full space. We used the full vectors to draw the neighbour links. The motion to the walls follows each print to its actual position in the museum.

**00:25 · Placing a print.** We picked three examples for each of twelve subjects. The score gives 77% weight to the cosine similarity of the joint CLIP vectors and 23% to the cosine similarity of the captions’ TF–IDF vectors. Caption text enters both terms. Within each subject we scored candidates against the previous choice and added 0.12 times the best score against an example. [Reconstruct the order.](https://github.com/muratcankoylan/soundings/blob/main/replay.py)

**00:27.5 · The walk.** For each print, we took its ten nearest neighbours by image alone. How many were among its ten nearest physical neighbours? Across all prints we counted 3,349 of 13,610 links, or 24.6%. Shuffling the prints within subjects 256 times gave a mean of 4.1%. CLIP also helped place the prints, so this comparison leaves open what visitors would group together. [Change the number of neighbours.](https://muratcankoylan.github.io/soundings/#comparison)

**00:31 · The next frame.** Of the other 1,360 pictures, 5931 ranked 259th for 5930 by image alone. Adding the caption dropped it to 565th. Watch what happens when the seam moves at 34 seconds. We used 30 of the 41 original matches to fit a projective transformation and set 11 aside. Of 191 new matches from a second detector, 164 lined up within three pixels. A simple translation aligned 40. This pair illustrates how visual similarity can miss a physical overlap. [Inspect the test.](https://muratcankoylan.github.io/soundings/#pairs)

## Four views from the walk

- **00:05–00:08** · Approach the astronaut in AS11-40-5903 and follow the brass lens to the reflection in the visor.
- **00:08–00:10.5** · Follow the bank of flight controllers down The Descent. The Earth is visible above the far horizon.
- **00:15.5–00:17** · Look up at the Investigations sign between the illuminated receivers. The cut takes us into the 1202 passage.
- **00:51.5–00:54** · The moving projection plays Reel 10, Shot 06 above the open transcript as Houston asks for a picture. The projected film and mission radio have independent clocks.

## Credits

- **Museum, direction and original electronic score** · Soundings. The camera moves through the working Apollo 11 installation. All voices are archival.
- **Mission audio** · NASA Johnson Space Center, digitized by the University of Texas at Dallas and hosted by the Internet Archive. The [NASA air-to-ground transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=314) gives the printed times of the alarm and reply.
- **Photographs** · Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center. The overlap compares [AS11-40-5930](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5930) and [AS11-40-5931](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5931). The return view shows [AS11-44-6674](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=44&frame=6674).
- **Visor and descent** · [AS11-40-5903](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5903) and [AS11-40-5867](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5867), Earth Science and Remote Sensing Unit, NASA Johnson Space Center. Flight controller photographs including S69-39601 courtesy of NASA History Office and JSC.
- **Moonwalk projection** · [NASA Goddard Space Flight Center, Scientific Visualization Studio 10461](https://svs.gsfc.nasa.gov/10461/), partially restored by Lowry Digital.
- **Projected film** · NASA Kennedy Space Center, [Apollo 11 historical footage, DVC 1560](https://images-assets.nasa.gov/video/KSC-19690716-MH-NAS01-0001-Apollo_11_Historical_Footage_and_Broll-DVC_1560/metadata.json).
- **Gallery surfaces** · [Wood](https://polyhaven.com/a/dark_wooden_planks) by Amal Kumar, [metal](https://polyhaven.com/a/metal_plate_02) and [sandstone](https://polyhaven.com/a/sandstone_blocks_04) by Rob Tuytel, via Poly Haven.

## The eight radio excerpts

Times are seconds into the film. The channel identifies the recorder path. Tape links open the original large WAV files. Mission clock alignment is uncertain by ±2.5 s.

| Start | Heard in the film | Recorder | Source WAV |
| ---: | --- | --- | --- |
| 00.18 | Liftoff | HR2.04 Recovery status | [T870][tape-1] |
| 04.70 | The shadow warning | HR1.15 CAPCOM R | [T884][tape-2] |
| 10.20 | Earth through the window | HR1.15 CAPCOM R | [T884][tape-2] |
| 16.00 | 1202 | HR2.13 Comm controller | [T885][tape-3] |
| 20.30 | Clearance to continue | HR2.13 Comm controller | [T885][tape-3] |
| 30.00 | Landing | HR1.15 CAPCOM R | [T884][tape-2] |
| 41.00 | The ladder | HR1.15 CAPCOM R | [T886][tape-4] |
| 52.00 | The television picture | HR2.13 Comm controller | [T885][tape-5] |

[tape-1]: https://archive.org/download/A11_T870_HR2L_CH4_11-50-46_19-15-13-2015-08-27Recording.wav/A11_T870_HR2L_CH4_11-50-46_19-15-13-2015-08-27Recording.wav
[tape-2]: https://archive.org/download/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav
[tape-3]: https://archive.org/download/A11_T885_HR2U_CH13_19-10-57_03-10-57-2015-09-21Recording.wav/A11_T885_HR2U_CH13_19-10-57_03-10-57-2015-09-21Recording.wav
[tape-4]: https://archive.org/download/A11_T886_HR1L_CH15_01-56-10_09-56-10-2015-09-22Recording.wav/A11_T886_HR1L_CH15_01-56-10_09-56-10-2015-09-22Recording.wav
[tape-5]: https://archive.org/download/A11_T885_HR2U_CH13_03-10-57_11-47-27-2015-09-21Recording.wav/A11_T885_HR2U_CH13_03-10-57_11-47-27-2015-09-21Recording.wav

## Screening notes

The original score runs at 120 beats per minute. The two versions use the same audio and the same 36 shots.

Keep the subtitle file beside the film. The MP4 also contains a selectable English track.

Keep these credits with the film. The [MIT license](../LICENSE) applies to the original code only. Before public or promotional use, review the [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) and the source records. Soundings is an independent project. No NASA endorsement is implied.
