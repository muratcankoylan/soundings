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
over it yet. If you are one, the data, the tests and [the programs](../survey/README.md) that turn
the data into the ground are all here.

## In short

| What | Result |
| --- | --- |
| Photographs with a place and a direction | 118 of the 125 that magazine 40 took at Tranquility Base |
| How well the places are known | 112 to half a metre, 95 to a quarter, 47 to a tenth. The middle one to 15 centimetres |
| Points that two or more pictures share | 30,490, seen 78,798 times. Middle miss 0.13 pixels |
| Craters and hollows | 152, from the size of a hand to Little West |
| Stones | 64 boulders and 90 smaller ones, each seen from two or more places. Another 235 small ones were read from single photographs |
| Little West | 12,394 points crossed from seven photographs. Up to 15 metres away two photographs give the same height within 1 centimetre, at 20 within 6 |
| Small stones round Eagle | 1,327 more, 560 of them seen in two or more photographs |
| Boot prints | 422, seen 728 times in 46 photographs. The place of 107 was measured in two or more of them, that of the others in one |
| Farther than 25 metres from Eagle | 272 stones and 55 hollows more, 218 of the stones seen from two or more places |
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
- The table of photograph times by Ben Feist and Robin Wheeler
  ([Apollo in Real Time](https://apolloinrealtime.org/11)). The times of 100 photographs are
  theirs. The other 18 were moved, by 2 seconds to 4 minutes, to fit the transcript, what is
  heard on the tapes and what is seen on television.
- The published list of distances and the map of 1969, only to compare.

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
a shadow in the window. 5876 to 5880 show soil and the famous print of a boot. They share
points with each other, but with no picture that has a place. 5904 went off by accident and is
blurred.

## The ground

- **Height.** Shared points on the ground, and small patches matched again after they were
  laid flat. Points that were held back from the fit lie 1.1 centimetres off in the middle,
  and nine of ten less than 4 centimetres.
- **Craters.** The place and width come from points on the rim and from two or more
  directions, the depth from the length of the shadow and the shape of a bowl. Depths may
  be wrong by 40 percent.
- **Small craters, a second time.** 124 of them are less than 1.8 metres wide. A program moves,
  widens and deepens each one until its shade covers the same spot as in the photographs
  (`survey/shadows.py`). 85 have a new place or shape by that. In the middle they moved 7
  centimetres, at most 66. Then the museum drew 28 of the photographs with the crew's own cameras,
  and we counted the black in every crater once more, in theirs and in ours. An old soft hollow
  is grey in a photograph: only its clods throw shadows. Our first run took that grey for a deep
  bowl, so those are shallower again. A picture straight toward the Sun, like 5936, says nothing
  about it. There the light in the lens covers every shadow.
- **Boulders.** Each has a place, a length, a height and a few words about its shape. The
  split rock beside the seismometer, the white one 70 metres to the north-east and the
  blocks on the floor of Little West are there.
- **Far stones and hollows.** A program looked for them from 25 metres on, in all photographs but
  eight. A stone is bright toward the Sun and has a dark shadow, a hollow is dark toward the Sun.
  Whatever fitted in photographs from two or more places stands where the sights cross. For things
  that one place shows, the distance follows from how low they lie in the picture. The same program
  laid strips of soil from photographs of different places over each other, for the heights.
- **Little West.** Armstrong turned round on its rim as he took 5954 to 5961, and his feet moved: the
  lenses stood up to 1.4 metres apart. So a program looked for small patches of soil of one photograph
  in its neighbours and crossed the lines of sight. Of 23,000 patches 12,394 could be placed. Up to 15
  metres away two photographs give the same height within 1 centimetre, at 20 metres within 6, at 35
  within 11. Our first ground had walls that were up to 60 centimetres off. The small fresh crater on
  the rim has the width and depth that its black shadow asks for in 5957, 5958 and 5959. Nothing can be
  seen in the great shadow. The ground there is the smoothest one whose shadow ends where the
  photographs have it.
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

The map can lay the photographs themselves flat on the ground. From the place of each camera one
knows which spot of soil every point of its picture shows, so 99 photographs become one, seen from
straight above. For every 16 centimetres a program takes the one that looks down most steeply and
closely, and it leads the seams to where two agree. Visitors of the museum walk on this picture too,
and step out at 110:42:33. Close to the place where they do, a photograph that was taken by then
goes before a later one that is about as good. The picture lies on the ground of the museum, which
is the one measured here. Eagle and what the crew set up are left out by their shape, men and most
of their shadows by rough outlines. Only what lies low stays in: Eagle's foot pads, a bag of
rubbish, the reflector, the seismometer and the red strip. One law for all evens out the light.
Nothing is painted in: where no photograph shows the ground well, the picture is clear. It shows
3,611 square metres, 99.7 percent of the ground within 10 metres of Eagle and 82 percent within 30.

Its small craters lie 6 centimetres from the places of the survey, the pads and the crew's things 6,
the stones 25, each time the middle one. Where two photographs show the same ground, they lie 12
centimetres apart, and one time in ten more than 46. All this says how well the picture fits the
survey, not how good the survey is. A second run also found three things in the first picture that
were no ground: a crater that was there twice, a pale patch in the shade of another, and streaks in
the north-west. They are gone. What to doubt: a stone lies on its back, away from the camera, and
its foot up to 55 centimetres from its place. The near wall of a small crater hides a part of its
floor. There the program draws out what the photograph shows right above that wall. The tip of
Eagle's shadow was photographed at a very flat angle. It lies half a metre beside the place that the
page reckons for it.

## Against what was published

| Distance | Here | Published |
| --- | --- | --- |
| Ladder foot, seen from the middle of Eagle | azimuth 256.2 | 256.7 |
| Lean to the back | 4.4° | 4.5° |
| Lean to the south | 1.7° | 0.5° |
| Seismometer to Eagle | 28.3 m | 28.5 m, from orbit |
| Reflector to Eagle | 21.2 m | 21.6 m, from orbit and by laser |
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
  made-up stone may now be no larger than what a photograph could miss, and 329 that a program
  had read from single photographs took their place. 235 of these are left, as told below.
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

### The far stones

Later the far land was measured, and one more run went through that list stone by stone, first with
the eight photographs that had been left out, then with every photograph from a place that the list
had not used:

- Of 347 stones 75 are gone. 65 of them had been seen from one place only, and for most of these no
  other photograph bore out how far away they were said to lie. Nine were a stone that stood there
  already, and one was a hollow. 54 were moved, 20 of them by more than 2 metres. Two great ones in
  the east went by 13 and 24 metres, because their sights had been crossed with those of a neighbour.
  Eight of 63 hollows are gone too.
- Of the stones that three other good photographs should show, three in four fit there better than
  at nine of ten places beside them. In the eight photographs that is so for 42 percent, and for
  48 without the two that show hardly any stone. Chance would give ten.
- Of the older stones three had a wrong distance. All were read from one place. One, 29 metres to the
  south-south-east, moved by 1.1 metres, and one beyond the eastern crater by 1.3. The third, a flat
  slab beside that crater, is no stone. It is the small crater eight metres behind it, read twice,
  and six photographs from five places put that crater 2 metres farther north.
- At two boulders beside the eastern crater the land lay 45 centimetres too low and too high. Wrong
  strips of soil had been matched there. The feet of ten old boulders hold the land now, and it is
  right at those two to 8 centimetres.
- The soil under the cameras at that crater lies 13 centimetres lower than before, and that is
  right: Armstrong's lens now stands 1.37 metres above it. In his two other panoramas, where the
  soil is well known, it stood at 1.37 and 1.38.

### The small stones

A program laid the light and shade of a stone, and of a hollow, over the photographs and wrote down
3,330 small stones that fitted. One more run checked them with eight photographs that the program had
not been given:

- In those eight it takes 438 spots for stones beyond doubt. The list had 5 percent of them within 3
  pixels, and chance gives 2. The ground had been corrected after the list was made, by up to 37
  centimetres at Little West, and the stones had not moved with it. Now a test holds 24 of them to
  the sights of 15 photographs. It fails when somebody corrects the ground and forgets the stones.
- On the new ground everything that the other photographs show makes 14 percent, and 8 are left after
  the next step. Where the eight look, no other photograph shows the soil as well. So they were read
  too, and the list has 32 percent of the spots now, with chance at 1.
- The program had asked whether light and shade had the right shape, not how strong they were. Of 98
  stones drawn by lot 48 were surely stones, 11 were surely none, and of 39 nobody could tell. So each
  of 3 centimetres and more was looked at, enlarged, and only a plain stone stayed. What went were
  treads of boots, rims of prints, clods of trodden soil, shadows of cables and rods, edges of large
  shadows, and 28 crosses of the glass plate in the camera.
- To check our own eyes we mixed 55 that had stayed with 55 that had gone, and looked for them in
  another photograph without knowing which was which. 32 and 12 looked like stones there as well.
- At the end each stone was held against the other photographs that ought to show it just as sharply.
  Of 207 such stones 60 had nothing like a stone at the place. Looked at one by one, most were there
  after all, some pixels beside. Seven went: one was the edge of a boot print, one the end of a
  shadow. Twenty more went because they stood there twice. Most of them were older small stones, read
  before the cameras were corrected, and so 6 to 10 pixels beside their place.
- 17 went although they are there. Eagle's foot pads have pushed soil aside, and in our model it
  would cover them.

- The 329 older ones had been set down before the cameras were corrected. Laid over their photographs
  again, all stones of a photograph were off by one common step, of up to 18 pixels. With it 235 were
  found again. The other 94 are gone: at their places the photographs show boot prints, hollows, clods or
  plain soil, and at Little West 14 of 16 had been set on ground that was wrong. Each one that stayed now
  stands on its photograph and lies where that line of sight meets the ground. Where other photographs
  look at the new places, 20 in 100 have a stone there. At the old places it was 9, and chance gives 3.

| Width | Stones | Seen in two or more photographs |
| --- | --- | --- |
| under 2 centimetres | 171 | 30 percent |
| 2 to 3 | 318 | 37 |
| 3 to 6 | 586 | 44 |
| 6 to 12 | 208 | 52 |
| 12 to 28 | 44 | 57 |

Where the photographs are best, there are half as many stones from 6 to 11 centimetres as we used to
make up after the counts from Surveyor's pictures. What we make up follows that now.

### The boot prints

A boot leaves a mark of 32 by 15 centimetres with bars across it. Two runs went through all the
photographs that show trodden soil, piece by piece and enlarged. Over each print they laid the
outline of a sole, turned it until it fitted, and carried it down the lines of sight to the ground.
The bars are 13 to 14 centimetres wide at the ball and 8 to 10 at the heel. That and the row in which
a print lies tell the toe. `survey/bootprints.json` has all of them. It says where each photograph
shows a print, and whether the place was measured there.

| What | Result |
| --- | --- |
| Prints | 422. For 185 both the outline and the bars are seen, for 165 one of the two, and 72 are probably a print |
| Seen in a photograph | 728 times, in 46 photographs. 558 times the place of the print was measured. 170 times it was only known again, and has the place that a photograph beside it gave |
| Seen in two or more photographs | 175 |
| Measured in two or more | 107. The other 315 have their place from one photograph |
| One print, measured from two places more than half a metre apart | 75 prints. The two are 11 centimetres apart in the middle, and nine of ten under 21. When each photograph is shifted as a whole, 5 and 18 |
| Its direction | 3 degrees apart in the middle, nine of ten under 26 |
| Looked for where a later photograph shows the soil well | Found again 26 times, not found 20 times |
| Toe told from heel | 182 |
| Right boot told from left | 38 |

- Marks of two photographs were taken for the same print when they lay within 12 centimetres and 25
  degrees after that shift. So the numbers above are partly of our own making. As a trial, the shift
  was worked out without a print and then applied to it: 6 centimetres in the middle, nine of ten under
  19. Two pictures from one place agree to 2 centimetres. They share the line of sight, so that says
  nothing about how far away a print lies.
- The 20 times that a print was not found again belong to 15 prints, 11 of them from 5872. Boots may
  have gone over them, or they were misread. We cannot tell.
- At two places the soil must have another height than ours. Beside the white stone 2.7 metres west
  and 7.4 north of Eagle's middle it lies 8 centimetres lower, and at the equipment table 6 to 8
  centimetres higher. The sights of two cameras cross there at that height, while on our ground
  they part by up to half a metre. Seven prints had stood twice in the list for this reason.
- Five of the stones that had been read before were none, but the lit wall of a boot print or trodden
  soil. They are gone.
- No photograph has a clock in it, and none says when a print was made. What it says is that the print
  was there. For 189 of them an earlier photograph shows the same soil without it. For seven of these
  that is 5886, in which the furrow of the north probe still lies open where they are. In between, the
  museum takes the second in which one of the two went by or worked nearest, after the path in
  `crew.js`. For 37 nobody is known to have been within 1.5 metres. Where two prints overlap, a
  photograph shows for 23 pairs which one lies on top, and the museum keeps that order.
- Whose print it is, no photograph says. One print, in 5869, must be Armstrong's, because he was alone
  outside until 109:43:23.
- What the photographs show counts the other way too: soil that one of them shows without prints had
  none at that second. That is so for about 490 square metres, and on another 24 so many boots went
  that nobody can tell one print from the next. In 398 places where the museum had made up a print, we
  also looked at a later photograph of the same spot, and in 96 it shows plain soil.
- Round the shadow of the photographer himself a picture proves nothing. The Sun stands behind him
  there, and no print has a shadow that he could see. Within 12 degrees of it lie only 6 of the 728
  marks, and none of them is clear.
- Seventeen prints north of Eagle were overlooked at first and measured later, by one run alone. Only
  5925 shows them, from 73 centimetres above the soil and 4 to 7 metres away. Along that view they may
  lie 25 centimetres off, and across it 5.

### Eagle's legs, by their shadow

Eagle's shadow is a drawing of Eagle by the Sun. We worked out the shadow of our own Eagle for 25
photographs and laid it over the shadow that they show. The body, the main struts and the probes lay
where they should. The three legs without the ladder did not. Between their lower rods hung a sheet
of film, and there the photographs show sunlight on the ground.

So we read the rods again, in photographs that look straight at them. The three legs are the same
part. One set of places was worked out from all three together. The numbers in `leg()` in
`walk/moon/lander-lower.js` are those places.

| What | Result |
| --- | --- |
| Read off | 122 places along the rods and 45 joints and ends, in 14 photographs |
| From a line of sight to our rod | 2.6 centimetres in the middle before, 1.8 now. Nine of ten lay under 5.8 and lie under 3.8 |
| From a line of sight to our joint | 5.8 before, 3.0 now, for 41 of the 45. Nine of ten lay under 10.7 and lie under 9.1 |
| The six knees, where the rods meet | Moved by 4 to 5 centimetres. Known to about 2 in height, and to 4 sideways and outward |
| False shade: ours falls where the photograph shows sunlit ground | 7.2 percent of our shade before, 6.0 now, 4.1 on the measured ground (see below) |
| Missing shade: the photograph is black and ours is lit | 8.6 percent before, 9.5 now, 7.3 on the measured ground |

- What earlier readings took for film under the rods is a red rod that crosses behind them, or the
  skirt of the body. In 5850, 5864 and 5871 the Sun shines right past the lower edge of the rod. At
  the rear leg one half of the opening is dark all the same: the shadow of the engine bell falls there.
- One side strut of the right leg had ended 15 centimetres too low on the main strut. That was a
  plain misreading.
- The two gold sleeves at the foot of these legs are loose bags. In 5925 and 5926, taken from two
  metres, they are 19 to 26 centimetres wide. Ours were 17.
- The three struts had the tape round their foil in the same places. It goes round each at places of
  its own, read off 5915, 5924 and 5927 to 5929 to about 2 centimetres. The copper film behind the
  strut begins right under the cone at the top, 10 to 13 centimetres higher than ours did.
- Much of what is left is the ground. The Sun stood so low that one centimetre of height moves a
  shadow by four. So we raised and lowered the ground, place by place, until the edges of the shadow
  and the marks in the soil lay right in all the photographs that show them. That gave the height at
  282 places round Eagle. It is 3 centimetres from ours in the middle, and 11 at the worst. "On the
  measured ground" means with these heights, and with the two cameras named below where they belong.
- The same shadows helped to find these heights, so the numbers with them are partly of our own
  making. 5860, 5867 and 5901 were kept out of the reading of the rods. On our own ground the false
  shade in these three fell from 6.4 to 4.3 percent.
- Not all of the rest is Eagle's or the ground's. In 5864 the glare of the Sun lies over the shade
  under the body, and in some pictures a man, a bag or the sheet for the solar wind stands in the way.
- In 5895 and 5896 the front foot pad seems to stand too high in our picture. The pad is right: 5859,
  5860, 5861 and 5869 show it within 5 centimetres of ours. The places of the two cameras are wrong.
  Worked out from the pad, the strut and the lowest rung alone, both turn by 8 degrees and move by 15
  to 25 centimetres.
- The leg with the ladder was not measured again. The main strut of the rear leg may stand 3 to 4
  centimetres farther north. Only one photograph looks at it from the other side, so it stayed.

## What to doubt

- **The scale** hangs on the drawn lander, and it may be 4 percent off. Known lengths come out
  between 0.92 and 1.04 of their true size: the sheet for the solar wind and the rungs of the
  ladder too short, the foot pads too wide. The best long ones, from Eagle to the seismometer
  and to the reflector, are 1 to 2 percent shorter than the pictures from orbit have them.
- **A common lean** of up to one degree cannot be ruled out. The land rises in the west
  just as Eagle leans, and the two are hard to tell apart.
- **Little West** was photographed from one spot, so its scale hangs on steps of a metre. The pole of
  the close-up camera, which four of the photographs show, comes out 0.478 metres long, and it is 0.48
  on the drawing. That speaks for an error of about 2 percent near by. The far wall, 50 metres away,
  may be a metre or two off, and what lies in the great shadow is a guess. The small crater on the rim
  is the least certain part of what can be seen: two runs that began on different ground put its middle
  18 centimetres apart and its depth 14. Its eastern wall is a heap of broken blocks in the photographs.
  Ours is smooth.
- **Beyond 25 metres** the ground rests on points that photographs from several places share, and
  they lie in patches. Between these it is carried on calmly, and at 100 metres it may be 40
  centimetres off. At one place, 45 to 55 metres to the east-north-east, the photographs contradict
  each other by half a metre. The land runs evenly there between three points that are well known.
  The soil between the stones is made up.
- **5882** hangs on three points and a shadow, 0.8 metres either way. The pictures at the
  seismometer and the panorama at Little West, 5946 to 5961, are good to half a metre only.
- **The television camera** stands 21.8 metres from the equipment table here. The published
  list has 18, and we don't know why. The pictures from orbit speak for about 22.
- **Three cameras stay where they were moved one by one.** 5951, at the seismometer, lies 1 to 2
  pixels beside what it shares with its neighbours, though everything else fits better there. The
  pictures of that place would have to be solved together. 5952 gained. 5921 shares nothing with
  another photograph, so nobody can check it this way.
- **The 235 small stones that were read from one photograph each.** Their direction is good to a few
  pixels. How far out they lie hangs on the height of the soil: at five metres, 5 centimetres of
  height are 15 centimetres of way.
- **Photographs that contradict each other.** Laid on the same soil, 5911 and 5912 put the same small
  stones 18 to 20 pixels apart, 5890 and 5891 9 to 16, 5881 and 5891 13, 5883 and 5884 8. The
  panorama from 17 metres east and 10 south, 5930 to 5941, seems to have been taken 30 to 40
  centimetres farther south than our list says. All of these cameras would have to be solved again
  together with the small stones.
- **The 1,327 small stones.** 767 were seen in one photograph only. Their direction is good to a
  pixel or two. How far away they are hangs on the height of the soil, as above. How long they are
  along the line of sight and how deep they sit is made up. A few will be clods: under 5 centimetres
  the two look alike.
- **The boot prints.** Their direction from the camera is good to a few centimetres. How far away
  they lie hangs on the height of the soil: farther than six metres from the camera they may be 10 to 40
  centimetres nearer or farther. Where toe and heel could not be told apart, the museum took the way
  that somebody walked, and left and right mostly follow from the side of the way. Five
  prints of 5872 lie on soil that 5874 shows without them, eight minutes later. Four others are half
  gone there, trodden over or under thrown soil, so the five may have gone the same way. In the museum
  no print goes: it keeps all nine.
- **The famous print**, of which 5876 to 5880 were taken, has no place. These photographs share
  points only with each other, so the museum does not lay it.
- **Small stones that are missing.** The list is short on purpose, because whatever could not be told
  from a clod was left out. Toward the Sun one sees it: between 5 and 14 metres from the camera 5912
  has more than twice as many small dark dots as our ground.
- **Far stones that one place shows**, 54 of the 272. Their direction is good to a tenth of a
  degree. How far away they are hangs on the height of the soil: at 60 metres, 10 centimetres of
  height are 4 metres of way.
- **The far south** is still too smooth. Between 36 and 60 metres the photographs show twice as many
  clear spots there as our ground. What was left out could not be placed.
- **Shapes far out** are not measured, only width, height and how pale a stone is.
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
