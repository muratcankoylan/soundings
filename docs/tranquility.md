# Tranquility Base

The museum has five rooms about a place nobody could visit. This is the place.
The large print of AS11-40-5903 in Shadow opens. A visitor who walks up to it
steps out where the photographer stood, on the Moon, on 21 July 1969.

It is not a sixth room. It is the ground that every photograph, tape and dial in
the other rooms came from.

## What a visitor does there

1. Walks. One sixth of the weight, all of the mass. Prints stay.
2. Looks. One Sun, half a degree wide, that dazzles. The Earth, where it stood. No stars by day.
   Whoever comes through the large photograph for the first time and stands still has their head
   turned slowly past the Sun to Eagle, who stands five metres to the right and out of sight. Any
   key, finger or mouse has it back at once, and with reduced motion nothing turns. A second line
   says where the way home stands. Under a finger the picture turns as far as the finger goes.
3. Listens. No sound outside, breath and radio inside. The first second holds nothing.
4. Finds where a photograph was taken, lines it up, and hears that minute. Stands
   among all the prints of a panorama. Walks on the photographs themselves, laid flat, while the
   ground that none of them knows goes dark.
5. Types a word. All 1,361 photographs weigh it, and those that were taken here
   answer from the places where their cameras stood. Those that are not sure tremble. With
   reduced motion they lean to one side instead.
6. Takes pictures of their own, with the crosses of the plate, and sends one as a link that
   somebody else can walk into.
7. Follows a walk that somebody laid out for them, from place to place, and reads what they
   wrote.
8. Moves the clock. The Sun rises, shadows shorten, the crew's prints appear.
9. Leaps, kicks dust, throws stones, and shakes a seismometer that draws it. **Thirteen
   missions** lead there, one at a time. A card beside the view holds one step: what to do,
   which key does it, how far it is and which way. A sign with the number of the mission stands
   at the place. The card goes on by itself as soon as the step is done, says what the visitor
   did (“You rose 0.9 metres”), and brings the next mission. Nobody is sent to look for what they
   cannot see: where the door or Eagle hides the Earth, the sign stands at the nearest place with
   a free view of it. **T** sets them down at the place,
   **N** leaves a mission out, **M** or *Missions* beside the clock shows all thirteen, and
   there one can put them away. No mission opens or closes anything, and nobody is counted.
   **Q** shows the same step on the left cuff. On glass the step has a button of its own. A walk
   that somebody laid out for the visitor goes first. The guide answers “What is my mission?”
   with the words of the card, and “How do I throw a stone?” also in the museum, before anybody
   goes out (`ways` in `walk/guide-abroad.js`).
10. Talks with the companion at home, 1.3 seconds away in each direction.
11. Comes home through the same frame, leaves grey prints on the floor, and sees
    their own walk as a television picture of 1969.

## Honesty

These rules come before looks.

| Rule | Why |
| --- | --- |
| No figure of a crew member, ever. People are in the photographs, in the voices and in their prints | Nobody is recognised by looks here, and nobody is invented |
| Every object has a source in its file, and says what is measured, what is estimated and what is free | A visitor may ask |
| Where a place or a shape is unknown it is left out, or the label says *reconstructed* | The Moon is real, our copy is not |
| Sounds that no recorder caught are quiet and labelled | There was no microphone outside |
| In our own time a visitor leaves no footprint, raises no dust and takes no stone | Nobody has stood there since 21 July 1969, and [NASA asks everybody](https://www.nasa.gov/wp-content/uploads/2017/10/617743main_nasa-usg_lunar_historic_sites_reva-508.pdf) to keep 75 metres away |
| What throws no shadow was put there by the museum: the frame, the pins, the photographs in the air, the chart paper, the sign of a walk. While a photograph hangs before the visitor all of that is out of the way, and so are their own arms. Its words go as soon as they draw it across. In a visitor's own picture nothing of the museum stands before something of 1969 | One look tells what is a copy of the Moon and what is a sign |
| The voices are the archive's own tapes, at their own second, with NASA's printed words and the number of the page. Between them it is silent | Of the walk's 152 minutes the museum has 67, a selection from tapes that are hours long. The rest is not filled in, and there the museum says that it has no tape, never that none was kept. Where the page prints three stars, nobody could write the words down, and the first caption that has them says so |
| What a visitor wrote stands on a slip of paper, and under it always who speaks: “Written by a visitor”. It is text and no link. No voice of the museum reads it, and neither the companion nor any service gets it | Anybody can type anything, and also any name |
| Nothing flashes more than three times a second. Reduced motion takes the hop, the roll and the turning away | The same as in the museum |
| No haze, no blue shade, no stars by day | There was none to see. What lies over the picture toward the Sun is light that goes astray in a lens or an eye, and not in a sky |

## Frame and units

| | |
| --- | --- |
| Origin | The ground under the middle of the lander |
| Axes | x east, y up, z south. Metres |
| Bearings | Degrees clockwise from north. `bearing(x,z)` and `toward(degrees)` in `frame.js` |
| Turn | `rotation.y` of 0 looks north, along -z. A bearing of `b` degrees is `-b*Math.PI/180` |
| Time | Ground elapsed time in seconds. `parse('109:24:15')`, `print(seconds)` |
| Light | A white sheet that faces the Sun is 1. Bare ground across the Sun is about 0.025 |
| Eye | 1.64 m above the boots |

## Files in `walk/moon/`

No file imports Three.js or the museum. `T`, the renderer and everything else is
handed in, so each file runs alone, in a test or on a bare page. No file fetches.

| File | Does | Needs a browser |
| --- | --- | --- |
| `frame.js` | Units, times, bearings, a seeded die | no |
| `land.js` | What the crew's photographs say about the ground: heights within 40 metres, coarse ones to 120, the line between land and sky, 152 craters and 397 stones round Eagle, 272 stones and 55 hollows farther out. Written by a program, see [the ground](#the-ground) | no |
| `ground.js` | The relief, in three maps: 256 metres around the lander in steps of 25 centimetres, two kilometres in steps of two metres with West crater, eight kilometres in steps of 16. Measured where a photograph looked, carried on calmly beyond. `height(x,z)` for everybody | no |
| `tiles.js` | Two tiles of soil | no |
| `make.js`, `worker.js` | The sums that take three seconds, in two halves that know nothing of each other | no |
| `ephemeris.js`, `earth.js`, `sky.js` | Where the Sun and the Earth stood, and their look | sky |
| `today.js` | The same for any second until the year 2100, the calendar with its leap seconds, and when the Sun rises and sets there | no |
| `stars.js` | 962 stars and five planets, drawn only when the Sun is down | drawing them |
| `sun.js` | Soft shadows of what stands and what moves | yes |
| `regolith.js`, `field.js` | The ground as drawn, put together afresh round the visitor | yes |
| `rough.js` | How rough the soil is, metre by metre, as the photographs show it | no |
| `pebbles.js` | 1,327 small stones round Eagle and at Little West, four letters each. Written by a program from the list of what each photograph shows | no |
| `stones.js`, `rocks.js` | Loose stones: the measured ones where they lay, all others made up. Their 32 forms, their light, and the shadow that each throws | rocks |
| `prints.js` | Every boot that has stood here | yes |
| `crew.js` | Where Armstrong and Aldrin were during the walk, stop by stop: 95 and 92 places with their seconds and what was done there | no |
| `scour.js` | What the engine and the feet did to the soil: the ground that the jet swept, the grooves, and every mark as a line. Written by a program from the survey, see [the ground](site-survey.md#the-ground) | no |
| `bootprints.js` | 422 prints where a photograph shows them, and which ground the photographs show without any, and until when. Written by a program, see [the crew](#the-crew) | no |
| `tracks.js` | The prints that follow from the path where no photograph shows any, in the order in which they were made, and where somebody was at any second | no |
| `company.js` | The two of them as far as they can be shown: a print and its dust at the second in which it was made, and a label for whoever looks at the place | no |
| `matter.js`, `foil.js` | The one material that all objects use, and what the lander is wrapped in | yes |
| `film.js` | From light to a picture on slide film | yes |
| `suit.js`, `hands.js`, `gait.js` | The visitor's body, gloves and camera, and how they move | not `gait.js` |
| `lander.js`, `lander-lower.js`, `lander-upper.js` | Eagle, as it stood. `HEADING`, `LEAN`, and `toSite()` and `toEagle()` between its frame and the site | yes |
| `places.js` | One table with the place of every such thing: metres, how far off that may be, where it points and how it leans, the photographs that show it, and its seconds. See [where things stand](#where-things-stand) | no |
| `flag.js`, `television.js`, `solarwind.js`, `seismometer.js`, `reflector.js`, `tools.js` | What the crew set up, and what they put down | yes |
| `left.js` | What was left behind: the things that went out of the hatch at 114:14, and after liftoff the fallen flag, torn film and the bare deck. The sources name the things. Where they lie is a guess, and each label says so | yes |
| `dust.js`, `throw.js` | Dust in flight, and a stone in the hand | yes |
| `drum.js` | Chart paper that draws what the seismometer feels of the visitor | yes |
| `shapes.js` | Tools for making things out of code | no |
| `solid.js` | Where boots cannot go | no |
| `parts.js` | The list of what stands here | no |
| `world.js` | All of it together | yes |
| `poses.js`, `views.js` | Where photographs were taken, by whom and when, and the photographs at those places | views |
| `ring.js` | All the prints of one panorama round the visitor, on one sheet of the graphics card | `createRing` |
| `scan.js` | Takes the teal cast out of the museum's scans. The rooms use it for their largest pictures too, the print that opens and the Earth at the end of The Photographs | yes |
| `witness.js` | How well the photographs know each spot of the ground, which of them lies there by now, and the light that shows it | yes |
| `underfoot.js` | The photographs laid flat under a visitor's feet, on one sheet of the graphics card | yes |
| `seek.js` | A typed word and the photographs that answer it | not `answers()` |
| `magazine.js` | The visitor's own camera and its twelve pictures | yes |
| `postcard.js` | One of those pictures as twenty letters: the second, the place and the direction | no |
| `tour.js` | A walk for somebody else as the letters of a link: up to eight places, each with a sentence, a title and a name. Cleans whatever arrives | no |
| `walks.js` | Who speaks on such a walk, and the walks of the museum's own | no |
| `stops.js` | Such a walk outside: where the visitor is on it, the slip of paper, what the key does next | `createStops` |
| `signpost.js` | The sign at its next place: a number, a rod, and a ring with a point that says which way to look | yes |
| `voices.js`, `radio.js` | What the tapes hold of the moonwalk, second by second, and when it is heard | no |
| `sound.js` | Breath, boots and radio inside the helmet | yes |
| `hours.js`, `labels.js`, `words.js`, `scenes.js` | Hours worth seeing, names of things, words on the screen, and what a key does | `labels`, `words`, `scenes` |
| `missions.js`, `checklist.js` | The thirteen missions: their steps, their card, their sign and their page, and what a visitor has done so far | `createMissions`, `createList` |
| `gate.js`, `pane.js` | The photograph as a door: the sums and the picture. From outside the frame is as large as the print for whoever stands at it, and a seventh of that from 15 metres on. What its step says is paint in the Sun | pane |
| `landing.js` | The way down: Eagle's path as a smooth curve through what Aldrin read out, and the tape with every printed word | no |
| `approach.js` | Eagle in the air: its shadow, its dust, and the place of the commander's eye | yes |
| `cabin.js` | The left window with the marks on its glass, and the instruments beside it | yes |
| `pilot.js` | The same ship in the visitor's hands, with the limits of the real legs | no |
| `ride.js` | The course of it: the tape as it was, the stick, coming down, breaking off | `createSeat` |
| `landfall.js` | The ring on the ground where a visitor came down by hand. It stays between visits and fits into a link | no |
| `carpet.js`, `broadcast.js`, `souvenir.js` | What comes home: grey prints, the walk as television, and that film as a file to keep | yes |
| `index.js` | Joins all of it to the museum | yes |

These files outside the folder belong to it:

| File | Does |
| --- | --- |
| `walk/outside.js` | Waits in the museum. Loads the Moon when a visitor comes near the photograph, and on a fast computer already after four quiet seconds in *Shadow*. Keeps the trail of prints between visits and turns it into a link |
| `walk/moon-sums.js` | Two workers that do these sums while the scripts of the Moon are still on their way. What no worker brings is made in the page. The bytes are the same in each case |
| `walk/pace.js` | Fewer pixels for a slow graphics card, and more again when it was only busy: see [how fast it opens](#how-fast-it-opens) |
| `walk/stepin.js` | The three other ways out: a print whose camera has a known place, the console at the end of The Descent, and a photograph that somebody sent. Whoever walks on against one of them is there. Nobody slides along its front, from up to forty degrees beside it |
| `walk/letter.js` | The easel in Shadow with the photograph that came with the link, or with the picture of the place where a walk begins or goes on. Its sign can be read from two metres and more: a long sentence stands on two lines instead of being squeezed into one. `tests/lettering.test.js` measures this, and the other signs of Shadow as well |
| `walk/given.js` | That walk on the pause page: who made it, and every place with its words |
| `walk/reel.js` | Plays a stretch of cuts from the archive without a gap, on the tape's own samples. Two neighbours lie over each other by two thousandths of a second, because the coder rings around the edges of every cut |
| `walk/develop.js` | The museum's picture: rooms are drawn in the light they really have and developed once, together with the Moon in the open door |
| `walk/lines-outside.js` | What the companion answers to a call with **E** |
| `walk/guide-outside.js`, `walk/guide-abroad.js`, `walk/guide-line.js` | What can be asked out there, typed or spoken, the answers, and [the delay](voice-guide.md#while-you-are-on-the-moon) |

## A part

Everything that stands at the site is a part: one file with one export.

```js
// What it is, in one or two sentences. Then the sources.
export function create(kit){
  const {T,matter,standing,ground}=kit
  ...
  return {time(t,before){},update(dt,{camera,clock,here}){},solid:[],spots:[],dispose(){}}
}
```

Everything it returns may be left out. A part that throws is dropped and
reported, and the Moon stays open.

| Returned | Meaning |
| --- | --- |
| `time(t,before)` | The mission clock was moved. Show what stood here at `t` seconds and nothing else |
| `update(dt,view)` | Once for each picture. `view.here` is the visitor's gait state, or null while they are still inside |
| `solid` | What boots cannot pass: `{x,z,r}`, or `{from:[x,z],to:[x,z],r}`. With `top`, in metres above the ground, a leap clears it |
| `clear` | Where no invented stone may lie and no boot of the crew left a print: `{x,z,r,until?}`. `world.js` takes the stones away once all parts stand, `company.js` leaves the prints out |
| `spots` | What can be looked at: `{id,x,y,z,r,name,line,source,kind,act?,from?,until?}`. `kind` is `photographed`, `measured` or `reconstructed` |
| `dispose()` | Frees what the part made itself. Materials from `matter()` are freed for it |

The kit:

| Name | What it is |
| --- | --- |
| `T`, `renderer`, `quality`, `reduced()` | Three.js. `quality` is `high`, `medium` or `low` |
| `ground.height(x,z)`, `ground.normal(x,z)` | The relief, without stones and prints |
| `matter({color,roughness,metalness,map,normalMap,physical,…})` | A standard material that is lit and shadowed by this site. Colours are linear reflectance: use `new T.Color().setRGB(r,g,b)` |
| `patch(material)` | The same for a material of your own |
| `standing` | Group for what stands still. Its shadow is drawn once. After changing it call `sun.touch()` |
| `moving` | Group for what moves near the visitor. Its shadow is drawn each time, within 1.5 m of the visitor only |
| `bare` | Group for what throws no shadow |
| `mesh.userData.clear=true` | Lets the Sun through |
| `sun.direction`, `sky.earth` | Unit vectors toward them |
| `sky.now` | Bearings and heights of both, in degrees |
| `prints.add({x,z,yaw,deep,side,kind})`, `prints.crew(list)` | Boots. `deep` is 0 to 1, `side` is -1 or 1 |
| `stones.within(x,z,reach,least)`, `stones.gone` | Loose stones, and the ids of those that were picked up or that lay in the way of something |
| `regolith` | The ground as drawn, with `moonSoil` for anything that has to match it |
| `parts` | The parts that already stand, by name |
| `film.uniforms` | `exposure`, `crosses`, `fade`, `fadeTo`, `tint` |
| `glare`, `lens` | How much of the Sun's glare whoever looks is to have, and how much of it is a lens with its ghosts and not an eye. Both 0 to 1. `scenes.js` sets them: an eye has a half, the raised camera everything |
| `part(name)` | Another part, or null |
| `issue(text)` | Report a fault. Never throw in `update` |

## How fast it opens

The Moon is built in some hundred small steps. While nobody waits for it, the room is drawn once
after each of them, and keeps moving for whoever looks round. From the moment that somebody presses the
button, stands before the closed photograph or has come by a link, several steps share one picture:
they go on for as long as the last picture took, at most a quarter of a second. `next()` in the kit
of a part does both, so a part calls it after each piece of work and need not know who waits.

On a computer without a graphics card, in a window of 640 by 360, it was 62 seconds from the button
to the Moon and is 23. With all drawing left out it was 6.8 seconds and is 4 at the lowest quality,
and about 9 and 6.5 at the middle one, which a small graphics chip gets. The high one, for larger
cards, was not measured, and neither was any real card. The browser keeps the times
of a visit: `performance.getEntriesByType('mark')` has `moon/pressed`, `moon/scripts`, `moon/land`,
`moon/soil`, `moon/built`, `moon/programs` and `moon/ready`.

`walk/pace.js` lowers the number of pixels when most pictures take too long for two seconds, and for
the next two as well. It does not judge while the Moon is built or the far rooms go to the card, unless
a picture takes twice as long as that. Scripts that are still on their way do not count as building.
After twenty quick seconds it tries one step back up, while the visitor stands still, and takes it back
after two seconds if that was too much. The next try waits four times as long. A phone tries twice in
the rooms and twice on the Moon.

## Joined to the museum

`openMoon(kit)` in `index.js` returns what `walk/outside.js` needs. Two of
the things are for whoever speaks to the visitor from home:

| | |
| --- | --- |
| `place.way` | Seconds that a word needs in one direction |
| `place.look()` | `{hour,clock,near,match,metres,holding,done}` |
| `place.where(id)`, `place.find(text)` | Distance and direction of a thing, and things by a word |
| `place.turn(hour)`, `place.step(1)` | Move the mission clock. Hours have an `id` in `hours.js` |
| `place.say(line,{title,source,hold})` | Print a line where the visitor reads |
| `place.tape`, `place.bus` | An original voice is speaking just now. The helmet's loudspeaker |
| `story()` | What the visitor did out there, for later |
| `ask()` | Opens the line for a word |
| `into(id)` | Straight to the place where a photograph was taken, with the photograph over the view |
| `board()` | To the left window of Eagle, as it comes down |
| `tour`, `stop(i)`, `unfollow()` | The walk that came with the link: how far the visitor is. To its place number `i`, counted from 0, from wherever they are. Away from it |

One picture is drawn for both worlds. In the film target alpha 0 is the sky, a
negative alpha leaves that much of the screen underneath, and anything below .5
is not seen by the light meter.

`?moon=low`, `medium` or `high` in the address sets the quality by hand.
`#walk=` and a trail of prints in the address shows somebody else's walk. `&eagle=` after it
shows where they came down by hand, and `&photo=` holds a photograph. `#tour=` brings
[a walk](#a-walk-for-somebody-else).

## The map

`/soundings/tranquility/` is this place as a printed chart. It needs no WebGL. `site/plan.py`
writes the whole page from `site/tranquility.json` while the site is built: the chart, the walk
as a list, the sources, and a way into the museum for every row. The page is complete without
JavaScript. `site/plan.js` then turns the clock.

| | |
| --- | --- |
| `#photo=<20 letters>&from=plan` | A place, a direction and a second that somebody chose on the map. Packed by the museum's own `postcard.js` |
| `#frame=as11-40-5872&from=plan` | A photograph of the list in `poses.js`. Its scan hangs on the easel. The map takes this way for every photograph that it finds there, and letters for all others |
| `#ride=eagle` | Eagle's window, three minutes before the landing. Also beside a walk or a photograph, which then wait in Shadow. Until the window opens the museum's radio is silent, because it would tell the landing first. The pause page gives this link to whoever has stood at the window, with the place where they landed themselves |
| `#tour=<letters>&from=plan` | [A walk](#a-walk-for-somebody-else) that somebody laid out or opened on the map. Without `&from=plan` somebody sent it |
| `/tranquility/#at=110:12:00&spot=-14,-3,95` | The map itself at a second, with a place: metres east, metres south, degrees. Or `photo=`, `thing=`, `beside=aldrin`. `&laid=flat` behind a photograph lays it on the chart |
| `/tranquility/#tour=<letters>` | [A walk](#a-walk-for-somebody-else) on the map, with its numbers and its words. The pause page of the museum leads here |

**Real ground**, a switch on the chart, lays the crew's own photographs flat under it. The whole
place, `site/above.webp`, has 25 points to the metre, and its middle, `site/above-near.webp`, has
50. The first one is fetched when somebody presses the switch or opens a link with `ground=real`,
the second one when somebody comes close. `site/above-which.png` says for each quarter of a metre
which photograph shows it best and how coarse it is there. The build turns it into the table that
answers when somebody chooses a spot. `site/above.json` says where all of them lie. Nothing is
painted in: where no photograph shows the ground well, the paper stays clear.
[How it was made, and how good it is](site-survey.md#the-ground-from-above)

**Lay it flat on the chart**, beside a chosen photograph, unrolls this one photograph over the
ground that it shows, true in size and place, from the feet of whoever held the camera. Whatever
stood up falls away from there. `site/plan-laid.js` works out where each of its points belongs,
from the place of the camera and an even piece of ground below it. `site/laid.json` keeps these
pieces, and `node survey/planes.mjs` makes them from the museum's own ground. A test says when
they no longer fit. No ground out there is even: half of the points lie within 5 centimetres of
their place, nine of ten within 20, and a few beyond the rim of a crater are off by more than a metre.
Twelve photographs show no ground from close by and have no such key.

A photograph keeps its own second. When the clock leaves it, the key reads “Walk in at 110:42”, and
“This place at 109:24:15” gives the same place at the time on the clock. The moment beside the chart
has a way in of its own.

The tapes play by themselves on this page, without the museum. `pieces()` asks the archive for cuts
that lie side by side in one request: the President's call is 47 cuts and three requests. Each cut is
still checked by itself. Where the museum has no tape, a link leads to the same second of Apollo in
Real Time, which other people made. We could not check how much of the walk can be heard there.

On a telephone “Send the link” opens the telephone's own sheet, as in the museum. Everywhere else
the link is copied, and a sentence that stays says what to do with it. On a tablet that stands
upright the way in lies below the chart, so a press on the chart brings it into view. A thumb that
comes down on the ruler of time and moves the page leaves the clock alone. The ruler stands right
below the chart, however long the words beside the chart get. While time runs, each of the two men
keeps the room of his longest sentence, so nothing on the page hops.

`node --test tests/plan.test.js` checks that every way in leads to its place, direction and
second. `node tests/plan-browser.mjs _site` visits the built page with Chromium.

### Making a walk

“Add to a walk”, beside “Walk in here”, puts what the visitor chose into a list below the chart.
Each place there has its number, its second, a small picture and a field for a sentence, and it can go
earlier, later or away. Whoever turns the arrow of such a place on the chart turns it in the list and
in the link too. On the chart the places carry the same numbers, joined by a thin dashed line.
Eight are the most, and then the button says why no ninth goes in. “Copy the link” gives the walk
for somebody else, and “Try it” opens it in the museum. The list stays in this browser until the
visitor starts again. Safari, and every browser on an iPhone, forgets it after a week without a
visit. On paper the numbers are on the chart, and the sentences on a second sheet, with a link into
the walk that works in a file. The keys cannot point at a slice of the chart, so “Choose from a list”
beside the next empty place leads to the list of all photographs, things and craters, and “Add it to
a walk” stands there as well.

A sentence that is too long for the link is not cut. The field says “24 characters too many”, and
“Copy the link”, “Try it” and “Print it” lead there until it fits. On a phone the key “Add to walk”
opens the field for the sentence at once, because there is no room to say what comes next.

`/tranquility/#tour=<letters>` shows a walk that somebody else made, and says who wrote it.
“Change it” makes a list of the visitor's own out of it. If they have one already, the page asks
first. The words are text there and nothing else, and they never go into the title of the page. A
place has the same number on the map and in the museum, because both leave out the same ones.

| File | What it does |
| --- | --- |
| `site/plan-walk.js` | Everything about a walk. It is loaded when somebody adds a place, opens a walk or has left one in this browser, so nobody else waits for it. It takes `tour.js`, `walks.js` and `postcard.js` from the museum, and those stay out of the first view as well |
| `walk/moon/walks.js` | Three walks that the museum made. `site/plan.py` puts them on the page. The source of every sentence stands beside it, and `node --test tests/moon-walks.test.js` holds each one against the data and measures the shadow again |
| `site/prints.webp`, `site/walks.webp` | The photographs in small: all 118 for the list, and those of the three walks |
| `site/prints.py` | Makes both, by hand. Each sheet names its pictures inside, and `plan.py` refuses one that has others |

## A photograph that somebody can step into

A picture that a visitor takes is a second of the mission, a place and a direction. Those are
fifteen bytes, so `postcard.js` writes them as twenty letters: tenths of a second, centimetres,
and angles of a hundredth of a degree. The link holds them, and the last 120 footprints of whoever took it.
It holds no image and no name, and no server keeps anything.

Whoever opens it gets the same second on their own Moon. It takes the picture anew, with the
shadow of a photographer who stands where the first one stood, and hangs it on the easel in
Shadow. That is why the photograph can open: the place behind it is there already. Pins and
rings of the museum stay off the picture. The way back into the museum is on it when it was
in view, because a visitor saw it too.

A picture from after the mission has a clock too large for tenths of a second. Its link
counts whole seconds and has twenty-two letters.

The visitor's own pictures need no link. They hang on two cords in Shadow (`walk/drying.js`),
twelve at most, and each knows its second and its place. The browser keeps them until the
visitor puts in a new film. Safari, and every browser on an iPhone, empties what a page has stored
after seven days without a visit. The pause page says so there, and “Save my pictures” keeps them.

A link that is damaged, or that claims a place or a time outside the site and the mission, opens
the museum as usual.

## A walk for somebody else

A walk is up to eight places in one link. Each is a photograph of the crew, or any spot at any
second, and each can have a sentence of whoever laid it out, 160 characters long. There is a title
and a name, if they like. All of that lies in the link: `<museum>#tour=<letters>`, written and read by
`tour.js`. Nothing is kept on a server. A walk of five places with their sentences has about 1,000
letters, the longest possible one 2,200 in English and up to 7,700 in a script that needs more bytes.
`&from=plan` behind it says that the visitor chose it on the map, and that nobody sent it.

| Step | What happens |
| --- | --- |
| The easel | The picture of the first place stands in Shadow. The sign under it says that somebody made a walk for you, its title, how many places it has, and who wrote it |
| A place | The visitor walks into the picture and stands there, at that second. As soon as the picture has been drawn aside, the slip comes up: “1 of 5”, the sentence, and “Written by a visitor” with the name in quotation marks |
| Going on | **E**, or the button under the slip. While somebody only stands and reads, the key means nothing else; whoever takes a step or looks round has it back for what is before them. The clock turns to the second of the next place, and a sign with its number stands there. The line on the screen says how far it is and which way |
| On foot | Whoever comes within 1.5 metres of the sign reads the next slip. If something keeps them off, 2.6 metres and standing still will do. The ring on the ground points where the picture looks, and the slip says so until they have looked there |
| Without walking | **E** once more. The shutter closes, and they stand before the picture of the next place, which is then drawn aside |
| The end | A word that this was the last place, and where one can make a walk |

The photograph of a place has its pin as always. A place that nobody photographed gets its
picture made here, like a photograph from a link. If something stands on a place at that second, or
no way leads out of it, the visitor is set down beside it, and sign and ring stand there too. The camera of AS11-40-5903
stood where the frame now leads home. Whoever is taken there stands a step before it, and the line
on the screen says so when that frame is between them and the next place. Photographs from
Eagle's window are left out, because nobody can stand there. If letters of the link got lost on the
way, the sign in Shadow says so, and the museum opens as usual.

Nobody has to follow. Everything else goes on working, and the key serves what the visitor looks at:
a pin, a label, a stone in the hand, and only then the walk. Whoever goes home finds the picture of
the place where they were on the easel, and goes on from there. So does whoever loads the page anew in
the middle, as a tablet does by itself when it is short of room. `walk/outside.js` keeps the number of
the place for an hour, in this tab alone. The pause page has the list. A press on
a place leads there, and “Leave this walk” takes the sign away. The words of places where the visitor
has not been yet are covered there until they ask for them, because a walk can be a riddle. For the
same reason the museum puts no label of its own beside a slip while somebody reads it. A label comes
when they look round, or once they had time to read.

Three things keep the words of strangers apart from the museum's own. `tour.js` cleans them: out go
characters that nobody sees, and marks that climb over other lines. A text without one sign that
shows is no text. They are only ever set as
`textContent`, on the slip, on the pause page and in the line for screen readers, or painted on the
sign of the easel. And what the companion, the guide and the notes of the museum get is that there
is a walk, and numbers. `tests/moon-stops.test.js` looks for every sentence in all of them. “Made by
Soundings” stands only on a walk that is letter for letter one of `WALKS` in `walks.js`.

`follow()` in `tests/robot-moon.mjs` follows a walk to its end without a browser, on foot or with
the one key. On foot it has reached all 43 spots from which the crew photographed.

## The crew

No figure of them is ever drawn. But the archive knows a good deal about where they stood.
`crew.js` puts it together: NASA's transcript and the archive's tapes for the seconds, the
television picture and the film from Eagle's window for the movements, and the crew's own
photographs for the places. Each place says how far off it may be, from ten centimetres on
the footpad to three metres where nobody filmed them.

422 of their prints lie where the photographs show them. `bootprints.js` has the list, with the
second in which each was probably made. [How they were measured](site-survey.md#the-boot-prints)
stands in the survey. About 2,600 more follow from the path: `tracks.js` makes them up between the
known places. These give way beside a measured print, and wherever a photograph taken later shows the
soil without them. Only where so many boots went that no print can be told from the next do they stay.
Between measured rows the path bends, so that one leads to the other. The map page still draws it
without these bends.

While the clock runs, prints appear one at a time, each at its own second, and the dust that the boot
threw flies again. Whoever looks at the place where nobody seems to stand reads who it is and what
he does there. Six labels lie on measured prints, one of them on the seventeen that 5903 shows. They
name nobody, with one exception: a print in 5869 is Armstrong's, because nobody else was outside.

## Where things stand

`places.js` holds the place of everything that the two of them set up or put down. The numbers
come from the common solution of all 118 cameras (`site/tranquility.json` has them too). A better
survey changes that one file, and every part follows. `tests/moon-places.test.js` holds the table
against the survey and the built things against the ground.

| Thing | East, south in metres | Within | Points, leans |
| --- | --- | --- | --- |
| Flag, foot of the pole | -8.21, -6.49 | 0.12 | rod to 109, leans 2.5 degrees to the east |
| Television camera | -15.52, -18.39 | 0.27 | looks to 144 |
| Solar wind sheet | -3.99, -7.54 | 0.10 | face to 87, leans 3.7 degrees to the south-east |
| Its bare staff, later | -3.68, -7.41 | 0.25 | leans 5.5 degrees to the north-west |
| Seismometer, middle of the drum | -0.04, 28.30 | 0.32 | north, within 8 degrees |
| Reflector, middle of the tray | -2.28, 21.08 | 0.24 | to 265, within 1.5 degrees |
| Close-up camera, four times | 11.51, 5.03; 0.79, 19.63; 58.28, 8.27; -1.91, -2.00 | 0.2 to 0.6 | the last one lay on its side |
| Core tube | -3.83, -6.95 | 0.16 | leaned about 21 degrees |

Heights are not in the table: a foot stands on `ground.height` at its own point, what only lies
there follows the slope, and what was levelled by hand stands level. Only the white bag has a
height of its own: it lay in a hollow, and its top was measured in seven photographs.

The television cable has two courses. Armstrong's foot was caught in it at 110:22:41, and then
Aldrin pulled it straight past the flag. Both courses were traced where 5872 to 5874, 5901, 5905,
5907 and 5920 show its white pieces, within 0.3 metres. Each point is where that line of sight meets
our ground, so a new ground asks for new points. Where it lay in Eagle's shadow, at first as far as
4.8 metres from her middle and later from 4.9 to 6.5, the course is a guess. The furrows that it cut
in the soil are in `survey/bootprints.json`, but they are not laid: the marks in `field.js` have no
clock, and would be there before the cable was.

Not built: the handle of the first soil sampler. A straight line of a metre in 5869, from
(-6.15, -4.18) to (-5.8, -3.3), may be it. No other photograph shows it, and nobody knows where
it came to lie after Aldrin had kicked it away at 110:04:48.

## What the photographs know

Pins stand where a camera stood, each from the second in which it was first used there.
Whoever looks through a photograph is taken to its second, so that the shadows, the prints
and everything that was set up fit it. When they step back, their own clock comes back.

Under the title of a photograph stands who took it, how well the place of its camera is known, and
from how many points: "Good to 7 cm, from 500 points that it shares with other photographs." All
of it comes from `site/tranquility.json`, by way of `tranquility.py` and `poses.js`, and the guide
answers from the same rows when somebody asks who took a photograph or how we know.

Five times one of the two turned on the spot and photographed all round. From there all the
prints of that panorama come up, in his order and in the directions in which he took them.
Nothing is stretched or blended to make them fit. Where two overlap, the one whose middle is
nearer is on top. The film was exposed for each direction by hand, so some are lighter.
He held the camera before his chest, so while he turned the lens went round on a circle
about a metre across. The visitor's eye goes round it with him, looking the same way.

Then the whole place was drawn from all 118 cameras, each at its own second, and laid over the
photographs. In half of them the horizon is right to 0.1 degrees, and Eagle's outlines lie
within 4 pixels of the scan, which is 3 centimetres at ten metres. Chance alone would give 19
pixels. Thirteen cameras had stood a little askew and were moved by 3 to 19 centimetres. Ten of them
were moved in groups, so that the points they share stay where they were; three by themselves,
because the photographs then fitted better. In `site/tranquility.json` their
`source` says so. The weakest near Eagle are 5895 and 5896: a foot pad in deep shade, almost
black on the film. [How the photographs were measured, and what to doubt](site-survey.md)

### On the photographs

The key P, or the button “Real ground” beside the clock, lays the crew's photographs on the ground,
and a visitor walks on them. The first time one line says so before the numbers come. They are the
two pictures that the map page shows as well: `site/above.webp` and, for the middle of the site,
`site/above-near.webp`. Each photograph was carried back through its lens onto the ground that
visitors walk on, and for every spot the one was kept that looks down on it most steeply and from
closest by. Nothing is painted in. Only brightness, contrast and colour were made to match, and the
small crosses of the camera were taken out. Seen from the place of its camera a piece looks like the
photograph. As a visitor walks away from there it smears, because that is all that it knows.

- **How well it fits.** We stood in the places of seven cameras, pressed P and laid each scan over
  the view. Within ten metres, where the ground shows that same photograph, half of the soil lies
  less than one point of a scan 612 points wide beside its place, and nine tenths less than four.
  That holds only on the ground on which the pictures were made. A test compares the two, and says
  when they have to be made again.
- **Time.** A piece comes to lie on the ground in the second in which its photograph was taken,
  and goes when the clock is turned back. Its soft edge lies inside it, so nothing of it shows
  before. The first two were taken through Eagle's window.
- **The first look.** Visitors step out at 110:42:33, the second of photograph 5903. Within seven
  metres of its camera a photograph taken by then goes before a later one that shows a spot about
  as well, and from there on less and less, up to thirteen. So 97 percent of the ground within six
  metres of them lies there at once. Without this rule it would be 63.
- **Our own ground goes dark** where no photograph knows it, and keeps lines of equal height,
  five to a metre. Where one knows it well, but its own piece comes later or never, the ground
  glows in a weak amber. "Well" means that a stone as large as a fist is two points high in the
  museum's scan. Grey is what the film saw, amber is ours. Pictures that the visitor takes in the
  dark light up in full amber. They are pictures of our Moon, not of the real one. Television
  and the moving film from Eagle's window are not counted.
- **What stood up lies on its back** in such a picture. So our own stones that are narrower than
  45 centimetres sink into the ground there, and with them the soil round Eagle's pads and all
  drawn shadows. A larger stone would stop a boot, so it stays, a little dimmed. So does a stone
  that the visitor throws there. Eagle, the flag and the instruments stay as they are.
- **Near the boots** a point of the picture is two to four centimetres wide. Sixteen of them are
  weighed by a soft curve, so a visitor sees soft photograph there and no squares. We tried to
  lay the fine relief of our own soil over it. It looked sharper, but nobody could have told any
  more which grain the film had seen. So there is none.
- **Light.** A photograph is as bright as level soil that the Sun lights at that moment. When the
  Sun goes and at night it keeps a light of its own, like a slide on a table. The film's light
  meter looks only at its sunlit parts. On eighteen metres across Eagle's black shadow it opens and
  closes by .8 of a stop in all, and never jumps. A picture that the visitor takes shows our own
  ground, as if P had not been pressed.
- **What does not fit.** A photograph keeps the shadows of its own second. At another hour they lie
  beside the ones that Eagle throws. The near wall of a small crater hid a part of its floor from the
  camera. There the picture draws out what was seen right above that wall. And there are small holes
  where one of the two stood and turned round with his camera: no picture shows the ground at his own
  feet well.
- **Loading.** Nothing of it is asked for before somebody presses P for the first time. Then the
  table comes, the coarse picture, and after it the finer one, but not at low quality and not
  when the browser asks to save data. A strip of 128 rows goes to the graphics card in each
  frame. If a file does not come, P shows our own ground where a photograph knows it, as it did
  before.

## The ground

The land is measured in the crew's own 118 photographs. Nothing is taken from a map or from orbit
except West crater.

| What | How well it is known |
| --- | --- |
| Heights within 40 metres | Points seen from two or more places, and the shadows of the low Sun. Half of the metres are right to 2 centimetres against the survey, whose own error is 5 to 20 |
| Heights from 25 to 130 metres | Where photographs from places far apart agree, which is so at 378 of the 961 points of a net of 8 metres. Against the eight photographs that were not used, half of the points lie within 6 centimetres of ours up to 90 metres, and within 17 beyond. Elsewhere the land is carried on calmly |
| The slope | It falls to the east by 4.3 degrees, with an error of 0.6. That is why Eagle leans |
| The line between land and sky | From where the crew stood it runs within a tenth of a degree of the photographs on average, and up to four tenths off at a few places where the photographs contradict each other |
| Craters | 152, from Little West with 36 metres to dishes of 12 centimetres. Little West was measured by itself, from 12,394 points of seven photographs that were taken up to 1.4 metres apart: its near rim is right to 1 or 2 centimetres, its floor lies in a shadow and is a guess. Its scale is known to about 2 percent |
| Stones | 397. The survey crossed 162 of them from its cameras, counting both halves of a split one. Where a photograph shows such a stone well enough, its size and its shape are the ones whose drawing with its shadow comes closest to the picture. Another 235 between 3 and 26 centimetres were read from single photographs: their direction is good to a few pixels, their distance to about 15 centimetres, their sizes to a third |
| Stones and hollows from 25 metres on | 272 stones, from 9 centimetres to 2 metres wide, and 55 hollows of 1 to 8 metres. The sights of two or more places cross at 218 of the stones. The other 54 were seen from one place only: their direction is right, their distance may be wrong by a tenth. The nearest lies 25 metres from Eagle, the farthest 173 |
| Small stones | 1,327 more, from 1 to 28 centimetres, within 26 metres of Eagle and 13 of the place where Armstrong stood at Little West. A program looked for their light and shade in the photographs, and each of 3 centimetres and more was then looked at by eye. 560 were seen in two or more photographs. The others have the right direction, but at ten metres they may lie 2 to 3 decimetres nearer or farther. A few will be clods. [How they were checked](site-survey.md#the-small-stones) |
| Made up | Stones that no photograph could show. Round Eagle that means narrower than five pixels in the best photograph of the place, which is 2 to 9 centimetres. Elsewhere it means under 5 centimetres close to a camera, and under a hundredth of the distance farther out. On the floor of Little West 28 blocks were read by eye from 5954 and 5956, and the 424 pieces of rubble round them are made up. Craters beyond the reach of the photographs, never within 30 metres of Eagle and never above the measured skyline. The small forms of the soil |

The small forms of the soil are invented, but not at will. In 39 patches of 21 photographs we
measured how much light and shade there is in marks of each size, and how much of the ground lies
in shadow. Then we changed the soil near the visitor to come close to that. At medium quality
the middle one of the 39 patches is within 9 percent of its photograph in the middle tones, for
marks of two to eight pixels. For marks of 8 to 32 pixels our soil is still 14 to 20 percent too
even. Shadows cover 5.6 percent instead of 4.8. The marks are 1 to 8 percent longer than in the
photographs, and beyond six metres 17 to 33 percent. Single patches miss by more. How rough the
soil is from place to place is measured as well: `rough.js` has one letter for each square metre
that a photograph shows well. All this is a fit. It makes our soil alike, not true, and nobody will
find a dent of ours in a photograph.

Far out it's a step, not a match. Between 36 and 130 metres our ground has 79 to 114 percent of
the contrast that the photographs have, least in the south. We counted the spots beyond 36 metres
in seven photographs and in ours. The middle ones have 1.8 dark and 1.5 bright spots on each square
degree of the photograph, and 2.1 and 1.1 in ours. We put down only what could be placed, and
don't make up a stone where a photograph would have shown one.

**How a stone looks** is made up as well, and fitted. Where it lay, how wide and how high it was and
how pale is measured. Its form is one of 32, a lump broken along flat faces, and it keeps that form
as you walk up to it, in your hand and after a throw. Its shadow is the outline of that form as the
Sun sees it, from one of 16 sides, frayed by the clods at its edge. The dark side is as black as the
shade of the soil. 131 stones in 28 photographs served for the fit, and 58 stones in eight others to
check it:

| Light of the sunny part, soil = 1 | Photographs | Ours |
| --- | --- | --- |
| Sun at the side, 20 stones | 1.16 | 1.16 |
| Sun behind the camera, 14 stones | 1.15 | 1.28 |
| Sun before the camera, 6 stones | 0.69 | 0.74 |

Beside 73 stones in their own photographs ours are as wide and as high (middle ratio 1.00), and the
shadows 1.04 times as long. Single ones miss by more: half of the heights lie between 0.76 and 1.12
of what the photograph shows. Two kinds of number don't fit yet. Shade in the photographs has a
little light in it that ours lacks, and against the Sun the edges of our stones shine less.

We also cut 40 pairs out of the eight photographs and ours, 32 with the same stone and 8 with the
same far ground, and had them told apart without a name on them. The photograph was found in 25 and
missed in 15, all of them stones. In an earlier round, with other photographs, it was found in 38 of
40. The judges were AI models, the last one had worked on the stones itself, and the stones have been
changed a little since. So this shows a direction and proves nothing.

## Eagle

Where it stands and how is measured in the same photographs. `lander.js` holds the pose, and all
the rest follows from it: what a visitor bumps into, the labels, the soil at the feet, the shadow
of the engine, the porch and the end of the ride.

| What | Value | Error |
| --- | --- | --- |
| The ladder points to | 255.4 degrees | 0.3 |
| It leans back, to the east | 4.4 degrees | 0.2 |
| It leans to the south | 1.7 degrees | 0.35 |
| The four feet, each for itself | The front one from 5859, 5860, 5861 and 5869, the one behind from 5914, 5915 and 5925 to 5929, the others from the survey | 3 to 4 centimetres |
| How deep they stand in the soil | 3 to 12 centimetres, the southern one deepest | 5 centimetres |
| The three broken probes | South and north from the survey, east from 5914, 5925 to 5927 and 5931 | 3 to 4 centimetres |

In eleven photographs the middle distance between its outlines and the edges on film is 1.5 to
4.5 pixels, in scans 1224 pixels wide. For an outline laid at random it would be 4 to 7.5.

## The landing

The recordings of the flight's data are lost, and only small plots of them were printed
(NASA/TM-20220007267). But Aldrin read height and speed out loud, and the archive has the
tape. So `landing.js` lays a smooth curve through his numbers, at the second at which he
said them, and the lean of the ship follows from the curve: only its one engine slows it
down. Only at his first two heights, 750 and 700 feet, it passes at 786 and 690. The camera
hangs behind the measured window, about where the commander's eye was, 5.15 metres above
the feet. That place is an estimate.

Where Eagle came to rest is measured, the way to it is not. It stands 15 degrees to the left of
its way, and nobody wrote down when it turned. Here it turns in the 25 seconds before the probes
touch. The trench of the northern probe shows that it slid 2.4 metres to the south while it came
down. `course()` in `pilot.js` is a smooth way through these places and Aldrin's numbers, and it
goes to the right when he says so (“Drifting to the right a little”). Then the ship tips over onto the
slope and rests as the photographs show it. Whoever lands by hand comes to rest on the plane through the ground under the four feet.

Whoever waits for something waits in real seconds, and everything that moves goes by the short
steps of the pictures. So the dark before the window lasts six and a half seconds on a slow
computer too, and not a minute and a half, and it ends as soon as the ground is ready. After
three seconds it says “The ground is being made ready.” Nobody stands in silence without a reason
either: “The tape is being threaded.” A tape begins with its first six seconds, and pieces that lie
side by side in one file of the archive come in one request: three for the President's call, not 47.

While the tape runs, the clock of the ride is the tape's own. The visitor may take the
stick at any second. Then the tape ends, because no voice is played at a time that is not
its own, and `pilot.js` goes on from the same place and speed. Leaning is the only way to
change the speed over the ground, a click changes the descent by one foot a second, as in
the program that Armstrong used (P66). The stick is easier than his: in P66 the ship kept
its lean when the stick was let go, and here it comes upright again. The ring on the ground
is the museum's: it is where Eagle would come down if nothing were changed, and it is
broken where it could not stand.

What to do at the stick is said in two sentences, before anybody takes it: hold Space until
the rate is five feet a second, then S until nothing is left of the forward speed. Space that is
held clicks three times a second and stops at five feet, because Eagle follows the stick late,
and whoever goes on clicking hangs in the air until the time is up. Of 84 simulated flights with
one key at a time 81 came down whole like that; `tests/moon-ride.test.js` flies twelve of them.
A landing that breaks the legs is one jolt. Within half a second the window is dark and nothing
sounds any more, and only then the words come, with both speeds in kilometres an hour. With
reduced motion there is only the dark. Nobody can climb in from outside, so the label on Eagle's
ladder offers that window instead.

| Fact | Value | Source |
| --- | --- | --- |
| Manual control | 410 feet, 50 feet a second | NASA TN D-6846 |
| Seconds left when the blue lamp came on | 22 | The control room's calls of 60 and 30 seconds on the tape |
| After the count | 20 seconds more to land or to turn back; the fuel would have lasted about 45 after touchdown | Apollo 11 Lunar Surface Journal; NASA SP-4029 |
| Limits of the legs | 10 feet a second down, 4 across, 12 degrees, boulders of two feet | Thomas J. Kelly, NASA oral history, 19 September 2000; NASA NTRS 20260000331 |
| The engine bell | so thin that it would crumple on a boulder or a rise of the ground and not tip the ship | [TRW's descent engine](https://enginehistory.org/Rockets/RPE09.42/RPE09.42.shtml), read as an extract |
| Eagle's own touchdown | 0.55 metres a second down, 0.67 across | The same |

Two printed words differ from what can be heard on the tape. NASA printed “Kicking up some
dust” and “Watch your shadow out there”. The tape sounds like “Picking up some dust” and
“Got the shadow out there”. Three heights are printed without their hundreds: “30”, “70.”
and “50” are 330, 270 and 250 feet. The museum shows what was printed.

West crater's size is known. Its exact place against our map, the boulders around it, the
cabin's paint and panel and the look of the dust are reconstructed.

## Looks

- One Sun. No other lamp is ever added: the number of lamps is part of every
  shader. Light from below comes from the lit ground and is already in `matter`.
- Metal foil is a mirror. Black sky above, bright ground below. Its colour is
  what the film takes away, not a paint.
- Build with `gather()` from `shapes.js`: one mesh for each material. Texture
  coordinates are metres.
- Detail belongs where a visitor stands close: ladder, plaque, hatch, foot pads,
  instruments. Five to ten things a metre there, few elsewhere.
- Wear has a cause. Dust lies low and where boots kicked it.
- The glare of the Sun is the one on the crew's film. How bright it is by the angle from the Sun,
  and in what blue, is measured on the black sky of 5935 and 5936. How fast it goes once the Sun
  has left the picture is measured on 5872, 5873 and 5955. Beam, iris and the two coloured spots
  stand where these pictures have them. In Eagle's shade there is none, as in 5862, 5900 and 5902.
  `film.js`
- Shade is black. On twelve photographs we measured how the light falls off inside a shadow. After
  25 pixels nothing is left of it, and only a seam along the lit ground is grey. What the ground
  gives back is in `regolith.js` and `lander-lower.js`, what strays in the lens in `film.js`.
- Nothing may change when a window of `field.js` follows the visitor. How much of it counts at a
  place hangs on how far that is from the eye. Whoever draws something on the ground asks
  `windows()` from there and needs the uniform `eye`.
- How light becomes a picture is measured as well. `film.js` has the curve of the crew's film,
  `e = E^1.2; code = 63.5 + 175.5 e / (1 + e)`, and shows green as `((code - 66) / 172)^0.72`.
  `key` sets how light a picture comes out. The exposure follows the brightness of the view over a
  range of 4.6 times, which is more than the ground changes between down-Sun and up-Sun. Beyond
  that it follows half as far.
- How bright soil is comes from eight photographs. `SOIL` in `regolith.js` says how much light it
  gives back: a tenth, seen straight on with the Sun behind you.
- Textures are painted in code, on a canvas or in an array, and stay small. A
  brand, a face or a text that nobody can read has no place on them.

## The sky of today

The mission clock can be turned to this very minute. The place then has its own days and
nights, about two weeks each.

- Calculated: for every second from the landing until the year 2100 the Sun and the Earth
  stand within a twentieth of a degree of a full calculation, and the Earth shows the side
  that it shows then. The stars and five planets stand where they are.
  `tests/moon-today.test.js` holds the true values.
- The Sun rises and sets behind the measured skyline (`SKYLINE` in `frame.js`). In the west a
  ridge stands two degrees high, so the Sun is gone four hours before an almanac would say
  so. Over a level horizon our times are right to two or three minutes.
- One step after this very minute the clock shows the next sunset or sunrise, eight hours of
  it in about a minute (`twilight()` in `hours.js`). Shade rises out of the craters and up
  the legs of Eagle, and the light of the Earth comes in while the Sun goes.
- At night the Earth is the lamp. A full Earth gives about 13 lux, as much as 58 full Moons
  give us ([NASA, 1968](https://ntrs.nasa.gov/api/citations/19680001705/downloads/19680001705.pdf)),
  and a ten-thousandth of sunlight. Its light is about a fifth more blue than sunlight
  ([Thejll and others, 2014](https://arxiv.org/abs/1401.1994)).
- Chosen: how bright that looks. Eyes get used to little light. So under a full Earth the
  picture is made with three tenths of the strength of sunlight, and under a smaller one with
  less. Then it is held back until it looks like a night.
- After sunset the outer corona of the Sun stands over the horizon as a cone of light. In
  January 1968 [Surveyor 7](https://pubs.usgs.gov/publication/70227018) photographed it, and
  also the ground by the light of the Earth. The shape of the cone is simplified.
- When the Earth covers the Sun, the ground gets only the light that the Earth's air bends
  round its edge. No two eclipses are alike in that, so its colour and strength are a guess.
- Not calculated: the clouds on the Earth are painted, and no hilltop is lit before the Sun
  has come up at Eagle.

## Budgets

| | low | medium | high |
| --- | --- | --- | --- |
| Draw calls, everything | 60 | 150 | 250 |
| Triangles, everything | 250,000 | 1,000,000 | 2,500,000 |
| Lander | 40,000 | 120,000 | 250,000 |
| Any other part | 3,000 | 10,000 | 30,000 |
| Time to build one part | 60 ms | 60 ms | 60 ms |

The museum's first view loads none of this. `tests/moon-loading.test.js` checks it.
