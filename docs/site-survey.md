# How Tranquility Base was measured

The Moon in this museum does not stand on a drawing. It stands on 118 photographs. Every
picture that the crew took on the ground shows stones, craters and pieces of Eagle that
other pictures show as well, from somewhere else. From that alone one can work out where
each camera stood, which way it looked, and how the ground lies between them.

This page says how it was done, how good it is, and what nobody should believe yet. The
results are in one file, [`tranquility.json`](../site/tranquility.json), described in
[DATA.md](../DATA.md) and drawn on the page
[Tranquility Base, minute by minute](https://muratcankoylan.github.io/soundings/tranquility/).

An AI model did this work in December 2026, and later runs with code of their own tried to
prove it wrong. [What they found](#what-the-checks-found) stands below. No surveyor has gone
over it yet. If you are one, the data and the tests are all here.

## In short

| What | Result |
| --- | --- |
| Photographs with a place and a direction | 118 of the 125 that magazine 40 took at Tranquility Base |
| How well the places are known | 112 to half a metre, 95 to a quarter, 47 to a tenth. The middle one to 15 centimetres |
| Points that two or more pictures share | 30,490, seen 78,798 times. Middle miss 0.13 pixels |
| Craters and hollows | 150, from the size of a hand to Little West |
| Stones | 65 boulders and 90 smaller ones, each seen from two or more places. Another 329 small ones were read from single photographs |
| The walk | 187 stops, 56 moments and about 940 metres for the two men together |

Eagle does not stand upright. It points to 255.4 degrees, leans 4.4 degrees back and 1.7
degrees to the south, and the ground falls with it, 7 to 8 centimetres in every metre
toward the east. In the photographs one hardly notices: there is no tree, no house and no
level line out there to compare it with.

## What was used, and what was not

- The scans of magazine 40, 1224 by 1280 pixels, as they are in this archive.
- The shape of the lander, from NASA's drawings and handbooks: `walk/moon/lander*.js`
  lists its sources.
- Where the Sun and the Earth stood, from the same sums that light the museum's Moon
  (`walk/moon/ephemeris.js`).
- The transcript, the tapes and the television picture, for the times and for the places
  that no photograph shows.
- NASA's table of photograph times, the published list of distances and the map of 1969,
  only to compare.

No relief map from orbit was used. That is a weakness, and it is also a test: whatever
agrees with the pictures from orbit was not copied from them.

## The cameras

1. **The lens.** The camera pressed a grid of small crosses into every picture. The
   crosses give the middle of each scan and its scale, 209.19 pixels for ten millimetres.
   The lens draws straight lines straight, to a tenth of a pixel.
2. **Shared points.** Two kinds of image features were matched between all pictures, and
   each pair was kept only if one rigid world explains it.
3. **The lander as a ruler.** 590 readings by hand on parts whose place is known, on the
   flag, the instruments, the rocks and the shadows. They give the scale.
4. **One adjustment for everything:** all cameras, all distances of the lens, all points
   and the parts of the lander within their own errors.
5. **Up and north.** The Earth in 5923 and 5924, and the Sun through the shadow of the
   photographer in seven pictures.

The photograph that is the museum's door, AS11-40-5903, was taken 3.20 metres west and
4.00 metres north of Eagle's middle, 1.28 metres above the ground, looking to azimuth 53.9
and 20 degrees down. Whole groups of pictures were left out to see whether it moves. It
moved 2.5 centimetres at most.

Then the whole place was rebuilt on these numbers, drawn from all 118 cameras, each at its own
second, and laid over the photographs. In half of them the skyline is right to 0.1 degrees,
and Eagle's outlines lie within 4 pixels of the scan, where chance alone would give 19.
Thirteen cameras stood a little askew. They were moved by 3 to 19 centimetres until the
photograph lay better, ten of them together with the neighbours whose points they share.

Ten frames of the magazine have no place. 5844 to 5846 were taken in orbit. 5849 shows only
a shadow in the window. 5876 to 5880 show soil and the famous print of a boot, and share
nothing with any other picture. 5904 went off by accident and is blurred.

## The ground

- **Height.** Shared points on the ground, and small patches matched again after they were
  laid flat. Points that were held back from the fit lie 1.1 centimetres off in the middle,
  and nine of ten less than 4 centimetres.
- **Craters.** The place and width come from points on the rim and from two or more
  directions, the depth from the length of the shadow and the shape of a bowl. Depths may
  be wrong by 40 percent.
- **Boulders.** Each has a place, a length, a height and a few words about its shape. The
  split rock beside the seismometer, the white one 70 metres to the north-east and the
  blocks on the floor of Little West are there.
- **Skyline.** Its height every three degrees. It is not level: 2 degrees up in the
  west, 0.7 down in the east. In the north-west it is a low ridge only 60 to 125 metres
  away, so it moves as you walk.
- **Under the engine** there is no crater. The jet swept the loose soil away toward the
  north, the east and the south-east and left fine grooves that run outward like spokes.
  Beside the ladder the soil lies as if nothing had happened.

## The walk

The path of both men is made of 187 stops. A photograph shows the place of many of them,
to 0.2 to 0.6 metres. Where only words or the television tell, the error is about a metre,
and where a man was out of every picture it is two or three. The error stands beside every
stop, on the page and in the data. NASA's own sums give about a kilometre for the whole
walk and 61 metres for the farthest point. Here it is 940 metres and 59.2.

## The ground from above

The map can lay the photographs themselves flat on the ground. From the place of each camera
one knows which spot of soil every point of its picture shows, so 97 photographs become one, seen
from straight above. For every 16 centimetres a program takes the one that looks down most steeply
and closely, and it leads the seams to where two agree. Eagle and what the crew set up are left
out by their shape, men and most of their shadows by rough outlines. One law for all evens out the
light. Nothing is painted in: where no photograph shows the ground well, the picture is clear. It
shows 3,642 square metres, all of the ground within 10 metres of Eagle and 83 percent within 30.

Its small craters lie 5 centimetres from the places of the survey, the pads and the crew's things
8, the stones 17, each time the middle one. A second run read 31 places off turned pieces of the
picture before it looked at the numbers, and came to 11, 10 and 31. Where two photographs show the
same ground, they lie 11 centimetres apart. All this says how well the picture fits the survey, not
how good the survey is. The second run also found three things that were no ground, a crater that
was there twice, a pale patch in the shade of another, and streaks in the north-west. They are gone.
What to doubt: a stone lies on its back, away from the camera, and its foot up to 60 centimetres
from its place. The tip of Eagle's shadow is 1.4 metres short, because it was photographed at a very
flat angle.

## Against what was published

| Distance | Here | Published |
| --- | --- | --- |
| Ladder foot, seen from the middle of Eagle | azimuth 256.2 | 256.7 |
| Lean to the back | 4.4° | 4.5° |
| Lean to the south | 1.7° | 0.5° |
| Seismometer to Eagle | 28.3 m | 28.5 m, from orbit |
| Reflector to Eagle | 21.35 m | 21.4 m |
| Flag to Eagle | 10.5 m | 10.7 m |
| Flag to the television camera | 14.0 m | 14.3 m |
| Little West, rim to rim | 36.6 m | 30 to 40 m |

The lean to the south is a true difference. The published lean puts the Earth 40 pixels
away from where 5923 and 5924 show it. The lean here puts it 5 pixels away.

## What the checks found

A second run read known points of Eagle in photographs drawn by lot, laid all 118 pictures
over the result, compared both men's paths with the transcript and went back to ten craters
and boulders drawn by lot. Most of it held. This did not, and is repaired:

- One camera, 5921, looked two degrees wrong. It is solved again, from the rim of the engine
  bell and 61 patches of ground.
- The fourth panorama did not close. Twelve pictures that go once round must add up to 360
  degrees, and they missed it by 1.3.
- Stops of the two men came from two maps that were turned against each other by 1.6
  degrees.
- Three small craters were trodden soil. Two of them were the boot marks of the man in 5903.
  One boulder was the end of a red strip beside the seismometer.
- The ground in the north-west lay up to 25 centimetres too high, so four stones stood too
  near.
- Photograph 5950 was thought to show Buzz Aldrin. It shows only his shadow.

Every change is listed in the files of the survey, with the old value.

When the ground was built, two more runs walked over it with the photographs in hand. The
skyline and the large stones held: beyond 12 metres the stones lie within 4 pixels of where the
photographs have them. This did not, and is repaired:

- 625 stones that nobody had measured were so large that a photograph would have shown them. A
  made-up stone may now be no larger than what a photograph could miss, and 329 real ones took
  their place.
- At eight things that the crew set up the soil lay up to 15 centimetres too high or too low.
  The photographs that show their feet put it right.
- Shadows of far stones stood up like black fangs behind them.

At last Eagle, the things and the cameras went to their measured places, and one more run tried
to prove them wrong:

- Eighteen cameras had been moved, one by one, until the outlines of Eagle fitted better. Sixteen
  no longer agreed with their neighbours about small things that both show, and were up to 11
  pixels away from them. Six of these went back to the places of the survey. Nine were solved
  again in groups, together with 5894, with the shared details as a condition. They agree again
  about as well as the survey had them: to half a pixel, and 5899 to one and a half. Eagle's
  outlines fit a little less well for it, by up to half a pixel, and at the six that went back
  her shadows by about 5. We take that for an error of a few centimetres in the rebuilt Eagle or
  in the soil, which the moved cameras had hidden. In 5892 the stones behind her now lie within
  2 pixels, and they were off by 8.
- In the west the soil lay up to 20 centimetres too high. Eagle's shadow shows it: that of her
  steerable dish falls there. 5883, taken from the south, and 5905, taken from the north, put the
  soil at the same lower height. Thirteen stones seen from two sides agree in the middle, and each
  of them to about 4 centimetres. The photographs laid flat say the same. Where two of them show
  the same soil, they must agree how bright it is. With the old heights and cameras one law of
  light left 5.1 percent over, with the new ones 3.9.
- At the north probe the soil lay 3 to 6 centimetres too low, and the probe seemed to float.

## What to doubt

- **The scale** hangs on the drawn lander, and it may be 4 percent off. Known lengths come out
  between 0.92 and 1.04 of their true size: the sheet for the solar wind and the rungs of the
  ladder too short, the foot pads too wide. The best long ones, from Eagle to the seismometer
  and to the reflector, are 1.5 percent shorter than the pictures from orbit have them.
- **A common lean** of up to one degree cannot be ruled out. The land rises in the west
  just as Eagle leans, and the two are hard to tell apart.
- **Little West** was photographed from one spot. Its scale is known to 10 percent only.
- **Beyond 25 metres** in the south-east the ground rests on few points, 10 to 20
  centimetres either way. Beyond 40 metres only single stones and craters are measured, and
  the soil between them is made up.
- **5882** hangs on three points and a shadow, 0.8 metres either way. The pictures at the
  seismometer and the panorama at Little West, 5946 to 5961, are good to half a metre only.
- **The television camera** stands 21.8 metres from the equipment table here. The published
  list has 18, and we don't know why. The pictures from orbit speak for about 22.
- **Three cameras stay where they were moved one by one.** 5951, at the seismometer, lies 1 to 2
  pixels beside what it shares with its neighbours, though everything else fits better there. The
  pictures of that place would have to be solved together. 5952 gained. 5921 shares nothing with
  another photograph, so nobody can check it this way.
- **The 329 small stones** were each read from one photograph, 1.5 to 9.5 metres away. How far out
  they lie hangs on the height of the soil: at five metres, 5 centimetres of height are 15
  centimetres of way.
- **The far south and west** look too smooth. Between 40 and 130 metres the photographs show many
  pale stones that nobody has measured yet.
- **Between the measured stones** the soil is invented: small craters, pebbles and grain
  follow the right numbers and sizes, but nobody can find that pebble in a photograph.

## Sources

Photographs: NASA, AS11-40-5844 to 5970. [Apollo 11 Lunar Surface Journal, distances from
photographs](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11Photogrammetry.html) ·
[Image library](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/images11.html) ·
[Little West](https://nasa.gov/wp-content/uploads/static/history/alsj/a11/a11EastCraterRIP.html) ·
V. Pustynski and E. Jones, [Photogrammetry of Apollo 11 surface
imagery](https://www.researchgate.net/publication/292242285_Photogrammetry_of_Apollo_11_surface_imagery) ·
[Preliminary Science Report, SP-214](https://www.lpi.usra.edu/lunar/documents/NASA-SP-214.pdf) ·
[Mission Report](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf) ·
[NASA SP-4029, table of the moonwalks](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-30_Extravehicular_Activity.htm)
