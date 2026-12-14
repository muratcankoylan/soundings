# Can an embedding find the next photograph?

Look at the right edge of AS11-40-5930. That fleck of gold fills much of the next exposure. How high would you expect an image search to rank it?

[Film · 1080p](https://github.com/muratcankoylan/soundings/releases/download/v0.4.0/Soundings-Research.mp4) · [Screening package · 720p](https://github.com/muratcankoylan/soundings/releases/download/v0.4.0/Soundings-Research-screening.zip) · [English subtitles](https://github.com/muratcankoylan/soundings/releases/download/v0.4.0/Soundings-Research.srt)

[Read the paper](https://muratcankoylan.github.io/soundings/paper/) · [Visit the gallery](https://muratcankoylan.github.io/soundings/museum/) · [Reproduce the rankings](https://github.com/muratcankoylan/soundings/blob/main/REPRODUCE.md)

This cut shows the gallery on the repository’s main branch. The [original tour](film.md) shows the earlier CLIP layout. The timestamps below refer to this edit, measured from the start of the film.

## Reading the film

**00:00 · The cloud.** Each of 1,361 photographs has a 384-dimensional DINOv2 Small embedding. Lines trace nearest neighbours by cosine similarity in the full space. The camera sees the first three principal components, which account for 28.6% of the variance.

**00:09.5 · Two searches.** DINOv2 takes the photograph as its query and returns 5941. SigLIP 2 takes its catalogue title and returns 5502. Among the other 1,360 photographs, the next exposure, 5931, ranks 725th and 292nd respectively. [Check the three catalogue numbers](../REPRODUCE.md#why-did-5930-and-5931-end-up-together) from a clean checkout.

**00:21 · What overlaps?** The 41 lines join local features matched with RootSIFT. Thirty matches fit a projective transformation. Eleven stayed out of the fit. The moving seam shows how the two views line up.

**00:29.5 · The first result.** All three models now search by image alone. For each of 516 known overlaps, count one hit if either photograph retrieves the other first. CLIP found 116, DINOv2 with padding found 110 and SigLIP 2 with its default crop found 100. The test includes many consecutive exposures. Only 270 distinct photographs appear in these pairs.

**00:35 · From points to prints.** Each photograph moves to its actual mount. The original walls put 250 of the 516 pairs within a metre. Grouping by mission phase and favouring known overlaps brought that count to 299. Those same pairs helped choose the layout, so the count measures access inside the museum. It tells us little about unseen photographs.

**00:44.5 · At the easel.** The two prints now hang 45 cm apart. The closing shots visit the projector, Investigations and the visor. The soundtrack uses four edited radio excerpts. In the museum, the browser chooses a recording as you approach. [Try the same print with two different audio selections](../REPRODUCE.md#which-recording-plays-beside-a-print).

## Credits

- **Museum, direction and original electronic score** · Soundings. The camera moves through the working Apollo 11 installation. All voices are archival.
- **Mission audio** · NASA Johnson Space Center, digitized by the University of Texas at Dallas and hosted by the Internet Archive. The [NASA air-to-ground transcript](https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf#page=314) records the conversation during descent.
- **Photographs** · Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center. The overlap compares [AS11-40-5930](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5930) and [AS11-40-5931](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5931).
- **Visor and descent** · [AS11-40-5903](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5903) and [AS11-40-5867](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5867), Earth Science and Remote Sensing Unit, NASA Johnson Space Center.
- **Moonwalk projection** · [NASA Goddard Space Flight Center, Scientific Visualization Studio 10461](https://svs.gsfc.nasa.gov/10461/), partially restored by Lowry Digital.
- **Projected film** · NASA Kennedy Space Center, [Apollo 11 historical footage, DVC 1560](https://images-assets.nasa.gov/video/KSC-19690716-MH-NAS01-0001-Apollo_11_Historical_Footage_and_Broll-DVC_1560/metadata.json).
- **Gallery surfaces** · [Wood](https://polyhaven.com/a/dark_wooden_planks) by Amal Kumar, [metal](https://polyhaven.com/a/metal_plate_02) and [sandstone](https://polyhaven.com/a/sandstone_blocks_04) by Rob Tuytel, via Poly Haven.

## Radio excerpts

Times below are seconds from the start of this edit. Each link opens a source WAV. The tape clocks carry an uncertainty of ±2.5 seconds.

- **0.18 s** · [HR2.04 Recovery status](https://archive.org/download/A11_T870_HR2L_CH4_11-50-46_19-15-13-2015-08-27Recording.wav/A11_T870_HR2L_CH4_11-50-46_19-15-13-2015-08-27Recording.wav) · Liftoff on Apollo 11.
- **5.15 s** · [HR1.15 CAPCOM R](https://archive.org/download/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav) · …shadow out there.
- **26.00 s** · [HR1.15 CAPCOM R](https://archive.org/download/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav/A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav) · Tranquility Base here. The Eagle has landed.
- **52.00 s** · [HR2.13 Comm controller](https://archive.org/download/A11_T885_HR2U_CH13_03-10-57_11-47-27-2015-09-21Recording.wav/A11_T885_HR2U_CH13_03-10-57_11-47-27-2015-09-21Recording.wav) · Tell me if you got a picture, Houston. / We’ve got a beautiful picture now.
