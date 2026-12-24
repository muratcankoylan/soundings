# Soundings · Apollo 11 collection

In [the museum](https://muratcankoylan.github.io/soundings/museum/), press **I** near a record for its source. The [installation pack](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11) includes the same ledgers as the walk.

- [Photographs and documents](https://muratcankoylan.github.io/soundings/museum/credits.json). Photographs courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center. Additional credits appear with individual records.
- [Film shots and reels](https://muratcankoylan.github.io/soundings/museum/films.json). The index credits all 96 shots individually. Sources include NASA Kennedy Space Center, the firing room camera credited to Bosmeny, James Bilbrey’s transfer at Marshall Space Flight Center and the Goddard Space Flight Center footage partially restored by Lowry Digital.
- [Mission Control recordings](https://muratcankoylan.github.io/soundings/museum/radio/sources.json). NASA Johnson Space Center, digitized by the University of Texas at Dallas. The [Investigations ledger](https://muratcankoylan.github.io/soundings/museum/lab/sources.json) identifies the source of each comparison.
- [Room lighting and Poly Haven materials](room/SOURCES.md) · [Research film credits](../docs/research-film.md#credits) · [Original tour credits](../docs/film.md#credits) · [Data and reproduction](../DATA.md)

The two splashdown photographs, [water contact](https://www.nasa.gov/wp-content/uploads/2019/07/apollo_11_splashdown_us_navy_photo.jpg) and [S69-41567](https://www.nasa.gov/wp-content/uploads/2019/07/apollo_11_stable_2_after_splash_jul_24_1969_s69-41567.jpg), are credited to Mitch Bucklew, U.S. Navy, via NASA Johnson Space Center. The appearance of U.S. Department of Defense (DoD) visual information does not imply or constitute DoD endorsement.

## Room music

These five instrumentals were generated for Soundings with Eleven Music v2.5 through Runway. Each lasts four minutes. The music sits on a separate channel from the NASA recordings. It never enters the listening experiments, transcripts or embeddings.

| Room | Listen |
| --- | --- |
| Shadow | [Soft piano](music/shadow.mp3) |
| The Photographs | [Glass tones](music/photographs.mp3) |
| The Descent | [Low sustained tones](music/descent.mp3) |
| The First Step | [Suspended chords](music/step.mp3) |
| Investigations | [Plucked notes](music/investigations.mp3) |

The Photographs has a softer high register after filtering. The Descent fades twice within the piece to leave more space for the voices. [Powered by Runway](https://runwayml.com/)

## The companion’s voice

A computer reads the sentences of [the companion](../docs/companion.md#its-voice). They were written for this museum and recorded in advance with [Phonon](https://huggingface.co/gradium/phonon-31m-en) by Gradium, in [the voice](https://huggingface.co/gradium/phonon-voices) that its makers call Everly. Model and voice are free to use under the Apache License 2.0. Its makers don’t say whose recordings the model learned from. It never reads out what somebody said in 1969, and names a single word of it at most. The table [lines.json](companion/lines.json) finds the recording of each sentence.

## Tranquility Base

Nobody has filmed or scanned this place on the ground, so it is put together from many sources. The files that build it name theirs, and so does the label of each object. [How the place was made](../docs/tranquility.md)

| What | Where it comes from |
| --- | --- |
| Where the cameras stood | Worked out for Soundings from the scans of magazine 40, [NASA Johnson Space Center](https://eol.jsc.nasa.gov/SearchPhotos/). |
| When each photograph was taken | The time table of [Apollo 11 in Real Time](https://apolloinrealtime.org/11) by Ben Feist, with the timing of the photographs by Robin Wheeler. Eighteen of them were moved, the farthest by four minutes, to fit the transcript, the tapes and the television picture. |
| The way the crew walked | The transcript, the tapes, the television picture and the photographs, with [NASA's list of events](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-30_Extravehicular_Activity.htm) and the [Apollo 11 Lunar Surface Journal](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/images11.html) by Eric M. Jones and its contributors. |
| What was said | The [technical air-to-ground transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf) and the Mission Control recordings of the archive. The typed copy at [Spacelog](https://github.com/Spacelog/Spacelog) helped to find the pages. |
| Eagle | NASA's drawings and handbooks of the lunar module, and the photographs. Some sizes were read from the lunar module of [NASSP](https://github.com/orbiternassp/NASSP), a free simulator of the Apollo flights, and checked against the photographs. None of its files are used here. |
| The landing | Numbers that are read out on the tape. [Mission Planning for Lunar Module Descent and Ascent](https://ntrs.nasa.gov/citations/19720018205) by Floyd V. Bennett, NASA TN D-6846, for the way in which it was flown. |
| Craters, boulders and skyline near Eagle | Measured for Soundings in the same photographs. The [map of 1969](https://astrogeology.usgs.gov/search/map/apollo_11_photo_and_television_map) by R. M. Batson and K. B. Larson, U.S. Geological Survey, the [distances](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11Photogrammetry.html) that Vladislav-Veniamin Pustynski and Eric M. Jones published from the same photographs, and [Tranquility Base from orbit](https://doi.org/10.1016/j.icarus.2016.05.011) by Robert V. Wagner and others served to check them. |
| The real ground on the map | The crew's photographs of magazine 40, [NASA Johnson Space Center](https://eol.jsc.nasa.gov/SearchPhotos/), laid flat for Soundings on the ground that was measured in them. |
| West crater and the land beyond | Published sizes and distances. |
| The site today | [NASA's recommendations for the historic sites](https://www.nasa.gov/wp-content/uploads/2017/10/617743main_nasa-usg_lunar_historic_sites_reva-508.pdf), 2011, and the pictures of the [Lunar Reconnaissance Orbiter Camera](https://www.lroc.asu.edu/images/1097). What went out of the hatch: the transcript and [the hours after the walk](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.posteva.html) in the Lunar Surface Journal. How the flag fell: [Six Flags on the Moon](https://www.nasa.gov/wp-content/uploads/static/history/alsj/ApolloFlags-Condition.html) by James Fincannon. Nobody has seen where these things lie, so their places are guesses. |
| Sun and Earth on any day | Worked out after Jean Meeus, Astronomical Algorithms, and checked against [Astropy](https://www.astropy.org) and the ephemeris DE421 of NASA's Jet Propulsion Laboratory. Coastlines from [Natural Earth](https://www.naturalearthdata.com), public domain. |
| Stars | The [Extended Hipparcos Compilation](https://arxiv.org/abs/1108.4971) by Erik Anderson and Charles Francis, 2012, by way of [d3-celestial](https://www.npmjs.com/package/d3-celestial) by Olaf Frohn, under a BSD licence. |

The voices are the archive's own tapes. Breath, boots and the engine are made by the browser, because no recorder was there to catch them.

## Shadow

The crew mention a shadow twice during the descent, 77 seconds apart in the printed transcript. The photographs and film show the surface later. Their timing is independent of the voices.

### At the listening desk

NASA’s [Apollo 11 Technical Air-to-Ground Voice Transcription](https://www.nasa.gov/history/mission-transcripts-mercury-gemini-and-apollo/) gives times since launch. The two lines below follow the July 1969 transcript. The opening of the first recording is difficult to hear.

| Mission time | Printed line | Transcript scan | Recording |
| --- | --- | --- | --- |
| 102:44:04 | Watch your shadow out there. | [PDF 317, printed 315](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=317) | [1.mp3](media/1.mp3) |
| 102:45:21 | 30 feet, 2 1/2 down. Faint shadow. | [PDF 318, printed 316](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=318) | [2.mp3](media/2.mp3) |

Both excerpts come from [NASA Johnson Space Center, tape T884, HR1.15 CAPCOM R](https://archive.org/details/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav), digitized by the University of Texas at Dallas. Tape timing is uncertain by ±2.5 seconds.

### On the wall

The [portrait](media/portrait.jpg) and [shadow](media/shadow.jpg) are full-frame reductions of [AS11-40-5903](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5903) and [AS11-40-5906](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5906). Images courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center.

The [silent projection](media/surface.mp4) runs for 25.7 seconds. It starts at 25:09.333 in NASA Kennedy Space Center’s [Apollo 11 historical footage, DVC 1560](https://images-assets.nasa.gov/video/KSC-19690716-MH-NAS01-0001-Apollo_11_Historical_Footage_and_Broll-DVC_1560/metadata.json). Individual frames have no verified mission time.

The project’s MIT license covers its original software. For the archival material, see [NASA’s media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/).
