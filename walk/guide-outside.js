// The companion stays at home while the visitor stands on the Moon. What the two
// of them can talk about by radio is written here once, for the page, the voice
// service and the tests. Every list is closed: an id that is not here is never
// passed on. The Moon is not loaded with the museum, so its ids are repeated
// here, and tests/guide-outside.test.js compares them with walk/moon. Only the
// places of the cameras come from there. It is a small list that still grows.
import {outside,clean,isSearch} from './guide-intent.js'
import {portrait,poses} from './moon/poses.js'
export {outside}

// Mission time in seconds. It began when the rocket left Florida.
const at=(h,m,s=0)=>h*3600+m*60+s,two=n=>String(n).padStart(2,'0')
export const LANDING=at(102,45,40),LIFTOFF=at(124,22,1),LIGHT=299792.458
export const print=t=>Math.floor(t/3600)+':'+two(Math.floor(t/60)%60)+':'+two(Math.floor(t)%60)

// The hours that the clock can be turned to: see walk/moon/hours.js. 'say' goes
// with the turn of the clock and 'when' answers the question for the time.
const hour=(t,name,words,say,when,source)=>({t,name,words,say,when,source})
export const hours=Object.freeze({
  coming:hour(at(102,42,56),'the last minutes of the landing',/\b(last (?:few )?minutes|(?:land|fly|pilot|steer)(?:ing)?(?: down)? (?:eagle|it|her|the (?:lander|eagle|ship|(?:lunar )?module|spacecraft|landing))(?: (?:myself|by myself|alone|down))*|(?:land|fly) (?:myself|it myself|down|on the moon)|^land$|com(?:e|es|ing) down(?! the ladder)|(?<!after (?:the |their |its |eagles )?)landing(?! (?:site|pads?|gear|legs?|probe|feet))|final approach|(?:the )?way down|cockpit|(?:take|have|hold) the (?:stick|controls)|steer\w*|autopilot|1202)\b/,
    'You’ll stand at Eagle’s left window on the way down. The voices are the tape, and you may take the stick.',
    'From 102:42 on. There was an alarm, Neil Armstrong took the stick and flew on over a crater, and at 102:45:40 Eagle stood.',
    'walk/moon/ride.js, NOTES. walk/moon/landing.js. walk/moon/frame.js, LANDING'),
  landed:hour(at(102,50),'the quiet after the landing',/\b(land(?:ing(?! (?:site|pads?|gear|legs?|probe|feet))|ed|s)?|touch(?:es|ed)? ?down|arriv(?:al|ed?)|the (?:very )?(?:beginning|start)|first hour)\b/,
    'Long shadows, and nobody has opened the hatch yet. You have it all to yourself.',
    'Eagle landed at 102:45:40. That is the mission clock, which started when the rocket left Florida.',
    'walk/moon/frame.js, LANDING. Sun 10.7 degrees high: walk/moon/ephemeris.js'),
  step:hour(at(109,23,31),'the first step',/\b(first (?:foot)?steps?|(?:first|one) small step|giant leap|step(?:s|ped)? (?:off|onto|on the moon)|(?:com(?:es?|ing)|came|go(?:es|ing)?|went|climb(?:s|ed|ing)?) down the ladder|small step|first words|sets? foot|stepped)\b/,
    'Find the ladder, and listen.',
    'At about 109:24, six hours and 39 minutes after the landing. The tape and the transcript don’t agree on the second.',
    'Tape HR1.19 at 109:24:24.6 ±2.5 s, transcript page 377 at 109:24:48'),
  camera:hour(at(109,57,24),'the television camera',/\b((?:(?:tv|television|video)(?: camera)?|camera) (?:(?:is|was|being) )*(?:carried|set up|moved|placed|panorama)|(?:carry|carried|carrying|set up|setting up|placing|moving|moved|placed) (?:out )?(?:the )?(?:tv|television|video)(?: camera)?|panorama)\b/,
    'Listen to them looking for a place for the television camera. It ends up in the north-west.',
    'It was carried out at about 109:57, half an hour after the first step.',
    'Transcript 109:57:29 to 109:59:04, page 387. Its place: walk/moon/television.js'),
  flag:hour(at(110,10,1),'the flag',/\b(flag (?:is |was |being |goes |going |went |go |gets |got )*(?:up|raised|raising|planted|put up|set up)|(?:rais|plant|putt|put|sett|set)(?:e|ed|ing)?(?: up)? (?:of )?(?:the )?(?:american )?flag(?: up)?|flag (?:raising|ceremony|planting))\b/,
    'It’s up, a short walk from the ladder.',
    'It was up by 110:09:43. In that second Houston told Columbia so.',
    'Transcript 110:09:43. Its place: walk/moon/flag.js'),
  ways:hour(at(110,13,11),'the ways to walk',/\b(ways? (?:to|of) walk(?:ing)?|kangaroo(?: hops?)?|(?:try|trie[sd]|trying)(?: out)? (?:the |his |different )?(?:paces?|walking|ways|to walk)|(?:different )?paces|(?:the|their|them|him) (?:jumping|hopping)|how (?:did )?they (?:walk|move)(?:ed|d)?)\b/,
    'Buzz Aldrin tries one pace after another. Do it with him, if you like.',
    'At 110:13, in front of the television camera.',
    'Transcript 110:13:15 to 110:14:41, page 390'),
  washington:hour(at(110,16,6),'the call from Washington',/\b((?:phone |telephone )?calls?(?: \w+)? (?:from|with|by) (?:washington|the (?:white house|president)|nixon)|president(?:s|ial)?(?: call| nixon| phone call| telephone call)?|nixon|washington|white house|(?:phone|telephone) call)\b/,
    'The President calls from the White House. It takes almost two minutes.',
    'At about 110:16. It lasted almost two minutes, and both of them stood in front of the camera for it.',
    'Transcript 110:16:30, page 391. Tape 110:16:28 to 110:18:21'),
  door:hour(at(110,43),'the big photograph in Shadow',/\b((?:photo(?:graph)?|picture|portrait|image)(?: that| which)? (?:i|(?:did|have) i) (?:came?|come|walk(?:ed)?|step(?:ped)?) (?:through|in|out of)|frame 5903|5903|(?:the )?(?:visor|famous) (?:photo(?:graph)?|picture|portrait|image|shot))\b/,
    'Frame 5903 was taken in this minute. It’s quiet, because no tape of it was kept.',
    'Frame 5903 was taken at about 110:43. Whoever took it is in it too, very small, in the gold visor.',
    'AS11-40-5903, “the photographer reflected in his visor”. walk/moon/hours.js, door and kept'),
  instruments:hour(at(110,55,38),'the instruments',/\b((?:the )?(?:instruments|experiments|science)(?: (?:come|came|are|were|being) (?:carried |taken |set )?(?:out|up|down))?|(?:unpack|set)(?:s|ing|ting)?(?: up)? the (?:instruments|experiments))\b/,
    'The instruments are coming out of Eagle. In a few minutes they’ll stand in the south.',
    'They came out at about 110:55. By 111:01 a seismometer and a mirror stood in the south.',
    'Transcript 110:52:53, page 399. walk/moon/seismometer.js and reflector.js, TIMES'),
  wish:hour(at(111,24,32),'the wish for one jump',/\b(one jump(?: please)?|(?:the|houstons|their) wish|houston (?:asked|asks|wanted|wants) (?:for )?(?:one |a |them to |him to )?jump|jump (?:that )?houston (?:asked for|wanted)|end of the (?:moon ?)?walk)\b/,
    'Listen to the control room. Then jump, if you like.',
    'At 111:24. Somebody said it in the control room, and nobody passed it on.',
    'Tape 111:24:38. walk/moon/voices.js, One jump, please'),
  inside:hour(at(111,37,28),'the closing hatch',/\b((?:go(?:es|ing)?|went|are|were|climb(?:s|ed|ing)?|get(?:ting)?|got|come|came) back (?:in(?:side)?|into)(?! time)|back (?:inside|in the lander|into eagle)|(?:the )?hatch (?:is |was |being )?(?:clos(?:e|es|ed|ing)|shut)|clos(?:e|es|ed|ing) (?:of )?the hatch|closing hatch)\b/,
    'The boxes are going up. In less than two minutes you’ll hear the hatch close.',
    'The hatch was closed at 111:39:13, after two and a half hours outside.',
    'Transcript 111:39:13, page 409. walk/moon/frame.js, HATCH and INSIDE'),
  before:hour(at(124,20),'liftoff',/\b(lift(?:s|ed|ing)? ?off|take(?:s|n)? ?off(?! (?:my|the|your|this))|took off|blast(?:s|ed)? ?off|launch(?:es|ed)?|depart(?:s|ed|ure)?|(?:they|them|eagle|crew) (?:leave|leaves|left)|left the moon|leav(?:e|es|ing) (?:the moon|again)|(?:fl(?:y|ew|ies) (?:away|home|off))|the (?:very )?(?:end|last hour))\b/,
    'Two minutes until Eagle leaves. No tape of that was kept here.',
    'Eagle left at 124:22:01. It had stood there for 21 hours and 36 minutes.',
    'walk/moon/frame.js, LANDING and LIFTOFF. walk/moon/hours.js, kept')
})

// Everything outside that a visitor can rest their eyes on, by the id that the
// parts in walk/moon give it: what it belongs to, what it is, and from when
// until when it is there. Whatever is not in this table stays unnamed.
export const spots=Object.freeze({
  'flag':['flag','the flag',at(110,9,43),LIFTOFF],
  'flag-light':['flag','the flag, with the Sun behind it',at(110,9,43),LIFTOFF],
  'flag-pole':['flag','the pole of the flag',at(110,9,43),LIFTOFF],
  'flag-fallen':['flag','the place where the flag stood',LIFTOFF],
  'ladder':['ladder','the ladder'],
  'plaque':['plaque','the plaque',at(109,52,19)],
  'pad':['pad','a foot pad'],
  'bare-leg':['pad','the leg under the ladder, the one without a probe'],
  'probe':['probe','a broken probe'],
  'table':['table','the equipment table',at(109,21,18)],
  'bell':['engine','the ground under the engine'],
  'united-states':['lettering','the name on the side'],
  'flag-plate':['painted','the painted flag'],
  'flag-case':['case','the case of the flag',0,at(110,6)],
  'window':['window','a window',0,LIFTOFF],
  'hatch':['hatch','the hatch',0,LIFTOFF],
  'tracking-light':['light','the tracking light',0,LIFTOFF],
  'thrusters':['thrusters','the thrusters',0,LIFTOFF],
  'steerable-dish':['dish','the steerable antenna',0,LIFTOFF],
  'rendezvous-radar':['radar','the rendezvous radar',0,LIFTOFF],
  'eva-antenna':['antenna','the antenna for the walk',0,LIFTOFF],
  'docking-target':['target','the docking target',0,LIFTOFF],
  'plume-deflector':['thrusters','the shield under the thrusters'],
  'reflector':['mirror','the mirror for lasers',at(111,0,30)],
  'reflector-cubes':['mirror','one of the glass corners of the mirror',at(111,0,30)],
  'reflector-tilt':['mirror','the mirror, tilted toward home',at(111,0,30)],
  'reflector-pin':['mirror','the pin that shows how the mirror stands',at(111,0,30)],
  'seismometer':['seismometer','the seismometer',at(111,0)],
  'seismometer-level':['seismometer','the level on the seismometer',at(111,0)],
  'seismometer-wings':['seismometer','the eastern wing of the seismometer',at(111,6,20)],
  'seismometer-aerial':['seismometer','the aerial of the seismometer',at(111,0)],
  'seismometer-heaters':['seismometer','the heaters of the seismometer',at(111,0)],
  'seismometer-needle':['seismometer','the trace of your own footsteps',at(111,0)],
  'solar-wind':['sheet','the solar wind sheet',at(110,3,20),at(111,20,25)],
  'solar-wind-shade':['sheet','the word on the solar wind sheet',at(110,3,20),at(111,20,25)],
  'solar-wind-staff':['sheet','the bare staff of the solar wind sheet',at(111,21,20),LIFTOFF],
  'television-table':['television','the television camera on its table',at(109,21,18),at(109,53,38)],
  'television':['television','the television camera',at(109,58,2)],
  'television-cable':['cable','the cable of the television camera',at(109,58,2)],
  'jettison-bag':['bag','a bag of rubbish',at(109,31)],
  'sampler-ring':['ring','a little ring',at(109,36,8)],
  'boom':['mirror','a part of the mirror’s handle',at(111,4,30)],
  'strip':['strip','a red and white strip',at(111,2)],
  'core-tube':['core','a core tube',at(111,14,50),at(111,15,45)],
  'stereo-camera-1':['stick','the walking-stick camera',at(110,55,34),at(110,57,40)],
  'stereo-camera-2':['stick','the walking-stick camera',at(111,0),at(111,10,50)],
  'stereo-camera-3':['stick','the walking-stick camera',at(111,11,55),at(111,13,12)],
  'stereo-camera-4':['stick','the walking-stick camera',at(111,14,58),at(111,23,28)],
  // Nobody draws the two of them. These places move with the clock, to where each
  // of them was at that second: walk/moon/company.js.
  'armstrong':['neil','the place where Neil Armstrong was at this second',at(109,19,18),at(111,38,39)],
  'aldrin':['buzz','the place where Buzz Aldrin was at this second',at(109,40,24),at(111,27,31)],
  // Asked for, and not in walk/moon yet. Until they are, nobody hears a distance.
  'crater':['crater','the crater in the east'],
  'way-back':['way','the photograph that leads home']
})

// The same things as a visitor names them. 'of' lists the spots in the order in
// which they are looked for. 'lies' tells where, for an hour that is not now.
const thing=(name,words,of,about,source,lies='',own={})=>({name,words,of,about,source,lies,...own})
export const things=Object.freeze({
  foil:thing('the gold foil',/\b(?:gold\w*(?! visor)|amber|(?:shiny|crumpled) (?:stuff|skin|paper|wrapping)|wrapp(?:ed|ing)|foil (?:on|around) (?:the )?(?:eagle|lander|legs?|module))\b/,['bell'],
    'It isn’t gold. It’s thin amber film, and it shines because it mirrors the Sun.','walk/moon/foil.js. AS11-40-5872, 5900 and 5915','around the lower half of Eagle'),
  way:thing('the photograph that leads home',/\b(?:way (?:back|home|out|in)|exit|portal|gate|(?:photo(?:graph)?|picture|frame) (?:that leads home|(?:beside|next to|near) eagle)|(?:photo(?:graph)?|picture|frame|door|place)(?: (?:that |which |where )?i (?:came|walked|stepped) (?:through|in|out)| home| back)|back to the (?:photo(?:graph)?|picture|frame|door))\b/,['way-back'],
    'Walk into it and you’re back in Shadow. Or say “bring me home”.','walk/moon/index.js, comeIn','beside Eagle'),
  painted:thing('the painted flag',/\b(?:painted flag|flag (?:on|painted on) (?:the )?(?:side|lander|eagle))\b/,['flag-plate'],
    'It’s painted on the half of Eagle that stayed behind.','AS11-40-5872'),
  case:thing('the case of the flag',/\b(?:(?:long |flag )case|case (?:of|for) the flag)\b/,['flag-case'],
    'The flag travelled in it, rolled up, beside the ladder.','NASA CR-188251. AS11-40-5866'),
  cable:thing('the television cable',/\b(?:(?:tv |television |camera )?(?:cable|wire|cord))\b/,['television-cable'],
    'It kept the curl of its reel. At 110:21 Neil Armstrong was told that he stood on it.','Transcript 110:21:24, page 395'),
  stick:thing('the walking-stick camera',/\b(?:walking ?stick(?: camera)?|stereo(?:scopic)? camera|close ?up camera|(?:camera|thing|box) on (?:the|a|that|this) stick)\b|^(?:the |a |this |that )?stick$/,['stereo-camera-1','stereo-camera-2','stereo-camera-3','stereo-camera-4'],
    'Pressed on the soil, it took pairs of pictures of a patch no wider than a hand.','Apollo 11 close-up stereo camera, 72 by 83 mm. AS11-40-5931','',
    {when:'It stood there from 110:55 to 111:23, in four places.'}),
  flag:thing('the flag',/\b(?:flags?|flagpole|stars and stripes)\b/,['flag','flag-fallen'],
    'The rod along the top would not pull out all the way, so the cloth kept its folds. It looks like wind, and there is none.','Transcript 110:10:16, page 392. AS11-40-5905','ten metres north-west of Eagle'),
  sheet:thing('the solar wind sheet',/\b(?:solar ?wind(?: \w+)?|foil|sheet|swiss (?:experiment|flag))\b/,['solar-wind','solar-wind-staff'],
    'For 77 minutes its foil caught atoms that the Sun blows out. Then it was rolled up and taken home.','Geiss and others, Space Science Reviews 110, 2004. AS11-40-5873','nine metres north-west of Eagle'),
  seismometer:thing('the seismometer',/\b(?:seism\w*|sesm\w*|siesm\w*|(?:moon|earth) ?quakes?(?: \w+)?|instruments?|experiments?)\b/,['seismometer'],
    'It could feel a footstep. It listened to the Moon for three weeks.','AS11-40-5946 to 5953. Geoscience Australia, seismic recording of the first Moon walk','28 metres south of Eagle'),
  mirror:thing('the mirror for lasers',/\b(?:(?:laser )?(?:mirrors?|reflectors?|retro ?reflectors?)(?: for (?:the )?lasers?)?|lasers?(?: ranging)?)\b/,['reflector'],
    'A hundred corners of glass. A laser beam from the Earth comes back exactly the way it came, and it’s still used.','AS11-40-5952. International Laser Ranging Service','21 metres south of Eagle'),
  television:thing('the television camera',/\b(?:(?:tv|television|video|t v) ?(?:cam(?:era)?)?|telly|(?<!my |stereo |up )cameras?)\b/,['television','television-table'],
    'Most of what people saw at home came through this camera.','Transcript 109:58:02 to 110:02:53, pages 388 to 390. AS11-40-5907','25 metres north-west of Eagle'),
  plaque:thing('the plaque',/\b(?:plaques?|inscription|metal (?:plate|sign)|sign on the ladder)\b/,['plaque'],
    'Here men from the planet Earth first set foot upon the Moon, it says. It was read aloud, but not on a tape that we have.','AS11-40-5899. Read at 109:52:40, between two tapes. Its cover: walk/moon/lander-lower.js','on the leg with the ladder',
    {when:'The cover came off at 109:52.',gone:'is still under its cover at this hour'}),
  ladder:thing('the ladder',/\b(?:ladder|rungs?|stairs|steps of the ladder)\b/,['ladder'],
    'Nine rungs, and the lowest hangs about a metre above the ground. The way back up takes a jump.','Measured on AS11-40-5862 and 5899. Transcript 109:23:10, page 377'),
  table:thing('the equipment table',/\b(?:(?:equipment |tool |work ?)(?:table|shelf|bench)|mesa|shelf)\b/,['table'],
    'It folded down from the side. Tools, sample boxes and the television camera travelled on it.','Transcript 109:21:18. AS11-40-5872','on the side of Eagle'),
  ring:thing('the little ring',/\b(?:(?:the|a|an|this|that|his|metal|small|little|oval) ring(?! (?:round|around|of light))|hoop|sampler|(?:sample|soil) bag|(?:neil|armstrong|he) (?:threw|throws?))\b|^ring$/,['sampler-ring'],
    'It held open the bag for the first soil. Neil Armstrong threw it away, and said how far one can throw things up there.','AS11-40-5864. Transcript 109:36:08. That it is this ring: walk/moon/tools.js','near the ladder',
    {when:'It lies there from 109:36 on.'}),
  bag:thing('the bag of rubbish',/\b(?:rubbish|trash|garbage|waste|bag)\b/,['jettison-bag'],
    'Empty food packets and other waste. Even here somebody had to take it out.','Place measured on AS11-40-5872 and 5927','under Eagle'),
  core:thing('the core tube',/\b(?:core (?:tube|sample)s?|drill)\b/,['core-tube'],
    'It was driven fifteen to twenty centimetres into the ground. The blows left dents in its handle.','NASA SP-214. AS11-40-5963','near the solar wind sheet'),
  strip:thing('the red and white strip',/\b(?:red (?:and|or) white (?:strip|thing|tape)|strip)\b/,['strip'],
    'It lies there in several photographs. I’ve found no word about what it was.','AS11-40-5948 to 5953','near the instruments',
    {when:'It lies there from 111:02 on.'}),
  probe:thing('the broken probe',/\b(?:probe|(?:broken |bent )rod)\b/,['probe'],
    'This rod touched the Moon first. Then it broke off and was bent back up.','Transcript 109:46:30. AS11-40-5865'),
  engine:thing('the engine',/\b(?:engine|nozzle|bell|blast crater|exhaust|(?:under|below|beneath|underneath) (?:the )?(?:eagle|lander|(?:lunar )?module|lm|lem|space ?(?:ship|craft)))\b/,['bell'],
    'It left no crater, only ground swept clean by its exhaust.','Transcript 109:25:45. AS11-40-5921'),
  thrusters:thing('the thrusters',/\b(?:thrusters?|small rockets)\b/,['thrusters'],
    'Sixteen small rockets turned Eagle and held it level.','Apollo News Reference, Lunar Module, Grumman 1969'),
  dish:thing('the steerable antenna',/\b(?:dish|antennas?|aerials?)\b/,['steerable-dish','eva-antenna'],
    'It turned to the Earth and followed it by itself.','NASA NTRS 19720023255'),
  antenna:thing('the antenna for the walk',/\bantenna for the walk\b/,['eva-antenna'],
    'It caught the small radios in the suits, and Eagle passed them on to the Earth.','Apollo News Reference, Lunar Module, Grumman 1969'),
  radar:thing('the rendezvous radar',/\bradar\b/,['rendezvous-radar'],
    'It would find Columbia again on the way home.','NASA TN D-6849'),
  light:thing('the tracking light',/\b(?:tracking light|(?:the )?lamp on (?:top|eagle)|beacon)\b/,['tracking-light'],
    'A lamp that flashed in the dark, so that Columbia could find Eagle from far away.','Apollo News Reference, Lunar Module, Grumman 1969'),
  target:thing('the docking target',/\bdocking (?:target|cross)\b/,['docking-target'],
    'Seen from Columbia it showed whether the two ships stood in line.','Apollo News Reference, Lunar Module, Grumman 1969'),
  hatch:thing('the hatch',/\b(?:hatch|door|entrance)\b/,['hatch'],
    'A door about 80 centimetres square. It opened at 109:07:33.','AS11-40-5862. Transcript 109:07:33'),
  window:thing('a window',/\bwindows?\b/,['window'],
    'Eagle has two of these triangles, for two people who looked for a place to land.','Apollo News Reference, Lunar Module, Grumman 1969'),
  lettering:thing('the name on the side',/\b(?:united states|(?:name|letters|writing|words?) on (?:the )?(?:side|lander|eagle))\b/,['united-states'],
    'The name of the country, in black letters on white, beside the ladder.','AS11-40-5863 and 5894'),
  pad:thing('a foot pad',/\b(?:(?:foot|landing) ?pads?|pads?|(?:landing )?(?:legs?|gear))\b/,['pad'],
    'The pads sank only a few centimetres into the soil.','Apollo 11 Mission Report, section 11. AS11-40-5920'),
  eagle:thing('Eagle',/\b(?:eagle|lander|(?<!command )module|lm|lem|space ?(?:ship|craft))\b/,['bell'],
    'The upper half flew away at 124:22. The lower half is still there.','walk/moon/frame.js, LIFTOFF. AS11-40-5872'),
  crater:thing('the crater in the east',/\b(?:craters?|little west)\b/,['crater'],
    'It’s thirty metres wide. One of them ran over to it near the end of the walk.','walk/moon/ground.js, Little West. AS11-40-5954','sixty metres east of Eagle, toward the Sun'),
  neil:thing('Neil Armstrong',/\b(?:neil(?: armstrong)?|armstrong)\b/,['armstrong'],
    'Nobody draws him here. His prints come at the second in which he made them.','docs/tranquility.md, The crew. walk/moon/crew.js and company.js'),
  buzz:thing('Buzz Aldrin',/\b(?:buzz(?: aldrin)?|aldrin)\b/,['aldrin'],
    'Nobody draws him here. His prints come at the second in which he made them.','docs/tranquility.md, The crew. walk/moon/crew.js and company.js')
})
// They are asked for like things, but nobody stands there.
export const people=['neil','buzz']

// Questions that belong to the place and not to one thing. A text may need the
// clock, the distance, or whether there are keys.
const thousands=n=>String(Math.round(n/1000)*1000).replace(/\B(?=(\d{3})+$)/g,',')
// Degrees above the horizon. It climbs steadily over the whole stay.
export const sunHeight=t=>10.7+(t-LANDING)/(LIFTOFF-LANDING)*11
// The rocket left at 13:32 in Greenwich on 16 July. Houston was five hours behind.
export function houston(t){
  const d=new Date(Date.UTC(1969,6,16,8,32)+t*1000),h=d.getUTCHours()
  return (h%12||12)+':'+two(d.getUTCMinutes())+(h<12?' in the morning':h<18?' in the afternoon':h<21?' in the evening':' at night')+', '+d.getUTCDate()+' July 1969'
}
const topic=(words,text,source,offer)=>({words,text,source,...(offer?{offer}:{})})
export const topics=Object.freeze({
  hello:topic(/^(?:(?:hi+|hello+|hey+|hiya|good (?:morning|evening|afternoon|day)|greetings)(?: (?:there|friend|my friend|again|home|from (?:the moon|up here|out here)|earth|museum|you))*)$/,
    'Hello out there.','host'),
  bye:topic(/^(?:good ?bye|bye(?: bye)?|see you(?: \w+){0,2}|good ?night|thats (?:all|it)|talk (?:to you )?later|over and out)$/,
    'I’m here if you call again.','host'),
  fine:topic(/^(?:ok(?:ay)?|yes|yeah|yep|sure|good|great|nice|cool|fine|right|alright|all right|got it|(?:oh )?i see|i (?:understand|understood)|understood|copy that|roger(?: that)?|aha|ah|oh|ha(?:ha)+|lol|funny|not bad|perfect|(?:thats|that is|youre|you are) (?:nice|good|great|funny|cool|kind|sweet|smart))(?: (?:then|thanks|friend))*$/,
    'Good. I’m here.','host'),
  thanks:topic(/^(?:thanks?|thank you|cheers|thx|ty)(?: (?:you|so much|very much|a lot|again|friend|my friend|for (?:that|everything|your help|being there)))*$/,
    'Any time.','host'),
  there:topic(/^(?:(?:hello|hey|hi) )?(?:(?:are|r) (?:you|u) (?:still |even )?(?:there|here|listening|talking|awake|with me|on the (?:line|radio)|(?:at )?home|(?:in|at) the museum|back)|(?:can|do|did) (?:you|u) (?:still )?(?:hear|read|copy)(?: me| this| us)?(?: now)?|(?:is )?(?:anyone|anybody|someone) (?:there|home|listening)|(?:do you )?copy|come in|come back|radio check|you there|still there|(?:you can |keep )?talk(?:ing)?(?: to me)?(?: again)?|say something|where are you|is that you(?: (?:up|out|down|over)? ?there)?|(?:my )?(?:friend|companion|guide))$/,
    ({way})=>'I’m here, by the photograph. You asked '+(2*way).toFixed(1)+' seconds ago.','host, and the light time of this hour'),
  who:topic(/^(?:(?:have|were) you (?:ever )?(?:been )?(?:here|there|(?:on|to) the moon|out here)(?: before| yourself)?|who (?:are you|is this|is that|am i (?:talking|speaking) (?:to|with))|whos (?:this|there|that)|what are you|(?:what is|whats) your name|(?:tell me |something |more )*about (?:you|yourself)|introduce yourself|are you (?:(?:a|an|really|the) )*(?:real|human|person|people|ai|bot|robot|machine|program|computer|alive|someone|recording|astronaut))$/,
    'I’m a program, not a person. I’m at home in the museum, and only my words reach you.','host, and the pause page'),
  with:topic(/^(?:(?:i|do you) miss (?:you|me)|i wish you were (?:here|with me)|stay (?:with me|on the line)|(?:please )?(?:dont|do not) (?:leave|go)(?: me)?(?: alone)?|(?:are you|you) (?:alone|lonely|ok|okay|sad|bored|fine|alright|all right)|how are you(?: doing)?|how (?:is|are) (?:every(?:one|body|thing)|things|it)(?: going)?(?: (?:(?:at|back) home|(?:down |over )?there|on earth))?|what are you doing(?: now)?|wait for me|(?:ill|i will) be (?:right )?back|(?:hold on|one moment|wait a (?:moment|minute)|just a (?:moment|minute)))$/,
    'I’m on the line, and I’m not going anywhere.','host'),
  see:topic(/^(?:what (?:do|can) you see\b.*|(?:look at|watch|see) (?:me|this|what i(?:m| am)? do(?:ing)?)|(?:can|do|could|did) you (?:see|watch)(?: (?:me|this|that|it|us|what i see|where i am|my (?:view|screen)|the (?:moon|flag|earth)))?(?: (?:now|from there|too|as well))?|are you (?:watching|looking)(?: at)?(?: me| this)?)$/,
    'No. I only know where you stand, what you look at and what the clock says.','walk/moon/scenes.js, look()'),
  more:topic(/^(?:(?:tell me|say|(?:is there|do you have|have you got)(?: any)?) )?(?:some ?)?(?:more|anything (?:more|else)|something else|the rest)(?: about (?:it|that|this))?(?: please)?$|^(?:go on|continue|and then|is that (?:all|it)|thats all|you (?:have )?(?:already )?(?:said|told me) (?:that|this|it)(?: (?:already|before))?)$/,
    'That’s all I have on that. Ask me about something else you see.','host'),
  joke:topic(/\b(?:jokes?|make me laugh|(?:something|be) funny)\b/,
    ({way})=>'I have one about the delay. You’ll get it in '+way.toFixed(1)+' seconds.','host'),
  photographer:topic(/^who\b.*\b(?:took|take|taken|taking|made|shot|held|holding|had|behind)\b.*\b(?:photos?|photographs?|pictures?|cameras?|shots?)\b|\b(?:no|few|any|hardly any|not) (?:\w+ ){0,2}(?:photos?|photographs?|pictures?)\b.*\b(?:neil|armstrong|him)\b|\b(?:neil|armstrong|he)\b.*\bnot (?:in|on)\b.*\b(?:photos?|photographs?|pictures?)\b|\b(?:who|where) (?:is|was|are|were) the photographers?\b/,
    'The catalogue doesn’t say who held the camera. But look at the place where one of them was at that minute, and you can read what he did.','plates.json, the notes carry no photographer. walk/moon/company.js'),
  source:topic(/^(?:(?:are|r) (?:you|u) (?:really |quite )?(?:sure|certain)|really|prove (?:it|that)|says who|(?:can|should|do) i (?:trust|believe) (?:you|that|this|it)|trust you|i (?:dont|do not) (?:believe|trust) (?:you|that|this|it)|(?:thats|that is|youre|you are|its) (?:not (?:true|right|correct)|wrong|false|a lie)|(?:what|whats|where|wheres)(?: is| are)? (?:your|the) (?:sources?|proof|evidence)|(?:where|how) (?:did|do|can) you (?:get|know|learn|find)\b.*)$/,
    'What I say about the place was written down before, with a source for each line. The rest I don’t know.','docs/companion.md, every line has a source'),
  message:topic(/^(?:tell|ask|say (?:hello|hi|goodbye) to|give) (?:my|him|her|them|every(?:one|body)|mu?om|dad|the (?:others|kids|world))\b(?! (?:the |a )?(?:photos?|pictures?))/,
    'That’s yours to tell. I have no line to anybody else.','host'),
  close:topic(/^how (?:do|can|could) i (?:hang up|(?:end|close|quit|leave) (?:this|it|you|the (?:call|guide|panel|line|conversation))|(?:get rid of|turn off|switch off|disconnect) (?:you|this|it)|(?:turn|switch) you off)\b/,
    'Choose End in the panel. I’ll be here if you call again.','host, and walk/guide-panel.js'),
  face:topic(/^(?:is|are|was) (?:neil|armstrong|buzz|aldrin|he) (?:in|on) (?:the|this|that|these)\b|^(?:is|was) (?:that|this|it|he) (?:neil|armstrong|buzz|aldrin|him|one of them|an astronaut)\b|^(?!.*\b(?:radio|tape|line)\b)(?:who|whos|which (?:one|astronaut|of them))(?: is| was| are)?(?: (?:that|this|it|he|they|the (?:man|astronaut|person|one)))? (?:in|on) (?:the|this|that|these|your)\b|^(?:who|whos)(?: is)? (?:that|this) (?:man|person|astronaut)$/,
    'I never tell people apart by their looks. The title of a photograph says who it is, where the archive knows.','docs/tranquility.md, Honesty. walk/moon/scenes.js, the title at a pin'),
  fell:topic(/\bflag (?:still|fell|falls?|fallen|gone)\b|\b(?:happen\w* (?:to|with)|became of) the flag\b|\b(?:did|will|does) the flag (?:fall|survive|stay|get|blow)\b|\b(?:knock\w*|blow\w*|blew)\b.*\bflag\b/,
    'It fell when Eagle left. No picture shows how it lies.','Lunar Reconnaissance Orbiter Camera team, lroc.asu.edu/images/537: walk/moon/flag.js'),
  size:topic(/\bhow (?:tall|big|high|large|wide)\b.*\b(?:eagle|lander|module|lm|lem|space ?(?:ship|craft))\b|\b(?:size|height) of (?:the )?(?:eagle|lander|(?:lunar )?module|lm)\b/,
    'Almost seven metres high, and nine and a half across its legs.','Apollo News Reference, Lunar Module, Grumman 1969: 22 feet 11 inches and 31 feet'),
  cloth:topic(/^how (?:tall|big|high|large|wide|long) (?:is|was) (?:the|that|this) (?:american )?(?:flag|flagpole)\b|\bsize of the flag\b/,
    'The cloth is one and a half metres wide, and its top is a little over two metres up.','walk/moon/flag.js: 1.52 and 2.18 metres'),
  edge:topic(/\bhow far (?:can|could|may) (?:i|we) (?:go|walk|run|get)\b|\b(?:edge|end) of (?:the|this) (?:world|map|moon(?! ?walk)|ground)\b|\bwhere does (?:the (?:world|map|moon|ground)|it|this|everything) (?:end|stop)\b|\bis there an? (?:edge|end|border|wall|limit)\b|\bhorizon\b/,
    'Walk as far as you like, the ground goes on for some kilometres. The Moon is small, so its horizon is less than two and a half kilometres away.','walk/moon/ground.js, eight kilometres in steps of sixteen metres. The horizon calculated from RADIUS and EYE'),
  cabin:topic(/^(?!(?:how|when|why|who|did|where|what (?:is|was|did))\b)(?:(?:see|look|peek) inside(?: (?:it|there))?$|.*\b(?:climb|go|going|get|sit|be|come|look)\b.*\b(?:in|into|inside|up)\b.*\b(?:eagle|lander|module|lm|lem|space ?(?:ship|craft)|hatch|cabin|cockpit|ladder)\b|(?:climb|enter|open|board)\b.*\b(?:ladder|eagle|lander|module|hatch|cabin)\b)/,
    'Not from out there. But you can stand at Eagle’s window on the way down. Shall I turn the clock there?','walk/moon/ride.js','hour_coming'),
  alarm:topic(/\b(?:alarms?|1201)\b/,
    'The computer had more to do than it had time for. It started again with what mattered most, and flew on. Shall I turn the clock there?','walk/moon/ride.js, NOTES: Peter Adler on the alarms','hour_coming'),
  fuel:topic(/\b(?:fuel|propellant|gas(?:oline)?)\b/,
    'Five percent was left a minute before Eagle stood. Shall I turn the clock there?','walk/moon/ride.js, NOTES and LOW','hour_coming'),
  farthest:topic(/\bhow far\b.*\b(?:they|he|neil|buzz|armstrong|aldrin|the (?:crew|astronauts?|men))\b|\bf[au]rthest\b/,
    'The farthest was the crater in the east, sixty metres away. What they set up stood within thirty metres of Eagle.','walk/moon/ground.js, Little West. AS11-40-5954. The places of the instruments: walk/moon'),
  limit:topic(/\b(?:run(?:ning|s)? (?:out|low)|(?:air|oxygen|time|battery) (?:is |do i have |have i (?:got )?)?left|how (?:much )?(?:long(?:er)?|time)(?: more| longer)?(?: \w+){0,2} (?:i|we) (?:stay|have|got|keep|walk|be|remain|last|survive)|(?:i|we|^) ?stay (?:here |there |out here )?(?:for ?ever|longer|a while|all (?:day|night)|as long)|when (?:do|must|should|will) (?:i|we) (?:have to |need to )?(?:go|leave|come|return|be)|(?:will|am) i (?:going to )?(?:die|suffocate))\b|^how much longer$/,
    'Your air never runs out. Stay as long as you like.','host. Nothing in walk/moon counts it'),
  original:topic(/\b(?:real|original|actual|genuine|authentic) (?:voices?|sounds?|tapes?|recordings?|radio|audio)\b|\b(?:voices?|radio|tapes?|recordings?|sounds?|audio) (?:really )?(?:real|original|fake|genuine|authentic|from 1969)\b|\breally (?:what (?:they|he) said|(?:his|their|armstrongs|neils) voice)\b/,
    'The voices on the radio are the tapes of 1969. My tones, the breath and the fan were made by the museum.','docs/tranquility.md. walk/moon/voices.js and sound.js. walk/guide-line.js'),
  seen:topic(/^(?:the )?seen(?: button)?$|\bseen (?:button|key|mean|do|for)\b|^what (?:does|do|is) (?:the )?(?:key |letter |button )?p(?: (?:key|button|do|for))*$|\bwhat (?:do|does) (?:the |all |your )?(?:photos|photographs|pictures) (?:really |actually )?(?:show|cover|prove)\b|\b(?:which|what|how much|only)\b(?:(?! i | me ).)*\b(?:photographed|in (?:a|the|any) photo(?:graph)?s)\b|\bwhy (?:did|has|is|are) (?:\w+ ){1,4}(?:go|gone|went|turned?|become|became) (?:dark|black)\b|\bwhy (?:is|are) (?:the |some |part |most |half |of )*(?:ground|floor|soil|rest)\b.*\b(?:dark|black)\b|\bwhat (?:is|are) (?:the|these|those|all the) (?:thin |gr[ae]y )?lines\b|\b(?:bright|lit|dark|black) (?:parts?|areas?|patch(?:es)?|spots?)\b|\b(?:lights?|sun) (?:back )?on(?: again)?$/,
    ({touch})=>'Press '+(touch?'“Seen” beside the clock':'P')+', and only the ground that a photograph shows well stays lit. The museum worked out the rest. Press it again, and all of it comes back.','walk/moon/witness.js. walk/index.html, #seen'),
  real:topic(/\b(?:real(?:ly|istic)?|faked?|hoax|staged|kubrick|filmed|studio|made up|cgi|simulat\w*|accurate|exact|true|how do you know|who (?:built|made|created) (?:this|it|that|all (?:this|that)|the (?:moon|place|museum))|rebuilt|reconstruct\w*|vr)\b/,
    ({touch})=>'What stands there and the large craters come from photographs and measurements. Small craters and most stones are made up. What throws no shadow is the museum’s. '+(touch?'The button “Seen”':'The key P')+' shows what the photographs cover.','docs/tranquility.md, Honesty. walk/moon/ground.js and witness.js'),
  missing:topic(/\b(?:(?:magnificent )?desolation|beautiful view|(?:hear|play|listen to|recording of|tape of|sound of)\b.*\b(?:plaque|aldrin (?:on|com\w*|climb\w*|go\w*)|(?:down|on) the ladder|(?:flag (?:being )?(?:raised|raising|go\w*|planted))|core tubes?))\b/,
    'That isn’t on the tapes we have. The transcript prints those minutes, but the sound was not kept here.','walk/moon/hours.js, kept. Not kept: 109:26 to 109:55, 110:05 to 110:10 and 111:00 to 111:18'),
  second:topic(/\b(?:buzz|aldrin|second (?:man|person|astronaut|one))\b.*\b(?:follow\w*|(?:c[ao]me|coming|step\w*|climb\w*|go|goes|going|went|get|got|set|walk\w*)\b.*\b(?:out|down|off|foot|moon|ladder|surface|after|too))\b/,
    'Buzz Aldrin followed at about 109:43, nineteen minutes after Neil Armstrong. No tape of that was kept here.','Transcript 109:24:12 and 109:43:16. walk/moon/hours.js, kept'),
  crosses:topic(/(?<!docking )\bcross(?:es)?\b|\bplus signs?\b/,
    'They belong to the camera. A plate with small crosses sat in front of the crew’s film. Your own camera draws them as well.','walk/moon/film.js and magazine.js'),
  words:topic(/^(?:who|whos)(?: is| was| are)?(?: (?:that|this|it|he))? (?:talking|speaking|on the (?:radio|tape|line))\b|\bwhose voice\b|\bwhat (?:is|are|was|were) (?:he|they|the (?:man|men|voices?|crew|astronauts?))\b.*\b(?:saying|talking about)\b|\bwhat (?:did|does|do) (?:he|they) just say\b|\b(?:cant|cannot|dont|couldnt|hard to|did not|didnt) (?:understand|make out|hear|follow|catch) (?:them|him|(?:the|that) (?:radio|tape|voices?|words?|man))\b|\b(?:subtitles?|captions?|transcript)\b/,
    'While a tape plays, its words stand at the top left, under the name of whoever speaks. For the control room, switch on the captions on the pause page.','walk/moon/scenes.js, the words of a tape. walk/index.html, Show captions'),
  globe:topic(/\b(?:which|what) (?:country|countries|continents?|oceans?|side of (?:the )?earth|part of (?:the )?earth)\b|(?<!^why )\b(?:usa|america|africa|europe|asia|australia|china|india|japan|england|germany|france|brazil|my (?:house|country|city|town|street))\b/,
    ({clock})=>clock<at(103,30)?'South America faces you at this hour. It’s late in the afternoon there.':clock>=at(107,15)&&clock<at(113,15)?'Mostly the Pacific faces you at this hour.':
      clock>=at(124,0)?'The Atlantic faces you at this hour. In the west of Africa the Sun is just going down.':'I can’t tell you which side faces you at this minute.','walk/moon/ephemeris.js, longitude: 56 degrees west at the landing, 162 at 110:00, 11 at liftoff'),
  nearside:topic(/\b(?:dark|far|near|back|hidden) side\b(?! of (?:eagle|the (?:lander|module)))|\bearth\b.*\b(?:mov\w*|ris(?:e|es|ing)|sets?|setting|still|same place)\b|\bearth ?rise\b/,
    'You’re on the side that always faces the Earth. So the Earth hangs there, and neither rises nor sets.','walk/moon/ephemeris.js: it moves by less than two degrees over the whole stay'),
  shadow:topic(/\bshadows?\b|\b(?:turn|switch) (?:on|off) the (?:lights?|lamps?)\b|^(?:the )?(?:lights?|lamp)(?: (?:on|off))?$|^(?:its )?(?:too|so) dark$|\bwhere does (?:the|this|all this|all the) light come\b/,
    'There’s one lamp, the Sun, and no sky that lights the dark side. Only the bright ground shines back a little.','docs/tranquility.md, One Sun'),
  mute:topic(/\b(?:stop|turn (?:off|down)|switch off|mute|pause|silence) (?:the |this |that |all )?(?:original )?(?:tapes?|radio|sounds?|recordings?|voices?|clock|music|noises?|breathing)\b|\b(?:too|so|very) loud\b|\b(?:quieter|less noise)\b|\b(?:turn|switch|make|put) (?:it|this|that|them|(?:the |this |that |all )?(?:radio|sounds?|volume|voices?|tapes?|music|noise)) (?:off|down|up|lower|louder|softer|quieter)\b|\bvolume\b/,
    'I can’t do that from here. A turn of the clock ends a tape, and the pause page has the sound settings.','walk/moon/radio.js, moved(). walk/index.html, the pause page'),
  delay:topic(/\b(?:why\b.*\b(?:slow\w*|late|long|delay\w*|wait\w*|lag\w*)|what takes (?:you )?so long|(?:the|this|your|any|is there a) (?:delay|lag|gap)|(?:so |very |too )slow|how long\b.*\b(?:signal|message|words?|answer|light|radio)|speed of light|hurry up|faster)\b/,
    ({way})=>'My words aren’t slow, the way is long. Light needs '+way.toFixed(1)+' seconds from me to you, and as long back.','walk/moon/ephemeris.js, fitted to JPL DE421'),
  line:topic(/\b(?:your voice|(?:you|do you) sound (?:like|so|very|strange|far|funny|different)|(?:hear|understand) you|louder|speak up|volume|bad (?:line|connection))\b/,
    'That’s the line. It carries only the middle of a voice, from about 300 to 3000 hertz.','walk/guide-line.js'),
  far:topic(/\bhow (?:far|close|near)\b.*\b(?:home|earth|museum|houston|you|away|am i|are we)\b|\bdistance (?:to|from) (?:the )?(?:home|earth|museum|houston)\b|\bhow (?:many|much) (?:kilomet(?:re|er)s|miles|km)\b/,
    ({way})=>'About '+thousands(way*LIGHT)+' kilometres. Light takes '+way.toFixed(1)+' seconds for that, and so does every word of ours.','walk/moon/ephemeris.js, fitted to JPL DE421'),
  beep:topic(/\b(?:be+ps?|bleeps?|tones?|(?:sounds?|noises?)(?= (?:do|did|can|am|is|was|that|i|in|at|when|before|after)\b)|(?:that|this|the|a|those|these|strange|weird) (?:sounds?|noises?)|hum(?:ming)?|hiss\w*|breath(?:ing)?|fan|pump)\b/,
    'Two short tones open and close my line, as they did for Houston. Breath and fan are your own suit. The museum made those sounds.','walk/guide-line.js, 2525 and 2475 Hz. walk/moon/sound.js'),
  quiet:topic(/\b(?:(?:why|how come)\b.*\b(?:quiet|silent|silence|sounds?|noise|hear)|(?:so|very|really|too) (?:quiet|silent)|no (?:sounds?|noise)|(?:hear|makes?) (?:nothing|no)|(?:cant|cannot|dont|can|could|do) (?:(?:i|you|we) )?(?:not )?hear (?:anything|any|my (?:own )?(?:steps|footsteps))|(?:sounds?|noises?) (?:in space|on the moon|out here|here)|^hear anything|anything to hear)\b/,
    'There’s no air out there, so nothing carries a sound. What you hear is your own suit, and the radio.','docs/tranquility.md. Breath and fan are made by the museum: walk/moon/sound.js'),
  air:topic(/\b(?:air|atmosphere|(?<!solar )wind|windy|breathe|oxygen|vacuum|weather(?! in)(?!.*\b(?:home|earth)\b)|helmet|space ?suit|(?<!\b(?:dust|soil|dirt)\b.*)my suit|without (?:a |the )?suit)\b/,
    'There’s no air at all, and so no wind and no weather. Your suit brings its own.','docs/tranquility.md, No haze, no blue shade'),
  warm:topic(/\b(?:hot|cold|warm|temperature|freez\w*|heat(?!er)|degrees|thermometer)\b/,
    'I don’t know. I have no reading for that minute, so I won’t guess.','host'),
  stars:topic(/\b(?:stars?|constellations?|milky way|sirius|orion|venus|planets)\b/,
    'They’re there. But the sunlit ground is so bright that eyes and film are set for it, and the stars drown. Neil Armstrong saw none from the window either.','Transcript 103:22:30. Film set for sunlit ground, 1/250 s at f/11'),
  black:topic(/\b(?:(?<!(?:thing|light|ball|dot|circle|planet) (?:up )?in the )sky|(?:so|pitch|this|all) (?:dark|black)|(?:why|how come)\b.*\b(?:dark|black|night)|night ?time|day ?(?:light|time)|day or night|night or day|is it (?:day|night))\b/,
    'A blue sky is air with sunlight in it. There’s no air, so it stays black in the middle of the day.','docs/tranquility.md, No haze, no blue shade'),
  did:topic(/\bwhat (?:did|had|were|have) (?:they|the (?:crew|astronauts)|neil|armstrong|buzz|aldrin)\b.*\b(?:do|doing|done|leave|left)\b|\bwhat (?:is|was) left (?:behind|here)\b|\bdid (?:they|the (?:crew|astronauts)) (?:leave|bring|take|carry)\b.*\b(?:anything|something|behind|home|with them|back)\b|\bwhat did they (?:bring|take|carry|put|set|build|leave)\b/,
    'They put up the flag, took photographs and stones, and left a seismometer and a mirror for lasers. The clock can show you when.','Transcript 109:07:33 to 111:39:13. The parts in walk/moon'),
  prints:topic(/\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|(?:my|their|these|those|the|whose|made) (?:tracks?|prints?|trail|traces?))\b/,
    'Yours stay in this browser until you smooth them out. The crew’s come and go with the clock.','walk/moon/index.js, prints.js and tracks.js'),
  dust:topic(/\b(?:dust\w*|sand|powder|grains?|soil|dirt)\b.*\b(?:fall\w*|fell|fly\w*|flies|float\w*|arc\w*|curv\w*|drop\w*|hang\w*|settl\w*|spray\w*|mov\w*|behav\w*|com\w* down|like that|far)\b|\b(?:kick\w*|throw\w*|fall\w*|fly\w*|clouds?|arcs?)\b.*\b(?:dust\w*|sand|powder|grains?|soil|dirt)\b|\bwhy\b.*\b(?:dust\w*|grains?)\b/,
    'No air holds it up. Every grain flies its own arc, like a thrown stone, and takes its time, because the pull is one sixth of ours.','1.622 m/s², walk/moon/frame.js and dust.js'),
  bright:topic(/\b(?:ground|surface|floor|moon|dust|soil|everything|all|it)\b.*\b(?:(?:so|very|that|too|this) (?:bright|white|gr[ea]y)|colou?r\w*|glar\w*|gr[ea]y)\b|\b(?:what|which) colou?r\b|\b(?:bright|gr[ea]y|white) (?:ground|surface|floor|soil)\b/,
    'The ground is dark grey, and gives back only a tenth of the light. It looks bright because the Sun is, and the picture is set for that.','docs/tranquility.md, regolith.js: measured on eight photographs'),
  soil:topic(/\b(?:dust\w*|soil|sand\w*|powder\w*|regolith|dirt|mud|charcoal|sticky|(?:grey|gray) stuff|(?:the|this) (?:ground|floor|surface))\b|\b(?:moon|ground)\b.*\bmade (?:of|from|out of)\b/,
    'Fine powder. Neil Armstrong said that it stuck to his boots in layers, like powdered charcoal.','Tape HR1.22 from 109:24:51 on, ±2.5 s, transcript page 377'),
  jump:topic(/\b(?:jump\w*|leap\w*|hop\w*|bounc\w*|how high (?:can|could|do|did|will|would))\b|^fly(?: (?:here|around|up))?$/,
    'About two metres at best, with three seconds in the air. Stay on the jump a little longer and it gets higher.','Calculated for 1.622 m/s² in walk/moon/gait.js: 1.96 m and 3.1 s'),
  weight:topic(/\b(?:gravity|weigh\w*|(?:so|feel|this) (?:light|heavy|floaty)|float\w*|(?:hard|difficult|cant|easy) (?:to )?(?:stop|walk|turn|move)|slid(?:e|ing)|(?:walk|move|run) (?:like|so|faster|better|strange\w*|funny))\b/,
    'You have one sixth of your weight and all of your mass. So it’s easy to start and hard to stop.','docs/tranquility.md, What a visitor does there'),
  legs:topic(/\b(?:run|sprint|kneel|crouch|sit|lie down)\b|^(?:how (?:do|can|could) i|how to|which (?:key|button) (?:is|to)) (?:walk|move|look|turn|step|go)(?: (?:up|down|around|round|left|right|back|backwards?|forwards?|my head|here|about|faster|closer))*$/,
    ({touch})=>touch?'Drag on the left to walk, and on the right to look round. A short tap jumps.':'W, A, S and D walk. Drag to look round. Shift hurries you, C bends your knees, and Space jumps.','walk/index.html, the pause page. walk/body.js'),
  columbia:topic(/\b(?:columbia|collins|command module|mother ?ship|third (?:man|astronaut|one)|(?:in|the) orbit)\b/,
    'In orbit above you, with Michael Collins alone on board. I can’t tell you where it is at this minute. The museum has no track of it.','Transcript 110:09:43 and 110:09:50, Houston and the command module pilot'),
  said:topic(/\b(?:what (?:did|does|do) (?:he|neil|armstrong|neil armstrong|they|the first man)\b.*\bsay|(?:his|armstrongs|the|famous) (?:first |famous )?(?:words|quote|sentence)|(?:forg[eo]t|missing|le(?:ft|ave) out|drop(?:ped)?|without|say) (?:the|an|his) (?:word )?a|^(?:why|did|does|who)\b.*\b(?:small step|giant leap))\b/,
    '“That’s one small step for man, one giant leap for mankind.” The transcript prints it without an “a”. Shall I turn the clock there?','Transcript 109:24:48, page 377','hour_step'),
  crew:topic(/\b(?:how many (?:people|men|astronauts|humans)|who (?:is|was|are|were) (?:neil|buzz|armstrong|aldrin)|who (?:was|were|is|are|walked|landed|stood|came|stepped|went|got|climbed) (?:out |down |off )?(?:the )?(?:first|second|on (?:the )?(?:moon|here)|here first|out first)|first (?:man|person|human|astronaut)|who (?:were|was|are) (?:they|the (?:crew|astronauts?|men))|the crew|names of|(?:tell me )?about (?:neil|buzz|michael|armstrong|aldrin|the (?:crew|astronauts?|men)))\b/,
    'Neil Armstrong went first, then Buzz Aldrin. Michael Collins stayed in orbit, in Columbia.','Transcript 109:24:12 and 109:43:16, and 110:09:50 for the command module pilot'),
  pins:topic(/\b(?:pins?|(?:what|whats|why)\b.*\bpanoramas?|(?:photos?|photographs?|pictures?) (?:all )?(?:round|around) me|(?:what|where) (?:a|the) camera(?:s|mans?)? (?:saw|see|stood)|match(?:es|ing)? (?:a|the|one|this|some)?(?: ?(?:photo|photograph|picture|frame)s?)?|line up|(?:place|spot) of (?:a|the) (?:photo|photograph|picture)|where (?:was|were) (?:(?:this|that|the|frame|famous) )*(?:\d{4}|photos?|photographs?|pictures?)(?: \w+)? taken|where did they (?:take|shoot|make)\b.*\b(?:photos?|photographs?|pictures?)|where (?:was|were|did) (?:(?:neil|armstrong|buzz|aldrin|he|they)\b.*\b(?:took|take)|the (?:photographer|camera)\b.*\b(?:stand|standing|stood))|frame \d{4})\b/,
    'A pin in the air marks each place where a camera stood. Walk up to one, and its photograph rises in front of you.'+
    (poses.some(p=>p.ring)?' Where somebody photographed all round, the whole circle comes up.':'')+' Walk on, and it lets you go.','walk/moon/views.js, ring.js and poses.js'),
  alone:topic(/\b(?:am i|are we|im|i am) (?:all |really |completely |the only one )?(?:alone|here$)|\b(?:is|are) (?:there )?(?:any(?:one|body)|some(?:one|body)|people|astronauts?)\b|\bwhere(?:s| is| are| did| have)? (?:everyone|everybody|all the people|the (?:crew|others|astronauts?|people|men)|they(?: all| now)?$|neil|buzz|armstrong|aldrin)\b|\b(?:see|find|meet|visit|show(?: me)?) (?:everyone|everybody|neil|buzz|armstrong|aldrin|the (?:crew|astronauts?))\b|\bwho(?:s| is) (?:(?:still )?(?:in|inside|on board)|here|there|with me)\b|\b(?:nobody|no ?one|any ?one|anybody)\b/,
    'Nobody stands out there. The people of that day are in the photographs, the footprints and the voices.','docs/tranquility.md, Honesty'),
  pictures:topic(/\b(?:(?:take|taking|make|shoot|snap) (?:(?:a|an|some|my|another|one|more|the|this|good) )*(?:photos?|pictures?|photographs?|shots?|selfies?)|my camera|(?:use|hold|does) (?:the|a|my) camera|(?:my|how many) (?:photos?|pictures?)|selfie|^photograph (?:this|that|it|me))\b/,
    ({touch})=>(touch?'Rest a finger on the right side':'Hold F')+' and your camera comes up. It holds twelve pictures, and the pause page saves them.','walk/moon/magazine.js, MOST. walk/index.html, Save my pictures'),
  keys:topic(/^(?:(?:(?:what|which) (?:are|is) the |which |what |the |show me the )?(?:keys?|controls?|buttons?)(?: (?:are there|again|do i (?:press|need|use|have)|for .*))?|how (?:do|can|could) i (?:control\b.*|(?:turn|set|wind|move|change|use) (?:the )?(?:mission )?(?:clock|time|hours?|watch))|what (?:does|do|is|are) (?:the )?(?:key |keys |letter )?[eqfcg](?: (?:key|do|for))*|(?:where is|wheres|how do i (?:see|open|read)|whats on|what is on|look at) (?:my|the) (?:left )?(?:list|cuff|checklist|hand|arm|wrist|glove)s?|(?:the )?(?:left )?cuff)$/,
    ({touch})=>touch?'The button at the bottom says what it does. The list on your left cuff and the clock have buttons of their own. “Seen” shows what the photographs cover.':'E does what the line at the bottom says. Q shows the list on your left cuff, F holds up your camera, P shows what the photographs cover, and the square brackets turn the clock.','walk/moon/scenes.js, key(). walk/index.html, the pause page'),
  clock:topic(/\b(?:what|which|how|why)\b.*\b(?:(?:mission )?clock|mission time|(?:these|those|the) numbers)\b|\bwhat does (?:the )?\d+(?: \d+)* mean\b/,
    'It counts the hours, minutes and seconds since the rocket left the Earth. While you look through a photograph, it shows the second when that one was taken.','walk/moon/frame.js, print. NASA’s mission elapsed time. walk/moon/scenes.js, visit'),
  stone:topic(/\b(?:stones?|rocks?|boulders?|pebbles?|throw\w*|pick (?:it |this |that |something )?up|drop (?:it|this|that))\b/,
    ({touch})=>touch?'Look down at a small stone, and the button at the bottom picks it up. Then it throws it.':'Look down at a small stone and press E. Then hold E and let go to throw it.','walk/moon/scenes.js and throw.js'),
  day:topic(/\bhow long\b.*\b(?:day|night)s?\b|\b(?:when|does|will|how)\b.*\b(?:sun ?set|sun (?:set|sets|go(?:es)? down)|get dark|night (?:come|fall|start|begin)\w*|nightfall)\b|\b(?:day|night) (?:last|length|long)\w*\b/,
    ({clock})=>'The Sun goes down in about '+Math.round((180-sunHeight(clock))/11*(LIFTOFF-LANDING)/86400)+' days. From one noon to the next it takes 29 and a half.','Calculated from walk/moon/ephemeris.js: 11 degrees in 21 hours and 36 minutes'),
  north:topic(/\b(?:north|south|west|compass)\b|\bwhich way is east\b|\b(?:which|what) (?:way|direction) (?:am i|are we|do i)\b/,
    'The Sun stands in the east. Look toward it, and north is to your left.','walk/moon/ephemeris.js: 89 degrees round from north'),
  sun:topic(/\b(?:sun|sunlight|sunrise|sunset|sunny|noon|bright light|time of day|morning|evening|afternoon)\b/,
    ({clock})=>'It’s in the east, '+Math.round(sunHeight(clock))+' degrees high. It climbs only half a degree in an hour.','walk/moon/ephemeris.js: 10.7 degrees at the landing, 21.7 at liftoff'),
  earth:topic(/\b(?:earth|(?:our|home|blue) planet|(?:thing|light|ball|dot|circle|planet) (?:in the sky|up (?:there|in the sky))|blue (?:thing|dot|ball|marble|light)|(?:wheres?|see|find|show)\b.*\b(?:home|houston)|how (?:do|can) i call|what(?:s| is) (?:up there|above(?: me)?))\b/,
    ({touch})=>'The Earth is high in the west. It’s almost four times as wide as the Moon looks from home. '+(touch?'Look straight at it, and a button calls me.':'Look straight at it and press E, and you call me.'),'walk/moon/ephemeris.js: 59 degrees up, 1.9 degrees wide'),
  houston:topic(/\b(?:houston|mission control|capcom)\b/,
    'I’m not Houston. Houston is on the tapes. I’m your friend at home.','host'),
  radio:topic(/\b(?:radio|tapes?|recordings?|channel|static|voices?|(?:who|whos|what)(?: is| was| are)? (?:talking|speaking|they (?:saying|talking))|(?:hear|listen to|play) (?:something|the (?:crew|astronauts?|men)|neil|armstrong|buzz|aldrin|collins|them|him)|^(?:listen|play something))\b/,
    'The archive kept seven pieces of the walk, ten minutes each. Between them there is nothing to play. The first step is in one of them. Shall I turn the clock there?','walk/moon/hours.js, kept','hour_step'),
  stay:topic(/\bhow long (?:did|were|was|have|had|does|do|are|is|could|can) (?:they|the (?:crew|astronauts|(?:moon ?)?walk)|eagle|it|we|i|you|neil|buzz|armstrong)\b/,
    'Eagle stood there for 21 hours and 36 minutes. The walk took two and a half of them.','walk/moon/frame.js, LANDING, HATCH, INSIDE and LIFTOFF'),
  where:topic(/\b(?:where (?:am i|are we|i am|we are|did (?:they|eagle|it) land)|what (?:is this place|place is this|happened here)|whats this place|which (?:place|part)|tranquil+ity|sea of|landing site|apollo(?: 11| eleven)?|about (?:the )?(?:moon|place|this place)|(?:am i|are we|is this|this is|im|i am)(?: really| actually)? (?:on )?the moon|(?:fly|take|bring|send) (?:me|us) to the moon$)\b/,
    'On the Sea of Tranquility, where Eagle landed on 20 July 1969. The photographs of the walk were taken here.','walk/moon/frame.js, SITE and LANDING. walk/moon/poses.js'),
  feel:topic(/\b(?:scar(?:ed|y)|afraid|frighten\w*|lonely|creepy|dizzy|(?:feel(?:ing)?|im|i am) (?:so |very )?(?:sick|lost|nervous|strange|weird)|lost|stuck|trapped|danger\w*|safe|risky|sos|mayday|emergency|i (?:fall|fell|trip|tripped)|fell over)\b/,
    'I’m only a call away. Say “bring me home” whenever you like.','host'),
  wonder:topic(/\b(?:wow|amazing|beautiful|incredible|awesome|unbelievable|gorgeous|stunning|lovely|magical|cool|nice|great|love (?:it|this)|i like (?:it|this)|feel (?:so |very )?(?:small|tiny))\b/,
    'Look round as long as you like.','host'),
  lead:topic(/^(?:(?:take|lead|guide|walk|bring) (?:me|us)(?: (?:around|there|somewhere|along|with you|over there|further|on|for a walk))*|(?:come|walk|go|run)(?: (?:with me|here|along|outside|out|out here|over here|to me|too|there|over there|and (?:see|join me|help me).*))+|(?:will |are |why (?:dont|cant|arent|wont) )?(?:you )(?:com\w*|join\w*|walk\w*|be here)\b.*|(?:come|follow me|join me|join us|help me|(?:do|would) you (?:want|like) to (?:come|join|be)\b.*|(?:can|could|shall) we go together|(?:we )?(?:can )?go together)|(?:lead|show me) the way|lead on|(?:give me )?(?:a |the )?tour|show me around|guide me|(?:turn|look|go|walk|move|face|step)(?: me)? (?:around|round|left|right|up|down|forward|straight|closer|back|there)|take me closer)$/,
    'You walk alone out there. I can only talk.','host'),
  museum:topic(/\b(?:descent|investigations|(?:photo(?:graphs?)?|picture|step|other|next|first step) rooms?|the photographs|gallery|missing voice|twenty three seconds|beyond the photograph|projector|film|movie|video|museum|red dial|reel|tape deck|screen|desks?)\b/,
    'That’s here in the museum. Come home first, and we’ll go together.','host')
})
const say=(value,facts)=>typeof value==='function'?value(facts):value
// What the companion has to say about the place. 'facts' are {way,clock,touch}.
export const told=(id,facts)=>say(topics[id].text,{way:1.29,clock:hours.door.t,touch:false,...facts})

// Stepping out and coming home. The page writes it, and the voice, if there is
// one, says the same words.
export const greeting={
  out:way=>'I can still hear you. Your words need '+way.toFixed(1)+' seconds to me, and mine as long back.',
  again:'You’re out again. I’m on the line.',
  // Whoever has company is greeted beside the lamp as well: see scene-door.js.
  home:company=>(company?'':'You’re home again. ')+'My words don’t have to travel now.'
}

// ----- The closed list -----

const ids=Object.keys,order=ids(hours),sides=['left','right','ahead','behind']
// Orders that mean the same on both sides of the photograph.
export const everywhere=['stop','stay','end_visit','help','clarify']
export const outsideActions=Object.freeze([...new Set([
  ...order.map(id=>'hour_'+id),'later','earlier','hours','time',...[...order,...ids(things)].map(id=>'when_'+id),
  ...['where_','find_','lead_','about_'].flatMap(k=>ids(things).map(id=>k+id)),
  'near','around','now','next','again',...sides.map(s=>'side_'+s),'todo','done','repeat','home',...ids(topics).map(id=>'tell_'+id),...everywhere
])])
const known=new Set(outsideActions)
export const isOutside=action=>known.has(action)||isSearch(action)
// These change something out there. A denied one changes nothing.
export const moves=action=>/^(?:hour|find|lead|search)_|^(?:later|earlier|again|hours|home|tell_lead)$/.test(action??'')

// ----- What the page may tell the voice service about the place -----

const listed=(table,id)=>typeof id==='string'&&Object.hasOwn(table,id)?id:null
const number=(n,low,high)=>Number.isFinite(n)?Math.max(low,Math.min(high,Math.round(n))):low
// The photographs whose cameras have a place out there, and the second of each.
export const frames=new Map([portrait,...poses].map(p=>[p.id,p.t]))
// Ids from these lists and plain numbers, nothing else. Both ends of the line
// use the same check. Null when it is no such note at all.
export function checkLook(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
  return {hour:listed(hours,raw.hour),clock:number(raw.clock,at(102,30),at(124,30)),near:listed(spots,raw.near),
    match:frames.has(raw.match)?raw.match:null,metres:number(raw.metres,0,9999),holding:raw.holding===true,done:number(raw.done,0,99)}
}

// ----- Where and when -----

// Before the first hour on the ground there is only the seat in Eagle: see
// walk/moon/ride.js. A clock that is already on its way out names its goal.
export const aboard=look=>!look.hour&&look.clock<hours.landed.t-5
// Is it there at this second of the mission?
export const stands=(spot,t)=>{const [,,from=0,until=Infinity]=spots[spot];return t>=from&&t<until}
export const present=(id,t)=>things[id].of.some(spot=>stands(spot,t))
// The first hour on the clock at which a thing can be seen, or null.
export const hourOf=id=>order.find(h=>h!=='coming'&&stands(things[id].of[0],hours[h].t))??null
// The hour that comes next, or the one before. Turning back within an hour
// goes to its beginning first, like the key. While the clock is still turning,
// the hour is already that of its goal, and counting begins there.
export function beside({hour,clock},step){
  const next=order[order.indexOf(hour)+1],turning=hour&&(clock<hours[hour].t-5||next&&clock>=hours[next].t-5),t=turning?hours[hour].t:clock
  return step>0?order.find(h=>hours[h].t>t+5)??null:order.findLast(h=>hours[h].t<t-5)??null
}
// “110:43, the big photograph in Shadow”
export const nameOf=h=>print(hours[h].t).slice(0,-3)+', '+hours[h].name
const minute=t=>print(t).slice(0,-3)
// When something came and went, for things that no hour is named after.
export function since(id){
  const [,,from=0,until=Infinity]=spots[things[id].of[0]]
  if(things[id].when)return things[id].when
  if(id==='crater'||id==='way')return id==='way'?hours.door.when:'It was there long before anybody came. I can’t tell you how long.'
  if(people.includes(id))return 'He was outside from '+minute(from)+' to '+minute(until)+'.'
  if(from&&until<LIFTOFF)return 'It stood there from '+minute(from)+' to '+minute(until)+'.'
  if(from)return 'It stood there from '+minute(from)+' on.'
  return until<LIFTOFF?'It was there from the landing until '+minute(until)+'.':'It came with Eagle, at 102:45:40.'
}

// ----- From words to an action -----

const whole=(...list)=>new RegExp('^(?:'+list.join('|')+')$')
const set=text=>new Set(text.split(' '))
const yes=whole('(?:oh |well |ok )?(?:yes|yeah|yep|yup|sure|of course|ok|okay|please|please do|do it|do that|go ahead|go on|show me|lets see|lets do it|lets go|(?:take|bring) me there|go there|alright|all right|turn it)(?: please| do it| do that| show me| go ahead| turn it| lets| there| do)*')
// “Where is it?” and “Take me there” are about whatever was named last. Each row
// says what the question means for a thing, and what for an hour. 'He' is only
// somebody whose name was the last one.
const its=[
  [whole('(?:and )?(?:where(?: is|s| was| did)|how far(?: away)?(?: is| was)) (?:it|that)(?: (?:now|away|from here|from me|exactly|then|go|gone|going|standing|walking|walk))*','(?:is|was) it (?:still |already |really )?(?:here|there|far|near|close|close by|nearby)(?: (?:from here|now|away))*'),'where_',null],
  [whole('(?:please )?(?:take|bring|lead|walk|guide) (?:me|us) (?:to (?:it|that)|there)(?: please| now)*','(?:lets|can we|i want to) go (?:there|to it)','follow it'),'lead_','hour_'],
  [whole('(?:please |can you |can i |could i |let me |i want to )*(?:show me|see|find) (?:it|that)(?: (?:please|then|now|from here))*','(?:please )?(?:show me|let me see)(?: please)?'),'find_','hour_'],
  [whole('(?:and )?(?:when|what time) (?:was|is|were|did) (?:it|that|they)(?: (?:happen|be|there|up|taken|put|set|made|do|say|it|that|come|go|get|leave|out|in|back|down))*'),'when_','when_'],
  [whole('(?:and )?how long (?:is|was|did|does) (?:it|that)(?: (?:take|last|go on))?'),null,'when_'],
  [whole('(?:and )?(?:(?:can you )?tell me |say )?(?:(?:some |a bit |a little )?more )?about (?:it|that)','(?:and )?(?:what(?: is|s| was) it(?: exactly| then)?|what (?:is|was) (?:it|that) (?:used )?for|what (?:does|did) (?:it|that) do|how (?:does|did) (?:it|that) work)'),'about_','when_']
]
// A whole sentence has to fit one of these, and the first that fits wins. The
// first half is said to the friend, the second is about the clock, the list on
// the cuff and whatever lies before the eyes.
const sentences=[
  ['stay',whole('no|nope|nah|not now|not really|no thanks|no thank you|never ?mind|forget it|stay(?: here| there)?|wait')],
  ['stop',whole('(?:please )?(?:stop|cancel|enough|(?:be )?quiet|shut up|hush|sh+|silence|leave me alone|stop talking|dont talk|no more)(?: now| please| it| that| talking| for a (?:while|moment))*',
    '(?:please )?give me (?:a (?:moment|minute)|some (?:peace|quiet))','(?:i want|i would like|id like) (?:some )?(?:silence|quiet|to be alone)')],
  ['end_visit',whole('(?:please )?(?:end|finish|close|hang up|disconnect|switch off)(?: (?:the|this|our))?(?: (?:call|visit|guide|line|radio|voice|conversation|connection))?')],
  ['repeat',whole('(?:(?:sorry|pardon|please|what) )*(?:(?:can|could) you )?(?:(?:say|repeat) (?:that|it|this)(?: again)?|say again|repeat|again|once more|what did you (?:just )?say|come again|pardon|sorry|what|excuse me|you said what)(?: please)?',
    'i (?:didnt|did not|cant|couldnt) (?:hear|get|catch|read|understand) (?:that|it|you)')],
  // The clock goes back to the beginning of this hour, and its tape with it.
  ['again',whole('(?:play|hear|listen to|watch|see|show me|start|do) (?:it|that|this|the (?:tape|radio|recording|hour)) (?:again|once more|over)(?: from the (?:start|beginning))?','(?:play|hear|start|listen|begin) (?:again|over)',
    '(?:again |once more )?from the (?:start|beginning) of (?:this|the) (?:hour|tape)','(?:replay|restart)(?: (?:it|that|this|the (?:tape|hour|radio)))?','(?:i|did i) miss(?:ed)? (?:it|that|this|something|anything)')],
  ['when_landed',whole('(?:houston )?(?:tranquility base here )?(?:the )?eagle has landed')],
  ...['hello','bye','thanks','there','who','with','see','more','fine'].map(id=>['tell_'+id,topics[id].words]),
  ['help',whole('help.*','how does (?:this|the radio) work','(?:i have|ive got) (?:a|another|one more|some) questions?','(?:(?:can|may|could) i )?ask(?: you)? (?:something|anything|a question|questions?)','what (?:can|should|do|could) i (?:ask|say|type|tell).*','what do you (?:know|do|understand).*','what can you (?:do|tell me|help).*',
    '(?:(?:what|which) (?:are|is) the |which |what |the )?(?:commands?|options|instructions)\\b.*','i (?:dont|do not) (?:understand|get it)',
    'how (?:do|can|could) i (?:use (?:this|it)|play)\\b.*')],
  ['now',whole('(?:what|whats)(?: is| are)? (?:happen\\w*|going on|(?:they|the (?:crew|astronauts?)) doing)(?: (?:here|now|at this (?:hour|minute|moment)|today))*','tell me (?:a|the) story','what happened(?: here)?','nothing (?:is )?(?:happens|happening|happened)(?: here)?')],
  ['next',whole('what (?:happens|happened|comes|came|will happen|is) next','(?:when|what|whats) (?:is )?the next (?:thing|event|hour|stop|one)(?: \\w+)*','(?:and )?then what','what happens (?:after(?: this| that)?|then)')],
  ['time',whole('(?:what|whats|the|mission)(?: is)?(?: the)?(?: mission)? time(?: is it)?(?: here| in houston| at home| on earth)?','what (?:hour|minute|day|date|year) (?:is (?:it|this|today)|are we (?:in|at))(?: today| now| here)*','is it (?:already )?(?:day|night|morning|evening|dark|late|early)(?: or night| or day)? (?:in houston|at home|on earth|there|where you are)',
    'which hour (?:is this|am i in|are we in)','what(?:s| does)? the clock says?','when (?:is this|am i|are we|is it)','(?:what is|whats) the date')],
  ['tell_pins',whole('(?:how (?:do|can) i )?(?:get|go|step|come) out of (?:this|the|that) (?:view|panorama)','why (?:did|does|do) (?:the|a|this|that|these|those) (?:photo|photograph|picture)s? (?:appear|come|pop|show|rise|open)(?: \\w+)*',
    'why am i (?:\\w+ )?in(?:side)? (?:a|the|this) (?:photo|photograph|picture)')],
  ['tell_clock',whole('why (?:did|does|has|is|was) the (?:mission )?(?:clock|time|hour)(?: \\w+){1,5}')],
  ['hours',whole('(?:what|which|how many|list|show me|the)(?: \\w+)? (?:hours|times|moments|stops|events|chapters)\\b.*','(?:what|which) .*(?:on|of) the clock','what (?:else )?can (?:i|we) (?:visit|turn to|choose)',
    '(?:turn|change|set|use|wind) the (?:mission )?(?:clock|time|hour)','another (?:hour|time|moment)','show me everything','(?:(?:take|bring) me to |show me |(?:skip|jump|go) to |what is |whats )?the (?:best|good|exciting|famous|important|interesting) (?:part|bit|moment|hour|time|scene)s?','(?:mission )?(?:clock|hours)')],
  ['later',whole('skip(?: (?:this|it|that|ahead|on))?')],
  ['earlier',whole('(?:go )?back (?:one|a step|a bit)','one back')],
  ['near',whole('what (?:do|can) i see(?: here)?','what (?:am i|are we) (?:looking at|seeing|facing|standing (?:at|by|next to|on)|near)(?: (?:here|now|right|there|over))*',
    '(?:what|whats)(?: is| are)? (?:this|that|these|those|it)(?: (?:things?|stuff|here|there|over there|object|one|in front of me|called|for|supposed to be))*',
    '(?:what|whats)(?: is| are)? (?:the|that|this|those|these) (?!gold|blue|most|best)(?:\\w+ ){0,3}(?:things?|objects?|stuff)(?: (?:here|there|over there|in front of me))?','(?:what|whats)(?: is)? (?:that|this) (?:shiny|white|black|big|small|strange|weird|round|long|silver|orange) \\w+','(?:whats|what is) (?:in front of me|here|before me|next to me)',
    '(?:describe|explain|identify|name) (?:this|that|it|what i see)','i (?:think i )?(?:can )?(?:see|saw|found|spotted|notice|noticed) something\\b.*','what (?:could|might|can) (?:this|that|it) be','(?:i )?(?:cant|cannot|dont) see (?:anything|a thing|much)','(?:(?:tell me |more )?(?:more )?about|tell me more about) (?:this|that|it)','tell me something',
    '(?:which|what) (?:photo|photograph|picture) (?:is|was) (?:this|that|it|taken here)','where was (?:this|that|the) (?:photo|photograph|picture) taken','is there a (?:photo|photograph|picture) (?:from )?here',
    'what does (?:this|that|the) (?:photo|photograph|picture) show')],
  ['done',whole('(?:did|have|do) i (?:win|won)','what (?:have|did) (?:i|we) (?:done|do|see|seen|finish|achieve|manage).*','(?:have|did) i (?:done?|see|seen|finish\\w*) (?:everything|it all|all)','how (?:many|much)(?: \\w+)? (?:have|did) i\\b.*','how (?:far|high|long) did i (?:jump|throw)\\b.*','(?:(?:what|whats|show me)(?: is| are)? )?my (?:best|highest|longest|farthest|records?)\\b.*','(?:what|whats)(?: is)? the record','how am i doing.*',
    '(?:(?:show|read)(?: me)? |what(?:s| is)(?: on)? |open )?(?:my|the) (?:list|cuff|checklist|tasks|progress|score)')],
  ['todo',whole('(?:and )?(?:what (?:now|next|else)|now what|whats next)(?: .*)?','(?:what|whats)(?: is| are| else is)?(?: there)? (?:left|still open|to (?:do|see)).*',
    'what (?:else )?(?:can|could|should|shall|do|must) (?:i|we) (?:do|try|look at|see|visit|look for|explore|look)(?: (?:here|next|else|out here|on the moon|first))*','what do you (?:suggest|recommend).*','what would you do.*',
    '(?:is there )?(?:anything|something) (?:to do|else|interesting|to see).*','(?:give me |any )?(?:an idea|something to do|a (?:task|job|tip|hint)|ideas?|suggestions?|tips|hints)','(?:im|i am) bored.*','(?:this is |its )?boring','surprise me',
    '(?:show|tell) me something (?:cool|nice|interesting|special|else|new|good)','take me somewhere(?: \\w+)?','where (?:should|do|shall) (?:i|we) (?:go|start|begin).*','i (?:dont|do not) know what to do','(?:is there )?(?:anything|something|what) .*\\bmiss(?:ed)?','(?:what|whats) (?:have|did) i miss(?:ed)?','(?:is|are) there (?:anything )?(?:more|else)(?: to see| here| to do)?','what do (?:most )?(?:people|visitors|others) .*','(?:whats|what is) (?:(?:the )?(?:most )?interesting|worth seeing|the (?:best|coolest|strangest)).*')]
]
const unwanted=/^(?:no )?(?:please )?(?:dont|do not|never|(?:i|we) (?:really )?(?:dont|do not|never) (?:want|wish|need)(?: you)?(?: to)?|not) (.+)$/
const polite=/^(?:(?:please|hey|hello|hi|ok|okay|so|and|but|well|um|uh|oh|now|then|friend|can you|could you|would you|will you|can we|could we|can i|could i|may i|let me|lets|let us|i want to|i wanna|i want you to|i would like to|i would like you to|id like to|id love to|i need to|just|also|do you know|i wonder|maybe|(?:tell|show) me(?= (?:where|whos?|whats|what (?!you)|why|which|if)\b)|tell me(?= when\b)) )+/
const ending=/(?: (?:please|(?:right )?now|then|for me|thanks|thank you|if you can|if you like|my friend|friend))+$/
// What a sentence begins with decides between asking, showing and leading.
const asking=/^(?:(?:im |i am )?(?:looking|look|search) for|where|wheres|which way|(?:which|what|in what|in which) direction|how far(?: away)?|how close|how long (?:would|does|will|do) (?:it|i) (?:take|need)(?: me)? to (?:walk|get|go|reach)|(?:is it possible|am i able) to (?:walk|get|go|reach)|how (?:do|can|could) (?:i|we) (?:get to|find|reach|see)|locate|find|point(?: me)?|directions?|(?:is|are) there|i (?:cant|dont|cannot|do not) (?:see|find))\b/
const telling=/^(?:what|whats|tell|about|describe|explain|who|whos|how|why|does|did|do|is|was|are|were|can|read)\b/
const showing=/^(?:show|see|look at|watch|look)\b/
const leading=/^(?:take|lead|guide|walk|bring|follow|come|go|get|fly|drive|run|teleport|beam|put|move|closer|nearer)\b/
const turning=/^(?:show|take|bring|turn|go|jump|skip|move|set|switch|put|wind|change|get|start|return|travel|fast forward|rewind|see|hear|play|listen|watch|replay|back|just|fly|land|when)\b/
const timing=/^(?:when|what time|at what time|what hour|which hour|how (?:long|late|soon) (?:after|before|until|till))\b/
// “Back” alone is the way home. With an hour or a clock it is about time.
const after=set('later next forward forwards ahead onward onwards skip'),before=set('earlier previous backward backwards rewind'),clocks=set('hour hours time clock it bit minutes moment'),
  spin=set('go turn move jump skip take set wind step run put fast bring travel switch change spin let the a an one two some mission clock time hour hours minutes it me us to on in by of for bit little stop moment event chapter further please back half quarter ten fifteen twenty thirty couple few '+[...after,...before].join(' '))
const goal=set('home museum indoors back out beam leave leaving exit quit away returning'),
  homeward=set('take bring get lead carry fly pull let guide walk send go come coming going return head heading travel be inside in up to into the from here of again earth shadow you room moon this place im i am done finished ready tired time for its is me us my '+[...goal].join(' '))
const small=set('the a an this that please one us american and its'),joining=set('to at with from for after right just back again')
const every=(list,s)=>s.split(' ').every(w=>list.has(w)),any=(list,s)=>s.split(' ').some(w=>list.has(w))
// Is there anything in the sentence besides the name?
const only=(s,words,...lists)=>s.replace(words,'').split(' ').every(w=>!w||lists.some(l=>l.has(w)))

const topicIn=s=>ids(topics).find(id=>topics[id].words.test(s))??null
const thingIn=s=>topics.columbia.words.test(s)?null:ids(things).find(id=>!people.includes(id)&&things[id].words.test(s))??null
const hourIn=s=>order.find(id=>hours[id].words.test(s))??null
// “Why does the dust fall like that near the flag” is about the dust.
const strong=set('missing delay far beep quiet air stars shadow black dust bright soil jump weight columbia prints stone real alarm fuel limit day')
const sized=set('crater ladder hatch core pad')
// These are about one thing in particular, and more than its name.
const special=set('pictures mute pins fell size cabin farthest face second crosses words nearside photographer source message close cloth edge clock original seen')

// The action that a sentence asks for, or null. 'offer' is an action that the
// friend has just proposed, so that a bare yes means something, and 'it' is the
// id of the thing or the hour that was named last.
export function outsideIntent(text,offer=null,it=null){
  let s=clean(String(text).slice(0,320))
  if(!s)return 'clarify'
  // “Really” asks for something only at the head of a sentence or in a question.
  if(!/^(?:really|is|are|was|were|do|does|did)\b/.test(s))s=s.replace(/\breally /g,'')
  if(offer&&yes.test(s))return offer
  if(it){
    const he=people.includes(it),asked=he?s.replace(/\b(?:he|him)\b/g,'it'):s
    if(he&&/^(?:and )?whats?(?: is| was)? it doing(?: (?:now|there|here|right now))*$/.test(asked))return 'where_'+it
    if(he&&/^who (?:is|was) it$/.test(asked))return 'tell_crew'
    if(he&&/^what (?:did|has) it (?:do|done)(?: (?:here|there|then))*$/.test(asked))return 'tell_did'
    const kind=its.find(([words])=>words.test(asked))?.[Object.hasOwn(things,it)?1:Object.hasOwn(hours,it)?2:3]
    if(kind)return kind+it
    const big=/^(?:and )?how (big|tall|high|wide|large|long|deep|old|heavy|much) (?:is|was|does) it(?: (?:cost|weigh))?$/.exec(asked)
    if(big&&Object.hasOwn(things,it))return big[1]==='old'?it==='crater'?'when_crater':null:/heavy|much/.test(big[1])?null:{flag:'tell_cloth',eagle:'tell_size'}[it]??(sized.has(it)?'about_'+it:null)
  }
  const fits=()=>sentences.find(([,words])=>words.test(s))?.[0]
  const direct=fits()
  if(direct)return direct
  // An order that is denied changes nothing.
  const no=unwanted.exec(s)
  if(no)return moves(outsideIntent(no[1]))?'stay':null
  s=s.replace(ending,'').replace(polite,'').replace(/^(.+) (?:show me|take me there|go there)$/,'show me $1')
  const plain=fits()
  if(plain)return plain

  // A number on the clock stands for the hour that is nearest to it.
  const time=/\b(10[2-9]|11\d|12[0-4]) ([0-5]\d)\b/.exec(s)
  if(time&&!/\b(?:mean|means|stand for)\b/.test(s)){
    const gap=h=>Math.abs(hours[h].t-at(+time[1],+time[2]))
    return (telling.test(s)||timing.test(s)?'when_':'hour_')+order.reduce((a,h)=>gap(h)<gap(a)?h:a)
  }
  const h=hourIn(s)
  if(!h&&s!=='step back'&&!/^(?:its )?time to\b/.test(s)&&every(spin,s)){
    if(any(before,s)||s.includes('back')&&any(clocks,s))return 'earlier'
    if(any(after,s))return 'later'
  }
  // The way home, and home itself. It takes a clear sentence to end a walk.
  if(!h&&/^(?:how (?:do|can|could|would|will|to)|where (?:do|did|can)|which way|whats the way|where is the|wheres the|is there a)\b(?!.*\bcall\b).*\b(?:back|home|out|exit|come in|came in|way in|leave|return)\b/.test(s)||
    /^(?:go|take me|bring me|let me) (?:in|inside)$/.test(s))return 'where_way'
  if((!h||/^(?:leave|fly|(?:take|bring|get|let) me|go|come)\b/.test(s))&&every(homeward,s)&&any(goal,s)&&!/^(?:am|is|from|in|of|the|up)\b/.test(s)||
    /^(?:return|(?:take|bring|fly|send) me) (?:back )?to (?:the )?earth$|^(?:im|i am) (?:done|finished|tired)(?: (?:here|now|outside|out here|with (?:this|it)))*$/.test(s))return 'home'
  if(/^(?:what|whats|who|is there|anything|look|where|which)\b.*\b(?:around|nearby|near me|close by|close to me|near here|over there|in the distance|on the horizon)\b|^how far(?: (?:is it|away))*$/.test(s)&&!thingIn(s)&&!/\b(?:photo|picture)/.test(s))return 'around'
  if(/^how far (?:did|have) i\b(?!.*\b(?:jump|throw)\w*)/.test(s))return 'where_eagle'
  const side=/^(?:what|whats|who|is there|anything|look)\b.*\b(?:(?:to|on) (?:my|the|your) (left|right)|(ahead|in front|(?<!leave |left )behind)(?: of)?(?: (?:me|us))?)$/.exec(s)
  if(side)return 'side_'+(side[1]??(side[2]==='behind'?'behind':'ahead'))

  // A word goes to all photographs of the archive, as with the slash key.
  const word=/^(?:(?:(?:is|are) there|show|find|bring|search|look|ask|any|get|are|there)(?: me| for| us)* )?(?:(?:some|any|all|the|more|a) )*(?:photos?|photographs?|pictures?|images?)(?: archive)? (?:of|with|for|about|showing|that show) (?:(?:the|a|an|some|my) )*([a-z]+(?: [a-z]+){0,2})$/.exec(s)?.[1]
  if(word&&isSearch('search_'+word)&&!/\b(?:me|this|that|here|myself|home)\b/.test(word))return 'search_'+word
  if(/^(?:which|what|when|how)\b.*\b(?:took|take|taken|made|shot)\b.*\b(?:photo|photograph|picture|this)\b|^when\b.*\b(?:photo|photograph|picture)\b.*\b(?:took|taken|made|shot)$|^when was (?:this|that)(?: one)? (?:taken|shot|photographed)$|^whats? (?:is )?in the visor$/.test(s)&&!/\bi\b/.test(s))return 'when_door'

  const t=thingIn(s),about=topicIn(s)
  if(special.has(about))return 'tell_'+about
  // What a thing weighs, costs or is worth is not written down here.
  if(/^how (?:old|heavy|fast|strong|loud|expensive|much (?:did|does|do|is|was))\b/.test(s)&&(t||['stone','soil','dust','bright'].includes(about)))return t==='crater'&&/^how old/.test(s)?'when_crater':null
  if(t&&!sized.has(t)&&/^how (?:big|tall|high|large|wide|long|deep|small|thick)\b/.test(s)&&!asking.test(s)&&!timing.test(s))return null
  if(t&&/^(?:touch|sit (?:in|on)|climb|plant|steal|keep|buy|eat|break|burn) /.test(s))return null
  // A message for somebody else, and what the crew had to do with the Earth, are
  // no questions about the place.
  if(/^call (?:my|him|her|them|mu?om|dad)\b/.test(s)||/\b(?:hurt|die[ds]?|dead|killed|injured)\b/.test(s)&&!/\bi\b/.test(s)||['earth','feel'].includes(about)&&/\b(?:they|he|neil|buzz|columbia|the (?:crew|astronauts?|men)|was it)\b/.test(s)||
    about==='houston'&&/\bweather\b/.test(s))return null
  if(about==='alone'&&t==='eagle')return 'tell_alone'
  // One of the two is asked for by his name. The place knows where he was.
  const [one,other]=people.filter(id=>things[id].words.test(s))
  if(other&&/\bdoing\b/.test(s))return 'tell_alone'
  if(one&&!other&&!h&&!t&&(!about||about==='alone')){
    if(timing.test(s))return 'when_'+one
    if(leading.test(s))return 'lead_'+one
    if(asking.test(s)||showing.test(s)||/^is\b|\bdoing\b/.test(s)||only(s,things[one].words,small))return 'where_'+one
  }
  // “Is that a mountain?” is a question about whatever lies before the eyes.
  if(/^is (?:this|that|it) (?:an?|the|one of the) (?!real\b)/.test(s)&&(t||!h&&!about))return 'near'
  if(/\bcraters\b/.test(s)&&/^(?:how many|why|what (?:made|makes|caused))\b/.test(s))return /^how many/.test(s)?'tell_real':null
  if(t==='foil'&&/^(?:is|are) there\b/.test(s))return 'about_foil'
  // The colour of a thing is not written down. That of the ground is.
  if(about==='bright'&&t&&t!=='foil'&&/\bcolou?r/.test(s))return null
  // The visitor's own stones and jumps are one thing, and those of the crew another.
  if(about==='stone'&&t!=='ring'&&/\b(?:they|he|neil|armstrong|buzz|aldrin|the (?:crew|astronauts?|men))\b/.test(s))return 'tell_did'
  if(about==='jump'&&/\b(?:they|he|neil|armstrong|buzz|aldrin|the (?:crew|astronauts?|men))\b/.test(s))return /^how/.test(s)?null:'when_ways'
  if(timing.test(s)&&(h||t))return 'when_'+(h==='coming'?'landed':h??t)
  if(about==='missing')return 'tell_missing'
  if(topics.museum.words.test(s)&&[leading,showing,asking,turning].some(verb=>verb.test(s)))return 'tell_museum'
  // An hour by its name. A question about it turns nothing.
  if(h&&!telling.test(s)&&(turning.test(s)||only(s,hours[h].words,small,joining)))return 'hour_'+h
  if(about==='said'||about==='crew')return 'tell_'+about
  // The clock knows when something happened, and of the landing also how.
  if(/^how\b/.test(s)&&['landed','coming'].includes(h)&&(!t||t==='eagle')&&!strong.has(about))return 'when_coming'
  if(t){
    if(asking.test(s)||only(s,things[t].words,small))return 'where_'+t
    if(/^(?:hear|play|listen)\b/.test(s))return 'tell_radio'
    if(leading.test(s))return /^(?:get|bring) me (?:a|some)\b/.test(s)?'about_'+t:'lead_'+t
    if(showing.test(s))return 'find_'+t
    // What Armstrong threw was the ring. Whoever throws now, throws stones. And the
    // foil is asked about its gold and its shine more than about anything else.
    return about&&strong.has(about)&&!['ring','foil'].includes(t)?'tell_'+about:'about_'+t
  }
  if(about)return 'tell_'+about
  if(h&&!/^why\b/.test(s))return 'when_'+h
  // How they got away again is the story of the upper half.
  if(/^how\b.*\b(?:they|he|the (?:crew|astronauts?|men))\b.*\b(?:back|home|away|off|up again)\b/.test(s))return 'about_eagle'
  return /^(?:what|why|how|who (?:put|left|made|built|used|set))\b.*\b(?:this|that|it|these|those)\b|^whats? (?:is )?there$/.test(s)&&!/\b(?:smell|taste|feel|felt|like|cost|they)\b/.test(s)?'near':null
}
