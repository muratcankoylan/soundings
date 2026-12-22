# Tranquility Base

The museum has five rooms about a place nobody could visit. This is the place.
The large print of AS11-40-5903 in Shadow opens. A visitor who walks up to it
steps out where the photographer stood, on the Moon, on 21 July 1969.

It is not a sixth room. It is the ground that every photograph, tape and dial in
the other rooms came from.

## What a visitor does there

1. Walks. One sixth of the weight, all of the mass. Prints stay.
2. Looks. One Sun, half a degree wide. The Earth, where it stood. No stars.
3. Listens. No sound outside, breath and radio inside.
4. Finds where a photograph was taken, lines it up, and hears that minute.
5. Types a word. All 1,361 photographs weigh it, and those that were taken here
   answer from the places where their cameras stood.
6. Takes pictures of their own, with the crosses of the plate.
7. Moves the clock. The Sun rises, shadows shorten, the crew's prints appear.
8. Leaps, kicks dust, throws stones, and shakes a seismometer that draws it.
9. Talks with the companion at home, 1.3 seconds away in each direction.
10. Comes home through the same frame, leaves grey prints on the floor, and sees
    their own walk as a television picture of 1969.

## Honesty

These rules come before looks.

| Rule | Why |
| --- | --- |
| No figure of a crew member, ever. People are in the photographs, in the voices and in their prints | Nobody is recognised by looks here, and nobody is invented |
| Every object has a source in its file, and says what is measured, what is estimated and what is free | A visitor may ask |
| Where a place or a shape is unknown it is left out, or the label says *reconstructed* | The Moon is real, our copy is not |
| Sounds that no recorder caught are quiet and labelled | There was no microphone outside |
| What throws no shadow was put there by the museum: the frame, the pins, the photographs in the air, the chart paper | One look tells what is a copy of the Moon and what is a sign |
| The voices are the archive's own tapes, at their own second, with NASA's printed words and the number of the page. Between them it is silent | Seventy of the walk's 151 minutes are kept. The rest is not filled in |
| Nothing flashes more than three times a second. Reduced motion takes the hop, the roll and the turning away | The same as in the museum |
| No haze, no blue shade, no stars | There was none to see |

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
| `ground.js` | The relief. `height(x,z)` for everybody | no |
| `tiles.js` | Two tiles of soil | no |
| `make.js`, `worker.js` | The sums that take a second | no |
| `ephemeris.js`, `earth.js`, `sky.js` | Where the Sun and the Earth stood, and their look | sky |
| `sun.js` | Soft shadows of what stands and what moves | yes |
| `regolith.js`, `field.js` | The ground as drawn, put together afresh round the visitor | yes |
| `stones.js`, `rocks.js` | Loose stones, their places and their looks | rocks |
| `prints.js` | Every boot that has stood here | yes |
| `tracks.js` | The crew's prints, in the order in which they were made | no |
| `matter.js`, `foil.js` | The one material that all objects use, and what the lander is wrapped in | yes |
| `film.js` | From light to a picture on slide film | yes |
| `suit.js`, `hands.js`, `gait.js` | The visitor's body, gloves and camera, and how they move | not `gait.js` |
| `lander.js`, `lander-lower.js`, `lander-upper.js` | Eagle, as it stood | yes |
| `flag.js`, `television.js`, `solarwind.js`, `seismometer.js`, `reflector.js`, `tools.js` | What the crew set up, and what they put down | yes |
| `dust.js`, `throw.js` | Dust in flight, and a stone in the hand | yes |
| `drum.js` | Chart paper that draws what the seismometer feels of the visitor | yes |
| `shapes.js` | Tools for making things out of code | no |
| `solid.js` | Where boots cannot go | no |
| `parts.js` | The list of what stands here | no |
| `world.js` | All of it together | yes |
| `poses.js`, `views.js` | Where photographs were taken, and the photographs at those places | views |
| `seek.js` | A typed word and the photographs that answer it | not `answers()` |
| `magazine.js` | The visitor's own camera and its twelve pictures | yes |
| `voices.js`, `radio.js` | What the tapes hold of the moonwalk, second by second, and when it is heard | no |
| `sound.js` | Breath, boots and radio inside the helmet | yes |
| `hours.js`, `checklist.js`, `labels.js`, `words.js`, `scenes.js` | Hours worth seeing, the list on the cuff, names of things, words on the screen, and what a key does | `labels`, `words`, `scenes` |
| `gate.js`, `pane.js` | The photograph as a door: the sums and the picture | pane |
| `carpet.js`, `broadcast.js` | What comes home: grey prints, and the walk as television | yes |
| `index.js` | Joins all of it to the museum | yes |

These files outside the folder belong to it:

| File | Does |
| --- | --- |
| `walk/outside.js` | Waits in the museum. Loads the Moon when a visitor comes near the photograph. Keeps the trail of prints between visits and turns it into a link |
| `walk/reel.js` | Plays a stretch of cuts from the archive without a gap, on the tape's own samples |
| `walk/develop.js` | The museum's picture: rooms are drawn in the light they really have and developed once, together with the Moon in the open door |
| `walk/lines-outside.js`, `walk/guide-outside.js` | What the companion says by radio, and the delay |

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
| `stones.within(x,z,reach,least)`, `stones.gone` | Loose stones, and the ids of those that were picked up |
| `regolith` | The ground as drawn, with `moonSoil` for anything that has to match it |
| `parts` | The parts that already stand, by name |
| `film.uniforms` | `exposure`, `crosses`, `veil`, `fade`, `fadeTo`, `tint` |
| `part(name)` | Another part, or null |
| `issue(text)` | Report a fault. Never throw in `update` |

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

One picture is drawn for both worlds. In the film target alpha 0 is the sky, a
negative alpha leaves that much of the screen underneath, and anything below .5
is not seen by the light meter.

`?moon=low`, `medium` or `high` in the address sets the quality by hand.
`#walk=` and a trail of prints in the address shows somebody else's walk.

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
- Textures are painted in code, on a canvas or in an array, and stay small. A
  brand, a face or a text that nobody can read has no place on them.

## Budgets

| | low | medium | high |
| --- | --- | --- | --- |
| Draw calls, everything | 60 | 150 | 250 |
| Triangles, everything | 250,000 | 1,000,000 | 2,500,000 |
| Lander | 40,000 | 120,000 | 250,000 |
| Any other part | 3,000 | 10,000 | 30,000 |
| Time to build one part | 60 ms | 60 ms | 60 ms |

The museum's first view loads none of this. `tests/moon-loading.test.js` checks it.

## Changed while the parts were being built (22 December)

- `film.js`: the film curve is now the measured one: `e = E^1.2; code = 63.5 + 175.5 e / (1 + e)`, and the displayed green is `((code − 66) / 172)^0.72`. `key`, not `auto`, sets the exposure. It follows the brightness of the ground between down-Sun and up-Sun (2.5 times) and half as far beyond that.
- `regolith.js`: the brightness of soil is the curve measured on eight photographs. `SOIL` is (.0823, .0780, .0722): seen straight on with the Sun behind you the ground gives back a tenth of the light. It was twice as bright before, so foil, cloth and rock now stand out more against the ground, as in the photographs. `soilCode` still has `moonSoil(toSun, toEye, g)`.
- `stones.js`: fewer stones above six centimetres; smaller ones are part of the soil.
