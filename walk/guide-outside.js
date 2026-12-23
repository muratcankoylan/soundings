// The companion stays at home while the visitor stands on the Moon. What the two
// of them can talk about by radio is written here once, for the page, the voice
// service and the tests. Every list is closed: an id that is not here is never
// passed on. The Moon is not loaded with the museum, so its ids are repeated
// here, and tests/guide-outside.test.js compares them with walk/moon. Only the
// places of the cameras come from there. It is a small list that still grows.
import {outside,clean,isSearch,nearly} from './guide-intent.js'
import {asides,family,tales} from './friend-talk.js'
import {portrait,poses,known as trust} from './moon/poses.js'
import {START,LANDING,LIFTOFF,lately,now,pastNoon,sunHeight,night,sinks,rises,dusk,daylight} from './day.js'
export {outside,LANDING,LIFTOFF,lately,pastNoon,sunHeight,night,daylight}

// Mission time in seconds. It began when the rocket left Florida.
const at=(h,m,s=0)=>h*3600+m*60+s,two=n=>String(n).padStart(2,'0')
// The museum lets that clock run on. It can be turned to this very minute, and
// then the Sun and whatever was left there are those of today: see day.js.
export const LIGHT=299792.458
const YEAR=365.25*86400
export const print=t=>Math.floor(t/3600)+':'+two(Math.floor(t/60)%60)+':'+two(Math.floor(t)%60)

// The hours that the clock can be turned to: see walk/moon/hours.js. 'say' goes
// with the turn of the clock and 'when' answers the question for the time.
const hour=(t,name,words,say,when,source)=>({t,name,words,say,when,source})
export const hours=Object.freeze({
  coming:hour(at(102,42,56),'the last minutes of the landing',/\b(last (?:few )?minutes|(?:land|fly|pilot|steer)(?:ing)?(?: down)? (?:eagle|it|her|the (?:lander|eagle|ship|(?:lunar )?module|spacecraft|landing))(?: (?:myself|by myself|alone|down))*|(?:land|fly) (?:myself|it myself|down|on the moon)|^land$|com(?:e|es|ing) down(?! the ladder)|(?<!after (?:the |their |its |eagles )?)landing(?! (?:site|pads?|gear|legs?|probe|feet))|final approach|(?:they|eagle|lander) crash(?:ed)?|(?:did|does|will|would|could|can|might) it (?:\w+ )?crash|(?:the )?way down|cockpit|(?:take|have|hold) the (?:stick|controls)|steer\w*|autopilot|1202|who (?:is|was) (?:flying|steering|landing|the pilot))\b/,
    'You’ll stand at Eagle’s left window on the way down. The voices are the tape, and you may take the stick.',
    'From 102:42 on. There was an alarm, Neil Armstrong took the stick and flew on over a crater, and at 102:45:40 Eagle stood.',
    'walk/moon/ride.js, NOTES. walk/moon/landing.js. walk/moon/frame.js, LANDING'),
  landed:hour(at(102,50),'the quiet after the landing',/\b((?:the year )?1969|land(?:ing(?! (?:site|pads?|gear|legs?|probe|feet))|ed|s)?|touch(?:es|ed)? ?down|arriv(?:al|ed?)|the (?:very )?(?:beginning|start)|first hour)\b/,
    'Long shadows, and nobody has opened the hatch yet. You have it all to yourself.',
    'Eagle landed at 102:45:40. That is the mission clock, which started when the rocket left Florida.',
    'walk/moon/frame.js, LANDING. Sun 10.7 degrees high: walk/moon/ephemeris.js'),
  step:hour(at(109,23,31),'the first step',/\b(first (?:foot)?steps?|(?:first|one) small step|giant leap|step(?:s|ped)? (?:off|onto|on the moon)|(?:com(?:es?|ing)|came|go(?:es|ing)?|went|climb(?:s|ed|ing)?) down the ladder|small step|first words|sets? foot|stepped|(?:touch|walk)(?:ed)? (?:on )?the (?:surface|ground|moon) (?:for the )?first(?: time)?|when did (?:he|neil|armstrong|neil armstrong|they) (?:first )?(?:touch|reach|walk on) the (?:surface|ground|moon))\b/,
    'Find the ladder, and listen.',
    'At about 109:24, six hours and 39 minutes after the landing. The tape and the transcript don’t agree on the second.',
    'Tape HR1.19 at 109:24:24.6 ±2.5 s, printed page 377 at 109:24:48'),
  camera:hour(at(109,57,24),'the television camera',/\b((?:(?:tv|television|video)(?: camera)?|camera) (?:(?:is|was|being) )*(?:carried|set up|moved|placed|panorama)|(?:carry|carried|carrying|set up|setting up|placing|moving|moved|placed) (?:out )?(?:the )?(?:tv|television|video)(?: camera)?|panorama)\b/,
    'Listen to them looking for a place for the television camera. It ends up in the north-west.',
    'It was carried out at about 109:57, half an hour after the first step.',
    'Transcript 109:57:30 to 109:59:05, printed pages 386 and 387. Its place: walk/moon/television.js'),
  flag:hour(at(110,10,1),'the flag',/\b(flag (?:is |was |being |goes |going |went |go |gets |got )*(?:up|raised|raising|planted|put up|set up)|(?:rais|plant|putt|put|sett|set)(?:e|ed|ing)?(?: up)? (?:of )?(?:the )?(?:american )?flag(?: up)?|flag (?:raising|ceremony|planting))\b/,
    'It’s up, a short walk from the ladder.',
    'It was up by 110:09:43. In that second Houston told Columbia so.',
    'Transcript 110:09:43. Its place: walk/moon/flag.js'),
  ways:hour(at(110,13,11),'the ways to walk',/\b(ways? (?:to|of) walk(?:ing)?|kangaroo(?: hops?)?|(?:try|trie[sd]|trying)(?: out)? (?:the |his |different )?(?:paces?|walking|ways|to walk)|(?:different )?paces|(?:the|their|them|him) (?:jumping|hopping)|how (?:did )?they (?:walk|move)(?:ed|d)?)\b/,
    'Buzz Aldrin tries one pace after another. Do it with him, if you like.',
    'At 110:13, in front of the television camera.',
    'Transcript 110:13:15 to 110:14:38, printed page 390'),
  washington:hour(at(110,16,6),'the call from Washington',/\b((?:how long (?:was|did) the )?(?:phone |telephone )?calls?(?: \w+)? (?:from|with|by) (?:washington|the (?:white house|president)|nixon)|how long (?:was|did) the call(?: last| take)?|president(?:s|ial)?(?: call| nixon| phone call| telephone call)?|nixon|washington|white house|(?:phone|telephone) call)\b/,
    'The President calls from the White House. It takes almost two minutes.',
    'At about 110:16. It lasted almost two minutes, and both of them stood in front of the camera for it.',
    'Transcript 110:16:30, printed page 391. Tape 110:16:28 to 110:18:21'),
  door:hour(at(110,42,33),'the big photograph in Shadow',/\b((?:photo(?:graph)?|picture|portrait|image)(?: that| which)? (?:i|(?:did|have) i) (?:came?|come|walk(?:ed)?|step(?:ped)?) (?:through|in|out of)|frame 5903|5903|(?:the )?(?:visor|famous) (?:photo(?:graph)?|picture|portrait|image|shot))\b/,
    'Frame 5903 was taken in this minute. It’s quiet, because the museum has no tape of it.',
    'Frame 5903 was taken at about 110:43. Whoever took it is in it too, very small, in the gold visor.',
    'AS11-40-5903, “the photographer reflected in his visor”. walk/moon/hours.js, door and kept'),
  instruments:hour(at(110,55,38),'the instruments',/\b((?:the )?(?:instruments|experiments|science)(?: (?:come|came|are|were|being) (?:carried |taken |set )?(?:out|up|down))?|(?:unpack|set)(?:s|ing|ting)?(?: up)? the (?:instruments|experiments))\b/,
    'The instruments are coming out of Eagle. In a few minutes they’ll stand in the south.',
    'They came out at about 110:55. By 111:01 a seismometer and a mirror stood in the south.',
    'Transcript 110:52:57, printed page 399. walk/moon/seismometer.js and reflector.js, TIMES'),
  wish:hour(at(111,24,32),'the wish for one jump',/\b(one jump(?: please)?|(?:the|houstons|their) wish|houston (?:asked|asks|wanted|wants) (?:for )?(?:one |a |them to |him to )?jump|jump (?:that )?houston (?:asked for|wanted)|end of the (?:moon ?)?walk)\b/,
    'Listen to the control room. Then jump, if you like.',
    'At 111:24. Somebody said it in the control room, and nobody passed it on.',
    'Tape 111:24:38. walk/moon/voices.js, One jump, please'),
  inside:hour(at(111,37,28),'the closing hatch',/\b((?:go(?:es|ing)?|went|are|were|climb(?:s|ed|ing)?|get(?:ting)?|got|come|came) back (?:in(?:side)?|into)(?! time)|back (?:inside|in the lander|into eagle)|(?:the )?hatch (?:is |was |being )?(?:clos(?:e|es|ed|ing)|shut)|clos(?:e|es|ed|ing) (?:of )?the hatch|closing hatch)\b/,
    'The boxes are up. In less than two minutes you’ll hear that the hatch is closed.',
    'The hatch was closed at 111:39:13, after two and a half hours outside.',
    'Transcript 111:36:33, printed page 408, the second box is unhooked, and 111:39:13, printed page 409. Tape HR1.18: “The hatch is closed and latched”. walk/moon/frame.js, HATCH and INSIDE'),
  before:hour(at(124,20),'liftoff',/\b(lift(?:s|ed|ing)? ?off|take(?:s|n)? ?off(?! (?:my|the|your|this))|took off|blast(?:s|ed)? ?off|launch(?:es|ed)?|depart(?:s|ed|ure)?|(?:they|them|eagle|crew) (?:leave|leaves|left)|left the moon|leav(?:e|es|ing) (?:the moon|again)|(?:fl(?:y|ew|ies) (?:away|home|off))|the (?:very )?(?:end|last hour))\b/,
    'Two minutes until Eagle leaves. The museum has no tape of it.',
    'Eagle left at 124:22:01. It had stood there for 21 hours and 36 minutes.',
    'walk/moon/frame.js, LANDING and LIFTOFF. walk/moon/hours.js, kept'),
  now:{get t(){return now()},name:'today',
    words:/\b(today|nowadays|these days|(?:the|to) present(?: day)?|this (?:very )?(?:minute|century)|(?:the year )?20[2-9]\d|(?:our|my|modern) (?:own )?times?)\b/,
    say:'The lower half of Eagle is still there, and so is the mirror. Lasers from the Earth still find it.',
    when:'The museum lets the mission clock run on. Today it stands at more than half a million hours, and the lower half of Eagle is still there.',
    source:'walk/moon/hours.js, today. Liftoff at 13:32 in Greenwich on 16 July 1969. The lower half from orbit: https://lroc.im-ldi.com/images/484. The mirror: International Laser Ranging Service'},
  // After today comes the next time that the Sun goes there or comes back. The clock runs
  // fast then: see twilight() in walk/moon/hours.js.
  twilight:{get t(){return dusk().from},name:'the next sunset or sunrise',
    words:/\b(?:(?:see|show|watch|make|turn|take|bring|go|jump|skip|move|wait|fast forward|travel|wind|set)\b(?:(?! (?:when|how|why)\b).)*\b(?:sun ?(?:set|rise)s?|dusk|dawn|nightfall|sun (?:go(?:es|ing)? down|com(?:es?|ing) up|set|rise)|(?:the|it|this|to|into) (?:night|dark|evening|morning))|(?:next|a|the) sun(?:set|rise))$/,
    get say(){return 'Eight hours pass in about a minute. Look '+(dusk().goes?'west, and watch the shadows. Without air there is no red in the sky.':'east. The highest things are lit first.')},
    get when(){return daylight(hours.now.t)},source:'walk/moon/hours.js, twilight. walk/moon/today.js, tonight. Without air: docs/tranquility.md'}
})

// Everything outside that a visitor can rest their eyes on, by the id that the
// parts in walk/moon give it: what it belongs to, what it is, and from when
// until when it is there. Whatever is not in this table stays unnamed.
export const spots=Object.freeze({
  'flag':['flag','the flag',at(110,9,43),LIFTOFF],
  'flag-light':['flag','the flag, with the Sun behind it',at(110,9,43),LIFTOFF],
  'flag-pole':['flag','the pole of the flag',at(110,9,43),LIFTOFF],
  'flag-fallen':['flag','the fallen flag',LIFTOFF,LIFTOFF+YEAR],
  'flag-today':['flag','the fallen flag',LIFTOFF+YEAR],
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
  'seismometer-wings':['seismometer','the eastern wing of the seismometer',at(111,6,25)],
  'seismometer-aerial':['seismometer','the aerial of the seismometer',at(111,0)],
  'seismometer-heaters':['seismometer','the heaters of the seismometer',at(111,0)],
  'seismometer-needle':['seismometer','the trace of your own footsteps',at(111,0),LIFTOFF+86400],
  'solar-wind':['sheet','the solar wind sheet',at(110,3,20),at(111,20,25)],
  'solar-wind-shade':['sheet','the word on the solar wind sheet',at(110,3,20),at(111,20,25)],
  'solar-wind-staff':['sheet','the bare staff of the solar wind sheet',at(111,21,20),LIFTOFF],
  'bare-staff-fallen':['sheet','the bare staff of the solar wind sheet',LIFTOFF],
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
  // Prints of the crew that were measured on their photographs: walk/moon/company.js.
  'prints-photograph':['bootprints','the group of prints from the photograph',at(110,42,33)],
  'print-between':['bootprints','a print made between two photographs',at(110,42,33)],
  'print-armstrong':['bootprints','a print that must be Neil Armstrong’s',at(109,39,46)],
  'prints-pairs':['bootprints','a row of prints, two by two',at(110,15,22)],
  'print-eight':['bootprints','a print that eight photographs show',at(110,33,53)],
  'prints-between':['bootprints','a row made between two photographs',at(111,6,40)],
  // What was thrown out, and what the start left: walk/moon/left.js.
  'packet':['packet','the small packet',at(111,37,12)],
  'backpack':['backpack','a backpack',at(114,14)],
  'backpack-second':['backpack','the other backpack',at(114,14)],
  'overshoes':['boots','the bag with the overshoes',at(114,14)],
  'air-filter':['filter','a used air filter',at(114,14)],
  'porch-piece':['scrap','a piece that stayed on the porch',at(114,14),LIFTOFF],
  'torn-film':['film','a piece of torn film',LIFTOFF],
  'deck':['deck','the deck where the upper half stood',LIFTOFF],
  // Nobody draws the two of them. These places move with the clock, to where each
  // of them was at that second: walk/moon/company.js.
  'armstrong':['neil','the place where Neil Armstrong was at this second',at(109,19,18),at(111,38,39)],
  'aldrin':['buzz','the place where Buzz Aldrin was at this second',at(109,40,24),at(111,27,31)],
  // They carry no label, but the place knows where they are: see 'unlabelled' in
  // walk/moon/scenes.js.
  'crater':['crater','the crater in the east'],
  'way-back':['way','the photograph that leads home']
})

// The same things as a visitor names them. 'of' lists the spots in the order in
// which they are looked for. 'lies' tells where, for an hour that is not now.
const thing=(name,words,of,about,source,lies='',own={})=>({name,words,of,about,source,lies,...own})
export const things=Object.freeze({
  foil:thing('the gold foil',/\b(?:gold\w*(?! visor)|amber|(?:shiny|crumpled) (?:stuff|skin|paper|wrapping)|wrapp(?:ed|ing)|foil (?:on|around) (?:the )?(?:eagle|lander|legs?|module))\b/,['bell'],
    'It isn’t gold. It’s thin amber film, and it shines because it mirrors the Sun.','walk/moon/foil.js. AS11-40-5872, 5900 and 5915','around the lower half of Eagle'),
  way:thing('the photograph that leads home',/\b(?:way (?:back|home|out|in)|exit|portal|gate|(?:photo(?:graph)?|picture|frame) (?:that leads home|(?:beside|next to|near) eagle)|(?:photo(?:graph)?|picture|frame|door|place)(?: (?:that |which |where )?i (?:came|walked|stepped) (?:through|in|out)| home| back)|back to the (?:photo(?:graph)?|picture|frame|door))\b|^(?:the )?door$|^where(?: is|s) the door$/,['way-back'],
    'Walk into it and you’re back in Shadow. Or say “bring me home”.','walk/moon/index.js, comeIn','beside Eagle'),
  painted:thing('the painted flag',/\b(?:painted flag|flag (?:on|painted on) (?:the )?(?:side|lander|eagle))\b/,['flag-plate'],
    'It’s painted on the half of Eagle that stayed behind.','AS11-40-5872'),
  case:thing('the case of the flag',/\b(?:(?:long |flag )case|case (?:of|for) the flag)\b/,['flag-case'],
    'The flag travelled in it, rolled up, beside the ladder.','NASA CR-188251. AS11-40-5866'),
  cable:thing('the television cable',/\b(?:(?:tv |television |camera )?(?:cable|wire|cord))\b/,['television-cable'],
    'It kept the curl of its reel. At about 110:22 Neil Armstrong was told that he stood on it.','Transcript 110:21:24, printed page 393, the end of what Buzz Aldrin says there'),
  stick:thing('the walking-stick camera',/\b(?:walking ?stick(?: camera)?|stick with (?:a|the) (?:box|camera)|stereo(?:scopic)? camera|close ?up camera|(?:camera|thing|box) on (?:the|a|that|this) stick)\b|^(?:the |a |this |that )?stick$/,['stereo-camera-1','stereo-camera-2','stereo-camera-3','stereo-camera-4'],
    'Pressed on the soil, it took pairs of pictures of a patch no wider than a hand.','Apollo 11 close-up stereo camera, 72 by 83 mm. AS11-40-5931','',
    {when:'It stood there from 110:55 to 111:23, in four places.'}),
  flag:thing('the flag',/\b(?:flags?|flagpole|stars and stripes)\b/,['flag','flag-fallen','flag-today'],
    'The rod along the top would not pull out all the way, so the cloth kept its folds. It looks like wind, and there is none.','Transcript 110:10:16, printed page 390. AS11-40-5905','ten metres north-west of Eagle'),
  sheet:thing('the solar wind sheet',/\b(?:solar ?wind(?: \w+)?|foil|sheet|(?:bare )?staff|swiss (?:experiment|flag))\b/,['solar-wind','solar-wind-staff','bare-staff-fallen'],
    'For 77 minutes its foil caught atoms that the Sun blows out. Then it was rolled up and taken home.','Geiss and others, Space Science Reviews 110, 2004. AS11-40-5873','nine metres north-west of Eagle'),
  seismometer:thing('the seismometer',/\b(?:seism\w*|sesm\w*|siesm\w*|(?:moon|earth) ?quakes?(?: \w+)?|instruments?|experiments?)\b/,['seismometer'],
    'It could feel a footstep. It listened to the Moon for three weeks.','AS11-40-5946 to 5953. Geoscience Australia, seismic recording of the first Moon walk','28 metres south of Eagle'),
  mirror:thing('the mirror for lasers',/\b(?:(?:laser )?(?:mirrors?|reflectors?|retro ?reflectors?)(?: for (?:the )?lasers?)?|lasers?(?: ranging)?)\b/,['reflector'],
    'A hundred corners of glass. A laser beam from the Earth comes back the way it came, and it’s still used.','AS11-40-5952. International Laser Ranging Service','21 metres south of Eagle'),
  television:thing('the television camera',/\b(?:(?:tv|television|video|t v) ?(?:cam(?:era)?)?|telly|(?<!my |stereo |up )cameras?)\b/,['television','television-table'],
    'Most of what people saw at home came through this camera.','Transcript 109:58:02 to 110:02:53, printed pages 386 to 388. AS11-40-5907','25 metres north-west of Eagle'),
  plaque:thing('the plaque',/\b(?:plaques?|inscription|metal (?:plate|sign)|sign (?:on|at|under) the (?:ladder|leg|lander|eagle))\b/,['plaque'],
    'Here men from the planet Earth first set foot upon the Moon, it says. It was read aloud, but not on a tape that we have.','AS11-40-5899. Read at 109:52:40, between two tapes. Its cover: walk/moon/lander-lower.js','on the leg with the ladder',
    {when:'The cover came off at 109:52.',gone:'is still under its cover at this hour'}),
  ladder:thing('the ladder',/\b(?:ladder|rungs?|stairs|steps of the ladder)\b/,['ladder'],
    'Nine rungs, and the lowest hangs about a metre above the ground. The way back up takes a jump.','Measured on AS11-40-5862 and 5899. Transcript 109:23:11, printed page 377'),
  table:thing('the equipment table',/\b(?:(?:equipment |tool |work ?)(?:table|shelf|bench)|mesa|shelf)\b/,['table'],
    'It folded down from the side. Tools, sample boxes and the television camera travelled on it.','Transcript 109:21:18. AS11-40-5872','on the side of Eagle'),
  ring:thing('the little ring',/\b(?:(?:the|a|an|this|that|his|metal|small|little|oval) ring(?! (?:round|around|of light))|hoop|sampler|(?:sample|soil) bag|(?:neil|armstrong|he) (?:threw|throws?))\b|^ring$/,['sampler-ring'],
    'It held open the bag for the first soil. Neil Armstrong threw it away, and said how far one can throw things up there.','AS11-40-5864. Transcript 109:36:08. That it is this ring: walk/moon/tools.js','near the ladder',
    {when:'It lies there from 109:36 on.'}),
  bag:thing('the bag of rubbish',/\b(?:rubbish|trash|garbage|waste|bag)\b/,['jettison-bag'],
    'Empty food packets and other waste. Even there somebody had to take it out.','Place measured on AS11-40-5872 and 5927','under Eagle'),
  core:thing('the core tube',/\b(?:core (?:tube|sample)s?|drill)\b/,['core-tube'],
    'It was driven fifteen to twenty centimetres into the ground. The blows left dents in its handle.','NASA SP-214. AS11-40-5963','near the solar wind sheet'),
  strip:thing('the red and white strip',/\b(?:red (?:and|or) white (?:strip|thing|tape)|strip)\b/,['strip'],
    'It lies there in several photographs. I’ve found no word about what it was.','AS11-40-5948 to 5953','near the instruments',
    {when:'It lies there from 111:02 on.'}),
  probe:thing('the broken probe',/\b(?:probe|(?:(?:broken|bent|thin|long|metal) )?rod)\b/,['probe'],
    'A rod like this touched the Moon before the feet did. Three legs had one, and nobody knows which was the first. This one broke off and was bent back up.','Transcript 109:46:30. AS11-40-5865. Apollo 11 Mission Report, appendix A.2.1'),
  engine:thing('the engine',/\b(?:engine|nozzle|bell(?! camera)|blast crater|exhaust|(?:under|below|beneath|underneath) (?:the )?(?:eagle|lander|(?:lunar )?module|lm|lem|space ?(?:ship|craft)))\b/,['bell'],
    'It left no crater, only ground swept clean by its exhaust.','Transcript 109:25:45. AS11-40-5921'),
  thrusters:thing('the thrusters',/\b(?:thrusters?|small rockets|nozzles)\b/,['thrusters'],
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
  lettering:thing('the name on the side',/\b(?:united states|(?:name|letters|writing|words?|written) on (?:the )?(?:side|lander|eagle))\b/,['united-states'],
    'The name of the country, in black letters on white, beside the ladder.','AS11-40-5863 and 5894'),
  pad:thing('a foot pad',/\b(?:(?:foot|landing) ?pads?|pads?|(?:landing )?(?:legs?|gear))\b/,['pad'],
    'Eagle stands on four legs. Their pads sank only a few centimetres into the soil.','Apollo 11 Mission Report, section 11. AS11-40-5920. walk/moon/lander-lower.js'),
  eagle:thing('Eagle',/\b(?:eagle|lander|(?:top|upper|bottom|lower) (?:half|part|stage)|ascent stage|(?<!command )module|lm|lem|space ?(?:ship|craft))\b/,['bell'],
    'Two of them landed in it. The upper half flew away at 124:22, and the lower half is still there.','walk/moon/frame.js, LIFTOFF. AS11-40-5872'),
  crater:thing('the crater in the east',/\b(?:craters?|little west)\b/,['crater'],
    'It’s about thirty-five metres wide. One of them ran over to it near the end of the walk.','walk/moon/land.js, Little West, measured in AS11-40-5954 to 5961','seventy metres east of Eagle, toward the Sun'),
  packet:thing('the small packet',/\b(?:packets?|packages?|olive branch|medals?|(?:silicon )?dis[ck]|(?:patch|keepsakes?)(?! of)|messages? (?:from|of) .*(?:countries|world|leaders|earth))\b/,['packet'],
    'In it are a disc with messages from 73 countries, a gold olive branch, and keepsakes for five people who had died.','Lunar Surface Journal, EASEP Deployment and Closeout: walk/moon/left.js','at the foot of the ladder',
    {when:'It lies there from the last minutes of the walk on, at 111:37.'}),
  backpack:thing('a backpack',/\b(?<!my )(?:back ?packs?|rucksacks?)\b/,['backpack','backpack-second'],
    'It gave air, water and radio for the walk. Later both packs were thrown out of the hatch, to save weight. The seismometer felt each of them fall.','Transcript 114:18:31, printed page 422. walk/moon/left.js','at the foot of the ladder',
    {when:'They were thrown out at about 114:14.'}),
  boots:thing('the bag with the overshoes',/\b(?:overshoes?|(?<!my )(?:boots|shoes)(?! ?(?:prints?|marks?)))\b/,['overshoes'],
    'The overshoes that made the prints. They were thrown out in a bag, and never went home.','NASA, 50 Years Ago: One Small Step, One Giant Leap: walk/moon/left.js','at the foot of the ladder',
    {when:'It was thrown out at about 114:14.'}),
  filter:thing('a used air filter',/\b(?:(?:air )?filters?|canisters?|cartridges?)\b/,['air-filter'],
    'It cleaned the air in the cabin. Buzz Aldrin told Houston that it lies in front of a leg of Eagle.','Transcript 123:31:52, printed page 453. walk/moon/left.js','at the foot of the ladder',
    {when:'It was thrown out at about 114:14.'}),
  scrap:thing('a piece that stayed on the porch',/\bporch\b/,['porch-piece'],
    'It belonged to a bag that they threw out. This piece did not make it over the edge.','Neil Armstrong, debriefing of 1969: walk/moon/left.js'),
  film:thing('a piece of torn film',/\b(?:torn|shreds?|scraps?|debris|litter|pieces? of (?:the )?(?:foil|film|eagle|lander))\b/,['torn-film'],
    'Neil Armstrong saw pieces of the lander fly out “in all directions, usually for great distances” when they left. Where each one lies is a guess.','Transcript 137:18:02, printed page 512. walk/moon/left.js','all around Eagle'),
  deck:thing('the deck where the upper half stood',/\b(?:deck|top of (?:the )?(?:lower half|descent stage|eagle|lander))\b/,['deck'],
    'From orbit it’s more than five times as bright as the ground. The shreds on it are a guess.','Lunar Reconnaissance Orbiter Camera team, High Noon at Tranquility Base: walk/moon/left.js','on the lower half of Eagle'),
  bootprints:thing('the group of prints from the photograph',/\b(?:foot ?|boot ?)?(?:prints?|steps?|marks?) (?:from|in|on|of) (?:the |this |that )?(?:big |large |famous )?(?:photo(?:graph)?|picture|image)\b/,['prints-photograph'],
    'More than four hundred boot prints were measured on the crew’s photographs, and lie where these show them. The museum drew the others.','walk/moon/bootprints.js, measured on AS11-40-5869 to 5970','north of Eagle'),
  neil:thing('Neil Armstrong',/\b(?:neil(?: armstrong)?|armstrong)\b/,['armstrong'],
    'The museum doesn’t draw him. His prints come at the second in which he made them.','docs/tranquility.md, The crew. walk/moon/crew.js and company.js'),
  buzz:thing('Buzz Aldrin',/\b(?:buzz(?: aldrin)?|aldrin)\b/,['aldrin'],
    'The museum doesn’t draw him. His prints come at the second in which he made them.','docs/tranquility.md, The crew. walk/moon/crew.js and company.js')
})
// They are asked for like things, but nobody stands there.
export const people=['neil','buzz']

// Questions that belong to the place and not to one thing. A text may need the
// clock, the distance, or whether there are keys.
const thousands=n=>String(Math.round(n/1000)*1000).replace(/\B(?=(\d{3})+$)/g,',')
// The rocket left at 13:32 in Greenwich on 16 July. Houston was five hours behind,
// and in winter it is six.
export function houston(t){
  const d=lately(t)?new Date():new Date(START+t*1000),p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Chicago',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(p=>[p.type,p.value])),h=+p.hour
  return (h%12||12)+':'+p.minute+(h<12?' in the morning':h<18?' in the afternoon':h<21?' in the evening':' at night')+', '+p.day+' '+p.month+' '+p.year
}
const topic=(words,text,source,offer)=>({words,text,source,...(offer?{offer}:{})})
// What the visitor has done out there: numbers from walk/outside.js, and whether a
// trail or a photograph came with the address. Nothing here means that nobody knows
// of any. See 'deeds' in guide-abroad.js, which fills it in.
const nobody=Object.freeze({leap:0,stone:0,home:0,pictures:0,steps:0,trips:0,flown:false,trail:false,photo:false})
const some=(n,one)=>n+' '+one+(n===1?'':'s'),counted='No One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve'.split(' ')
const throwing=({touch,clock})=>lately(clock)?'Today every stone stays where it lies. Go back to 1969, and you can pick one up and throw it.':touch?'Look down at a small stone, and the button at the bottom picks it up. Then look up, and it throws the stone.':'Look down at a small stone and press E. Then look up, hold E and let go to throw it.'
const full='All twelve on your film are taken. The pause page saves them, or puts in a new film.'
// How high a leap goes that takes so many seconds and ends as low as it began.
const height=t=>Math.round(1.622*t*t/8*10)/10
const pause=touch=>touch?'Touch “Pause” at the top left':'Press Escape'
// Safari, and so every browser on an iPhone, forgets a page after seven days without a visit.
const weekly=()=>!!globalThis.GestureEvent
// One of the missions, read aloud, with or without “How do I” before it.
const line=(...ways)=>new RegExp('^(?:(?:and|so) )?(?:(?:how (?:do|can|could|should) (?:i|we|you)|how to|what (?:does|is|are|do you mean by)|(?:tell|show) me how to) )?(?:'+ways.join('|')+')(?: (?:mean|please|out there|out here|on the moon))*$')
const asked=(...ways)=>new RegExp('^(?:(?:and|so) )?(?:how (?:do|can|could|should) (?:i|we|you)|how to|what does|(?:tell|show) me how to) (?:'+ways.join('|')+')(?: (?:mean|please|out there|out here|on the moon))*$')
const arrows=touch=>touch?'The arrows beside the clock turn it':'The square brackets turn the clock'
const them='(?:neil(?: armstrong)?|armstrong|buzz(?: aldrin)?|aldrin|(?:michael |mike )?collins)',crowd='(?:they|the (?:crew|astronauts?|men|three|others)|'+them+'|he)'
// A photograph by its name or by its last four digits, and whose hands held the camera.
const poseOf=id=>poses.find(p=>p.id===id||p.id.endsWith('-'+id)),hands={A:'Neil Armstrong',B:'Buzz Aldrin'}
export const topics=Object.freeze({
  // The missions are an offer. This is how somebody gets rid of one, or of all of them.
  skip:topic(/^(?:(?:and|so|ok|okay|please|can you|could you|can i|could i|how (?:do|can|could) i|lets|i (?:want|would like) to) )*(?:(?:skip|leave out|get rid of|turn off|switch off|stop|hide|close|remove|cancel|quit|end)(?: \w+){0,2} (?:missions?|tasks?|card|box)|(?:skip|leave out) (?:it|this(?: one)?|that(?: one)?)|(?:put|take) (?:the|this|these|all|my)(?: \w+)? (?:missions?|tasks?|card|box) away|(?:i )?(?:(?:dont|do not) (?:want|like|need)(?: \w+){0,3}|hate(?: \w+)?) (?:missions?|tasks?)|(?:no|without)(?: more)? (?:missions?|tasks?)|(?:just )?walk freely)(?: (?:please|away|off|any ?more|now|for now|at all))*$/,
    ({touch})=>touch?'“Skip” on the card leaves this one out, and it comes again at the end. Behind “Missions” you can put all of them away and walk as you like.':'N leaves this one out, and it comes again at the end. M shows all of them, and there you can put them away and walk as you like.','walk/moon/missions.js, next() and away()'),
  // How one of the missions is done, where nothing else here says it. The
  // other lines are answered by jump, pins, pictures, stone, word, earth and fly:
  // see 'ways' in guide-abroad.js.
  closely:topic(line('look (?:closely )?at (?:the |these )?(?:six|6) things(?: closely)?','(?:the )?(?:six|6) things(?: to look at)?'),
    'Walk up to Eagle, the flag or an instrument, and rest your eyes on one part of it. A line says what it is, and how that is known. Every new part counts, and with six the mission is done.','walk/moon/labels.js. walk/moon/checklist.js, label'),
  shake:topic(line('(?:shake|move|rattle|wake)(?: up)? the (?:seismometer|seismograph)','make the (?:seismometer|seismograph|needle)s? (?:move|shake|jump|work)'),
    ({clock})=>lately(clock)?'Today it is silent. Go back to 1969, walk up to it in the south, and a paper beside it draws your steps.':
      (clock<at(111,0)?'It comes out at 111:00, so turn the clock on first. Then walk':'Walk')+' up to it in the south, close enough to read it. A paper comes up and draws every step of yours. A jump shakes it more.','walk/moon/drum.js and seismometer.js, feel(). walk/moon/scenes.js, step'),
  tune:topic(new RegExp('^hear the real radio(?: of 1969)?$|'+asked('(?:hear|listen to|get|find|turn on|switch on|play|start) the (?:real |old |original )?(?:radio|tapes?|voices?|recordings?)(?: of (?:1969|that day))?').source),
    ({touch,clock})=>(lately(clock)?'Today there is nothing to hear. ':'')+'The voices begin by themselves in every minute that has a tape. '+arrows(touch)+' to another hour. The first step has one. Shall I turn the clock there?','walk/moon/radio.js. walk/moon/hours.js, kept','hour_step'),
  wished:topic(line('(?:make|do|jump) (?:the|that) (?:one )?jump(?: (?:that )?houston (?:wanted|asked for|wished for))?(?: at [\\d ]+)?','(?:the )?jump (?:that )?houston (?:wanted|asked for)(?: at [\\d ]+)?'),
    ({touch})=>'Be there at 111:24. A voice in the control room wishes for one jump, and nobody passes it on. Make yours before 111:27, with '+(touch?'a short tap':'Space')+'. Shall I turn the clock there?','walk/moon/scenes.js, WISH. Tape 111:24:38','hour_wish'),
  east:topic(new RegExp('^run to the crater in the east$|'+asked('(?:run|go|walk|get|come) (?:over )?to the (?:(?:big|little|eastern|east|little west) )?crater(?: in the east)?').source),
    ({touch})=>'It’s about seventy metres from Eagle. Walk with the Earth behind you, until the ground falls away. '+(touch?'The further you drag on the left, the faster you go.':'Hold Shift, and you run.'),'walk/moon/ground.js, Little West. walk/moon/ephemeris.js: the Earth hangs in the west'),
  leaving:topic(new RegExp('^be there when eagle (?:leaves|lifts off|takes off)$|'+asked('(?:be there when|see|watch) (?:eagle|her|it) (?:leaves?|leaving|lifts? off|takes? off)','(?:turn|set|put|move|wind) the (?:mission )?clock (?:on )?to (?:the )?(?:lift ?off|launch|take ?off|start)').source),
    ({touch})=>(touch?'The arrow to the right of the clock turns it on':'The key ] turns the clock on')+', from hour to hour, until it says “Before liftoff”. That is two minutes before Eagle leaves. Shall I turn the clock there?','walk/moon/hours.js, before. walk/moon/frame.js, LIFTOFF','hour_before'),
  // What people say to a friend, wherever they are, is looked up before anything
  // about the Moon. Somebody who cannot breathe is not asking about the air there.
  harm:topic(asides.harm.ask,
    asides.harm.text,'host. The same words as at home: walk/friend-talk.js'),
  trust:topic(asides.trust.ask,
    asides.trust.text,'host. The same words as at home: walk/friend-talk.js'),
  lost:topic(asides.lost.ask,
    asides.lost.text,'host. The same words as at home: walk/friend-talk.js'),
  flash:topic(asides.flash.ask,
    asides.flash.text,'docs/tranquility.md: nothing flashes more than three times a second. The rest: host'),
  motion:topic(asides.motion.ask,
    ({touch})=>'Then take a break. '+pause(touch)+', and everything stops. That page can also turn the motion down. If it doesn’t pass, tell somebody near you.','host. walk/index.html, “Reduce motion” on the pause page'),
  calm:topic(asides.calm.ask,
    ({touch})=>pause(touch)+'. “Reduce motion” is on that page.','walk/index.html, the pause page'),
  kids:topic(asides.kids.ask,
    asides.kids.text,'host. The same words as at home: walk/friend-talk.js'),
  free:topic(asides.free.ask,
    asides.free.text,'walk/index.html: the only field that asks for anything is the code for the voice'),
  game:topic(asides.game.ask,
    asides.game.text,'host. The same words as at home: walk/friend-talk.js'),
  headset:topic(asides.headset.ask,
    asides.headset.text,'walk/body.js: keys, mouse, touch and a game controller, and nothing else'),
  pad:topic(asides.pad.ask,
    asides.pad.text+' The lowest button jumps.','walk/body.js, gamepad()'),
  slow:topic(asides.slow.ask,
    asides.slow.text,'walk/pace.js. The advice: host'),
  blank:topic(asides.blank.ask,
    asides.blank.text,'host. The same words as at home: walk/friend-talk.js'),
  code:topic(asides.code.ask,
    asides.code.text,'guide-server/README.md, Invite a visitor'),
  others:topic(asides.others.ask,
    'It’s only you out there, and me on the radio. Nobody else sees where you walk.','host. Where somebody walks goes nowhere: walk/outside.js'),
  reader:topic(asides.reader.ask,
    'A screen reader reads what I write. Ask what is near you, or for an hour with a tape, like “the first step”.','walk/index.html: my line and my answer have the role “status”'),
  bigger:topic(asides.bigger.ask,
    ({touch})=>touch?'The settings of your browser can make my words bigger.':'Your browser can do that. Hold Ctrl, or Command on a Mac, and press plus.','host'),
  pointer:topic(asides.pointer.ask,
    asides.pointer.text,'walk/body.js: Escape gives the pointer back'),
  full:topic(asides.full.ask,
    asides.full.text,'host'),
  // Who that is, whose boots and whose shadow they see.
  self:topic(/^(?:(?:and|so|wait|but) )*(?:(?:what|which suit) (?:am i|do i) (?:wearing|wear|look like)|(?:am i|do i) (?:wearing|wear|have|got) (?:a |an |the |any )?(?:space ?suit|suit|body|hands|legs|feet|boots|gloves)(?: on)?|(?:why )?(?:cant|can|cannot|dont|do) i (?:not )?see my (?:own )?(?:hands?|feet|foot|legs?|arms?|body|boots?|gloves?|face|suit)|i (?:cant|cannot|dont) see my (?:own )?(?:hands?|feet|legs?|arms?|body)|(?:where (?:are|is)|wheres) my (?:own )?(?:hands?|feet|foot|legs?|arms?|body|boots?|gloves?|face)|(?:is|are) (?:that|this|those|these) my (?:own )?(?:hands?|feet|foot|legs?|arms?|body|boots?|gloves?|suit)|(?:whose|what) (?:hands?|legs?|arms?|gloves?) (?:is|are) (?:that|this|those|these)|what (?:is|are) (?:that|this|those|these) (?:hands?|legs?|arms?|gloves?)|why (?:is|are) there (?:an? )?(?:arms?|hands?|gloves?|legs?)\b.*|(?:who|which (?:astronaut|one|man|person)|what) am i(?: supposed to be| playing)?|(?:(?:can|could|may) i (?:be|play)|let me (?:be|play)|(?:i want to )?play)(?: as)? (?:neil|armstrong|neil armstrong|buzz|aldrin|buzz aldrin|collins|michael collins|an astronaut)|am i (?:playing |supposed to be |one of )?(?:an astronaut|the (?:astronauts?|crew)|them|neil|armstrong|neil armstrong|buzz|aldrin|buzz aldrin|collins|michael collins|a (?:man|woman|boy|girl|ghost|robot|person|human)\b.*)(?: or (?:am i )?(?:neil|armstrong|buzz|aldrin|collins|the other one))?)(?: (?:now|here|out here|right now))*$/,
    'You’re yourself, in a suit like theirs without a name on it. Look down, and you see your boots.','walk/moon/suit.js: the visitor is nobody of the crew, with no name. walk/moon/hands.js'),
  shade:topic(/^(?:(?:and|so|wait|but) )*(?:(?:do|will|can|why do|why dont|dont) i (?:have|throw|cast|make|see) (?:a|any|my|my own|no) shadow|i (?:cant|cannot|dont) (?:see|have) (?:my|a|any)(?: own)? shadow|(?:is|was) (?:that|this) (?:my|me)(?: own)? shadow|(?:where is|wheres|whats|what about|show me|look at|i see) my (?:own )?shadow|whose shadow (?:is|was) (?:that|this|it)|my (?:own )?shadow)(?: (?:now|here|out here|there|on the ground))*$/,
    ({clock})=>lately(clock)&&night(clock)?'It’s night there now, and the only lamp is the Earth. Turn your back to it.':
      'Turn your back to the Sun, and your shadow lies in front of you. It wears a suit like theirs, with the pack on its back.','walk/moon/suit.js. Tonight: walk/moon/sun.js, where the Earth takes the Sun’s place'),
  // The Sun of the museum hurts nobody. A child may try it with the other one.
  sunlook:topic(/^(?=.*\b(?:can|may|could|should|safe|dangerous|bad|ok|okay|allowed|what (?:happens )?if)\b).*\b(?:look|looking|stare|staring) (?:straight |right |directly )?(?:at|into|in|to) the sun\b/,
    'Out there you can, it’s only a picture on your screen. Never look into the real one.','host'),
  president:topic(/^(?:and )?(?:(?:who|which)\b(?!.*\b(?:doctor|you|moon|sent|send|wanted|promised|decided|started|idea|(?:called|rang|phoned) (?:it|this|that|these|those|the))\b).*\b(?:president|nixon|called|phoned|rang|on the (?:tele)?phone)\b|what (?:did|does) (?:the )?(?:president|nixon|president nixon|white house) (?:say|want|tell)\b|why (?:did|would|does|was)\b.*\b(?:president|nixon|white house|washington)\b.*\b(?:call\w*|phon\w*|ring|rang|talk\w*|speak\w*)\b|(?:where|is|was)\b(?!.*\b(?:call\w*|phon\w*|ring|rang)\b).*\b(?:president|nixon)\b|(?:tell me )?(?:(?:a fact|something|more) )?about (?:the )?(?:president|nixon)\b)/,
    'That was President Nixon. He rang from the White House to say how proud they all were. Shall I turn the clock there?','Transcript 110:16:09 to 110:18:21, printed pages 391 and 392','hour_washington'),
  well:topic(asides.well.ask,
    ({touch})=>'Then take a break. '+pause(touch)+', and everything stops. If it doesn’t pass, tell somebody near you.','host. walk/index.html, the pause page'),
  menu:topic(asides.menu.ask,
    ({touch})=>pause(touch)+'. That page has the settings, and everything waits for you.','walk/index.html, the pause page'),
  rest:topic(asides.rest.ask,
    ({touch})=>'Then take a break. '+pause(touch)+', and everything waits for you.','host. walk/index.html, the pause page'),
  guest:topic(asides.guest.ask,
    asides.guest.text,'host'),
  recall:topic(asides.recall.ask,
    asides.recall.text,'host. walk/friend-walk.js: the walk is kept in the page only'),
  ouch:topic(asides.ouch.ask,
    asides.ouch.text,'host'),
  deep:topic(asides.deep.ask,
    asides.deep.text,'host'),
  dream:topic(asides.dream.ask,
    asides.dream.text,'host'),
  memory:topic(asides.memory.ask,
    asides.memory.text,'host. The same words as at home: walk/friend-talk.js'),
  // Said only while somebody tells of that day. No sentence asks for it.
  told:topic(/(?!)/,
    ({last})=>last===tales[0]?tales[1]:tales[0],'host. The same words as at home: walk/friend-talk.js'),
  sad:topic(asides.sad.ask,
    asides.sad.text,'host. walk/friend-talk.js'),
  love:topic(asides.love.ask,
    'I’m glad you’re on the line.','host'),
  cheer:topic(asides.cheer.ask,asides.cheer.text,'host. walk/friend-talk.js'),
  birthday:topic(asides.birthday.ask,asides.birthday.text,'host. walk/friend-talk.js'),
  record:topic(asides.record.ask,
    'What you type stays on this page. Only a voice call leaves it: what you say then goes to OpenAI, until you choose End.','walk/index.html, the words above “Start voice”'),
  imitate:topic(asides.imitate.ask,
    asides.imitate.text,'host. walk/friend-talk.js, docs/companion.md'),
  hoax:topic(/^my (?:\w+ ){1,2}(?:doesnt|dont|does not|do not|didnt|never) (?:believe|believed) (?:it|this|that|in (?:it|the moon landing))\b.*$|\b(?:says?|said|thinks?|believes?|claims?|told (?:me|us))(?: that)? (?:it|this|that|they|everything|the (?:moon )?landings?|apollo(?: 11| eleven)?)(?: all)? (?:was|is|were|are)(?: (?:all|just|only))* (?:faked?|a (?:hoax|lie|fake)|staged|not real|made up|photoshopped)\b|\b(?:hoax\w*|conspirac\w*|kubrick|hollywood|area 51|staged|(?:film|shot|mad|record)(?:ed|e) (?:in|on|at) (?:arizona|nevada|new mexico|texas|california|florida|iceland|hawaii|(?:a|the) (?:desert|movie|film)|(?:the )?earth)|(?:a|the|in|film|movie|tv) studio|photo ?shop\w*|(?:they|we|nobody|no ?one|people|humans?|man|men|nasa|(?:the )?americans?|neil|armstrong) never (?:\w+ )?(?:went|landed|walked|been|flew|set foot)(?! (?:back|again|down|out|inside))|never (?:even )?(?:happened|took place)|how (?:do|can) (?:we|you|i|people|they|anybody) (?:know|prove|be (?:so )?sure)\b.*\b(?:they|it|this|people|men|landing|anybody)\b.*\b(?:there|real\w*|happened|landed|went|true|took place)|(?:they|nasa|it all|(?:the )?americans?) (?:\w+ )?(?:faked|lied)|^(?:did|are|were|do|does|why (?:did|do|would)) (?:they|nasa|neil|armstrong|buzz|aldrin|the (?:crew|astronauts?|americans?|government)) (?:\w+ )?(?:lie|lying|fake)(?: (?:it|about (?:it|this|that)|to (?:us|me|everyone|everybody)))?$)\b|^(?:so |but |and )?(?:did|have|has) (?:they|people|we|humans?|man|men|any(?:one|body)|some(?:one|body)|neil|armstrong|neil armstrong|buzz|the (?:crew|astronauts?|americans)|americans|nasa) (?:(?:really|actually|truly|ever) (?:lands?|go|walk|get|been|be|set foot|stand|fly|make it|come|reach)\b(?!.*\b(?:back|again|home)\b).*|land on the moon.*|go to the moon|been (?:to|on) the moon|walk on the moon)$|^(?:was|were|is|are) (?:the )?(?:(?:whole |entire )?(?:moon ?)?landings?|apollo(?: 11| eleven)?|(?:whole |entire )?mission)\b.*\b(?:real|faked?|true|filmed|a lie|made up)\b|^(?:was|were) (?:it|that|this|they|all (?:of )?(?:this|that|it))(?: all)? (?:really |actually )?(?:real|faked?|true|a lie|made up|here|on the moon)$|^(?:(?:can|could) you )?prove (?:that |to me )*(?:they|it (?:was|really|happened)|people|we|any(?:one|body)|some(?:one|body)|the landing)\b/,
    'They were there. The mirror that they left still sends laser light back to the Earth. What you walk on is the museum’s copy.','AS11-40-5952. International Laser Ranging Service. docs/tranquility.md, Honesty'),
  felt:topic(new RegExp('\\b(?:were|was|did|do|does|is|are) (?:'+crowd+'|you think '+crowd+')\\b.*\\b(?:scared|afraid|frighten\\w*|nervous|worried|happy|excited|sad|lonely|feel|feeling|felt|cry|cried|proud|bored|tired|homesick|miss|enjoy|like it|fun|dizzy|in danger|brave)\\b|\\b(?:was|were) (?:it|that)(?! (?:really |actually )?(?:real|faked?)\\b) (?:\\w+ )?(?:scary|fun|hard|dangerous|exciting|frightening|lonely|beautiful|boring|difficult|strange|weird)\\b|\\bhow (?:did|does|do|must|would) (?:it|that|'+crowd+')\\b.*\\b(?:feel|felt)\\b|\\bwhat (?:was|is) it like\\b|\\bwhat (?:did|does) (?:it|that|'+crowd+') (?:feel|think)\\b|\\bwhat (?:was|were) '+crowd+' (?:thinking|feeling)\\b'),
    'The tapes kept their voices and the time. I can’t tell from them how it felt, so I won’t guess.','host. The same words as at home: walk/friend-talk.js'),
  alive:topic(new RegExp('\\b(?:is|are|was|were) '+crowd+'(?: all| both)? (?:still )?(?:alive|living|around today)\\b|\\b(?:is|are) '+crowd+'(?: all| both)? dead\\b|\\b(?:when|how|where|did) (?:\\w+ )?'+them+' (?:die|died)\\b|\\bwhat (?:happened|became) (?:to|of) (?:'+them+'|them|him|the (?:crew|astronauts))\\b|\\bwhat did '+crowd+' do (?:after(?:wards)?(?! (?:that|this|it|the|(?:they |eagle )?land(?:ed|ing)|touch\\w*)\\b)|later|at home|when they (?:came|got|were) (?:back|home))\\b'),
    'All three came home. What I know about them ends in July 1969.','USN-A11-SPLASH, the splashdown. No later word about them in the museum'),
  back:topic(new RegExp('\\b(?:did|have|do|could) (?:'+crowd+'|every(?:one|body)|all of them|any(?:one|body)) (?:\\w+ )?(?:die|survive|crash on the way|(?:get|got|come|came|make it|return|go|arrive|fly)(?: \\w+)? (?:home|to (?:the )?earth|alive|back(?! (?:in|into|inside|out|here|since|again|later|to (?:the )?(?:moon|lander|eagle|ship|flag|ladder))\\b)))\\b|\\b(?:was|were|is) (?:any(?:one|body)|some(?:one|body)|'+crowd+')(?: \\w+)? (?:hurt|injured|killed)\\b|\\bsplash ?down\\b|\\b(?:way|trip|flight|journey) (?:back )?home (?:for|of) (?:the crew|them)\\b'),
    'All three came home. The upper half of Eagle flew up to Columbia, and Columbia came down in the Pacific on 24 July.','walk/moon/frame.js, LIFTOFF. NASA TN D-6849. USN-A11-SPLASH at 195:18:35: walk/mission.js'),
  who:topic(new RegExp('^(?:(?:you are|youre) (?:(?:just|only|really|such|an?) )*(?:robot|bot|ai|machine|computer|program|chat ?bot)\\b|(?:have|were) you (?:ever )?(?:been )?(?:here|there|(?:on|to) the moon|out here)(?: before| yourself)?|who (?:are you|is this|is that|am i (?:talking|speaking) (?:to|with))|whos (?:this|there|that)|what are you|(?:what is|whats) your name|(?:tell me |something |more )*about (?:you|yourself)|introduce yourself|(?:are you|am i talking to) (?:(?:a|an|really|the) )*(?:real|human|person|people|ai|chat ?bot|chatgpt|siri|alexa|bot|robot|machine|program|computer|alive|someone|recording|astronaut|boy|girl|man|woman|'+them+')\\b.*|how old are you|when were you (?:born|made)|do you (?:ever )?(?:sleep|eat|dream|breathe|get (?:bored|tired|lonely|hungry)|have (?:(?:a|an|any) )?(?:feelings?|dogs?|cats?|pets?|family|friends|body|name|birthday|children|kids|parents))|do you (?:ever )?wish\\b.*)$'),
    'I’m a program, not a person. I’m at home in the museum, and only my words reach you.','host, and the pause page'),
  share:topic(/\bhow (?:do|can) i (?:send|share|post|upload)\b|^(?:can|could|how do|how can) i leave (?:a|my|some|the) (?:trail|foot ?(?:prints?|steps?)|tracks?|message|note|link)\b.*\bfor\b|\b(?:send|share|post|upload|e ?mail)\b(?! me\b).*\b(?:photos?|photographs?|pictures?|shots?|selfies?|footprints?|link)\b|\bshow (?:my|this|these) (?:photos?|photographs?|pictures?|shots?)\b.*\bto\b|\b(?:friends?|some(?:body|one)|family|m[uo]m|dad)\b.*\b(?:see|walk into|visit|look at) (?:my|this) (?:photos?|photographs?|pictures?|shots?|footprints?)\b/,
    ({touch})=>pause(touch)+'. Choose one of your pictures there, and you get a link. Whoever opens it can walk into your picture. Your footprints have a link there as well.','walk/index.html, #shots and #send. walk/moon/postcard.js'),
  take:topic(/^(?!.*\b(?:they|he|neil|armstrong|buzz|aldrin|crew|astronauts?)\b)(?:.*\b(?:take|bring|carry|steal|keep|pocket) (?:a|an|one|some|this|that|the|these|those|it|them)\b(?: \w+){0,3}? (?:home|with me|back (?:home|to earth|with me)|as a souvenir)$|(?:(?:can|could|may) i |let me |i (?:want|would like) to |id like to )*(?:keep|steal|pocket) (?!walking|going|talking|quiet|my\b)\w+.*$|.*\bsouvenirs?\b|(?:can|could|may) (?:i|we) (?:take|bring|keep|steal|grab|carry) (?!.*\b(?:photo\w*|pictures?|look|walk|rest|break|seat|off|ride|trip|me|us|car|rover|buggy|bus|lift|elevator)\b)(?:the|a|an|some|this|that|it|one|any|every|home)\w*\b.*$|(?:can|could|may) i (?:have|take|get) (?:this|that|a|one|some|the|these) (?:\w+ ){0,2}?(?:stones?|rocks?|pebbles?|dust|soil|sand)$)/,
    ({clock})=>'It all stays on the Moon'+(lately(clock)?', and today every stone stays where it lies.':'. But you can pick up a small stone and throw it.'),'host. walk/moon/throw.js, and scenes.js for today'),
  safe:topic(/\bjump ?scares?\b|\bhorror (?:game|film|movie|museum)\b|^(?!.*\b(?:they|he|neil|armstrong|buzz|aldrin|crew|astronauts?|was|were|did|kids?|child(?:ren)?|son|daughter|baby|toddlers?|years? old|pregnan\w*|pacemaker|eyes)\b)(?:.*\b(?:danger\w*|safe|safety|risky|harmful|radiation|(?:hit|kill) me)\b|(?:and )?what (?:happens )?(?:if|when) (?:i|my suit) (?:\w+ )?(?:fall|trip|crash|die|rips?|breaks?|tears?|leaks?|gets?|cant|cannot)\b|(?:is|does|has) my suit (?:\w+ )*(?:broken|leak\w*|torn|ok|okay|damaged|hole)\b|am i (?:dead|dying)\b|(?:can|did|could) i die\b|(?:can|will|could|am|are) (?:i|we) (?:going to )?(?:get )?(?:hurt|fall|burn|freeze|explode|crash)\b|(?:im|i am|we are) (?:falling|burning|freezing|crashing)\b)/,
    'Nothing can happen to you. Go wherever you like.','host. Nothing in walk/moon harms a visitor'),
  fly:topic(/^(?:how (?:do|can|should) (?:i|we)|(?:what|which) keys? do i (?:need|press|use) to|help me(?: to)?|how to) (?:fly|steer|land|lean|sink|slow down|control (?:it|eagle|the (?:ship|lander))|use the (?:stick|controls))\b/,
    // In the order that brings her down whole, one key at a time: see tests/moon-ride.test.js.
    ({touch})=>touch?'At Eagle’s window the button takes the stick. First tap until you read “down 5”. Then drag down on the left until you read “forward 0”. The ring shows where you would come down. Shall I turn the clock there?':
      'At Eagle’s window E takes the stick. First hold Space until you read “down 5”. Then hold S until you read “forward 0”. W flies on. The ring shows where you would come down. Shall I turn the clock there?','walk/moon/ride.js, take() and help()','hour_coming'),
  ago:topic(/^(?:and )?how (?:long|many years|much time)(?: \w+)? ago\b|^how (?:long|many years) (?:is|was|has) (?:it|this|that|eagle|the (?:lander|flag))(?: (?:since|been)\b.*| (?:gone|over)| (?:here|there)(?: now)?)$|^how (?:long|many years) (?:is it )?since\b|^how old (?:is|are) (?:this|that|it|all (?:this|that)|everything|eagle|(?:the|these|those|their|his) (?:lander|flag|site|place|prints|footprints|boot ?prints|photos?|photographs?|pictures?))(?: (?:place|site|all|now|here|thing|stuff))*$/,
    ()=>'Eagle landed on 20 July 1969. That’s '+Math.floor((Date.now()/1000-START/1000-LANDING)/YEAR)+' years ago now.','walk/moon/frame.js, LANDING, and the calendar'),
  journey:topic(/^(?:and )?how (?:long|many (?:days|hours)|much time)\b(?!.*\b(?:ago|back|home|return|light|radio|words?|answers?|messages?|calls?|voice|signal|stay\w*|you|your|crater|flag)\b)(?=.*\b(?:did|was|does|do|is|were)\b).*\b(?:(?:take|takes|took|need|needed)\b.*\b(?:(?:get|got|fly|travel|come|go|reach|arrive)\b.*\b(?:here|(?<=\bdid\b.*)there|moon)|(?:to|on) (?:the )?moon)|(?:flight|journey|trip|voyage)|(?:fly|flew|flying|travel(?:led|ed|ling|ing)?))\b/,
    'From the start in Florida to the landing it took four days, six hours and 45 minutes. The mission clock counts from that start.','walk/moon/frame.js, LANDING at 102:45:40. The mission clock begins with the liftoff'),
  visible:topic(/\b(?:see|sees|seen|visible|spot|spotted|find|watch|look at)\b.*\b(?:flag|eagle|lander|lunar module|foot ?prints?|tracks|mirror|site|place|it|them|this|that|me|us|people|any(?:one|body|thing)|some(?:one|body|thing))\b.*\b(?:from (?:the )?(?:earth|home|my (?:garden|house|window|home|room))|with (?:a |my |the )?(?:(?:big|good|strong|large) )?(?:telescopes?|binoculars?|naked eyes?))\b|\b(?:flag|eagle|lander|foot ?prints?|tracks|it) (?:be )?visible from (?:the )?(?:earth|home)\b/,
    'No, it’s all far too small for that. Even the lower half of Eagle is only nine and a half metres across. Cameras in orbit around the Moon have photographed it since.','Apollo News Reference, Lunar Module, Grumman 1969: 31 feet. Seen from 384,000 kilometres that is a two hundredth of a second of arc. https://lroc.im-ldi.com/images/484'),
  orbit:topic(/\b(?:from|camera in) orbit\b|\b(?:satellites?|telescopes?|probes in space)\b|\b(?:photos?|photographs?|pictures?|images?) (?:of|from) (?:it|this|that|the (?:place|site|landing site)|here)(?: (?:from|taken))? (?:today|now|nowadays|these days)\b|^how do (?:you|we|they) know (?:what|how) (?:it|this|the (?:place|flag|site)) looks?\b/,
    'Cameras in orbit have photographed the place since. Their pictures show the lower half of Eagle and the paths that the two of them walked.','Lunar Reconnaissance Orbiter Camera team, https://lroc.im-ldi.com/images/484'),
  missions:topic(/^(?:is|are|was|were|has|have) (?:there )?(?:any(?:one|body)|some(?:one|body)|people|humans?|astronauts?)(?: (?:still|been|living|else|up))* (?:on|to) the moon(?: (?:right|just))? (?:now|today|since|again|these days|at the moment)\b.*$|^why (?:did|does|do|has|have|hasnt|havent|didnt|dont|doesnt|is|was|are)(?: not)? (?:nobody|no one|noone|any(?:one|body)|people|humans?|we|nasa)(?: not)?(?: (?:ever|else))* (?:go|gone|been|be|come|came|return|returned|fly|land|landed|walk|walked|stop\w*)\b.*$|^(?:when|how soon) (?:will|do|does|are|is|can) (?:people|humans?|any(?:one|body)|some(?:one|body)|nasa|the next (?:person|people|man|woman|astronauts?)|astronauts|men|man|women)\b.*\b(?:go|going|come|coming|return\w*|land\w*|walk\w*|fly|flying|be)\b.*$|^when (?:will|do|are) we (?:\w+ )?(?:go|going|return|returning|land|fly|flying)\b.*\bto the moon\b.*$|\bluna (?:15|fifteen)\b|^(?:nobody|no one|noone|no human|nobody else) (?:has |have |ever |else )*(?:been|come|came|gone|went|walked|returned)(?: back)?(?: (?:to|on))?(?: (?:here|there|this place|the moon))?(?: (?:since|after|again))*$|^(?:has|have|had|did|was|were|will|do|does) (?:any(?:body|one)|some(?:body|one)|(?:other |more )?(?:people|astronauts)|others|humans?|they|we)(?: ever| else)*(?: (?:been|come|came|go|gone|went|return|returned|be))?(?: back)?(?: (?:to|on))?(?: (?:here|there|this place|the moon))?(?: (?:since|after|again|before|today|later|some ?day|one day))*$|^who (?:was|were|came|has been) (?:here|there) (?:last|after|since|before)\b|^how many (?:\w+ )?(?:moon )?landings\b|^how many (?:other )?(?:people|men|women|humans|astronauts) (?:(?:have|has|had|ever) )*(?:walked|landed|stood|been|gone|flown|went)\b.*\bmoon\b|\b(?:third|fourth|fifth|twelfth|last) (?:man|men|person|people|human|astronaut|one)(?: who)?(?: (?:to )?(?:walk\w*|stand|stood|was|were|stay|stayed))? (?:on|here)\b|^(?:did|has|have|had|will|is|are|was|were|can|could)\b.*\b(?:china|chinese|india|indians?|japan\w*|russia\w*|israel\w*|europeans?|(?:other|another) countr(?:y|ies))\b.*\b(?:go|gone|went|land\w*|been|fly|flew|flown|walk\w*|here|moon)\b|\b(?:apollo (?:1|7|8|9|10|12|13|14|15|16|17|one|seven|eight|nine|ten|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|program(?:me)?|missions)|(?:other|another|next|later) (?:moon )?(?:missions?|landing sites?|landings?)|artemis|soviets?|russians?|gagarin|sputnik|laika|mars|jupiter|saturn(?! (?:v|5|five)\b)|pluto|space ?x|(?:elon )?musk|iss|space station|space shuttle|hubble)\b/,
    'I only know Apollo 11, and this one place. Nobody has walked there since the crew left.','host. walk/moon/hours.js, today'),
  car:topic(/\b(?:rover|(?:moon |lunar )?(?:cars?|buggy)|bikes?|bicycle|drive (?:a|around|here|on)\b.*)\b/,
    'There was no car. The two of them went on foot.','walk/moon/crew.js: both tracks are steps. Transcript 109:07:33 to 111:39:13'),
  life:topic(/^(?:is|does|do|are|was|can) (?:any ?thing|some ?thing|there anything) (?:(?:still|really|ever) )*(?:alive|living|live|grow\w*|survive)\b.*$|^(?!.*\b(?:meaning|purpose|point|sense)\b)(?!.*\b(?:my|your|his|her|their|our|real|daily|love) (?:\w+ )?li(?:fe|ves)\b)(?:is|are|was|were|did|do|does|have|has|can|could|where|wheres|any|what|which|who|how many|i (?:see|saw|found|hear))\b.*\b(?:aliens?|extraterrestrials?|martians?|ufos?|monsters?|ghosts?|animals?|creatures?|dogs?|cats?|monkeys?|birds?|bugs?|insects?|plants|trees?|flowers?|bacteria|man in the moon|moon (?:people|man|men)|life(?! support)|living (?:things?|here|on the moon)|(?:people|any(?:one|body)|some(?:one|body)|humans?) (?:ever )?live)\b|^(?:aliens?|ufos?|martians?)\b/,
    'None that I know of. Out there it’s only you.','host. docs/tranquility.md, Honesty'),
  play:topic(/^(?:(?:can|could|may) (?:i|we|you) |let me |lets |i want to |we could )*(?:dance|moonwalk|play (?:\w+ )?(?:football|soccer|basketball|baseball|tennis|golf|tag|ball|catch|games?|hide and seek|chess)|do (?:a |some )?(?:\w+ )?(?:cartwheels?|somersaults?|back ?flips?|flips?|tricks?|moonwalk|dance|handstand|headstand))\b.*$/,
    'There’s room for it. Buzz Aldrin tried one pace after another at 110:13. Shall I turn the clock there?','Transcript 110:13:15 to 110:14:38, printed page 390','hour_ways'),
  write:topic(/^(?:(?:can|could|may) (?:i|we)|let me|i (?:want|wanna|would like)(?: to)?|id like to|how (?:do|can) i) (?:write|draw|paint|carve|scratch|leave|sign|build|make)\b.*\b(?:names?|initials|hearts?|smiley|message|drawing|words?|something|castles?|sand ?castles?|snow ?m[ae]n|snow ?angels?|house|tower)\b/,
    ({clock})=>lately(clock)?'Not today. Nobody has walked there since the crew left, so your boots leave no prints.':'Only with your boots. They leave prints, and those stay.','walk/moon/prints.js and index.js'),
  sing:topic(/\b(?:sing|singing)\b|\b(?:me a|your|a) song\b/,
    'I don’t sing. This line only carries the middle of a voice.','host. walk/guide-line.js'),
  revisit:topic(/^(?:i|we) (?:was|were|have been|ve been|did this) (?:here |this )?(?:before|yesterday|already|last (?:\w+)|earlier)$|^(?:i|we) met (?:you )?(?:before|yesterday|already|last \w+)$|^i (?:was|have been) here (?:before|yesterday|already|last \w+)$|^(?!.*\b(?:people|humans?|they|any(?:one|body)|some(?:one|body)|astronauts?|nasa|nobody|men|women|mankind)\b).*\b(?:come|visit|return)(?: (?:here|out|back|outside))* (?:again|later|tomorrow|another (?:day|time)|some (?:day|time)|next (?:time|week)|whenever|as often)\b|\bcome back here\b|\bwill (?:this|it|everything|you|all this) (?:still )?be (?:here|there)\b(?! (?:forever|for ever|always|for (?:a |many )?\w+ years?))/,
    ()=>'Yes, as often as you like. Your footprints will still be there, in this browser'+(weekly()?', if you come within a week.':'.'),'walk/moon/index.js, prints.js'),
  favourite:topic(/\bfavou?rites?\b|\b(?:which|what)(?: \w+)? do you (?:like|love|prefer)\b|^do you like (?:it|the moon|this|space|that)\b|^what do you think(?: (?:of|about) (?:it|this|that|all this|here|everything|the (?:moon|place|view|museum|tapes?|flag|earth)))?$/,
    'I can’t see any of it from here, so you choose. Look at something and ask me what it is.','host'),
  moon:topic(/\bhow (?:big|large|wide|small|thick) is (?:the|this|our) moon\b|\b(?:size|diameter|radius) of the moon\b/,
    'About 3,475 kilometres across. That’s why the horizon is so close.','RADIUS in walk/moon/frame.js'),
  holes:topic(/\bholes\b/,
    'Those are craters. Around Eagle they lie where the photographs show them, small ones too. Farther out some are measured, and most are made up.','walk/moon/land.js and scatter in ground.js'),
  glow:topic(/\b(?:halo|glow\w*|shine|shining|aura|light)\b.*\b(?:around|round|of) (?:my|the) (?:shadow|head)\b|\bshadow\b.*\b(?:halo|glow\w*|aura|(?:bright|light|white) (?:ring|edge|rim))\b|\bhalo\b/,
    'With the light behind you every clod hides its own shadow, so the ground is brighter there. Frame 5930 shows it too.','walk/moon/regolith.js, measured on AS11-40-5882, 5906, 5930 and 5941. walk/moon/crew.js'),
  launch:topic(/^when (?:did|was|were)\b.*\b(?:launch\w*|(?:rocket|saturn(?: v)?|mission|trip|flight|journey) (?:start|begin|leave|go)\w*|(?:leave|left) (?:the )?(?:earth|florida|home))\b|\b(?:rocket|saturn|florida|mission) (?:launch|start)\w*\b|\blaunch(?:ed)? (?:from|in) (?:the )?(?:earth|florida|cape)\b|^(?:the |rocket )?launch(?: date| time)?$|^how did (?:they|he|the (?:crew|astronauts?|men|lander)|eagle|neil|buzz|apollo(?: 11)?) (?:get|come|fly|travel|go|arrive) (?:(?:up|all the way) )?(?:here|there|to the moon)$/,
    'The rocket left Florida on 16 July 1969, and the mission clock counts from that second. Eagle left the Moon at 124:22.','Liftoff at 13:32 in Greenwich, as in houston() below. walk/moon/frame.js, LIFTOFF'),
  quote:topic(/^(?:and )?who (?:said|says|spoke|called)\b.*\b(?:eagle has landed|tranquil+ity base)\b/,
    'Neil Armstrong, at 102:46:04. A few seconds before that he called the place Tranquility Base.','A11 air-to-ground transcript, 102:45:59 and 102:46:04, printed page 317. walk/moon/landing.js'),
  // What children ask about the three of them, as far as NASA’s transcript has it.
  beauty:topic(new RegExp('^what (?:does|did|do) (?:the moon (?:really )?looks? like(?: (?:there|up there|up close|from close by|to them))?|it looks? like (?:there|up there|on the moon))$|^(?:is|was) (?:the moon (?:really |very )?(?:beautiful|pretty|ugly|nice)|it (?:really |very )?(?:beautiful|pretty|ugly|nice) (?:there|up there|on the moon))$|\\b(?:what (?:did|do)|how did) '+crowd+' (?:think (?:of|about)|like|find|say about) (?:the moon|it (?:there|here|up there))$|^did '+crowd+' like (?:the moon|it (?:there|here|up there))$'),
    'Neil Armstrong said that it has a stark beauty all its own, and that it’s like much of the high desert of the United States.','A11 air-to-ground transcript, 109:34:56, printed page 379'),
  slept:topic(new RegExp('^(?!how long\\b|when\\b).*\\b'+crowd+' (?:\\w+ )?(?:sleep|slept|rest|rested|nap|go to (?:bed|sleep)|have (?:a |any )?(?:beds?|hammocks?|pillows?|blankets?))\\b|\\bhammocks?\\b|^(?:is|was|were) there (?:a |any )?beds?\\b|^where (?:is|was|are|were) (?:the|their) beds?\\b'),
    'They rested in Eagle after the walk. Neil Armstrong had made himself a hammock, and Buzz Aldrin curled up on the floor.','A11 air-to-ground transcript, 121:41:02, printed page 436'),
  ate:topic(new RegExp('\\b'+crowd+' (?:\\w+ )?(?:eat|ate|drink|drank|hungry|thirsty|have (?:for )?(?:\\w+ )?(?:food|breakfast|lunch|dinner|supper|coffee|snacks?))\\b|\\bastronauts (?:eat|ate|drink|drank)\\b|\\b(?:space|astronaut|their|moon) food\\b|^what food\\b'),
    'They ate in Eagle after the walk. On the way there Michael Collins showed what they had: coffee, bacon in small bites and fruit drinks.','A11 air-to-ground transcript, 113:17:52, printed page 420, and 34:22:43, printed page 114'),
  prayed:topic(new RegExp('\\b'+crowd+' (?:\\w+ )?(?:pray|prayed|religious|christians?|believe in god|thank god|go to church|have (?:a )?(?:communion|bible|church))\\b|\\b(?:communion|prayers?)\\b'),
    'After the landing Buzz Aldrin asked everybody who was listening to pause for a moment, and to give thanks in their own way.','A11 air-to-ground transcript, 105:25:38, printed page 341'),
  music:topic(new RegExp('\\b'+crowd+' (?:\\w+ )?(?:sing|sang|singing|(?:listen to|hear|play|have) (?:any |some )?(?:music|songs?|a radio))\\b|^what (?:music|songs?)\\b.*\\b'+crowd+'\\b|\\bmusic out of the moon\\b'),
    'On the way there Houston heard music, and it was Buzz Aldrin singing. On the way home they played an old favourite of Neil Armstrong’s, “Music Out of the Moon”.','A11 air-to-ground transcript, 28:42:08, printed page 91, and 158:03:41, printed page 557'),
  family:topic(new RegExp('^(?!.*\\b(?:miss\\w*|call\\w*|phone\\w*|watch\\w*|talk\\w*|speak|write|wrote|proud|afraid|worr\\w*|scared)\\b)(?:(?:did|do|had|have|were|was|are|is|what|who|how many)\\b.*\\b'+crowd+'\\b.*\\b(?:married|wife|wives|child|children|kids?|sons?|daughters?|famil(?:y|ies)|brothers?|sisters?|parents|mothers?|fathers?|mums?|moms?|dads?)$|\\b(?:their|his|armstrongs|aldrins|neils|buzzs) (?:wife|wives|children|kids|famil(?:y|ies))\\b)'),
    'On the way there Houston told them that their wives and children had met for lunch at Buzz Aldrin’s house. The children swam and jumped.','A11 air-to-ground transcript, 72:30:48, printed page 205'),
  legend:topic(/\b(?:rabbits?|bunny|bunnies|hares?|chang ?o|chang e|legends?|myths?|fairy ?tales?|(?:man|woman|girl|lady|face|goddess) in the moon)\b/,
    'On the day of the landing Houston told them an old legend. A girl called Chang-o has lived on the Moon for 4000 years, with a big rabbit. They promised to look out for her.','A11 air-to-ground transcript, 95:17:28 to 95:18:15, printed page 270'),
  laughed:topic(new RegExp('\\b'+crowd+' (?:\\w+ )?(?:laugh|laughed|joke|joked|joking|laughing|funny|(?:tell|make|made|crack) (?:\\w+ )?(?:jokes?|fun))\\b'),
    'Yes. When Buzz Aldrin climbed out, he said that he would make sure not to lock the hatch. The transcript prints laughter, and Neil Armstrong’s answer: “A pretty good thought.”','A11 air-to-ground transcript, 109:41:28 to 109:41:53, printed page 381'),
  purple:topic(/\b(?:purple|sparkly|sparkling|shiny|colou?rful|colou?red|special|strange|interesting|beautiful) (?:rocks?|stones?)\b|\b(?:rocks?|stones?) (?:sparkle|glitter|purple)\b/,
    'Buzz Aldrin told Neil Armstrong about small, sparkly ones that looked purple. What they were he left for later.','A11 air-to-ground transcript, 109:49:37, printed page 384'),
  orbiter:topic(/^who (?:is|was) (?:(?:michael|mike) )?collins$|^(?=.*\b(?:collins|michael|third (?:man|one|astronaut))\b)(?=.*\b(?:do|did|was doing|see|saw|seen|look(?:ed|ing)? for|find|found|busy)\b)(?!.*\b(?:where|now|voice|hear|say|said)\b).*$/,
    'Michael Collins flew round the Moon alone in Columbia. He looked for Eagle from up there, and couldn’t see it. And once he had a cup of coffee.','A11 air-to-ground transcript, 104:41:56, printed page 336, 106:56:25, printed page 347, and 108:47:26, printed page 367'),
  computer:topic(/^(?!.*\b(?:you|your|my|are|i)\b)(?!.*\b(?:crash\w*|fail\w*|broke\w*|break|restart\w*|reboot\w*|overload\w*|froze|freeze)\b).*\bcomputers?\b/,
    'Both ships had one. Michael Collins said that the one in Columbia knew 38,000 words, and that each was chosen with care. The one in Eagle gave the alarm 1202 on the way down.','A11 air-to-ground transcript, 177:34:44, printed page 588, and 102:38:30, printed page 312'),
  corona:topic(/^(?!.*\b(?:shadow|head|ring|halo)\b)(?:.*\b(?:glow\w*|cone of light|zodiacal|corona|(?:light|shine|streak|beam|haze) (?:on|over|above|at|behind|near) the (?:horizon|hills?|ground))\b.*)$/,
    ({clock})=>lately(clock)&&night(clock)?'If it stands over the horizon, it’s the outer corona of the Sun, which is below. Surveyor 7 photographed that from the Moon in January 1968.':
      'There’s no air that could glow. What shines is the Sun, and whatever it lights.','docs/tranquility.md, The sky of today, with the photographs of Surveyor 7, and No haze. walk/moon/sky.js, corona'),
  eclipse:topic(/\beclips\w*\b|\bearth\b.*\b(?:cover|block|hid|swallow)\w*\b.*\bsun\b|\bsun\b.*\b(?:behind|covered by|hidden by) (?:the )?earth\b/,
    'Now and then the Earth covers the Sun there. Then only the light that the Earth’s air bends round its edge reaches the ground. From home that’s an eclipse of the Moon.','docs/tranquility.md, The sky of today. walk/moon/sky.js, hidden'),
  // A child asks this, and somebody who wants to tease. Both get the same answer.
  round:topic(/^(?:(?:and|so|but) )*(?:is|isnt|was) (?:the|our) (?:earth|world|planet) (?:(?:really|actually|not) )*(?:flat|round|a (?:ball|globe|sphere|circle|disc|disk))\b|\b(?:the )?earth is flat\b|\bflat ?earth\w*\b/,
    'It’s a ball, and the Sun lights one side of it. So it waxes and wanes up there, as the Moon does at home.','walk/moon/ephemeris.js and today.js, lit'),
  // The eye makes out about a sixtieth of a degree, and that is a hundred kilometres on the Earth.
  wall:topic(/^(?:(?:and|so|but) )*(?:(?:can|could|do|did|where(?:s| is)?|show me|is|was)\b.*\b(?:great wall|pyramids?|eiffel tower|my (?:house|home town|street|garden|school|car))\b.*|great wall(?: of china)?)$/,
    'Nobody could make that out from the Moon. The whole Earth is less than two degrees wide there, and something so small is lost in it.','walk/moon/ephemeris.js: 1.9 degrees wide. An eye makes out about a sixtieth of a degree'),
  phase:topic(/^(?!(?:what|which)\b).*\b(?:half|piece|slice|rest|most) of (?:the )?earth\b|\bearth\b.*\b(?:half|crescent|phases?|cut off|not (?:round|full)|missing|wan(?:e|es|ing)|wax\w*|dark|black|lit)\b|\b(?:half|full|crescent|new) earth\b/,
    'The Sun lights one side of the Earth, and you see a part of that side. So the Earth waxes and wanes up there, as the Moon does at home.','walk/moon/ephemeris.js and today.js, lit'),
  earthlight:topic(/\bhow bright (?:is|was|does|can)\b.*\bearth\b|\bearth\b.*\b(?:bright(?:er|est)?|(?:give|gives|make|makes|throw|throws|cast) (?:any |enough |much |some )?(?:light|shadows?)|shine|shines|shining|light up)\b|\bearth ?(?:light|shine)\b|\blight (?:of|from) the earth\b/,
    'A full Earth gives about as much light there as 58 full Moons give at home. That’s still only a ten-thousandth of sunlight.','NASA, 1968: docs/tranquility.md, The sky of today'),
  // The whole story in one breath.
  mission:topic(/^(?:(?:and|so|but|please|can you|could you) )*(?:(?:what|whats)(?: (?:was|is))? (?:the )?apollo(?: 11| eleven)?(?: (?:about|mission|program(?:me)?|anyway|again|exactly|really))*|(?:tell (?:me|us)|explain(?: to me| me)?|describe|summari[sz]e)(?: (?:something|more|everything|all))?(?: about)? (?:the )?apollo(?: 11| eleven)?(?: mission| landing)?(?: (?:to me|in (?:one|a|two|three|a few|short|simple) \w+|briefly|shortly|quickly|please|again))*|i (?:need|have|want) to (?:write|make|do|give) an? (?:\w+ )?(?:report|essay|presentation|talk|poster|project) (?:about|on) (?:the )?(?:apollo(?: 11| eleven)?|moon landings?))$/,
    'In July 1969 it took three men to the Moon. Two of them walked there, and all three came home.','walk/moon/frame.js, LANDING. walk/moon/crew.js. Splashdown: NASA photograph USN-A11-SPLASH'),
  // What the transcript and the television pictures say about the smallest things.
  foot:topic(/^(?:and )?(?:with )?(?:which|what) (?:foot|boot|leg)\b(?!.*\b(?:my|i|eagle|lander)\b)|^(?:(?:was|is) it )?(?:his |the )?(?:left|right)(?: (?:foot|boot|leg))? or (?:his |the )?(?:left|right)(?: (?:foot|boot|leg))?$|^(?:did|was|is) (?:it|he|neil|armstrong|neil armstrong)\b.*\b(?:left|right) (?:foot|boot|leg)\b/,
    'The left one. His right hand was still on the ladder.','The television pictures of 109:24:15: walk/moon/crew.js'),
  depth:topic(/^(?!.*\b(?:eagle|lander|module|pads?|legs|flag|core|tubes?|crater|instruments|seismometer)\b)(?:.*\bhow deep\b.*\b(?:(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?)|boots?|feet|dust|soil|sand|powder|ground|sinks?|sank|sinking)\b|.*\b(?:do|does|did|will|would|can|could|how (?:far|much))\b.*\b(?:sink|sank|sinking)\b)/,
    'Neil Armstrong sank in only about three millimetres. In soft spots their prints were almost two and a half centimetres deep.','A11 air-to-ground transcript, 109:24:48, printed page 377, an eighth of an inch, and 110:04:43, printed page 389, nearly an inch'),
  tracks:topic(/^(?:(?:and|so|but) )*(?:(?:who|whose|whos|which (?:of them|one|man|astronaut))\b.*\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?)\b|(?:is|are|was|were) (?:this|that|these|those|it|they)\b.*\b(?:neils?|armstrongs?|buzz|aldrins?|his|their|the crews|real|original)\b.*\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?)\b|(?:why (?:are|is) there|(?:did|were|was) (?:he|they|neil|armstrong|buzz|aldrin|the (?:crew|astronauts?)) (?:make|made|leave|left))\b.*\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?)\b)/,
    ({clock,own})=>lately(clock)?'Neil Armstrong’s and Buzz Aldrin’s. Nobody else has ever walked there. Where a photograph shows one of their prints, it lies in that place. The museum drew the others.':
      clock<hours.step.t+40?own.trail?'Yours, or those of whoever sent you the link. The crew hasn’t walked there yet.':'Yours. Nobody else has walked there yet.':
      'Neil Armstrong’s, Buzz Aldrin’s or your own'+(own.trail?', or those of whoever sent you the link':'. Nobody else has walked there')+'. Where a photograph shows one of the crew’s, it lies in that place. The museum drew the others.',
    'walk/moon/bootprints.js, measured on the photographs. walk/moon/tracks.js and crew.js. Nobody since: walk/moon/hours.js, today. A trail from a link: prints.js, guest'),
  trail:topic(/^(?:(?:and|so|but) )*(?:(?:where|how far) (?:do|does|did|are)\b.*\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?)\b.*\b(?:go|going|lead|leading|end|come|from|start|to)\b|(?:(?:can|could|may|should|shall|let|lets) (?:i|we|me|us) |lets |i want to )?follow\b.*\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?)\b|where (?:do|does) (?:they|it) lead\b)/,
    ({clock,own})=>clock<hours.step.t+40?own.trail?'They’re yours, or those of whoever sent you the link. The crew hasn’t walked there yet.':'So far they’re only yours. Nobody else has walked there yet.':
      'From the ladder to every place where the two of them worked. Follow them, if you like.'+(own.trail&&!lately(clock)?' Another trail came with your link.':''),'walk/moon/crew.js, their ways from the ladder on. walk/moon/tracks.js and prints.js'),
  // A trail that came with a link lies there at every hour of 1969. Before the first
  // step the crew has left none: see walk/moon/prints.js.
  theirs:topic(/^(?:(?:and|so|but) )*(?:whose trail\b|where(?:s| is) (?:the|that|this|their) trail\b|(?:where|which)\b.*\b(?:friends?|some(?:bodys?|ones?)|senders?)\b.*\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?|trail|walk(?:ed)?|go|went)\b|(?:are|is) (?:these|those|this|that|they|it)\b.*\b(?:friends?|some(?:bodys?|ones?))\b.*\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?|trail)\b|(?:i|some(?:body|one)|(?:a|my) friend) (?:(?:have|has) )?(?:(?:sent me|left me|got|made me) (?:an?|the|this|their|some|his|her) (?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?|trail)|(?:sent me|got) (?:a|the|this) link\b.*\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|tracks?|trail))\b)/,
    ({clock,own})=>!own.trail?'No trail that I know of came with you. The footprints there are the crew’s and your own.':lately(clock)?'A trail came with your link, but today only the crew’s are left. In the hours of 1969 you’ll find it. Shall I turn the clock to the landing?':
      clock<hours.step.t?'A trail came with your link. At this hour the crew hasn’t walked there yet, so every footprint there is yours or belongs to that trail.':'A trail came with your link. At the hour of the landing the crew hasn’t walked there yet, so it’s easy to find. Shall I turn the clock there?',
    'The address of the page, #walk. walk/moon/prints.js, guest and time','hour_landed'),
  sender:topic(/^(?:(?:and|so) )*(?:who (?:(?:has |had )?sent (?:me|us|it|this|that)(?: (?:here|it|this|that|the (?:link|photo(?:graph)?|picture|foot ?prints?|trail)))?|(?:made|is|was) (?:this|that|the) link|is (?:it|this|that|the (?:link|photo(?:graph)?|picture|trail)) from)|whose link (?:is|was) (?:this|that|it))$/,
    ({own})=>'I don’t know. '+(own.tour?'But the paper at every place of that walk says who wrote it, if they left a name.':own.trail||own.photo?'A link carries no name.':'Nobody told me.'),'walk/outside.js: a link carries steps, a landing or a photograph, and no name. walk/moon/tour.js: a walk may carry one'),
  letter:topic(/^(?:(?:and|so|but) )*(?:(?:where(?:s| is| are)|show me|can i see) (?:the|that|my) (?:photos?|photographs?|pictures?) (?:(?:that|which) )?(?:(?:i was|i got|was) sent(?: to me)?|(?:some(?:body|one)|my (?:friend|mom|mum|dad|brother|sister|teacher)|they|he|she) (?:has )?sent(?: me| to me)?|(?:from|by) (?:my (?:friend|mom|mum|dad|brother|sister|teacher)|some(?:body|one)))|where(?:s| is| are) my friends? (?:photos?|photographs?|pictures?)|(?:i|some(?:body|one)|(?:a|my) friend) (?:(?:have|has) )?(?:sent me|got) (?:a|the|this) link(?: from \w+(?: \w+)?)?)$/,
    facts=>facts.own.photo?'A small pin stands where their camera stood, and it says “FOR YOU”. It’s there from the minute on in which they took it.':facts.own.tour?'A walk came with your link. A round sign with a number stands at its next place, and '+(facts.touch?'the pause page':'the page behind Escape')+' has the whole list.':facts.own.trail?say(topics.theirs.text,facts):'No photograph and no walk that I know of came with your link.','walk/moon/postcard.js, ID and unpack(). walk/moon/views.js, named() and standing()','hour_landed'),
  before:topic(/^(?:(?:and|so|but) )*(?:who (?:else )?(?:was|has been|walked|stood|came|went) (?:out )?(?:here|there) before(?: me| us)?|who else (?:was|has been|walked|stood) (?:out )?(?:here|there)|(?:did|has|have|was) (?:any|some)(?:body|one)(?: else)? (?:ever )?(?:(?:walk(?:ed)?|been|stood|stand|come|go|gone) )?(?:out )?(?:here|there) before(?: me| us)?|(?:am i|are we|was i) the first(?: (?:one|person|human|visitor|man|woman|child))?(?: (?:here|there|out here|on the moon|to (?:walk|be|stand|come) (?:here|there|on the moon)))?)$/,
    ({own})=>'Neil Armstrong and Buzz Aldrin were there before you, in July 1969. '+(own.trail?'And in the museum’s copy somebody else was out, and sent you their footprints.':'Nobody else has walked there.'),
    'Transcript 109:24:14 and 109:43:08, printed pages 377 and 382. Nobody since: walk/moon/hours.js, today. The address of the page, #walk'),
  // What the visitor has done themselves. The museum keeps the best of it.
  leapt:topic(/^(?:(?:and|so) )*(?:how (?:far|high|long)\b.*\b(?:did i|have i|was my|is my)\b.*\b(?:jump\w*|leap\w*)|how long was i in the air|how was my (?:jump|leap)|what(?:s| is| was) my (?:\w+ )?(?:jump|leap)|(?:did|do|can|could) you see (?:me jump\w*|my (?:\w+ )?(?:jump|leap))|my (?:longest|highest|best) (?:jump|leap))\b/,
    ({own})=>own.leap?'Your longest jump so far took '+own.leap.toFixed(1)+' seconds.'+(height(own.leap)?' On level ground that’s about '+some(height(own.leap),'metre')+' high.':''):'I know of no jump of yours yet. Stay on the jump a little longer, and it gets higher.',
    'What the museum keeps: walk/moon/checklist.js. The height calculated for 1.622 m/s²'),
  threw:topic(/^(?:(?:and|so) )*(?:how far\b.*\b(?:(?:did|have) (?:i|we) throw\w*|(?:did|has|was|is) my (?:\w+ )?(?:stone|rock|pebble|throw)|did (?:the|that|this) (?:\w+ )?(?:stone|rock|pebble) (?:fly|go|get|travel|make it))|where did my (?:\w+ )?(?:stone|rock|pebble) (?:go|land|fall|fly|end|come)|what(?:s| is| was) my (?:\w+ )?throw|how was my throw|(?:did|do|can|could) you see (?:me throw\w*|my (?:\w+ )?throw)|my (?:longest|farthest|furthest|best) throw)\b/,
    ({own,...rest})=>own.stone?'Your longest throw so far went '+some(Math.max(1,Math.round(own.stone)),'metre')+'.'+(own.home?' At home the same throw would have ended after '+some(Math.max(1,Math.round(own.home)),'metre')+'.':''):'I know of no throw of yours yet. '+throwing(rest),
    'What the museum keeps: walk/moon/checklist.js. At home: walk/moon/throw.js'),
  taken:topic(/^(?:(?:and|so) )*(?:how many (?:photos?|pictures?|photographs?|shots?|selfies?) (?:(?:did|have|do) (?:i|we) (?:taken?|took|make|made|shoot|shot|got|have)|(?:are|is) (?:left|on (?:the|my) (?:film|camera|roll)))|how (?:full is (?:the|my) film|much film (?:is|do i have) left)|(?:did|have) (?:i|we) (?:taken?|made?|shoot|shot) (?:any|some) (?:photos?|pictures?|photographs?|shots?|selfies?))\b/,
    ({own,...rest})=>own.pictures>11?full:own.pictures?counted[own.pictures]+' of twelve. At home they dry on a line in Shadow.':'None that I know of. '+say(topics.pictures.text,{...rest,own}),
    'walk/moon/magazine.js, MOST. walk/drying.js. walk/index.html, #film and #fresh'),
  // The place itself says where: see 'answered' in guide-abroad.js.
  landing:topic(/^(?:(?:and|so|but) )*(?:(?:where|how)\b.*\b(?:did|was|have|is)\b.*\b(?:i (?:\w+ )?(?:land(?:ed)?|c[oa]me down|crash(?:ed)?|touch(?:ed)? down|(?:put|set) (?:down )?(?:eagle|it|her|the lander))|my (?:own )?(?:landing|ring|crash))|was my landing|did i (?:\w+ )?(?:land|crash|touch down|come down)|(?:did|do|can|could) you see (?:me land\w*|my landing)|(?:show me |find )?my (?:own )?(?:landing(?: (?:place|site|spot))?|ring))\b/,
    ({landed})=>landed?'A ring on the ground marks where you came down. It’s '+landed+', and its label says how that went.':'I know of no landing of yours yet. Shall I turn the clock to the way down?','walk/moon/landfall.js','hour_coming'),
  rings:topic(/^(?:(?:and|so|but) )*(?:whose ring is (?:this|that|it)|(?:whats|what is|what was|who (?:put|made|drew|painted|left)) (?:this|that|the) (?:(?:brown|orange|bronze|big|large|dark|painted|broken|strange) )?(?:(?:ring|circle)(?: (?:here|there|(?:(?:down|over) )?(?:on|in) the (?:ground|dust|soil|floor)|for))?))$/,
    ({landed,sent})=>[landed&&'A ring on the ground marks where you came down, '+landed+'.',sent&&(landed?'Another':'A ring on the ground')+' marks where somebody came down who sent you the link, '+sent+'.',landed||sent?'The label says how it went.':things.ring.about].filter(Boolean).join(' '),
    'walk/moon/landfall.js. The small ring: Transcript 109:36:08. AS11-40-5864'),
  visits:topic(/^(?:(?:and|so) )*(?:have (?:i|we) (?:\w+ )?been (?:here|there|out|out (?:here|there)|outside|on the moon)(?: (?:before|already|yet))?$|how (?:many times|often) (?:have|was|were|did) (?:i|we) (?:\w+ )?(?:been|come|came|go|gone|went|here|there|out|outside|on the moon)\b|do you (?:still )?(?:remember|know)\b.*\b(?:last (?:time|visit|walk)|yesterday)\b|(?:what|where) (?:did|was|were|have) (?:i|we)\b.*\b(?:last (?:time|visit|walk)|yesterday)\b)/,
    ({own})=>(own.trips?'You’ve been out '+(own.trips>1?own.trips+1+' times':'twice')+' since you opened this page.':'It’s your first time out since you opened this page.')+' Your browser keeps your footprints, your list and your pictures from one visit to the next'+(weekly()?', unless a week goes by without one.':'.'),
    'walk/moon/index.js, trips. prints.js, checklist.js and magazine.js: what the browser keeps'),
  firstly:topic(new RegExp('^(?:and )?(?:what (?:was|is) the (?:very )?first thing\\b(?!.*\\b(?:say|said|spoken|see|saw|seen|i|we|you)\\b)|what did '+crowd+' do (?:first|at first|first of all|right away|when (?:they|he) (?:\\w+ )?(?:got|came|stepped|climbed) (?:out|down|off))\\b)'),
    'Neil Armstrong tried the ground with his boots, took photographs and put the first bag of soil in his pocket. That was done at 109:37. Shall I turn the clock to the first step?','A11 air-to-ground transcript, 109:24:48 to 109:37:08, printed pages 377 to 380','hour_step'),
  breaker:topic(/^(?:(?:and|but|so) )*(?:what if|what (?:would|could|will)\b.*\bif|did|could|does|was|has|have)\b.*\b(?:engine|motor|rocket)s?\b.*\b(?:work\w*|start\w*|fail\w*|br[eo]ke\w*|break\w*|fired?|light|explode[ds]?|stop\w*)\b|\bcircuit breaker\b|^(?:did|was|were) (?:any ?thing|something|there anything)(?: \w+)? (?:break|broke|broken|damaged)\b/,
    'The end of the switch that arms the engine for the way up had broken off. Buzz Aldrin told Houston so, and thought that they could still push it in. The engine worked.','A11 air-to-ground transcript, 112:56:28, printed page 417, and 124:21:54, printed page 459'),
  copied:topic(/\b(?:what )?did (?:houston|mission control|the (?:control room|controllers?|people (?:in houston|at home)))\b.*\b(?:say|answer|reply|do)\b.*\b(?:land\w*|touch\w*|down|stood)\b|\bhow did (?:houston|mission control)\b.*\b(?:react|feel|answer|take it)\b|\bturn(?:ing)? blue\b/,
    'Houston answered: “You got a bunch of guys about to turn blue. We’re breathing again. Thanks a lot.”','A11 air-to-ground transcript, 102:46:06, printed page 317'),
  contact:topic(/\bfirst words? (?:ever )?(?:spoken|said|after (?:the )?(?:landing|touch ?down)|when they landed)\b|\bwhat did (?:they|he|neil|armstrong|buzz|aldrin|the (?:crew|astronauts?|men))\b.*\bsay\b.*\b(?:when|after|as|while) (?:they|he|eagle|it) (?:had )?(?:land\w*|touch\w*)\b/,
    'The transcript prints “Contact light”, and three seconds later “Okay. Engine stop.” Buzz Aldrin said both. Neil Armstrong’s “The Eagle has landed” came about twenty seconds after that.','A11 air-to-ground transcript, 102:45:40 and 102:45:43, printed page 316, and 102:46:04, printed page 317'),
  raised:topic(/\bwho\b.*\b(?:puts?|sets?|plant(?:ed|s)|rais(?:ed|es)|erected|stuck|placed|left)\b.*\bflags?\b/,
    'Neil Armstrong and Buzz Aldrin did it together. In the television picture both of them pull at the rod along the top.','walk/moon/crew.js, read from the television picture of 110:07:27 to 110:09:23. A11 air-to-ground transcript, 110:09:43, printed page 390'),
  commander:topic(/^(?!.*\b(?:here|control|houston|nasa|you|your|museum|president|rocket)\b)(?:who (?:is|was|were)|(?:is|was) (?:neil|armstrong|neil armstrong|buzz|aldrin|collins|he))\b.*\b(?:boss|commander|captain|leader|chief|in (?:charge|command))\b|^who (?:led|commanded)\b/,
    'Neil Armstrong. The transcript prints his words under CDR, the commander.','A11 air-to-ground transcript, 25:11:36, printed page 75, “This is the Commander”, and 109:24:48, printed page 377'),
  countdown:topic(/^(?!.*\bsongs?\b).*\blast words?\b|\bwhat did (?:they|he|neil|armstrong|buzz|aldrin|the (?:crew|astronauts?|men))\b.*\bsay\b.*\b(?:before (?:they|he|eagle|it) (?:left|took off|lifted off|flew)|at (?:lift ?off|the end))\b/,
    'Buzz Aldrin counted the seconds: “9, 8, 7, 6, 5, abort stage, engine arm ascent, proceed.” Then Eagle left.','A11 air-to-ground transcript, 124:21:54, printed page 459'),
  flat:topic(/^(?:and |but )?why\b(?!.*\bearth\b).*\bflat\b|^(?!is (?:that|this|it) an? \w+$).*\b(?:mountains?|hills?|valleys?|volcano\w*|cliffs?)\b|\bis (?:it|this|everything|the (?:ground|moon|place)) (?:(?:all|always|really|everywhere) )*flat\b/,
    'Neil Armstrong said that they were on a very level place. Under Eagle it falls to the east by four degrees. I know of no mountain near it, only of craters.','A11 air-to-ground transcript, 109:25:45, printed page 377. The slope is measured in the photographs: walk/moon/land.js'),
  maker:topic(/^(?:and )?(?:who|which company) (?:built|made|designed|constructed) (?:the )?(?:eagle|lander|(?:lunar )?module|lm|lem|space ?(?:ship|craft)|engine)\b/,
    'A company called Grumman. Its handbook of 1969 tells what the parts are for.','Apollo News Reference, Lunar Module, Grumman 1969'),
  walked:topic(/^(?:and )?how (?:far|much|many (?:steps|metres|meters)) (?:did|have) (?:i|we) (?:walk\w*|go|gone|come|travel\w*|run|taken?|took|made?)\b|^where (?:have (?:i|we) (?:been|gone|walked)|did (?:i|we) (?:go|walk))\b/,
    ({metres,own})=>own.steps?'You’ve taken '+some(own.steps,'step')+' so far, and you’re '+metres+' from Eagle now.':'You’re '+metres+' from Eagle now. The whole way I can’t tell you.','walk/moon/scenes.js, look() and story()'),
  // The visitor's own walk as television, once they are home: see moon/broadcast.js.
  onair:topic(/\bam i (?:being |getting |live )*(?:on (?:the )?(?:tv|television|telly|camera|film|video|air|screen)|in (?:a|the) (?:film|movie|video)|filmed|televised|broadcast)\b|\b(?:film|filming|films|televise|televising|broadcast|broadcasting) (?:me|us|my (?:moon ?)?walk)\b|\b(?:videos?|films?|movies?|recordings?|footage) of (?:me|us|myself|my (?:moon ?)?walk(?:ing)?|this walk|what i did)\b|\bmy (?:own )?(?:(?:tv|television|moon) )*(?:films?|videos?|movie|footage|recording)\b(?! (?:is|has|roll))|\b(?:watch|see|show me) (?:myself|my (?:own )?(?:moon ?)?walk)\b|\bmy (?:moon ?)?walk (?:being )?(?:recorded|filmed|saved|kept|televised|on (?:tv|television))\b|\b(?:see|watch) me on (?:the )?(?:tv|television|telly|screen|camera)\b/,
    ({clock})=>lately(clock)?'Not today. What you walk in the hours of 1969 stays on this page, and at home the big photograph shows a piece of it, like a television of that year.':
      'Nobody films you. But when you’re home again, the big photograph shows a piece of your walk, like a television of 1969. If your device can keep it, the pause page then offers it as a film.','walk/moon/broadcast.js, CUT and note(). walk/moon/souvenir.js, kindOf(). walk/index.html, #tvfilm'),
  filmed:topic(/^(?:who|how)\b.*\b(?:filmed|filming|televised|broadcast|did (?:\w+ ){1,2}film)\b/,
    'A television camera did. It hung on the side of Eagle for the first step, and later they carried it to the north-west.','Transcript 109:21:18, printed page 376, and 109:57:30 to 109:59:05, printed pages 386 and 387. walk/moon/television.js'),
  // The table 'foreign' below finds most of these.
  english:topic(/^(?:(?:can|could|do|how do|how can|please|i|we|you) )*(?:change|switch|set) (?:the |my )?language\b.*$|^(?:hola|bonjour|bonsoir|salut|danke|merci|gracias|grazie|hilfe|ayuda|aiuto|merhaba|obrigad[oa]|privet|namaste)(?: \w+)?$|\b(?:speak|understand|talk|know|in) (?:german|french|spanish|italian|turkish|dutch|polish|portuguese|russian|chinese|japanese|arabic|hindi|korean|other languages|another language)\b/,
    'I only understand English. Try “Where is the flag?” or “Show me the first step.”','host'),
  hello:topic(/^(?:(?:hi+|hello+|hey+|hiya|good (?:morning|evening|afternoon|day)|greetings)(?: (?:there|friend|my friend|again|home|from (?:the moon|up here|out here)|earth|museum|moon|you|world|guys|every(?:one|body)|m[uo]m(?:my)?|mam?a|dad(?:dy)?|papa|grandma|grandpa))*)$/,
    'Hello out there.','host'),
  bye:topic(/^(?:i (?:have|need|got|ive got) to (?:go|leave)(?: now)?|(?:good ?bye|bye(?: bye)?)(?: (?:moon|eagle|earth|everybody|everyone|friend|my friend|for now|then|now))*|see you(?: \w+){0,2}|good ?night(?: (?:moon|eagle|earth|everybody|everyone|friend))?|thats (?:all|it)|talk (?:to you )?later|over and out)$/,
    'I’m here if you call again.','host'),
  fine:topic(/^(?:o?kk?|ok(?:ay|ey|ie)|yes|yeah|yep|sure|good|great|nice|cool|fine|right|alright|all right|got it|(?:oh )?i see|i (?:understand|understood)|understood|i think so|yes it is|exactly|correct|indeed|(?:thats|that is) (?:right|correct|true)|copy that|(?:roger )?over|roger(?: that)?|10 4|ten four|wilco|will do|affirmative|loud and clear|aha|ah|oh|ha(?:ha)+|lol|funny|not bad|perfect|(?:thats|that is|youre|you are) (?:nice|good|great|funny|cool|kind|sweet|smart))(?: (?:then|thanks|friend))*$/,
    'Good. I’m here.','host'),
  thanks:topic(/^(?:thanks?|thank you|cheers|thx|ty)(?: (?:you|so much|very much|a lot|again|friend|my friend|for (?:that|everything|your help|being there)))*(?: (?:that|this|it|you)(?: (?:was|is|are)|s|re) (?:\w+ )?(?:great|good|nice|kind|helpful|cool|lovely|sweet))?$/,
    'Any time.','host'),
  there:topic(/^(?:(?:hello|hey|hi) )?(?:(?:are|r) (?:you|u) (?:still |even )?(?:there|here|listening|talking|awake|with me|on the (?:line|radio)|(?:at )?home|(?:in|at) the museum|back)|(?:can|do|did) (?:you|u) (?:still )?(?:hear|read|copy)(?: me| this| us)?(?: now)?|(?:is )?(?:anyone|anybody|someone) (?:there|home|listening)|can (?:anyone|anybody|someone|somebody) (?:hear|read) (?:me|this|us)|(?:do you )?copy|come in|come back|radio check|you there|still there|(?:you can |keep )?talk(?:ing)?(?: to me)?(?: again)?|say something|(?:e ?t )?phone home|where are you|is that you(?: (?:up|out|down|over)? ?there)?|(?:my )?(?:friend|companion|guide))$/,
    ({way})=>'I’m here, by the photograph. You asked '+(2*way).toFixed(1)+' seconds ago.','host, and the light time of this hour'),
  with:topic(/^(?:[hmu]*m[hm]*|u+h+|e+r+m*|(?:i|do you) miss (?:you|me)|i wish you were (?:here|with me)|stay (?:with me|on the line)|(?:please |wait |no )*(?:dont|do not) (?:leave|go)(?: me)?(?: alone| yet)?|(?:are you|you) (?:alone|lonely|ok|okay|sad|bored|fine|alright|all right)|how are you(?: doing)?|how (?:is|are) (?:every(?:one|body|thing)|things|it)(?: going)?(?: (?:(?:at|back) home|(?:down |over )?there|on earth))?|what are you doing(?: now)?|wait for me|(?:ill|i will) be (?:right )?back|(?:hold on|one moment|wait a (?:moment|minute)|just a (?:moment|minute)))$/,
    'I’m on the line, and I’m not going anywhere.','host'),
  see:topic(/^(?:what (?:do|can) you see\b.*|(?:look at|watch|see) (?:me|this|what i(?:m| am)? do(?:ing)?)|(?:can|do|could|did) you (?:see|watch)(?: (?:me|this|that|it|us|what i see|where i am|my (?:view|screen)|the (?:moon|flag|earth)))?(?: (?:now|from there|too|as well))?|are you (?:watching|looking)(?: at)?(?: me| this)?)$/,
    'No. I only know where you stand, what you look at, and what your clock and your list say.','walk/moon/scenes.js, look()'),
  more:topic(/^(?:stop repeating (?:yourself|that|it)|(?:why (?:do|are|did) )?you (?:always |just |keep )+(?:say|saying|said|repeat|repeating) (?:the same|that|it|yourself)\b.*)$|^(?:(?:tell me|say|(?:is there|do you have|have you got)(?: any)?) )?(?:some ?)?(?:more|anything (?:more|else)|something else|the rest)(?: about (?:it|that|this))?(?: please)?$|^(?:go on|continue|and then|is that (?:all|it)|thats all|you (?:have )?(?:already )?(?:said|told me) (?:that|this|it)(?: (?:already|before))?)$/,
    'That’s all I have on that. Ask me about something else you see.','host'),
  joke:topic(/\b(?:jokes?|make (?:me|us) laugh|(?:something|be) funny)\b/,
    ({way,last=''})=>/about the delay\. You|only one I know/.test(last)?'That was the only one I know.':'I have one about the delay. You’ll get it in '+way.toFixed(1)+' seconds.','host'),
  // 'photo' is the number that was named, or the photograph before the eyes.
  photographer:topic(/^(?:(?:and|so) )?(?:who|whos|which (?:one|man|astronaut|of them))\b.*\b(?:(?:took|take|taken|taking|made|shot|held|holding|had|behind)\b.*\b(?:photos?|photographs?|pictures?|cameras?|shots?)|(?:took|shot|photographed) (?:this|that|it|these|those|them|one))\b|\b(?:photos?|photographs?|pictures?|ones?)\b.*\b(?:did|by|from) (?:neil|buzz|armstrong|aldrin)\b|(?<!\bwhere )\b(?:did|has|have) (?:neil|buzz|armstrong|aldrin)\b.*\b(?:take|taken|make|made|shoot)\b.*\b(?:photos?|photographs?|pictures?)\b|^did (?:neil|buzz|armstrong|aldrin)(?: armstrong| aldrin)? (?:take|shoot|make) (?:this|that|it)(?: one)?$|\b(?:photos?|photographs?|pictures?)(?: that)? (?:neil|buzz|armstrong|aldrin)\b.*\b(?:took|made|shot)\b|\b(?:who|where) (?:is|was|are|were) the photographers?\b/,
    ({photo})=>{
      const p=poseOf(photo),his=poses.filter(p=>p.by==='A').length
      if(p)return hands[p.by]+' took '+p.id.slice(-4)+', the record says. '+(p===portrait?'He is in it too, very small, in the gold visor.':'That was at about '+minute(p.t+30)+'.')
      if(photo)return 'The catalogue doesn’t say who held the camera for '+photo.slice(-4)+'.'
      return 'Neil Armstrong took most of them. The record gives him '+his+' of the '+poses.length+' that have a pin out there, and Buzz Aldrin the other '+(poses.length-his)+'. Walk up to a pin and ask again.'
    },'Ben Feist and Robin Wheeler, Apollo in Real Time, the table of photograph times: walk/moon/poses.js. The others: plates.json, whose notes carry no photographer'),
  portrayed:topic(/\b(?:photos?|photographs?|pictures?|images?|ones?|shots?)\b.*\b(?:neil|armstrong|him)\b|\b(?:neil|armstrong|he)\b.*\b(?:in|on) (?!this\b|that\b)(?:\w+ )*(?:photos?|photographs?|pictures?)\b|\bwhy (?:is|was) (?:neil|armstrong|he) (?:hardly|never|not|almost never)\b/,
    ({photo})=>/(?:5886|5916)$/.test(photo)?'NASA’s journal says that this is Neil Armstrong. There are hardly any others of him outside, because he held the camera most of the time.':
      'Hardly any, because he held the camera most of the time. NASA’s journal names him in two, 5886 and 5916. In 5903 he is the small figure in the gold visor.','Apollo 11 Lunar Surface Journal, as site/tranquility.json has it for as11-40-5886 and 5916. walk/moon/poses.js: who took what. plates.json, AS11-40-5903'),
  tally:topic(/^how many\b.*\b(?:photos?|photographs?|pictures?|shots?)\b.*\b(?:they|he|neil|armstrong|buzz|aldrin|crew|astronauts?|taken|surface|walk|moon|there|here|museum|hang\w*)\b/,
    'The catalogue here has more than a hundred and twenty of the walk, nearly all from one magazine, number 40. '+poses.length+' photographs have a pin out there, where the camera stood.','plates.json, the notes with “Moonwalk”. walk/moon/poses.js'),
  lens:topic(/\b(?:lens|lenses|hasselblad|zeiss|biogon|focal length|aperture|f ?stops?|shutter speed|magazine 40)\b|\b(?:what|which) (?:(?:kind|sort|type|make|brand) of )?(?:cameras?|film) (?:(?:did|was|were|is|had|do|does) )?(?:they|he|neil|armstrong|buzz|aldrin|the (?:crew|astronauts?)|used|on the moon|outside|in (?:the|their|his) cameras?)\b|\bwhat did (?:they|he|neil|the (?:crew|astronauts?)) (?:take|shoot|make) (?:(?:the|these|those|their|all) )*(?:photos?|photographs?|pictures?) with\b/,
    'Outside they had a Hasselblad with a Zeiss Biogon lens of 60 millimetres, and colour film on magazine 40. The catalogue names lens and magazine for every photograph.','plates.json, the notes of AS11-40. walk/moon/suit.js, camera(), names its sources'),
  kept:topic(/^(?!.*\b(?:tv|television|video|my|your|way)\b)(?:(?:and|so) )?(?:where(?: is| are|s)|what (?:happened|became)|did (?:they|he|the crew|neil|buzz)|(?:is|are) (?:the|their|his|that|those)|who has)\b.*\b(?:cameras?|hasselblads?|magazines?|films?|negatives?)\b.*\b(?:took|taken|now|today|left|leave|behind|back|home|still|photos?|photographs?|pictures?|crew|they|neil|armstrong|used)\b|^(?!(?:is|was|are|were) (?:this|that|it|these|those)\b).*\b(?:original|real) (?:films?|negatives?)\b|\bwhat (?:happened to|became of) (?:the|their|his) (?:cameras?|films?|hasselblads?)\b/,
    'I don’t know. The film came home with the crew. What became of the camera, no record in this museum says.','Transcript 111:31:01, printed page 408: the magazine goes up into Eagle. walk/moon/left.js lists what went out of the hatch, and names no camera'),
  hands:topic(/\bhow (?:do|can|did) (?:you|we|they|anybody)(?: \w+)? know\b.*\b(?:who|armstrong|neil|aldrin|buzz|he)\b.*\b(?:took|held|shot|made|photograph\w*|camera)\b/,
    'From a table by Ben Feist and Robin Wheeler, for Apollo in Real Time. It says when each photograph was taken and who held the camera.','site/tranquility.json, sources, photograph-times'),
  proof:topic(/^how (?:do|did|can|could|does) (?:you|they|we|any(?:body|one)|some(?:body|one)|the museum) (?:know|find|tell|work out|measure|say|get|determine|calculate)\b.*\b(?:where|places?|spots?|positions?|stood|taken|standing|cameras?|craters?|stones?)\b|^how\b.*\b(?:places?|pins?|cameras?|map|positions?|spots?)\b.*\b(?:measured|found|worked out|known|calculated|determined)\b|\bhow (?:exact\w*|accurate\w*|precise\w*|good|sure|certain)\b.*\b(?:places?|pins?|positions?|spots?|map|photos?|photographs?|pictures?|cameras?|measure\w*)\b|\bphotogrammetry\b|\bgood to \d+\b|\bpoints that it shares\b/,
    ({photo})=>{
      const p=poseOf(photo)
      return 'Worked out from the photographs themselves. A stone that can be seen in several of them ties their cameras together, and Eagle, whose size is known, gives the scale.'+(p?' '+trust(p)+' for '+p.id.slice(-4)+'.':'')
    },'docs/tranquility.md. site/tranquility.json, sources and sure. site/plan.py, proof()'),
  fall:topic(/^(?!.*\b(?:dust|flag|sun|night|asleep|answers?|signals?|words?|voice|messages?|over|eagle|lander|module|engine|columbia|capsule|they|he)\b)(?:.*\b(?:why|how (?:fast|quick\w*|long|slow\w*)|slow\w*|fast\w*|same (?:speed|time)|what happens|first)\b.*\b(?:fall\w*|fell|drops?|dropped|dropping|com(?:e|es|ing) (?:back )?down|feathers?|hammers?|balls?)\b.*|.*\b(?:fall\w*|drops?|dropped|com(?:e|es|ing) (?:back )?down)\b.*\b(?:slow\w*|fast\w*|quick\w*|same (?:speed|time)|first|at once|like (?:that|this))\b.*|.*\b(?:feathers?|slow motion|slow ?mo|free fall|acceleration|galileo)\b.*|(?:do|does|will|would|can) (?:things|stones?|rocks?|objects?|everything) (?:ever )?(?:fall|drop)\b.*)$/,
    'Everything falls more slowly on the Moon, because the pull is one sixth of ours. With no air, a feather falls as fast as a stone. From your shoulder that takes 1.3 seconds. At home a stone needs half a second.','walk/moon/frame.js: 1.622 m/s². From 1.4 metres that is 1.31 s, and .53 s under 9.81 m/s²'),
  lasting:topic(/^(?!.*\bmy\b)(?:(?:and|but) )?(?:why|how come|how long|how can|will)\b.*\b(?:foot ?prints?|boot ?prints?|prints|tracks)\b.*\b(?:stay|last|still|remain|survive|disappear|vanish|keep|forever)\b/,
    'There’s no wind and no rain up there to take them away, so the crew’s are still there. Yours stay in this browser until you smooth them out.','walk/moon/hours.js, today. walk/moon/prints.js'),
  noon:topic(/\b(?:hot|cold|warm|temperature|degrees|freez\w*)\b.*\b(?:night|noon|midday|daytime|by day|shade)\b|\b(?:night|noon|midday|daytime)\b.*\b(?:hot|cold|warm|temperature|degrees|freez\w*)\b/,
    'A spacecraft measured it from orbit. At noon the ground gets about 120 degrees Celsius hot, and before sunrise it has cooled to minus 178.','walk/moon/hours.js and today.js: Diviner on the Lunar Reconnaissance Orbiter, as in warm below'),
  // What the page has at 102:44:04, and who the page gives it to.
  warning:topic(/\b(?:watch|mind|got) (?:your|the|my|our) shadow\b|\bshadow out there\b/,
    'The page gives these words to Buzz Aldrin, at 102:44:04: “Watch your shadow out there.” On the tape it sounds more like “Got the shadow out there”. In Shadow you can hear it and decide.','Transcript 102:44:04, printed page 315, LMP. docs/tranquility.md, the words of the landing'),
  guesses:topic(/\bmachine captions?\b|\bcaptions?\b.*\b(?:wrong|strange|funny|nonsense|mean)\b|^what (?:is|are) (?:a |the )?captions?$/,
    'Words that a program wrote down while it listened to a tape. Nobody corrected them. Many are right, some are wrong, and so the museum shows them as guesses.','DATA.md, Whisper. site/credits.html, Guessed by a machine'),
  track:topic(/\bhr ?[12](?: ?\d{1,2})?\b|\bwhat (?:is|are) (?:an? |the |these )?(?:(?:tape |radio )?channels?|tape tracks?)\b/,
    'A name for one track of the tapes of Mission Control. HR1.15 is recorder 1, track 15, and the archive marks it CAPCOM, the voice that spoke with the crew.','DATA.md. The names of the archive’s files, such as A11_T884_HR1U_CH15, and walk/mission.js, HR1.15 CAPCOM R'),
  capcom:topic(/^(?:what|whats|who|whos)\b.*\bcap ?com\b/,
    'The capsule communicator, the one voice in Houston that speaks with the crew. The transcript calls him CC and gives no name.','walk/moon/landing.js and voices.js, the speakers of the transcript'),
  eleven:topic(/^(?:which|what) (?:mission|flight|apollo)\b(?: number)?(?: (?:is|was) (?:this|it|that))?$/,
    'Apollo 11, in July 1969. Neil Armstrong and Buzz Aldrin landed in Eagle, and Michael Collins stayed in orbit in Columbia.','docs/tranquility.md. walk/moon/frame.js, LANDING'),
  eva:topic(/^(?:what|whats)\b.*\beva\b/,
    'Extravehicular activity, their word for work outside the ship. This one took two and a half hours.','walk/moon/hours.js, the hatch from 109:07:33 to 111:39:13'),
  number:topic(/\bwhat (?:does|do|is) (?:the )?as ?11(?: ?\d\d)?(?: \d{4})?(?: (?:mean|stand for))?$|\bwhat (?:does|do|is|are) (?:the )?(?:letters|numbers?) (?:on|of|under|over) (?:the|a|this|these) (?:photos?|photographs?|pictures?)(?: (?:mean|for))?$|\bwhat (?:is|does|was) (?:a |the )?(?:film )?magazines?(?: mean)?$|^(?:what|which) (?:film )?(?:magazine|roll)\b.*\b(?:this|that|it)\b(?! museum).*$/,
    ({photo})=>/^as11-\d\d-\d{4}/i.test(photo??'')?'This is '+photo.toUpperCase()+': Apollo 11, film magazine '+photo.slice(5,7)+', picture '+photo.slice(8)+'.':'AS11 stands for Apollo 11. Then come the film magazine and the number of the picture. Magazine 40 held nearly all the photographs of the walk.','site/gallery.json and plates.json, the names of the frames'),
  // What the machines behind the matches of The Photographs do.
  programs:topic(/^(?:what|whats|who|whos)(?: (?:is|are|does|do))? (?:siglip|dino ?v ?2?)(?: 2)?(?: and (?:siglip|dino ?v ?2?)(?: 2)?)?(?: (?:mean|do|for))?$|^how (?:does|do) (?:siglip|dino ?v ?2?)(?: 2)? work$|^(?:how (?:sure|good|certain|reliable|exact|accurate) (?:is|are)|(?:can (?:i|we) )?trust) (?:the|this|that|these|those)(?: title| image)? match(?:es)?$/,
    'Two programs compared the photographs. DINOv2 finds pictures that look alike, SigLIP 2 finds pictures that fit some words. Both only measure likeness.','README.md, which model answers which question'),
  // Nobody weighed the stones out there.
  haul:topic(/^(?!.*\b(?:photos?|photographs?|pictures?|films?|tapes?|time|long|money|cost|air|oxygen|fuel|i|we|you|my)\b)(?=.*\bhow (?:many|much)\b)(?:.*\b(?:stones?|rocks?|samples?|soil|dust|moon ?rocks?)\b.*\b(?:collect\w*|gather\w*|pick\w*|bring|brought|take|took|taken|carr\w+|get|got|home|back)\b.*|.*\b(?:they|he|neil|armstrong|buzz|aldrin|crew|astronauts)\b.*\b(?:bring|brought|collect\w*|take|took|carr\w+)\b.*\b(?:home|back)\b.*|.*\b(?:they|he|neil|armstrong|buzz|aldrin|crew|astronauts)\b.*\bcollect\w*\b.*)$/,
    'Near the end of the walk Neil Armstrong said that it was about 20 pounds of “carefully selected, if not documented, samples”. What the scales showed, and how many stones, no record here says.','Transcript, printed page 408. walk/moon/voices.js, Twenty pounds of samples'),
  farther:topic(/^(?!.*\b(?:walk\w*|run|drive|drove|radio|see|crater|did)\b)(?:.*\b(?:balls?|golf|stones?|rocks?|things|frisbees?|arrows?|throws?|shots?)\b.*\b(?:further|farther|higher)\b.*|.*\bhow far (?:would|could|can|does|do|will)\b.*\b(?:balls?|golf|stones?|rocks?|throw|frisbees?|arrows?)\b.*)$/,
    ({clock})=>'Several times as far as at home. The pull is one sixth of ours, and no air slows it down.'+(lately(clock)?'':' Throw a stone, and ask me how far it went.'),'Calculated: the way of a throw for 1.622 and 9.81 m/s², walk/moon/throw.js'),
  escape:topic(/^(?:(?:and|so|but) )?(?!.*\b(?:eagle|rocket|engine|they|columbia|did)\b).*\b(?:(?:throw|kick|shoot|hit)\b.*\b(?:(?:in)?to (?:space|orbit|the (?:sky|sun|earth)|earth)|off the moon|never (?:comes?|falls?|lands?) (?:back|down|again))|(?:jump|leap)\b.*\b(?:into (?:space|orbit)|off the moon|to (?:the )?earth))\b.*$/,
    'No. The Moon pulls only a sixth as hard as the Earth, but whatever is to leave it for good has to go faster than two kilometres a second. No arm and no leg can do that. It comes down again, only later.','Calculated: 2.4 km/s from 1.622 m/s² and a radius of 1737 km. The best throw here leaves the hand at 13 m/s: walk/moon/throw.js'),
  pits:topic(/^(?:(?:and|so|but) )?(?!how many\b|.*\b(?:engine|exhaust|rocket|motor|eagle|big|large|wide|deep|far|old|called|named?|little west)\b)(?:(?:how|why)\b.*\b(?:craters?|holes)\b.*\b(?:there|here|come|came|from|get|got|made?|form\w*|appear\w*|exist|happen\w*|on the moon)\b.*|where (?:do|did|does)\b.*\b(?:craters?|holes)\b.*\bfrom\b.*|(?:what|who) (?:makes?|made|caused?|causes|dug|formed|creates?|created)\b.*\b(?:craters?|holes)\b.*|what(?:s| is| are|re) (?:the |these |those |all (?:the|these|those) )?(?:moon )?craters(?: \w+)?|what(?:s| is) a (?:moon )?crater(?: \w+)?|why (?:are there|does the moon have|has the moon)\b.*\b(?:craters|holes)\b.*)$/,
    'Craters are holes. Something from space struck the Moon, and there’s no rain and no wind to wear them down. Neil Armstrong even saw tiny ones in the stones, as if shot had hit them.','A11 air-to-ground transcript, 111:00:02, “they look like little impact craters where BB shot has hit the surface”. NASA, Apollo 11 Image Library, AS11-37-5456, the impact that created West Crater'),
  sole:topic(/^(?:(?:and|so|but) )?(?!.*\b(?:last|stay|remain|still|disappear|until|eagle|lander|pads?|legs?)\b)(?:how (?:big|long|wide|large|small)\b.*\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|prints?|boots?|soles?|shoes?)\b.*|(?:what|which) (?:shoe |boot )?size\b.*\b(?:shoes?|boots?|feet|foot|prints?|wear|wore|have|had)\b.*|(?:why|how come)\b.*\b(?:foot ?prints?|boot ?prints?|prints|tracks)\b.*\b(?:clear\w*|sharp|crisp|clean|visible|perfect|detailed|neat|exact)\b.*|(?:why|what)\b.*\b(?:lines|stripes|bars|ridges|pattern|grooves)\b.*\b(?:foot ?prints?|boot ?prints?|prints?|boots?|soles?)\b.*)$/,
    'About 32 centimetres long and 15 wide, with bars across. The soil is as fine as powder and keeps the mark of every bar. Neil Armstrong could see the treads right after his first step.','docs/site-survey.md, The boot prints. Transcript 109:24:48, printed page 377'),
  relay:topic(/^(?:(?:and|so|but) )?(?:(?!.*\b(?:i|my|we|our|you|your)\b)how\b.*\b(?:photos?|photographs?|pictures?|films?|images?|video|tv|television|footage|signal)\b.*\b(?:get|got|come|came|sent|reach\w*|arrive\w*|transmit\w*|travel\w*)\b.*|how (?:did|could|was|were) (?:they|the crew|houston|nasa) (?:send|transmit|broadcast|get|bring)\b.*\b(?:photos?|photographs?|pictures?|films?|images?|video|tv|television|footage)\b.*|how (?:did|could) (?:they|we|people|the (?:world|people)|every(?:body|one)|any(?:body|one)|families)\b.*\b(?:see|watch)\b.*\b(?:tv|television|live|at home|on earth|from (?:earth|home))\b.*)$/,
    'The television came by radio, while it happened. The photographs had to wait. They came home with the crew, on film.','Transcript 109:22, “We’re getting a picture on the TV”, and 111:31:01, printed page 408: the magazine goes up into Eagle'),
  trio:topic(/^(?:(?:and|so|but) )?(?:(?:what|which|whats|how many|tell (?:me|us) about)\b(?!.*\b(?:when|where|time|still|hear|left)\b).*\b(?:experiments|science)\b.*|(?:did|were) (?:they|there|the crew)\b.*\b(?:experiments|science)\b.*)$/,
    'There were three. A sheet of foil caught what the Sun blows out, and went home with the crew. A seismometer could feel a footstep. A mirror still sends laser light back to the Earth.','Geiss and others, Space Science Reviews 110, 2004. AS11-40-5873 and 5946 to 5953. International Laser Ranging Service'),
  lean:topic(/\b(?:eagle|lander|module|she|it)\b.*\b(?:lean\w*|tilt\w*|crooked|slanted|not straight|askew)\b/,
    'The ground falls to the east there, so Eagle leans back by 4.4 degrees. That was measured in the crew’s photographs.','docs/site-survey.md, Eagle: 4.4 degrees back, and 1.7 to the south. docs/tranquility.md, The slope'),
  // Who made the labels, and who has looked at them.
  labels:topic(/^(?:who|whos)\b.*\b(?:wrote|written|writes|made|checked|checks|approved|reviewed)\b.*\b(?:labels?|texts?|signs?|captions?|words|notes|descriptions?|facts|it all|all (?:this|that))\b|\bwho (?:built|made|created|designed|programmed) (?:this|it|that|all (?:this|that|of (?:this|it))|(?:the|this) (?:moon|place|museum|website|site|page|game|app))$|\b(?:historians?|experts?|scientists?|scholars?|anybody|anyone|somebody|nasa)\b.*\b(?:check\w*|review\w*|approv\w*|confirm\w*|prove[dn]?|look(?:ed)? at)\b|\b(?:ai|artificial intelligence|a machine|a computer|chatgpt|claude|gpt)\b.*\b(?:made?|make|built|build|wrote|write|written|generated?|created?|draw|drew)\b|\b(?:made|built|written|generated|created|drawn) (?:by|with) (?:an? )?(?:ai|artificial intelligence|machine|computer|chatgpt|claude|gpt)\b|\bai generated\b/,
    'An AI model built Tranquility Base, measured it and wrote most of the labels there. Other runs tried to prove it wrong. No historian has checked it yet. The Credits page tells what is what.','site/credits.html, The tools'),
  source:topic(/^(?:(?:are|r) (?:you|u) (?:really |quite )?(?:sure|certain)|really|prove (?:it|that)|says who|(?:can|should|do) i (?:trust|believe) (?:you|that|this|it)|trust (?:you|(?:this|what) you (?:say|tell)|what (?:is|it) (?:written|says)|these (?:texts?|labels?|signs?))|i (?:dont|do not) (?:believe|trust) (?:you|that|this|it)|(?:(?:can|could|do|are|will|did) you )?(?:\w+ )?(?:lie|lying|wrong|be wrong|making (?:this|that|it) up|make (?:\w+ )?(?:mistakes?|errors?|things up)|know everything)|are you (?:always )?right|how (?:sure|certain) are you|what (?:do you not|dont you) know|no (?:it|that|you|they|he) (?:is not|isnt|are not|arent|was not|wasnt|did not|didnt|does not|doesnt)|(?:thats|that is|youre|you are|its) (?:not (?:true|right|correct)|wrong|lying|false|a lie)|is (?:that|this|it) (?:true|right|correct)|(?:what|whats|where|wheres)(?: is| are)? (?:your|the) (?:sources?|proof|evidence)|(?:(?:your|the|any|what) )?(?:sources?|proof|evidence)|citation needed|according to (?:whom|who|what)|who (?:says so|told you (?:that|this|it|so))|(?:(?:that|this|it) )?(?:doesnt make (?:any )?sense|does not make (?:any )?sense|makes no sense)|(?:that|this) (?:cant|cannot) be (?:right|true|correct)|nonsense|(?:where|how) (?:did|do|can) you (?:get|know|learn|find)\b.*|how do you work|who (?:wrote|writes) (?:your (?:lines|words|answers|texts?)|what you (?:say|said)))$/,
    'What I say about the place was written down before, with a source for each line. The rest I don’t know.','docs/companion.md, every line has a source'),
  message:topic(/^(?:tell|ask|call|phone|ring|say (?:hello|hi|goodbye) to|give) (?:my|him|her|them|every(?:one|body)|m[uo]m|dad|the (?:others|kids|world))\b(?! (?:the |a )?(?:photos?|pictures?))|^(?:tell|ask|say (?:hello|hi|goodbye) to) (?:houston|mission control|nasa|neil|armstrong|buzz|aldrin|(?:michael |mike )?collins|the (?:president|crew|astronauts?))\b|\b(?:wi ?fi|internet|google|facebook|whats ?app|5g)\b|\b(?:(?:my|mobile|cell|smart) ?)?phones? (?:works?|signal|reception|network)\b/,
    'I have a line to you, and to nobody else.','host'),
  close:topic(/^how (?:do|can|could) i (?:hang up|(?:end|close|quit|leave) (?:this|it|you|the (?:call|guide|panel|line|conversation))|(?:get rid of|turn off|switch off|disconnect) (?:you|this|it)|(?:turn|switch) you off)\b/,
    'Choose End in the panel. I’ll be here if you call again.','host, and walk/guide-panel.js'),
  face:topic(/^(?:is|are|was) (?:neil|armstrong|buzz|aldrin|he) (?:in|on) (?:the|this|that|these)\b|^(?:is|was) (?:that|this|it|he) (?:neil|armstrong|buzz|aldrin|him|one of them|an astronaut)\b(?!.*\b(?:voices?|talking|speaking|saying)\b)|^(?!.*\b(?:radio|tape|line)\b)(?:who|whos|which (?:one|astronaut|of them))(?: is| was| are)?(?: (?:that|this|it|he|they|the (?:man|astronaut|person|one)))? (?:in|on) (?:the|this|that|these|your)\b|^(?:who|whos)(?: is| was)? (?:that|this|the) (?:man|person|astronaut|guy)(?: (?:in|on) .*)?$|^which (?:one|astronaut|of them|man) (?:is|was) (?:neil|armstrong|buzz|aldrin)\b/,
    'I never tell people apart by their looks. The title of a photograph says who it is, where the archive knows.','docs/tranquility.md, Honesty. walk/moon/scenes.js, the title at a pin'),
  fell:topic(/\bflag (?:still|fell|falls?|fallen|gone)\b|\bflag\b.*\b(?:today|nowadays|these days)\b|\bcolou?r\b.*\bflag\b.*\b(?:today|still)\b|\b(?:happen\w* (?:to|with)|became of) the flag\b|\b(?:did|will|does) the flag (?:fall|survive|stay|get|blow)\b|\b(?:knock\w*|blow\w*|blew)\b.*\bflag\b|\bthey\b.*\b(?:bring|brought|take|took|taken)\b.*\bflag (?:back|home|away|with them)\b/,
    'Buzz Aldrin saw it fall when Eagle left. No picture shows how it lies, and nobody knows what colour it has today.','Buzz Aldrin, Return to Earth, 1973: walk/moon/left.js. Lunar Reconnaissance Orbiter Camera team, lroc.asu.edu/images/537: walk/moon/flag.js. Paul Spudis, Faded Flags on the Moon, 2011: walk/moon/left.js'),
  size:topic(/\bhow (?:tall|big|high|large|wide)\b.*\b(?:eagle|lander|module|lm|lem|space ?(?:ship|craft))\b|\b(?:eagle|lander|module)\b.*\b(?:right|real|true|life|full|original) size\b|\b(?:size|height) of (?:the )?(?:eagle|lander|(?:lunar )?module|lm)\b/,
    ({clock})=>clock<LIFTOFF?'Almost seven metres high, and nine and a half across its legs.':'It was almost seven metres high. The lower half that is left is a little over three, and nine and a half across its legs.',
    'Apollo News Reference, Lunar Module, Grumman 1969: 22 feet 11 inches, 10 feet 7 inches and 31 feet'),
  cloth:topic(/^how (?:tall|big|high|large|wide|long) (?:is|was) (?:the|that|this) (?:american )?(?:flag|flagpole)\b|\bsize of the flag\b/,
    ({clock})=>'The cloth is one and a half metres wide'+(clock<LIFTOFF?', and its top is a little over two metres up.':'. It has lain on the ground since Eagle left.'),'walk/moon/flag.js: 1.52 and 2.18 metres. walk/moon/left.js'),
  edge:topic(/\bhow far (?:can|could|may) (?:i|we) (?:go|walk|run|get)\b|\b(?:edge|end) of (?:the|this) (?:world|map|moon(?! ?walk)|ground)\b|\bwhere does (?:the (?:world|map|moon|ground)|it|this|everything) (?:end|stop)\b|\bis there an? (?:edge|end|border|wall|limit)\b|\b(?:walk|go|run|get) (?:all )?(?:the way )?(?:around|round) the (?:whole |entire )?(?:moon|world)\b|\bhorizon\b/,
    'Walk as far as you like, the ground goes on for some kilometres. The Moon is small, so its horizon is less than two and a half kilometres away.','walk/moon/ground.js, eight kilometres in steps of sixteen metres. The horizon calculated from RADIUS and EYE'),
  cabin:topic(/^(?!(?:how|when|why|who|did|where|what (?:is|was|did))\b)(?:(?:see|look|peek) inside(?: (?:it|there))?$|.*\b(?:climb|go|going|get|sit|be|come|look|let)\b.*\b(?:in|into|inside|up)\b.*\b(?:eagle|lander|module|lm|lem|space ?(?:ship|craft)|hatch|cabin|cockpit|ladder)\b|(?:climb|enter|open|board)\b.*\b(?:ladder|eagle|lander|module|hatch|cabin)\b)/,
    'Not from out there. But you can stand at Eagle’s window on the way down. Shall I turn the clock there?','walk/moon/ride.js','hour_coming'),
  alarm:topic(/^(?!who\b).*\b(?:alarms?|120[12])\b|^(?!.*\b(?:you|your|my|i)\b).*\bcomputers?\b.*\b(?:crash\w*|fail\w*|broke\w*|break|restart\w*|reboot\w*|overload\w*|froze|freeze)\b/,
    'The computer had more to do than it had time for. It started again with what mattered most, and flew on. Shall I turn the clock there?','walk/moon/ride.js, NOTES: Peter Adler on the alarms','hour_coming'),
  fuel:topic(/\b(?:fuel|propellant|gas(?:oline)?)\b/,
    'Five percent was left a minute before Eagle stood. Shall I turn the clock there?','walk/moon/ride.js, NOTES and LOW','hour_coming'),
  farthest:topic(/\bhow far\b.*\b(?:they|he|neil|buzz|armstrong|aldrin|the (?:crew|astronauts?|men))\b|\bf[au]rthest\b/,
    'The farthest was the rim of the crater in the east, sixty metres away. What they set up stood within thirty metres of Eagle.','The places of the cameras of AS11-40-5954 to 5961: walk/moon/poses.js. The places of the instruments: walk/moon'),
  limit:topic(/\b(?:run(?:ning|s)? (?:out|low)|how much (?:air|oxygen|time)|(?:air|oxygen|time|battery) (?:is |do i have |have i (?:got )?)?left|how (?:much )?(?:long(?:er)?|time)(?: more| longer)?(?: \w+){0,2} (?:i|we) (?:stay|have|got|keep|walk|be|remain|last|survive)|(?:i|we|^) ?stay (?:here |there |out here )?(?:for ?ever|longer|a while|all (?:day|night)|as long)|when (?:do|must|should|will) (?:i|we) (?:have to |need to )?(?:go|leave|come|return|be)|(?:will|am) i (?:going to )?(?:die|suffocate))\b|^how much longer$/,
    'Your air never runs out. Stay as long as you like.','host. Nothing in walk/moon counts it'),
  original:topic(/\b(?:real|original|actual|genuine|authentic) (?:voices?|sounds?|tapes?|recordings?|radio|audio)\b|\b(?:voices?|radio|tapes?|recordings?|sounds?|audio|breathing|breath|tones?|beeps?|noises?) (?:really )?(?:real|original|fake|genuine|authentic|from 1969)\b|\breally (?:what (?:they|he) said|(?:his|their|armstrongs|neils) voice)\b|\b(?:photos?|photographs?|pictures?|films?)\b.*\b(?:real|ai|fake|generated|genuine|authentic)\b|\b(?:real|ai|fake|genuine|authentic) (?:photos?|photographs?|pictures?|films?|astronauts?|man|men|person|people)\b/,
    'The voices on the radio and the photographs on the pins are from 1969. My tones, the breath and the fan were made by the museum.','docs/tranquility.md. walk/moon/voices.js and sound.js. walk/guide-line.js'),
  seen:topic(/^(?:the )?(?:seen|real ground)(?: button)?$|\b(?:seen|real ground) (?:button|key|mean|do|for)\b|^(?:what is|whats|where is|wheres|show me) (?:the )?real ground$|^what (?:does|do|is) (?:the )?(?:key |letter |button )?p(?: (?:key|button|do|for))*$|\bwhat (?:do|does) (?:the |all |your )?(?:photos|photographs|pictures) (?:really |actually )?(?:show|cover|prove)\b|\b(?:which|what|how much|only)\b(?:(?! i | me ).)*\b(?:photographed|in (?:a|the|any) photo(?:graph)?s)\b|\bwhy (?:did|has|is|are) (?:\w+ ){1,4}(?:go|gone|went|turned?|become|became) (?:dark|black)\b|\bwhy (?:is|are) (?:the |some |part |most |half |of )*(?:ground|floor|soil|rest)\b.*\b(?:dark|black)\b|\bwhat (?:is|are) (?:the|these|those|all the) (?:thin |gr[ae]y )?lines\b|\b(?:bright|lit|dark|black) (?:parts?|areas?|patch(?:es)?|spots?)\b|\b(?:lights?|sun) (?:back )?on(?: again)?$/,
    ({touch,clock})=>(lately(clock)&&night(clock)?'It’s night there now. ':'')+'Press '+(touch?'“Real ground” beside the clock':'P')+', and you walk on the crew’s own photographs, laid flat. Where only thin lines are left, no photograph shows the ground well. Press it again, and all of it comes back.','walk/moon/underfoot.js and witness.js. walk/index.html, #seen'),
  real:topic(/\b(?:real(?:istic)?|(?:really|actually)(?: (?:here|there|on|look\w*|like|the)\b|$)|(?:is|are) (?:it|this|that|these|we) (?:a |all )?live\b|live (?:pictures?|images?|stream|video|camera|feed)|happening (?:right )?now|is (?:it|this|that) happening|is (?:this|that) (?:what|how) (?:it|this|the moon|the place) (?:really |actually )?looks?|in real time|faked?|filmed|studio|made up|invent(?:ed|ions?)?|fiction\w*|cgi|simulat\w*|accurate|exact|true|guess(?:es|ed|work)?|how do you know|rebuilt|reconstruct\w*|vr)\b/,
    ({touch,clock})=>lately(clock)?'This is no live picture. Where Sun, Earth and stars stand is worked out for this minute. The rest is rebuilt from photographs and measurements, and how the fallen things lie is a guess.':
      'What stands there and the land, with its craters and two thousand stones, come from the photographs. Soil and far land are made up. What throws no shadow is the museum’s. '+(touch?'The button “Real ground”':'The key P')+' shows what the photographs cover.','docs/tranquility.md, Honesty. walk/moon/land.js, ground.js and witness.js. Today: sky.js, today.js, stars.js and left.js'),
  missing:topic(/\b(?:(?:magnificent )?desolation|beautiful view|(?:hear|play|listen to|recording of|tape of|sound of)\b.*\b(?:plaque|aldrin (?:on|com\w*|climb\w*|go\w*)|(?:down|on) the ladder|(?:flag (?:being )?(?:raised|raising|go\w*|planted))|core tubes?))\b/,
    'The museum has no tape of that. Of the walk’s 152 minutes it has 67. NASA’s transcript prints what was said in the others.','walk/moon/hours.js, kept. Not in this museum: 109:26 to 109:55, 110:05 to 110:10 and 111:00 to 111:18'),
  second:topic(/\b(?:buzz|aldrin|second (?:man|person|astronaut|one))\b.*\b(?:follow\w*|(?:c[ao]me|coming|step\w*|climb\w*|go|goes|going|went|get|got|set|walk\w*)\b.*\b(?:out|down|off|foot|moon|ladder|surface|after|too))\b/,
    'Buzz Aldrin followed at about 109:43, nineteen minutes after Neil Armstrong. The museum has no tape of that.','Transcript 109:24:14 and 109:43:08, printed pages 377 and 382. walk/moon/hours.js, kept'),
  crosses:topic(/(?<!docking )\bcross(?:es)?\b|\bplus signs?\b/,
    'They belong to the camera. A plate with small crosses sat in front of the crew’s film. Your own camera draws them as well.','walk/moon/film.js and magazine.js'),
  words:topic(/^(?:who said (?:that|this|it)|who was (?:that|this|it)(?: (?:voice|man|person))?|was (?:that|this|it) (?:the voice of )?(?:neil|armstrong|neil armstrong|buzz|aldrin|buzz aldrin|collins|houston)(?: (?:talking|speaking|on the radio))?)$|^(?:who|whos)(?: is| was| are)?(?: (?:that|this|it|he))? (?:talking|speaking|on the (?:radio|tape|line))\b|\bwhose voice\b|\bwhat (?:is|are|was|were) (?:he|they|the (?:man|men|voices?|crew|astronauts?))\b.*\b(?:saying|talking about)\b|\bwhat (?:did|does|do) (?:he|they) just say\b|\bwhat (?:is|are|does|do|did) (?:houston|mission control|the control room) (?:just |now )?(?:say|saying|talking about)(?: (?:now|there|here))?$|\b(?:cant|cannot|dont|couldnt|hard to|did not|didnt) (?:understand|make out|hear|follow|catch) (?:them|him|(?:the|that) (?:radio|tape|voices?|words?|man))\b|\b(?:subtitles?|captions?|transcript)\b|^(?:im|i am|my \w+ is|we are)(?: (?:a bit|almost|nearly|half|partly))* (?:deaf|hard of hearing)$|^i (?:cant|cannot|can hardly|dont) hear (?:well|much|very well|properly)$|\bwhat language\b/,
    'While a tape plays, its words stand at the top left, under the name of whoever speaks. For the control room, switch on the captions on the pause page.','walk/moon/scenes.js, the words of a tape. walk/index.html, Show captions'),
  globe:topic(/^(?!.*\b(?:weather|time is it|belongs?|owns?|owned|won|win|race|first|flag|built|made|trained)\b).*(?:\b(?:which|what) (?:country|countries|continents?|oceans?|side of (?:the )?earth|part of (?:the )?earth)\b|(?<!^why )\b(?:new york|london|paris|berlin|usa|america|africa|europe|asia|australia|china|india|japan|england|germany|france|brazil|my (?:country|city|town))\b)/,
    ({clock})=>lately(clock)?'I can’t tell you which side faces you at this minute.':clock<at(103,30)?'South America faces you at this hour. It’s late in the afternoon there.':clock>=at(107,15)&&clock<at(113,15)?'Mostly the Pacific faces you at this hour.':
      clock>=at(124,0)?'The Atlantic faces you at this hour. In the west of Africa the Sun is just going down.':'I can’t tell you which side faces you at this minute.','walk/moon/ephemeris.js, longitude: 56 degrees west at the landing, 162 at 110:00, 11 at liftoff'),
  nearside:topic(/\b(?:dark|far|near|back|hidden) side\b(?! of (?:eagle|the (?:lander|module)))|\bearth\b.*\b(?:mov\w*|ris(?:e|es|ing)|sets?|setting|still|same place)\b|\bearth ?rise\b/,
    'You’re on the side that always faces the Earth. So the Earth hangs there, and neither rises nor sets.','walk/moon/ephemeris.js: it moves by less than two degrees over the whole stay'),
  shadow:topic(/\bshadows?\b|\b(?:turn|switch) (?:on|off) the (?:lights?|lamps?)\b|^(?:the )?(?:lights?|lamp)(?: (?:on|off))?$|^(?:its |it is )?(?:too|so|very) dark(?: (?:here|out here|there))?$|\bwhere (?:does|did) (?:the|this|all this|all the) (?:sun ?)?light come\b|^(?:from )?where (?:comes?|came|is) (?:the|this|all this|all the) light\b/,
    ({clock})=>lately(clock)&&night(clock)?'It’s night there now. The only lamp is the Earth, and it lights the ground a little.':
      'There’s one lamp, the Sun'+(lately(clock)?'':', and it stands only '+Math.round(sunHeight(clock))+' degrees high')+'. No sky lights the dark side, only the bright ground shines back a little.','docs/tranquility.md, One Sun. walk/moon/ephemeris.js. Today: pastNoon() above'),
  mute:topic(/\b(?:stop|turn (?:off|down)|switch off|mute|pause|silence) (?:the |this |that |all )?(?:original )?(?:tapes?|radio|sounds?|recordings?|voices?|clock|music|noises?|breathing)\b|\b(?:too|so|very) loud\b|\b(?:tapes?|radio|sounds?|voices?|noise|it|this) (?:is|are|s) (?:really |pretty |quite )?loud\b|\b(?:quieter|less noise)\b|\b(?:voices?|radio|tapes?|sound|volume) (?:is|are) (?:too|so|very) (?:quiet|low|soft)\b|\b(?:turn|switch|make) (?:it|this|that|them) (?:off|down|up|lower|louder|softer|quieter)\b|\b(?:turn|switch|make|put) (?:the |this |that |all )?(?:radio|sounds?|volume|voices?|tapes?|music|noise) (?:off|down|up|lower|louder|softer|quieter)\b|\bvolume\b/,
    'I can’t do that from here. A turn of the clock ends a tape, and the pause page has the sound settings.','walk/moon/radio.js, moved(). walk/index.html, the pause page'),
  delay:topic(/\b(?:why\b(?!.*\b(?:fall\w*|drop\w*|stones?|rocks?|jump\w*|feathers?|come down|walk\w*|mov\w*|they|he|everything|things)\b).*\b(?:slow\w*|late|long|delay\w*|wait\w*|lag\w*)|what takes (?:you )?so long|(?:the|this|your|any|is there a) (?:delay|lag|gap)|(?:so |very |too )slow|how long\b.*\b(?:signal|message|words?|answer|light|radio)|speed of light|hurry up|(?<!\b(?:go|walk|run|move) )faster)\b/,
    ({way})=>'My words aren’t slow, the way is long. Light needs '+way.toFixed(1)+' seconds from me to you, and as long back.','walk/moon/ephemeris.js, fitted to JPL DE421'),
  line:topic(/\b(?:your voice|(?:you|do you) sound (?:like|so|very|strange|far|funny|different)|(?:hear|understand) you|louder|speak up|volume|bad (?:line|connection))\b/,
    'That’s the line. It carries only the middle of a voice, from about 300 to 3000 hertz.','walk/guide-line.js'),
  far:topic(/\bhow (?:far|close|near)\b.*\b(?:home|earth|museum|houston|you|away|am i|are we)\b|\bdistance (?:to|from|between) (?:the )?(?:home|earth|museum|houston|moon)\b|^(?:and )?how far (?:away )?(?:is|was) (?:it to )?the moon\b|\bhow (?:many|much) (?:kilomet(?:re|er)s|miles|km)\b/,
    ({way})=>'About '+thousands(way*LIGHT)+' kilometres. Light takes '+way.toFixed(1)+' seconds for that, and so does every word of ours.','walk/moon/ephemeris.js, fitted to JPL DE421'),
  beep:topic(/^i (?:can |could )?(?:hear|heard) (?:something|(?:a|some|strange|weird) (?:noises?|sounds?|tones?)|noises|sounds|(?:a |some |the )?(?:be+p\w*|hum\w*|breath\w*|static|crackl\w*|hiss\w*|fan))\b.*$|\b(?:be+ps?|bleeps?|tones?|(?:sounds?|noises?)(?= (?:do|did|can|am|is|was|that|i|in|at|when|before|after)\b)|(?:that|this|the|a|those|these|strange|weird) (?:sounds?|noises?)|hum(?:ming)?|hiss\w*|breath(?:ing)?|fan|pump)\b/,
    'Breath and fan are your own suit. The short high tones are on the tapes, around Houston’s words. Two lower ones open and close my line. The museum made mine, and the sounds of the suit.','Measured on 58 tones in the museum’s own cuts of the walk, near 2,520 and 2,475 Hz. walk/guide-line.js, TONES. walk/moon/sound.js'),
  quiet:topic(/\b(?:(?:why|how come)\b.*\b(?:quiet|silent|silence|sounds?|noise|hear)|(?:so|very|really|too) (?:quiet|silent)|(?:no|any) (?:sounds?|noise)|(?:hear|makes?) (?:nothing|no)|(?:cant|cannot|dont|can|could|do) (?:(?:i|you|we) )?(?:not )?hear (?:anything|any|my (?:own )?(?:steps|footsteps))|(?:sounds?|noises?) (?:in space|on the moon|out here|here)|^hear anything|anything to hear)\b/,
    'There’s no air out there to carry a sound. What you hear is your own suit, and the radio.','docs/tranquility.md. Breath and fan are made by the museum: walk/moon/sound.js'),
  air:topic(/\b(?:air|life ?support|my (?:back ?pack|rucksack)|atmosphere|(?<!solar )wind|windy|breathe|oxygen|vacuum|weather(?! in)(?!.*\b(?:home|earth)\b)|rain\w*|snow(?! ?(?:m[ae]n|angels?))\w*|(?:dust ?)?storms?|thunder\w*|kites?|balloons?|parachutes?|candles?|(?:light|strike|burn) (?:a |the )?match(?:es)?|(?:light|make|start|have|build) (?:a |any )?(?:camp ?)?fire|fire burn|(?:my|the) (?:helmet|gloves?)|helmets?|space ?suit|(?<!\b(?:dust|soil|dirt)\b.*)my suit|without (?:a |the )?suit)\b/,
    'There’s no air, and so no wind and no weather. Your suit brings its own.','docs/tranquility.md, No haze, no blue shade'),
  warm:topic(/\b(?:hot|cold|warm|temperature|freez\w*|heat(?!er)|degrees|thermometer)\b/,
    ({clock})=>lately(clock)?'I have no thermometer there. A spacecraft measured it from orbit. At noon the ground gets about 120 degrees Celsius hot, and before sunrise it has cooled to minus 178.':
      'I have no thermometer there. On a tape Neil Armstrong reads the one on the camera, and it shows zero. He doesn’t say on which scale.','A11 air-to-ground transcript, 109:55:25, printed page 385. walk/moon/voices.js. Today: Williams and others, The global surface temperatures of the Moon, Icarus 283, 2017, at the equator: https://ui.adsabs.harvard.edu/abs/2017Icar..283..300W/abstract'),
  stars:topic(/\b(?:stars?|(?:things|lights|dots|points) (?:up )?in the sky|constellations?|milky way|sirius|orion|venus|planets)\b/,
    ({clock})=>lately(clock)&&night(clock)?'It’s night there now, so they’re out. They don’t twinkle, because there’s no air. Which one you see I can’t tell from here.':
      'They’re there. But the sunlit ground is so bright that eyes and film are set for it, and the stars drown. Neil Armstrong saw none from the window either.','Transcript 103:22:30. Film set for sunlit ground, 1/250 s at f/11. At night: walk/moon/stars.js'),
  // The map and the signs in the rooms say it in the same words.
  green:topic(/^(?!.*\b(?:lights?|lamps?|foot\w*|steps?)\b)(?:.*\b(?:green\w*|teal|turquoise)\b.*\b(?:sky|photos?|photographs?|pictures?|scans?|films?|images?)\b|.*\b(?:sky|photos?|photographs?|pictures?|scans?|films?|images?)\b.*\b(?:green\w*|teal|turquoise)\b)/,
    'The green is in the scan. On the film the sky is black.','walk/teal.js: the archive’s scans of the colour films are teal where the film is black'),
  black:topic(/^(?!(?!.*\bsky\b).*\b(?:photos?|photographs?|pictures?|prints?|films?|rooms?|museum|visor)\b).*\b(?:(?<!(?:thing|light|ball|dot|circle|planet) (?:up )?in the )sky|(?:so|pitch|this|all) (?:dark|black)|(?:why|how come)\b.*\b(?:dark|black|night)|night ?time|day ?(?:light|time)|day or night|night or day|is it (?:day|night|dark))\b/,
    ({clock})=>lately(clock)&&night(clock)?'It’s night there now, and the Sun comes up '+rises(clock)+'. Without air the sky is just as black by day.':
      'A blue sky is air with sunlight in it. There’s no air, so it stays black in the middle of the day.','docs/tranquility.md, No haze, no blue shade. Today: pastNoon() above'),
  stay:topic(/\bhow long (?!(?:have|am|ive|did) (?:i|we)\b.*\b(?:been|here|there|walk\w*|out)\b)(?!.*\b(?:it (?:take|takes|took)|you|sle(?:ep|pt)\w*|rest\w*|train\w*|pray\w*)\b)(?:(?:did|were|was|have|had|does|do|are|is|could|can) (?:they|the (?:crew|astronauts|(?:moon ?)?walk)|eagle|it|we|i|you|neil|buzz|armstrong)|(?:they|the (?:crew|astronauts?|men)) (?:were|was|stayed|walked|stood))\b/,
    'Eagle stood there for 21 hours and 36 minutes. The walk took two and a half of them.','walk/moon/frame.js, LANDING, HATCH, INSIDE and LIFTOFF'),
  left:topic(/^what(?:s| is| are)(?: still)? (?:up |out )?on the moon(?: (?:(?:right|just) )?(?:now|today|nowadays|these days))?$|\bwhat(?:s| is| was| has| else is| still)?\b(?! (?:to|for me)).*\b(?:left|remains?|remained|still|stayed)\b.*\b(?:there|behind|here|today|nowadays|on the moon|of (?:it|eagle|apollo))\b|\bwhat did (?:they|the (?:crew|astronauts?|men)|neil|buzz|armstrong|aldrin) leave\b|\b(?:did|do|why did) (?:they|the (?:crew|astronauts?|men)) (?:leave|throw|drop|dump)\b.*\b(?:behind|away|out|there|here|anything|something)\b|\bwhat did they throw\b/,
    'The lower half of Eagle, the instruments and the flag. To save weight they also threw out two backpacks, their overshoes and some rubbish. Shall I turn the clock to today?','Transcript 114:18:31, printed page 422, and 123:31:52, printed page 453. walk/moon/left.js','hour_now'),
  did:topic(/\bwhat (?:did|had|were|have) (?:they|the (?:crew|astronauts)|apollo(?: 11| eleven)?|neil|armstrong|buzz|aldrin)\b.*\b(?:do|doing|done)\b|\bdid (?:they|the (?:crew|astronauts)) (?:leave|bring|take|carry|find)\b.*\b(?:anything|something|behind|home|with them|back)\b|\bwhat did they (?:bring|take|carry|put|set|build|leave)\b/,
    'They put up the flag, took photographs and stones, and left a seismometer and a mirror for lasers. The clock can show you when.','Transcript 109:07:33 to 111:39:13. The parts in walk/moon'),
  prints:topic(/\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|(?:my|their|these|those|the|whose|made|no|any|leave|left) (?:tracks?|prints?|trail|traces?))\b/,
    ({clock,own})=>lately(clock)?'The crew’s are still there, because there’s no wind to take them. Nobody has walked there since, so today you leave none. Yours are in the hours of 1969.':
      'Yours stay in this browser until you smooth them out'+(weekly()?', or a week goes by without a visit. ':'. ')+(own.trail?'Those that came with your link are only shown, and not kept. ':'')+'The crew’s come and go with the clock.','walk/moon/index.js, prints.js and tracks.js. Their paths from orbit: https://lroc.im-ldi.com/images/484'),
  dust:topic(/\b(?:dust\w*|sand|powder|grains?|soil|dirt)\b.*\b(?:kick\w*|fall\w*|fell|fly\w*|flies|float\w*|arc\w*|curv\w*|drop\w*|hang\w*|settl\w*|spray\w*|mov\w*|behav\w*|com\w* down|like that|far)\b|\b(?:kick\w*|throw\w*|fall\w*|fly\w*|clouds?|arcs?)\b.*\b(?:dust\w*|sand|powder|grains?|soil|dirt)\b|\bwhy\b.*\b(?:dust\w*|grains?)\b/,
    ({clock})=>'No air holds it up. Every grain flies its own arc, like a thrown stone, and takes its time, because the pull is one sixth of ours.'+
      (lately(clock)?' Today your boots raise none, as nobody has walked there since.':''),'1.622 m/s², walk/moon/frame.js, dust.js and index.js'),
  bright:topic(/\b(?:ground|surface|floor|moon|dust|soil|everything|all|its?)\b.*\b(?:(?:so|very|that|too|this) (?:bright|white|gr[ea]y)|colou?r\w*|glar\w*|gr[ea]y)\b|\b(?:what|which) colou?r\b|\b(?:bright|gr[ea]y|white) (?:ground|surface|floor|soil)\b/,
    ({clock})=>lately(clock)&&night(clock)?'It’s night there now. The Earth lights the ground a little, and the picture is set for that.':
      'The ground is dark grey, and gives back only a tenth of the light. It looks bright because the Sun is, and the picture is set for that.','docs/tranquility.md, regolith.js: measured on eight photographs. By night: docs/tranquility.md, The sky of today'),
  soil:topic(/^(?!.*\b(?:smell\w*|smelt|taste\w*|eat\w*|lick\w*|jokes?|rods?|probes?|touch\w*)\b).*(?:\b(?:dust\w*|dirty|soil|sand\w*|powder\w*|regolith|dirt|mud|charcoal|sticky|(?:grey|gray) stuff|(?<!\b(?:on|in|into|under|from|above|off|to|at) )(?:the|this) (?:ground|floor|surface))\b|\b(?:moon|ground)\b.*\bmade (?:of|from|out of)\b)/,
    'Fine powder. Neil Armstrong said that it stuck to his boots in layers, like powdered charcoal.','Tape HR1.22 from 109:24:51 on, ±2.5 s, printed page 377'),
  jump:topic(/\b(?:jump(?! ?scare)\w*|leap\w*|hop\w*|bounc\w*|how high (?:can|could|do|did|will|would))\b|^fly(?: (?:here|around|up))?$/,
    ({own,touch})=>'About two metres at best, with three seconds in the air. '+(touch?'Out there a short tap jumps.':'Out there Space jumps, and higher if you hold it.')+(own.leap?' Your longest so far took '+own.leap.toFixed(1)+' seconds.':''),'Calculated for 1.622 m/s² in walk/moon/gait.js: 1.96 m and 3.1 s'),
  weight:topic(/^how (?:heavy|light) (?:am|would|will|are|is)\b.*\b(?:i|we|a person|somebody|someone|a (?:man|child|suit))\b|^how (?:did|could|do) (?:they|the (?:crew|astronauts|two of them)|he|neil|buzz|armstrong|aldrin|one|you) (?:walk|move|run|get around)\b|\b(?:gravity|weigh\w*|keep (?:falling|sliding|bouncing|slipping)|(?:cant|cannot|can not)(?: i)? stop|(?:fall|fly) off|(?:so|feel|this) (?:light|heavy|floaty)|float\w*|(?:hard|difficult|cant|easy) (?:to )?(?:stop|walk|turn|move)|slid(?:e|ing)|(?:walk|move|run) (?:like|so|faster|better|strange\w*|funny))\b/,
    'You weigh a sixth of what you weigh at home, so lifting is easy. But all of your mass is still there. Getting going takes as much push as at home, and so does stopping, and your boots grip less.','docs/tranquility.md, What a visitor does there. walk/moon/gait.js'),
  legs:topic(/\b(?:(?:go|walk|run|move) (?:faster|slower|quicker)|run|sprint|kneel|crouch|sit|lie down)\b|^(?:how (?:do|can|could) i|how to|which (?:key|button) (?:is|to)) (?:walk|move|look|turn|step|go)(?: (?:up|down|around|round|left|right|back|backwards?|forwards?|my head|here|about|faster|closer))*$/,
    ({touch})=>touch?'Drag on the left to walk, and on the right to look round. A short tap jumps.':'W, A, S and D walk. Drag to look round. Shift hurries you, C bends your knees, and Space jumps.','walk/index.html, the pause page. walk/body.js'),
  columbia:topic(/\b(?:columbia|collins|command module|mother ?ship|(?:in|the) orbit)\b/,
    ({clock})=>lately(clock)?'It isn’t up there any more. It brought all three of them home, and came down in the Pacific on 24 July 1969.':
      'In orbit, with Michael Collins alone on board. I can’t tell you where it is at this minute, because the museum has no track of it.','Transcript 110:09:43 and 110:09:50, Houston and the command module pilot. USN-A11-SPLASH: walk/mission.js'),
  said:topic(/\b(?:what (?:did|does|do) (?:he|neil|armstrong|neil armstrong|they|the first man)\b.*\bsay|(?:his|armstrongs|the|famous) (?:first |famous )?(?:words|quote|sentence)|(?:say|said) (?:for )?(?:a )?man\b|(?:forg[eo]t|missing|le(?:ft|ave) out|drop(?:ped)?|without|say) (?:the|an|his) (?:word )?a|^(?:why|did|does|who)\b.*\b(?:small step|giant leap))\b/,
    '“That’s one small step for man, one giant leap for mankind.” The transcript prints it without an “a”. Shall I turn the clock there?','Transcript 109:24:48, printed page 377','hour_step'),
  crew:topic(/\b(?:how many (?:people|men|astronauts|humans)(?! (?:\w+ )?(?:work\w*|help\w*|watch\w*|died|built|saw|live|heard)\b)|who (?:is|was|are|were) (?:neil|buzz|armstrong|aldrin)|who (?:was|were|is|are|walked|landed|stood|came|stepped|went|got|climbed) (?:out |down |off )?(?:the )?(?:first|second|third|on (?:the )?(?:moon|here)|here first|out first)|(?:first|third) (?:man|person|human|astronaut)|who (?:walked|stood|was|were|landed) (?:here|there)$|who (?:were|was|are) (?:they|the (?:crew|astronauts?|men))|^(?:the |our )?(?:astronauts?|crew|spacemen|moonwalkers?)$|the crew|names of|(?:tell me )?about (?:neil|buzz|michael|armstrong|aldrin|the (?:crew|astronauts?|men)))\b/,
    'Neil Armstrong went first, then Buzz Aldrin. Michael Collins stayed in orbit, in Columbia.','Transcript 109:24:14 and 109:43:08, printed pages 377 and 382, and 110:09:50 for the command module pilot'),
  pins:topic(/\b(?:look through (?:a|the|one|this|that) (?:photos?|photographs?|pictures?)|pins?|(?:what|whats|why)\b.*\bpanoramas?|(?:photos?|photographs?|pictures?) (?:all )?(?:round|around) me|(?:what|where) (?:a|the) camera(?:s|mans?)? (?:saw|see|stood)|match(?:es|ing)? (?:a|the|one|this|some)?(?: ?(?:photo|photograph|picture|frame)s?)?|line up|(?:place|spot) of (?:a|the) (?:photo|photograph|picture)|where (?:was|were) (?:(?:this|that|the|frame|famous) )*(?:\d{4}|photos?|photographs?|pictures?)(?: \w+)? taken|where did they (?:take|shoot|make)\b.*\b(?:photos?|photographs?|pictures?)|where (?:was|were|did) (?:(?:neil|armstrong|buzz|aldrin|he|they)\b.*\b(?:took|take)|the (?:photographer|camera)\b.*\b(?:stand|standing|stood))|frame \d{4})\b|^(?:how (?:do|can) i )?(?:stand|go|get to|be) (?:to )?where (?:a|the|one|that|this) (?:photo|photograph|picture) was taken$|^(?:photos?|photographs?|pictures?|(?:the|any) (?:photos?|pictures?))$/,
    'A pin in the air marks each place where a camera stood. Walk up to one, and its photograph rises in front of you.'+
    (poses.some(p=>p.ring)?' Where somebody photographed all round, the whole circle comes up.':'')+' Walk on, and it lets you go.','walk/moon/views.js, ring.js and poses.js'),
  alone:topic(/\b(?:can|could|do|does|will) (?:they|he|neil|buzz|(?:neil )?armstrong|(?:buzz )?aldrin|houston|the (?:crew|astronauts?)) (?:hear|see) (?:me|us)\b|\b(?:am i|are we|im|i am) (?:all |really |completely |the only one )?(?:alone|here$)|\b(?:is|are) (?:there )?(?:any(?:one|body)|some(?:one|body)|people|astronauts?)\b|\b(?:is|are) there (?:an? |any |two )?(?:man|men|woman|women|persons?|humans?)(?: (?:on the moon|(?:up |out )?(?:here|there)|now))*$|\bwhere(?:s| is| are| did| have)? (?:everyone|everybody|all the people|the (?:crew|others|astronauts?|people|men)|they(?: all| now)?$|neil|buzz|armstrong|aldrin)\b|\b(?:see|find|meet|visit|show(?: me)?) (?:everyone|everybody|neil|buzz|armstrong|aldrin|the (?:crew|astronauts?))\b|\bwho(?:s| is) (?:(?:still )?(?:in|inside|on board)|here|there|with me)\b|\b(?:nobody|no ?one|any ?one|anybody)\b(?! (?:asked|cares))/,
    'Nobody stands out there. The people of that day are in the photographs, the footprints and the voices.','docs/tranquility.md, Honesty'),
  pictures:topic(/\b(?:(?:take|taking|make|shoot|snap) (?:(?:a|an|some|my|another|one|more|the|this|good) )*(?:photos?|pictures?|photographs?|shots?|selfies?)|my camera|(?:use|hold|does) (?:the|a|my) camera|(?:my|how many|(?:delete|erase|save|download|keep) (?:the|these|all)(?: the)?) (?:photos?|pictures?)|selfie|(?:the|my|this|a) (?:new )?(?:film|roll|magazine) is (?:full|empty|over)|(?:new|another|more|out of|change the|change my) film|^photograph (?:this|that|it|me))\b/,
    ({touch,own})=>own.pictures>11?full:(touch?'Rest a finger on the right side and your camera comes up. Then tap with the other thumb. ':'Hold F and your camera comes up. Then E takes the picture. ')+(own.pictures?counted[own.pictures]+' of the twelve pictures on your film '+(own.pictures===1?'is':'are')+' taken':'The film holds twelve pictures')+', and at home they dry on a line in Shadow. The pause page saves them.','walk/moon/magazine.js, MOST. walk/drying.js. walk/index.html, #film and #fresh'),
  keys:topic(/^(?:(?:(?:what|which) (?:are|is) the |which |what |the |show me the )?(?:keys?|controls?|buttons?)(?: (?:are there|again|do i (?:press|need|use|have)|for .*))?|how (?:do|can|could) i (?:control\b.*|(?:go|get|jump|travel|skip) to (?:another|the next|a different|an earlier|a later) (?:hour|time|moment)|(?:turn|set|wind|move|change|use) (?:the )?(?:mission )?(?:clock|time|hours?|watch))|what (?:does|do|is|are) (?:the )?(?:key |keys |letter )?[eqfcg](?: (?:key|do|for))*|(?:where is|wheres|how do i (?:see|open|read)|whats on|what is on|look at) (?:my|the) (?:left )?(?:list|cuff|checklist|hand|arm|wrist|glove)s?|(?:whats|what is) (?:this|that|the)(?: (?:paper|page|list|thing|text|sheet|book|note))? (?:on|at) my (?:left )?(?:hand|arm|wrist|glove|cuff|sleeve)|(?:the )?(?:left )?cuff|(?:it|this|that|nothing|the (?:game|button|key)) (?:(?:doesnt|does not|dont|isnt|is not) )?(?:works?|working|reacts?|responds?|broken)(?: at all)?)$/,
    ({touch})=>touch?'The button at the bottom says what it does. The missions and the clock have buttons at the top. “Real ground” lays the photographs on the ground.':'E does what the line at the bottom says. Space jumps. F holds up your camera, and then E takes the picture. M shows the missions, P lays the photographs on the ground, and the square brackets turn the clock.','walk/moon/scenes.js, key(). walk/index.html, the pause page'),
  clock:topic(/\b(?:what|which|how|why)\b.*\b(?:(?:mission )?clock|mission time|(?:these|those|the) numbers?)\b|\bwhat does (?:the )?\d+(?: \d+)* mean\b/,
    ({clock})=>'It counts the hours, minutes and seconds since the rocket left the Earth'+(lately(clock)?' on 16 July 1969. The museum lets it run on.':'. While you look through a photograph, it shows the second when that one was taken.'),'walk/moon/frame.js, print. NASA’s mission elapsed time. walk/moon/scenes.js, visit'),
  stone:topic(/^(?!.*\b(?:valuable|worth|sell|sold)\b).*\b(?:stones?|rocks?|boulders?|pebbles?|throw\w*|pick (?:it |this |that |something )?up|drop (?:it|this|that))\b/,
    ({own,...rest})=>throwing(rest)+(own.stone&&!lately(rest.clock)?' Your longest throw so far went '+some(Math.max(1,Math.round(own.stone)),'metre')+'.':''),'walk/moon/scenes.js and throw.js'),
  day:topic(/\bhow long\b.*\b(?:day|night)s?\b|\balways (?:day|night|dark|light|bright|sunny)\b|\b(?:when|does|will|how)\b.*\b(?:sun ?(?:set|rise)|sun (?:sets?|rises?|go(?:es)? down|comes? up)|get dark|night (?:come|fall|start|begin)\w*|nightfall)\b|\bwhen (?:will|does) it (?:be|get|become) (?:day|night|light|dark|bright)(?:light)?\b|\b(?:day|night) (?:last|length|long)\w*\b|^(?:how fast )?does the moon (?:turn|spin|rotate)\b|^is the moon (?:turning|spinning|rotating)\b/,
    ({clock})=>(lately(clock)?night(clock)?'It’s night there now, and the Sun comes up '+rises(clock)+'.':'The Sun goes down '+sinks(clock)+'.':
      'The Sun goes down in about '+Math.round((180-sunHeight(clock))/11*(LIFTOFF-LANDING)/86400)+' days.')+' From one noon to the next it takes 29 and a half days.','Calculated from walk/moon/ephemeris.js: 11 degrees in 21 hours and 36 minutes. Today: pastNoon() above'),
  north:topic(/\b(?:north|south|west|compass)\b|\bwhich way is east\b|\b(?:which|what) (?:way|direction) (?:am i|are we|do i)\b/,
    ({clock})=>lately(clock)?'The Earth hangs in the west. Look toward it, and north is to your right.':'The Sun stands in the east. Look toward it, and north is to your left.','walk/moon/ephemeris.js: 89 degrees round from north, and the Earth 273'),
  sun:topic(/^(?!why\b.*\b(?:white|bright|yellow|big|small|round)\b).*\b(?:sun|sunlight|sunrise|sunset|sunny|noon|bright light|time of day|morning|evening|afternoon)\b/,
    ({clock})=>{
      const high=Math.round(sunHeight(clock)),east=pastNoon(clock)<0
      if(!lately(clock))return 'It’s in the east, '+high+' degrees high. It climbs only half a degree in an hour.'
      return night(clock)?'It’s night there now. The Sun comes up '+rises(clock)+'.':high>75?'It’s almost straight above you, about '+high+' degrees high.':
        'It’s in the '+(east?'east':'west')+', about '+Math.max(1,high)+' degrees high. It '+(east?'climbs':'sinks')+' only half a degree in an hour.'
    },'walk/moon/ephemeris.js: 10.7 degrees at the landing, 21.7 at liftoff. Today: pastNoon() above'),
  earth:topic(/\b(?:earth|(?:our|home|blue) planet|(?:thing|light|ball|dot|circle|planet) (?:in the sky|up (?:there|in the sky))|blue (?:thing|dot|ball|marble|light)|(?:wheres?|see|find|show)\b.*\b(?:home|houston)|how (?:do|can) i call|what(?:s| is) (?:up there|above(?: me)?))\b/,
    ({touch})=>'The Earth is high in the west. It’s almost four times as wide as the Moon looks from home. '+(touch?'Look straight at it, and a button calls me.':'Look straight at it and press E, and you call me.'),'walk/moon/ephemeris.js: 59 degrees up, 1.9 degrees wide'),
  houston:topic(/^(?!(?:(?:why|how|what|when) )?(?:did|was|were)\b|who\b.*\bcapcom\b).*\b(?:houston|mission control|capcom)\b/,
    'I’m not Houston. Houston is on the tapes. I’m your friend at home.','host'),
  radio:topic(/\b(?:what can (?:i|we) (?:hear|listen to)|radio|tapes?|recordings?|channel|static|voices?|(?:who|whos|what)(?: is| was| are)? (?:talking|speaking|they (?:saying|talking))|(?:hear|listen to|play) (?:something|the (?:crew|astronauts?|men)|neil|armstrong|buzz|aldrin|collins|them|him)|^(?:listen|play something))\b/,
    'This museum has 67 of the walk’s 152 minutes, in seven pieces. For the rest there is nothing I could play. The first step is in one of the seven. Shall I turn the clock there?','walk/moon/hours.js, kept','hour_step'),
  where:topic(/\b(?:where (?:am i|are we|i am|we are|stand i|do i stand|did (?:they|eagle|it) land)|what (?:is this place|place is this|happened here)|(?:what|which) planet (?:is this|am i|are we)|whats this place|which (?:place|part)|tranquil+ity|sea of|landing site|apollo(?: 11| eleven)?|about (?:the )?(?:moon|place|this place)|(?:am i|are we|is this|this is|im|i am) (?:on )?the moon|(?:fly|take|bring|send) (?:me|us) (?:back )?to the moon$|^(?:(?:please|lets|let us|can i|can we|could we|i want to|i wanna|i would like to|id like to) )*(?:go|get|fly) (?:back )?to the moon$)\b/,
    'On the Sea of Tranquility, 0.67 degrees north and 23.47 degrees east. Eagle landed there on 20 July 1969, and the photographs of the walk were taken there.','walk/moon/frame.js, SITE and LANDING. walk/moon/poses.js'),
  feel:topic(/\b(?:scar(?:ed|y)|afraid|frighten\w*|lonely|creepy|(?:feel(?:ing)?|im|i am) (?:so |very )?(?:nervous|strange|weird)|lost|stuck|trapped|sos|mayday|going to die|i (?:fell|tripped)|fell over|where(?: is|s) my (?:m[uo]m(?:my)?|mam?a|dad(?:dy)?|papa|parents|family)|(?:want|miss) my (?:m[uo]m(?:my)?|mam?a|dad(?:dy)?|papa|parents|family))\b/,
    'I’m only a call away. Say “bring me home” whenever you like.','host'),
  wonder:topic(/^(?:i dont know|no idea|not sure|im not sure|maybe|perhaps|whatever|meh|so what|o*h? ?my (?:god|gosh|goodness|word)|holy (?:cow|moly|smoke|moses)|w+h?oa+h?|yay+|hurray|hooray|woo+ ?hoo+)$|\b(?:wow|amazing|beautiful|incredible|awesome|unbelievable|gorgeous|stunning|lovely|magical|cool|nice|great|love (?:it|this)|i like (?:it|this)|feel (?:so |very )?(?:small|tiny))\b/,
    'Look round as long as you like.','host'),
  lead:topic(/^(?:(?:take|lead|guide|walk|bring) (?:me|us)(?: (?:around|there|somewhere|along|with you|over there|further|on|for a walk))*|(?:come|walk|go|run)(?: (?:with me|here|along|outside|out|out here|over here|to me|too|there|over there|and (?:see|join me|help me).*))+|(?:will |are |why (?:dont|cant|arent|wont) )?(?:you )(?:com\w*|join\w*|walk\w*|be here)\b.*|(?:come|follow me|join me|join us|help me|(?:do|would) you (?:want|like) to (?:come|join|be)\b.*|(?:can|could|shall) we go together|(?:we )?(?:can )?go together)|(?:lead|show me) the way|lead on|(?:give me )?(?:a |the )?tour|show me around|guide me|(?:turn|look|go|walk|move|face|step)(?: me)? (?:around|round|left|right|up|down|forward|straight|closer|back|there)|take me closer)$/,
    'You walk alone out there. I can only talk.','host'),
  word:topic(/^(?:(?:and|so|but) )*(?:(?:(?:how (?:do|can|could)|can|could|may) (?:i|we)|how to|what does) )?(?:ask|question) (?:(?:the|all|all the|these) )?(?:photographs?|photos?|pictures?)(?: (?:for )?(?:(?:a|one|another|some) )?(?:words?|something|questions?))?(?: mean)?$|^what words? (?:do|can|could|should) i ask (?:the )?(?:photographs?|photos?|pictures?)$/,
    ({touch})=>'Tell me what to look for. Say “photographs of shadow”, for example.'+(touch?'':' Or press the slash key and type one word.')+' The prints that answer come up where they were taken.','walk/moon/scenes.js, find() and ask(). walk/moon/seek.js'),
  museum:topic(/\b(?:descent|investigations|(?:photo(?:graphs?)?|picture|step|other|next|first step) rooms?|the photographs|gallery|missing voice|twenty three seconds|beyond the photograph|projector|film|movie|video|museum|red dial|reel|tape deck|screen|desks?)\b/,
    'That’s here in the museum. Come home first, and we’ll go together.','host'),
  break:topic(/^(?:(?:can|could|may|will|what if) i (?:break|damage|ruin|spoil|touch|move|push)|touch|break|(?:did|have) i (?:just )?(?:break|broken?|damaged?|ruin(?:ed)?|spoil(?:ed)?)|i (?:think i )?(?:just |have )?(?:broke|broken)) (?:it|this|that|something|anything|things)\b/,
    'You can’t break anything out there. Go as close as you like.','host. Nothing in walk/moon breaks'),
  // Last of all: whatever else a rude sentence asks for matters more.
  rude:topic(asides.rude.ask,
    'That’s all right. I’m still on the line.','host')
})
const say=(value,facts)=>typeof value==='function'?value(facts):value
// What the companion has to say about the place. 'facts' are {way,clock,touch,metres}.
export const told=(id,facts)=>say(topics[id].text,{way:1.29,clock:hours.door.t,touch:false,metres:'a few metres',own:nobody,...facts})
// What there is to say about a thing at that second. The flag has two lives.
export const about=(id,t)=>id==='flag'&&t>=LIFTOFF?told('fell'):things[id].about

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
// A photograph by the four digits of its number: where it was taken, and by whom.
export const isNumber=action=>typeof action==='string'&&/^(?:locate|who)_\d{4}$/.test(action)
export const isOutside=action=>known.has(action)||isSearch(action)||isNumber(action)
// These change something out there. A denied one changes nothing.
export const moves=action=>/^(?:hour|find|lead|search|locate)_|^(?:later|earlier|again|hours|home|tell_lead)$/.test(action??'')

// ----- What the page may tell the voice service about the place -----

const listed=(table,id)=>typeof id==='string'&&Object.hasOwn(table,id)?id:null
// The missions by the ids of walk/moon/missions.js, as one says it of somebody else.
export const missions=Object.freeze({leap:'jump',match:'stand where a photograph was taken',picture:'take a picture themselves',stone:'throw a stone',call:'call the Earth',radio:'hear the real radio of 1969',
  word:'ask the photographs for a word',label:'look closely at six things',quake:'shake the seismometer',crater:'run to the crater',wish:'make the jump that Houston wanted',liftoff:'be there when Eagle leaves',land:'land Eagle themselves'})
const number=(n,low,high)=>Number.isFinite(n)?Math.max(low,Math.min(high,Math.round(n))):low
// The photographs whose cameras have a place out there, and the second of each.
export const frames=new Map([portrait,...poses].map(p=>[p.id,p.t]))
// Ids from these lists and plain numbers, nothing else. Both ends of the line
// use the same check. Null when it is no such note at all.
export function checkLook(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
  return {hour:listed(hours,raw.hour),clock:number(raw.clock,at(102,30),4e9),near:listed(spots,raw.near),
    match:frames.has(raw.match)?raw.match:null,metres:number(raw.metres,0,9999),holding:raw.holding===true,done:number(raw.done,0,99),mission:listed(missions,raw.mission)}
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
  // Today has no beginning. It moves on with the clock.
  if(hour==='now'&&step<0)return 'before'
  const next=order[order.indexOf(hour)+1],turning=hour&&(clock<hours[hour].t-5||next&&clock>=hours[next].t-5),t=turning?hours[hour].t:clock
  return step>0?order.find(h=>hours[h].t>t+5)??null:order.findLast(h=>hours[h].t<t-5)??null
}
// “110:42, the big photograph in Shadow”
export const nameOf=h=>h==='twilight'?'the next '+(dusk().goes?'sunset, '+sinks(hours.now.t):'sunrise, '+rises(hours.now.t)):print(hours[h].t).slice(0,-3)+', '+hours[h].name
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
  [whole('(?:and )?where(?: exactly)?','(?:and )?(?:where(?: is|s| was| did)|how far(?: away)?(?: is| was)) (?:it|that)(?: (?:now|away|from here|from me|exactly|then|go|gone|going|standing|walking|walk))*','(?:is|was) it (?:still |already |really )?(?:here|there|far|near|close|close by|nearby)(?: (?:from here|now|away))*'),'where_',null],
  [whole('(?:please )?(?:take|bring|lead|walk|guide) (?:me|us) (?:to (?:it|that)|there)(?: please| now)*','(?:lets|can we|i want to) go (?:there|to it)','follow it'),'lead_','hour_'],
  [whole('(?:please |can you |can i |could i |let me |i want to )*(?:show me|see|find) (?:it|that)(?: (?:please|then|now|from here))*','(?:please )?(?:show me|let me see)(?: please)?'),'find_','hour_'],
  [whole('(?:and )?when(?: exactly)?','(?:and )?(?:when|what time) (?:was|is|were|did) (?:it|that|they)(?: (?:happen|be|there|up|taken|put|set|made|do|say|it|that|come|go|get|leave|out|in|back|down))*'),'when_','when_'],
  [whole('(?:and )?how long (?:is|was|did|does) (?:it|that)(?: (?:take|last|go on))?'),null,'when_'],
  [whole('(?:and )?(?:(?:can you )?tell me |say )?(?:(?:some |a bit |a little )?more )?about (?:it|that)','(?:and )?(?:what(?: is|s| was) it(?: exactly| then)?|what (?:is|was) (?:it|that) (?:used )?for|what (?:does|did) (?:it|that) do|how (?:does|did) (?:it|that) work)'),'about_','when_']
]
// A whole sentence has to fit one of these, and the first that fits wins. The
// first half is said to the friend, the second is about the clock, the missions
// and whatever lies before the eyes.
const first='skip closely shake tune wished east leaving harm trust lost flash motion well menu calm kids free game headset pad slow blank code others reader bigger pointer full self shade ouch rest guest deep dream memory sad love cheer birthday record imitate beauty slept ate prayed music family legend laughed purple orbiter computer corona eclipse phase earthlight foot depth leapt threw taken landing rings visits recall before sender letter theirs tracks trail escape pits sole relay trio firstly breaker copied contact raised commander countdown flat round wall mission hoax felt alive back journey visible who share take sunlook safe missions car life play write sing revisit favourite moon holes glow launch maker quote walked onair filmed fly english'.split(' ')
// “Tell me a fact”, and another one: each is about the next of these.
const facts='mirror seismometer foil ladder bag television'.split(' ')
const sentences=[
  // What a school class asks first. A single word in each of these leads to something else.
  ['tell_crew',whole('(?:and )?who (?:was it (?:who|that) )?(?:made|makes|took|did|does|set|had) (?:(?:the|that|this|his) )?(?:(?:very )?first|one|one small|small) (?:(?:human|small) )?(?:foot ?)?steps?(?: .*)?','(?:and )?who (?:first )?set (?:a )?foot on (?:the )?moon(?: first)?')],
  ['tell_orbiter',whole('(?:and )?who (?:stayed|remained|waited|was left|had to stay)(?: \\w+)? (?:(?:in|on|with|aboard) (?:(?:the|their) )?(?:other |big |main |mother )?(?:ship|space ?ship|spacecraft|command module|columbia|orbit|rocket|capsule)|up there|behind)(?: .*)?')],
  ['about_flag',whole('(?:why|how)\\b(?!.*\\b(?:over|away|down|fell|fall|knock\\w*)\\b).*\\bflags?\\b.*\\b(?:wav\\w*|mov(?:es?|ing)|blow\\w*|flutter\\w*|flap\\w*|wind|air)\\b.*')],
  // The room, and not the shade of something.
  ['tell_museum',whole('(?:(?:please|can you|could you|i want to|lets) )*(?:go|(?:take|bring|lead|walk) (?:me|us)) (?:back )?to shadow(?: please| again)?')],
  ['tell_missions',whole('how many (?!.*\\b(?:i|we|my)\\b)(?:times|missions|landings|moon ?landings|flights|trips|crews)\\b.*\\b(?:moon|landed|landings?|been there|gone there|walked)(?: .*)?','how many (?:moon ?)?landings(?: .*)?')],
  ['tell_words',whole('(?:is|was) (?:that|this|it) (?:neil|buzz|armstrong|aldrin|collins)(?: armstrong| aldrin)?s voice')],
  ['when_step',whole('when (?:do|will|did|are) (?:they|the (?:crew|men|astronauts|two)) (?:finally |going to |gonna )?(?:come|coming|get|go|climb) (?:out|outside)(?: .*)?','how (?:long|much longer) (?:(?:is it|does it take|do we have to wait|will it be) )?(?:until|till|before) (?:they|the (?:crew|men|astronauts|two)|he|neil|armstrong) (?:finally |can )?(?:comes?|gets?|goe?s?|climbs?) (?:out|outside)(?: .*)?')],
  ['about_foil',whole('(?:is|was) (?:it|this|that) (?:really |actually |made of )?(?:real |pure |solid )?gold')],
  ['stay',whole('no(?: no)*|nope|nah|not (?:now|yet|really)(?: please| thanks)?|no thanks|no thank you|never ?mind|forget it|stay(?: here| there)?|wait')],
  ['stop',whole('(?:please )?(?:stop|cancel|enough|(?:be )?quiet|shut up|hush|sh+|silence|leave me alone|stop talking|dont talk|no more)(?: now| please| it| that| talking| for a (?:while|moment))*',
    '(?:please )?give me (?:a (?:moment|minute)|some (?:peace|quiet))','(?:i want|i would like|id like) (?:some )?(?:silence|quiet|to be alone)')],
  ['end_visit',whole('(?:please )?(?:end|finish|close|hang up|disconnect|switch off)(?: (?:the|this|our))?(?: (?:call|visit|guide|line|radio|voice|conversation|connection))?')],
  ['tell_there',whole('(?:is|are) there (?:(?:any|intelligent|other) )*(?:life|aliens|people|any(?:one|body)|some(?:one|body)) (?:down |back )?(?:on|at) (?:earth|home)')],
  ['tell_more',whole('(?:(?:can|could|please|you) )*(?:say|explain|put|tell me) (?:it|that|this)(?: (?:to me|again))* (?:in (?:simple|easy|other|plain|your own) (?:words|english|terms|language)|simply|simpler|(?:more )?clearly|like im (?:5|five|a child|stupid).*)','(?:in )?(?:simple|easy|other|plain) words','what do you mean(?: (?:by |with )?(?:that|it|this))?','what (?:does|did) (?:that|it|this|he|she) mean','simpler please')],
  ['about_television',whole('(?:are|were) they (?:(?:still|really|live|all) )*(?:filming|broadcasting|on (?:tv|television|air))(?: (?:now|right now|live|this|it|all this|everything|there|here))*','is the (?:tv |television )?camera (?:on|running|live|rolling)(?: now)?')],
  ['tell_others',whole('(?:is|are) (?:(?:anybody|somebody|someone) from )?my (?:m[uo]m(?:my)?|mam?a|mother|dad(?:dy)?|papa|father|parents|grand(?:ma|pa|mother|father|parents)|brother|sister|son|daughter|kids?|child(?:ren)?|wife|husband|family|friends?|teacher|class|group)(?: \\w+)? (?:there|here|with you|watching|listening|home|at home|also there|too)(?: (?:now|too))*')],
  ['tell_who',whole('where do you (?:live|sleep|come from)','are you (?:(?:ever|sometimes|really|a bit) )*(?:jealous|happy|sad|tired|bored|hungry|thirsty|cold|lonely|busy|scared|afraid|married|old|young|smart|clever)(?: (?:now|there|today|at home|of me))*')],
  ['tell_soil',whole('(?:why )?(?:does|did|do|is|will) (?:it|the (?:dust|soil|sand|powder)|this|that) (?:\\w+ )?(?:stick(?:ing|y)?|stuck)\\b.*')],
  ['about_mirror',whole('(?:can|could|do|will) i (?:\\w+ )?see (?:myself|me|my (?:face|reflection|own face))(?: \\w+){0,2} (?:in|on) (?:the|that|this) (?:laser )?mirror','is (?:it|that|this) (?:a )?(?:real |normal )?mirror')],
  ['when_coming',whole('what (?:was|is) the (?:most (?:dangerous|critical|exciting|difficult)|scariest|riskiest|hardest) (?:part|moment|thing|bit|minute)(?: .*)?')],
  ['repeat',whole('(?:(?:please|can you|could you) )*(?:speak|talk|say (?:it|that))(?: a (?:bit|little))? (?:slower|slowly|more slowly)(?: please)?','(?:(?:that was|you (?:are|talk|speak|were)|youre) )?(?:(?:way|much) )?too fast(?: for me)?','(?:(?:sorry|pardon|please|what) )*(?:(?:can|could) you )?(?:(?:say|repeat) (?:that|it|this)(?: again)?|say again|repeat|again|once more|what did you (?:just )?say|come again|pardon|sorry|what|excuse me|you said what)(?: please)?',
    'i (?:didnt|did not|cant|couldnt) (?:hear|get|catch|read|understand) (?:that|it|you)')],
  // The clock goes back to the beginning of this hour, and its tape with it.
  ['again',whole('(?:play|hear|listen to|watch|see|show me|start|do) (?:it|that|this|the (?:tape|radio|recording|hour)) (?:again|once more|over)(?: from the (?:start|beginning))?','(?:play|hear|start|listen|begin) (?:again|over)',
    '(?:again |once more )?from the (?:start|beginning) of (?:this|the) (?:hour|tape)','(?:replay|restart)(?: (?:it|that|this|the (?:tape|hour|radio)))?','(?:i|did i) miss(?:ed)? (?:it|that|this|something|anything)')],
  ['when_coming',whole('(?:and )?(?:(?:what|did (?:any|some)thing|what else) (?:went|go|goes) wrong|(?:was|were) there (?:(?:a|any|some) )?(?:problems?|trouble|danger|emergenc(?:y|ies)))(?: (?:on the way(?: down| here)?|during the (?:landing|flight)|when they (?:landed|came|flew)))?')],
  ['when_landed',whole('(?:houston )?(?:tranquility base here )?(?:the )?eagle has landed')],
  ['tell_where',whole('where(?: exactly)? (?:did|has|have) (?:they|it|(?:the )?eagle|the (?:lander|(?:lunar )?module|crew|ship)|apollo(?: 11)?) (?:land|landed|come down|touch down)(?: (?:exactly|on the moon))*','(?:what|which) (?:are|is|were) the (?:exact )?(?:coordinates|position|latitude|longitude)\\b.*')],
  ['who_5903',whole('(?:and )?what(?:s| is)(?: that| there)? (?:(?:reflected|mirrored) in (?:the|his|that|aldrins|buzz aldrins)|in (?:his|aldrins|buzz aldrins)) (?:gold(?:en)? )?visor','(?:and )?what (?:(?:do|can) (?:you|we|i) see|can be seen)(?: there)? (?:reflected |mirrored )?(?:in|on) (?:the|his|that|aldrins|buzz aldrins) (?:gold(?:en)? )?visor','(?:and )?(?:who|whos)(?: is| was)? (?:(?:(?:that|the|this) (?:(?:small|tiny|little|white) )*(?:man|person|figure|astronaut)|that|this|it|there) )?(?:reflected |mirrored |seen )?(?:in|on) (?:the|his|that|aldrins|buzz aldrins) (?:gold(?:en)? )?(?:visor|helmet)(?: glass)?','(?:and )?(?:who|whos)(?: is| was)? (?:reflected|mirrored)\\b.*','look (?:in|into|at) (?:the|his|that|aldrins|buzz aldrins) (?:gold(?:en)? )?visor\\b.*\\bwho\\b.*')],
  // Nobody is graded out there. The list says what was done.
  ['done',whole('how (?:did|am|was) i (?:do|doing)(?: so far| today| there)?','how did i do','(?:was|am) i (?:(?:any|really|very) )?(?:good|bad|better|fast|the best)(?: (?:at|in) (?:this|it|that|walking|jumping|throwing|landing|flying))?')],
  ['where_way',whole('where did (?:i|we) (?:start|begin|arrive|enter|come (?:in|out|from)|step (?:in|out))(?: from)?')],
  ['tell_cabin',whole('(?:please )?let (?:me|us) (?:in|inside)(?: please)?','(?:please )?let (?:me|us) (?:in|into|inside)(?: to)? (?:the )?(?:eagle|lander|(?:lunar )?module|ship|space ?(?:ship|craft)|hatch|cabin|lm|lem|rocket)(?: please)?')],
  ['when_coming',whole('who (?:flew|landed|steered|piloted|drove|was (?:flying|steering|landing|driving)) (?:it|eagle|the (?:lander|eagle|ship|space ?ship|(?:lunar )?module))(?: down| in)?(?: (?:here|there|on the moon))?')],
  // At night the planets are in the sky. A journey to them is another matter.
  ['tell_stars',whole('(?:what|which) planet is (?:that|it)','(?:is (?:that|it|this)|where(?: is|s)|can i see|show me|which(?: one)? is) (?:mercury|mars|jupiter|saturn|(?:a|the) planets?)')],
  ['tell_see',whole('(?:am i|are we) (?:\\w+ ){0,2}(?:watched|observed)(?: by \\w+)?','(?:is|are) (?:you|(?:some|any)(?:body|one)(?: else)?) (?:watching|looking at|observing) (?:me|us)(?: now)?')],
  // Before “take … home”, which is about a souvenir.
  ['tell_back',whole('how long (?:was|is|did|does) (?:the|their) (?:flight|trip|journey|way) (?:back |home)\\b.*','how long did (?:it take|they need|they take|the crew need)(?: them| the crew)?(?: to)? (?:get|go|fly|come|travel) (?:back|home)\\b.*')],
  ['tell_legs',whole('(?:help )?(?:i|we) (?:cant|cannot|can not|dont know how to) (?:move|walk|turn|look (?:around|round|up|down))(?: (?:at all|any ?more|now|here|left|right|around|round))*','(?:my |the )?(?:mouse|keyboard|(?:arrow )?keys?|touch ?pad|track ?pad|touch ?screen) (?:(?:doesnt|does not|dont|do not|isnt|is not|arent|wont) (?:work|working|respond|responding)|(?:is|are) broken)(?: at all| here)?',
    '(?:can|could|do|may|how do) i (?:use|play with|walk with|play) (?:(?:this|it) with )?(?:the |a |my )?(?:keyboard|mouse|fingers?|touch ?screen|track ?pad|arrow keys)','i (?:cant use|dont have|have no|cannot use) (?:a |the |my )?(?:mouse|keyboard)','i (?:only|just) have one hand','what do i press')],
  ['tell_feel',whole('i (?:just )?(?:fell|sank|tripped|slipped)(?: .*)?')],
  ['about_plaque',whole('(?:did|have) (?:they|the (?:crew|astronauts)|neil|buzz) (?:leave|left|write|written)(?: (?:us|behind))?(?: (?:a|any|some))? (?:messages?|notes?|letters?|words)(?: .*)?','(?:is|was) there (?:a|any) (?:message|writing|inscription)(?: .*)?')],
  ['about_seismometer',whole('(?:are|were|is|did|have|has)\\b.*\\b(?:moon ?|earth ?)quakes?(?: .*)?')],
  // The camera brings closer what it looks at.
  ['tell_word',topics.word.words],
  ['tell_pictures',whole('(?:(?:how (?:do|can|could) i|can i|i want to) )?zoom(?: in)?(?: (?:closer|on (?:it|this|that)|here))?','how (?:do|can|could) i (?:look|see)(?: (?:it|this|that|things))? (?:closer|closely)')],
  ['help',whole('how (?:does|do i play|do i use|can i play) (?:this|the) (?:game|website|site|page|museum|thing)(?: work)?')],
  ['todo',whole('what (?:can|could|should) (?:the |my |our )?(?:children|kids|pupils|students|class|we) do(?: here| now| out here)?')],
  ['todo',whole('what (?:do i have|do we have|am i supposed|are we supposed|am i meant) to do(?: here| now| out here)?','(?:and |so )?where (?:to|(?:do|should|must|can|shall) (?:i|we) (?:(?:have|need) to )?(?:go|start|begin))(?: (?:now|next|first|from here))?','(?:and |so )?which way(?: (?:do|should|must|can) (?:i|we) (?:go|walk|take))?(?: (?:now|next|first))?','(?:and|so|and so) now')],
  // Of a walk that came with the link: see 'letter'.
  ['tell_letter',whole('(?:and |so )?where(?:s| is| do i find) (?:the |my )?(?:next|first|second|third|fourth|last|round|number) (?:place|stop|sign|number|one|station|\\d+)(?: (?:of (?:the|my|this) walk|now|please))?','who (?:made|wrote|laid out|sent)(?: me)? (?:this|the|my) walk')],
  ['tell_where',whole('how (?:do|can|could) (?:i|we) (?:get|come|go|fly) (?:back )?to the moon')],
  ['where_way',whole('where(?:s| is) the (?:big |large )?(?:photo(?:graph)?|picture)(?: (?:that )?(?:leads )?home)?')],
  // Whoever comes through the large photograph looks for the prints that were in it.
  ['where_bootprints',whole('(?:(?:so|and|but) )?(?:where(?: is| are|s)|which(?: ones)? are|(?:can|could) (?:i|you) (?:see|find|show me)|show me|find|i(?:m| am) looking for) (?:the |those |these |their |all )?(?:foot ?|boot ?)?(?:prints?|steps?|marks?) (?:from|in|on|of) (?:the |this |that )?(?:big |large |famous )?(?:photo(?:graph)?|picture|image)(?: \\w+){0,4}')],
  ['about_bootprints',whole('(?:tell me (?:more )?about|what are|whats special about) (?:the |those |these )?(?:group of )?(?:foot ?|boot ?)?prints? (?:from|in|on|of) (?:the |this |that )?(?:big |large |famous )?(?:photo(?:graph)?|picture|image)',
    'how (?:did|do|can|could) (?:you|they|the museum|anybody|somebody) (?:measure|find|place|know about) (?:the |these |those |their |all )*(?:foot ?|boot ?)?prints?(?: \\w+){0,3}')],
  ...[...first,'hello','bye','thanks','there','with','see','more','fine'].map(id=>['tell_'+id,topics[id].words]),
  ['tell_more',whole('(?:and |but )?why(?: not)?','how (?:come|so)')],
  ['tell_cabin',whole('(?:can|could|may) (?:i|we) (?:go|get|come|climb) (?:in|inside)(?: (?:there|it))?')],
  ['tell_seen',whole('why (?:is|are) (?:everything|it|it all|the ground) (?:\\w+ )?(?:dark|black) (?:now|suddenly|all of a sudden)')],
  ['where_way',whole('(?:help )?(?:im|i am|we are|i got|ive gotten|i think im)(?: \\w+)? lost(?: (?:here|now|out here))*','(?:i )?(?:cant|cannot|dont) (?:find|know) (?:my|the) way(?: \\w+)*','how (?:can|do) i find (?:my|the) way(?: \\w+)*')],
  ['where_way',whole('(?:all )?finished|all done|the end')],
  ['around',whole('where(?: is|s) the (?:nearest|closest) (?:thing|object|one|exhibit)')],
  ['help',whole('help.*','how does (?:this|the radio) work','(?:i have|ive got) (?:a|another|one more|some) questions?','(?:(?:can|may|could) i )?ask(?: you)? (?:something|anything|a question|questions?)','what (?:can|should|do|could) i (?:ask|say|type|tell).*','what do you (?:know|do|understand).*','what can you (?:do|tell me|help).*',
    '(?:(?:what|which) (?:are|is) the |which |what |the )?(?:commands?|options|instructions)\\b.*','i (?:dont|do not) (?:understand|get it)',
    'how (?:do|can|could) i (?:use (?:this|it)|play)\\b.*')],
  ['tell_ago',topics.ago.words],
  ['tell_shadow',whole('why (?:is|are|does) (?:it|it all|everything|the (?:ground|light|night|moon|picture|shadows?))(?: look)? (?:so |all )?blue')],
  ['tell_orbit',topics.orbit.words],
  ['tell_fell',whole('(?:and )?what colou?r (?:is|does) the flag(?: \\w+)? (?:today|nowadays|these days)')],
  ['about_film',whole('(?:what|whats|why|where|who)\\b.*\\b(?:foil|film|pieces|bits|stuff)\\b.*\\b(?:everywhere|on the (?:ground|floor)|lying (?:around|here|there|about)|all (?:over|around)(?: the place| here)?)')],
  ['about_mirror',whole('(?:is|does|do|are) (?:anything|something|any of (?:it|this|that|them|these|those)|the (?:instruments|experiments))(?: here| there)? (?:still )?(?:work\\w*|used|running|in use|on|alive)(?: today| now)?','what (?:is |does )?still (?:works?|working|used|running)(?: today| now| here| there)*')],
  ['tell_left',whole('(?:show|tell) me what(?:s| is| was| they)? left(?: behind| there| here| today| now)*')],
  ['hour_now',whole('(?:(?:please|can you|can i|lets|i want to|let me) )*(?:show|take|bring|turn|set|go|jump|move|put|skip|wind|see|visit|back)(?: me| us)?(?: \\w+){0,6} (?:to|until|till|as (?:it|they) (?:is|are|looks?)|like) (?:right )?(?:now|today|the present(?: day)?)(?: please)?')],
  ['when_now',whole('(?:and )?(?:what|how) (?:does|do|would|might) (?:it|this|that|they|everything|(?:the |this )?(?:place|moon|site|spot|ground|whole thing)|tranquility base)(?: all)? look(?: like)?(?: (?:here|there|out here|out there))?(?: right)? (?:now|today|nowadays|these days)','(?:what|how) is (?:it|this place|the (?:place|site)) (?:like )?(?:here |there )?(?:nowadays|these days|today)')],
  ['now',whole('(?:what|whats)(?: is| are)? (?:happen\\w*|going on|(?:they|the (?:crew|astronauts?)) doing)(?: (?:here|now|at this (?:hour|minute|moment)|today))*','tell me (?:a|the) story','what happened(?: here)?','nothing (?:is )?(?:happens|happening|happened)(?: here)?')],
  ['next',whole('(?:and )?(?:what (?:happened|comes|came)|what did (?:they|he|the (?:crew|men|astronauts?)|neil|buzz|armstrong|aldrin) do) (?:next|then|after (?:that|this|it)|afterwards)','(?:and )?then what (?:happened|came|comes)','(?:and )?after (?:that|this)','what (?:happens|happened|comes|came|will happen|is) next','(?:when|what|whats) (?:is )?the next (?:thing|event|hour|stop|one)(?: \\w+)*','(?:and )?then what','what happens (?:after(?: this| that)?|then)')],
  ['time',whole('what season is (?:it|this)(?: \\w+)*','is (?:it|this) (?:winter|summer|spring|autumn|fall)(?: \\w+)*','(?:what|whats)(?: is| are)? (?:happening|going on|they doing) (?:(?:down |back )?(?:on|at) (?:earth|home)|down there|back home)(?: (?:right )?now)?','(?:what|whats|the|mission)(?: is)?(?: the)?(?: mission)? time(?: is it)?(?: here| up there| on the moon| in \\w+(?: \\w+)?| at home| on earth)?(?: (?:right )?now)?','how late is it','is it the same (?:time|day|year)(?: \\w+){0,2}','(?:what|which) (?:hour|minute|day|date|year) (?:is (?:it|this|today)|are we (?:in|at))(?: today| now| here)*','is it (?:already )?(?:day|night|morning|evening|dark|late|early)(?: or night| or day)? (?:in houston|at home|on earth|there|where you are)','(?:is (?:it|this)|are we (?:still )?in) (?:really |still )?(?:the year )?(?:19|20)\\d\\d','(?:what|whats)(?: is)? the (?:date|year)\\b.*',
    'which hour (?:is this|am i in|are we in)','what(?:s| does)? the clock says?','when (?:is this|am i|are we|is it)','(?:what is|whats) the date')],
  ['tell_pins',whole('(?:how (?:do|can) i )?(?:get|go|step|come) out of (?:this|the|that) (?:view|panorama)','why (?:did|does|do) (?:the|a|this|that|these|those) (?:photo|photograph|picture)s? (?:appear|come|pop|show|rise|open)(?: \\w+)*',
    'why am i (?:\\w+ )?in(?:side)? (?:a|the|this) (?:photo|photograph|picture)')],
  ['about_flag',whole('(?:(?:why|how) (?:does|did|can|could|is|was) )?(?:it|the cloth)(?: is| can)? (?:\\w+ )?(?:wav(?:e|es|ing)|flutter\\w*|flap\\w*|blow\\w*)(?: .*)?')],
  // Day and night belong to the hours, and those can be chosen.
  ['hours',whole('(?:can (?:you|i|we) |please |could you )*(?:make (?:it|this)|turn (?:it )?(?:to|into)) (?:day|daytime|noon)','(?:can (?:you|i|we) |please |could you )*(?:stop|freeze|pause|speed up|slow down|fast forward) (?:the )?(?:time|clock)','(?:can (?:you|i|we) |please |could you )*(?:turn|switch) (?:the sun (?:off|on)|(?:off|on) the sun)','(?:can (?:you|i|we) |please |could you )*(?:travel|go) (?:in|through) time')],
  ['tell_clock',whole('why (?:did|does|has|is|was) the (?:mission )?(?:clock|time|hour)(?: \\w+){1,5}')],
  ['hours',whole('(?:what|which|how many|list|show me|the)(?: \\w+)? (?:hours|times|moments|stops|events|chapters)\\b.*','(?:what|which) .*(?:on|of) the clock','what (?:else )?can (?:i|we) (?:visit|turn to|choose)',
    '(?:turn|change|set|use|wind) the (?:mission )?(?:clock|time|hour)','another (?:hour|time|moment)','show me everything','(?:(?:take|bring) me to |show me |(?:skip|jump|go) to |what is |whats )?the (?:best|good|exciting|famous|important|interesting) (?:part|bit|moment|hour|time|scene)s?','(?:mission )?(?:clock|hours)')],
  ['later',whole('skip(?: (?:this|it|that|ahead|on))?')],
  ['earlier',whole('(?:go )?back (?:one|a step|a bit)','one back')],
  ['near',whole('what (?:do|can) i see(?: here)?','what (?:am i|are we|i am|im|we are) (?:looking at|seeing|facing|standing (?:at|by|next to|on)|near)(?: (?:here|now|right|there|over))*',
    '(?:what|whats)(?: is| are)? (?:this|that|these|those|it)(?: (?:things?|stuff|here|there|over there|object|one|in front of me|called|for|supposed to be))*',
    '(?:what|whats)(?: is| are)? (?:the|that|this|those|these) (?!(?:\\w+ )?(?:gold|blue)\\b|most|best|\\w+est\\b)(?:\\w+ ){0,3}(?:things?|objects?|stuff)(?: (?:here|there|over there|in front of me|(?:lying |standing |hanging )?(?:on|in) the (?:ground|floor|dust|sand)|(?:lying|standing|hanging|sticking out)(?: \\w+){0,3}|down there))?','(?:what|whats)(?: is)? (?:that|this) (?:shiny|white|black|big|small|strange|weird|round|long|silver|orange) \\w+','(?:whats|what is) (?:in front of me|here|before me|next to me)',
    '(?:describe|explain|identify|name) (?:this|that|it|what i see)','i (?:think i )?(?:can )?(?:see|saw|found|spotted|notice|noticed) something\\b.*','what (?:could|might|can) (?:this|that|it) be','(?:i )?(?:cant|cannot|dont) see(?: (?:anything|a thing|much))?','(?:that|this|those|these|the) (?:\\w+ )?(?:shiny|white|black|big|small|strange|weird|round|long|silver|metal|tall|little|funny|other) (?:things?|objects?|stuff)','(?:(?:tell me |more )?(?:more )?about|tell me more about) (?:this|that|it)','tell me something',
    '(?:which|what) (?:photo|photograph|picture) (?:is|was) (?:this|that|it|taken here)','where was (?:this|that|the) (?:photo|photograph|picture) taken','is there a (?:photo|photograph|picture) (?:from )?here',
    'what does (?:this|that|the) (?:photo|photograph|picture) show')],
  ['fact',whole('(?:tell|teach) me something (?:i (?:dont|do not) know|(?:(?:very|really|new and) )?(?:cool|nice|interesting|special|else|new|good|amazing|strange|weird|surprising|important|secret))(?: (?:about (?:this|it|here|this place|the (?:moon|place))|please))*','(?:tell me|do you know) (?:a|another|any|some) secrets?','teach me something','(?:amaze|impress|astonish) me','(?:(?:can|could) i |i (?:want|would like|like) to |id like to )?(?:learn|hear|know) something(?: \\w+)?','what (?:can|could) (?:i|you|we) (?:learn|teach me)(?: (?:here|out here|there|from (?:you|this)))*','(?:(?:tell|give) me )?(?:(?:a|an|some|one|another|any|more|fun|cool|interesting|random|moon) )*facts?(?: (?:about (?:this|it|here|this place|the (?:moon|place))|please))*')],
  ['done',whole('(?:did|have|do) i (?:win|won)','what (?:have|did) (?:i|we) (?:done|do|see|seen|finish|achieve|manage).*','(?:have|did) i (?:done?|see|seen|finish\\w*) (?:everything|it all|all)','how (?:many|much)(?: \\w+)? (?:have|did) i\\b.*','how (?:far|high|long) did i (?:jump|throw)\\b.*','(?:(?:what|whats|show me)(?: is| are)? )?my (?:best|highest|longest|farthest|records?)\\b.*','(?:what|whats)(?: is)? the record','how am i doing.*',
    '(?:(?:show|read)(?: me)? |what(?:s| is)(?: on)? |open )?(?:my|the) (?:list|cuff|checklist|tasks|progress|score)')],
  ['todo',whole('(?:and )?(?:what (?:now|next|else)|now what|whats next)(?: .*)?','(?:show|give|tell) (?:me|us) (?:the |your )?(?:best|coolest|nicest|most (?:beautiful|interesting|exciting)) (?:thing|things|part|place|spot|view)(?: .*)?','(?:what|whats)(?: is| are| else is)?(?: there)? (?:left(?: to (?:do|see|try|visit|find)\\b.*| for me.*| open| undone| on (?:my|the) list)?|still open|to (?:do|see).*)',
    'what (?:else )?(?:can|could|should|shall|do|must) (?:i|we) (?:do|try|look at|see|visit|look for|explore|look)(?: (?:here|next|else|out here|on the moon|first))*','what do you (?:suggest|recommend).*','what would you do.*',
    '(?:is there )?(?:anything|something) (?:to do|else|interesting|to see).*','if (?:you|i) (?:had to|could) (?:choose|pick|see|do)\\b.*','(?:.* )?(?:one|single) thing\\b.*\\b(?:must|should)\\b.*','(?:give me |any )?(?:an idea|something to do|a (?:task|job|tip|hint|mission|quest|challenge|goal)|ideas?|suggestions?|tips|hints)','(?:(?:im|i am|so|very) )?(?:bored|boring).*','(?:this is |its )?boring','surprise me',
    'show me something(?: \\w+)?','take me somewhere(?: \\w+)?','where (?:should|do|shall) (?:i|we) (?:go|start|begin).*','i (?:dont|do not) know what to do','(?:is there )?(?:anything|something|what) .*\\bmiss(?:ed)?','(?:what|whats) (?:have|did) i miss(?:ed)?','(?:is|are) there (?:anything )?(?:more|else)(?: to see| here| to do)?','what do (?:most )?(?:people|visitors|others) .*','(?:whats|what is) (?:(?:the )?(?:most )?interesting|worth seeing|the \\w+est (?:things?|part|bit|place|spot)|the (?:best|coolest|strangest)|(?:so )?special (?:here|out here|about (?:this|the|here)\\b.*)).*')]
]
const unwanted=/^(?:no )?(?:please )?(?:dont|do not|never|(?:i|we) (?:really )?(?:dont|do not|never) (?:want|wish|need)(?: you)?(?: to)?|not) (.+)$/
// These words are never English. Two of them, or one in a short sentence, are
// another language. It takes no guess at which.
const foreign=set('wo ist der das ein eine und nicht wie wann warum wieso wer ich mir mich bitte danke hallo hilfe zeig zeige mond erde fahne flagge deutsch sprichst kannst sind bist heisst wir hier guten schon nach hause wohin welche '+
  'ou est les une des je tu ne pas du parle anglais nous vous suis pourquoi quand quoi drapeau lune terre bonjour merci aidez montre moi parlez francais avec dans peux puis '+
  'donde esta el los las una unos soy eres como cuando porque quien bandera luna tierra hola gracias ayuda espanol habla hablas puedo quiero muestrame '+
  'dov il gli sono perche quando chi bandiera terra grazie aiuto parli italiano questo cosa posso voglio '+
  'onde esta voce fala portugues obrigado obrigada ajuda bandeira lua nerede bayrak merhaba neredeyim nasil yardim waar vlag hoe ik het een niet gdzie jest flaga jak gde turkce biliyor musun nedir neden evet hayir')
const strange=s=>{const w=s.split(' '),n=w.filter(w=>foreign.has(w)).length;return n>1||n>0&&w.length<4}
const polite=/^(?:(?:please|thank you|thanks|hey|hello|hi|ok|okay|so|and|but|well|um|uh|oh|now|then|friend|can you|could you|would you|will you|can we|could we|can i|could i|may i|let me|lets|let us|first(?= (?:i|we|lets|show|take|can|could)\b)|i want to|i wanna|i want you to|i would like to|i would like you to|id like to|id love to|i need to|just|also|do you know|i wonder|maybe|(?:tell|show) me(?= (?:where|whos?|whats|what (?!you)|why|which|if)\b)|tell me(?= when\b)) )+/
const ending=/(?: (?:please|(?:right )?now|then|for me|thanks|thank you|if you can|if you like|my friend|friend))+$/
// What a sentence begins with decides between asking, showing and leading.
const asking=/^(?:(?:im |i am )?(?:looking|look|search) for|where|wheres|which way|(?:which|what|in what|in which) direction|how far(?: away)?|how close|how many (?:km|kilomet(?:re|er)s|miles|met(?:re|er)s|feet|yards|steps)(?= (?:is|are|it|to|from|away|until)\b)|how long (?:would|does|will|do) (?:it|i) (?:take|need)(?: me)? to (?:walk|get|go|reach)|(?:is it possible|am i able) to (?:walk|get|go|reach)|how (?:do|can|could) (?:i|we) (?:get to|find|reach|see)|locate|find|point(?: me)?|directions?|(?:is|are) there|i (?:cant|dont|cannot|do not) (?:see|find))\b/
const telling=/^(?:what|whats|tell|about|describe|explain|who|whos|how|why|does|did|do|is|was|are|were|can|read)\b/
const showing=/^(?:give me|show|see|look at|watch|look)\b/
const leading=/^(?:take|lead|guide|walk|bring|follow|come|go|get|fly|drive|run|teleport|beam|put|move|closer|nearer)\b/
const turning=/^(?:give me|show|take|bring|turn|go|jump|skip|move|set|switch|put|wind|change|get|start|return|travel|fast forward|rewind|see|hear|play|listen|watch|replay|back|just|fly|land|when)\b/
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
const special=set('pictures mute pins fell size cabin farthest face second crosses words nearside photographer portrayed tally lens kept proof fall lasting noon warning guesses track capcom hands eleven eva number programs haul farther lean green labels source message close cloth edge clock original seen')

// The action that a sentence asks for, or null. 'offer' is an action that the
// friend has just proposed, so that a bare yes means something, and 'it' is the
// id of the thing or the hour that was named last.
// What nobody understood is read once more for a slip of the finger.
export function outsideIntent(text,offer=null,it=null){
  const first=understood(text,offer,it)
  if(first&&first!=='clarify')return first
  const again=nearly(text),near=again&&understood(again,offer,it)
  if(near&&near!=='clarify')return near
  // “We are three people here, what can we do?” The last part is mostly the question.
  const raw=String(text).slice(0,320),parts=raw.split(/[.,;:?!\n]+/).map(p=>p.trim()).filter(Boolean)
  if(parts.length>1&&parts.length<9)for(const part of parts.reverse()){
    const one=understood(part,offer,it)
    if(one&&one!=='clarify')return one
  }
  return family.test(clean(raw))?'tell_memory':first
}
// “Tell me a fact” names nothing. Its answer has to say what it is about.
export function unnamed(action,text){
  const words=things[/^about_(.+)$/.exec(action)?.[1]]?.words
  return !!words&&![text,nearly(text)??''].some(t=>words.test(clean(t)))
}
// The mission on the visitor's card, and not one that flew to the Moon. The card says what
// comes next, and 'todo' says it with it.
const task=whole('(?:and )?(?:what|whats|which|which one)(?: is| was| are)? (?:my|our)(?: (?:next|current|first|new))? (?:missions?|tasks?|objectives?)(?: (?:now|again|here|exactly))*','(?:and )?(?:what|whats)(?: is| are)? (?:the|this|that)(?: (?:next|current|first|new))? (?:missions?|tasks?)(?: (?:now|again|here|about))*',
  '(?:(?:please|can you|could you) )*(?:explain|describe|repeat|read|tell me|tell me about|remind me of|help me with) (?:my|the|this|that|these) (?:next |current )?(?:missions?|tasks?)(?: (?:again|to me|please))*','(?:and )?how (?:do|does|can|should) (?:i (?:do|finish|start|solve|complete) )?(?:(?:my|the|this|that|these) )?(?:missions?|tasks?)(?: works?)?',
  '(?:i )?(?:(?:dont|do not|cant|cannot) (?:understand|get|find|see)|need help with) (?:my|the|this|that) (?:missions?|tasks?|signs?)','(?:start|begin) (?:my|the|a) (?:next |first )?(?:missions?|tasks?)','(?:and )?where(?: is| are|s| do i find)? (?:my|the|this|that) (?:next )?(?:missions?|tasks?|signs?)(?: (?:now|again))*')
// What somebody wants a key for, and which answer names it.
const deeds=[
  ['keys',/\b(?:ground|list|cuff|clock|time|hours?)\b/],['pictures',/\b(?:photos?|photographs?|pictures?|camera|shoots?|shutter|snaps?)\b/],['jump',/\b(?:jump|leap|hop|higher)\w*\b/],
  ['stone',/\b(?:throw\w*|stones?|rocks?|picks?(?: \w+)? up)\b/],['fly',/\b(?:land|lands|fly|flies|eagle|engine|steer\w*)\b/],['earth',/\b(?:earth|call|calls|phone)\b/],
  ['word',/\b(?:words?|search|ask|asks)\b/],['legs',/\b(?:run|walk|crouch|kneel|sprint|hurr|mov|look|turn|bend|fast)\w*\b/]
]
function understood(text,offer=null,it=null){
  const raw=String(text).slice(0,320).normalize('NFD').replace(/\p{M}/gu,'').replace(/ß/g,'ss')
  let s=clean(raw)
  // Another alphabet leaves nothing over that could be read here.
  if(!s)return /\p{L}/u.test(raw)?'tell_english':'clarify'
  // “Really” asks for something only at the head of a sentence or in a question.
  if(!/^(?:really|is|are|am|was|were|do|does|did)\b/.test(s))s=s.replace(/\breally /g,'')
  // “Wow, what is that?” is a question all the same.
  s=s.replace(/^(?:(?:oh|ah|ooh|aah|omg|wow|whoa|woah|haha|lol|cool|hey|oh my (?:god|gosh)|holy cow|hm+|look|friend) )+(?=(?:whats?|whos?|wheres?|which|why|how|when|is|are|can|did|was|were)\b)/,'')
  if(offer&&yes.test(s))return offer
  if(task.test(s))return 'todo'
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
  const fits=()=>{
    const id=sentences.find(([,words])=>words.test(s))?.[0]
    return id==='fact'?'about_'+facts[(facts.indexOf(it)+1)%facts.length]:id
  }
  const direct=fits()
  if(direct)return direct
  // “Which key takes a picture?” What each key does is told where the deed itself is told.
  const press=/^(?:(?:and|so|but) )?(?:(?:which|what)(?: is)?(?: the)? (?:key|button|letter)s?|what (?:do|should|must) i (?:press|push|hold|hit|type)|(?:which|what) do i (?:press|push|hold|hit))\b(.*)$/.exec(s)?.[1]
  if(press!==undefined)return 'tell_'+(deeds.find(([,words])=>words.test(press))?.[0]??'keys')
  // The digits below a photograph. The number of an alarm and the year are none.
  const number=/(?:^| )([56]\d{3})(?: |$)/.exec(s)?.[1]
  if(number&&!unwanted.test(s)){
    if(/^(?:5886|5916)$/.test(number)&&/\b(?:who|armstrong|neil)\b/.test(s)&&!topics.photographer.words.test(s))return 'tell_portrayed'
    if(/^(?:and )?whos?\b.*\b(?:took|shot|made|held|photographed|photographer)\b/.test(s)||topics.photographer.words.test(s))return 'who_'+number
    if(number!=='5903')return 'locate_'+number
  }
  if(strange(s))return 'tell_english'
  // An order that is denied changes nothing.
  const no=unwanted.exec(s)
  if(no)return moves(understood(no[1].replace(/ (?:just )?yet$/,'')))?'stay':null
  const said=s
  s=s.replace(ending,'').replace(polite,'').replace(/^(.+) (?:show me|take me there|go there)$/,'show me $1')
  const plain=fits()
  if(plain)return plain
  // “Today” is mostly said by the way: “How are you today?” What is there today is
  // another hour of the clock.
  if(/ today$/.test(s)){
    const rest=understood(s.replace(/ today$/,''),null,it)
    if(rest&&!/^(?:find|where|lead|about|side)_|^(?:near|around|clarify|when_door)$/.test(rest))return rest
  }
  const whether=/(?:^|\b(?:to know|wondering|wonders?|tell (?:me|us)|asks?|asking) )(?:if|whether) ((?:the |my |your )?\w+) (is|are|was|were|can|could|do|does|did|will|has|have) (.*)$/.exec(s)
  const asked=whether?whether[2]+' '+whether[1]+' '+whether[3]:/\b(?:to know|wondering|wonders?|tell (?:me|us)|asks?|asking)\b.*?\b((?:where|when|why|how|what|who|which)\b.*)$/.exec(s)?.[1],heard=asked?understood(asked,null,it):null
  if(heard)return heard

  // “Is it true that the flag fell?” is a question about the flag.
  const claim=/^(?:(?:and |so )?is it (?:really )?true (?:that )?|(?:.* )?(?:if|whether) )(.+)$/.exec(s)?.[1],meant=claim?understood(claim,null,it):null
  if(/^(?:tell|about|when)_/.test(meant??''))return meant
  // “Can I jump and never come down?” is about legs, “jump to the landing” about the clock.
  if(/\bi (?:(?:just|really|only) )?jump\b(?! (?:to|for|forwards?|back|ahead)\b)/.test(said))return 'tell_jump'
  if(/\b(?:president|nixon)\b/.test(s)&&/\b(?:good|bad|great|best|worst|evil|crook\w*|corrupt|watergate|resign\w*|impeach\w*|vote\w*|election|republican|democrat|alive|dead|die[ds]?|born|old|wife|married|sent|send|do you (?:think|like)|(?:who|whos|which|what)\b.*\b(?:now|today|currently|nowadays))\b/.test(said))return null
  // Nobody wrote down here what any of it cost.
  if(/^(?:how|what|was|were|is|did)\b.*\b(?:costs?|price|paid|expensive|money|dollars?|billions?|millions?)\b|^how many (?:people|men|women|humans) (?:\w+ )?(?:work|help|watch|died|built|saw|live|heard)/.test(s))return null
  // A number on the clock stands for the hour that is nearest to it.
  // The visor is no foil, and why the flag is there is not in any record here.
  if(/\bvisors?\b.*\bgold\w*\b|\bgold\w*\b.*\bvisors?\b|^why\b.*\b(?:leave|left|plant\w*|put|bring|brought)\b.*\bflag\b/.test(s)&&/^(?:why|how come)\b/.test(s))return null
  if(/\b(?:crater|hole)\b.*\b(?:engine|exhaust|rocket|motor)\b|\b(?:engine|exhaust|rocket|motor)\b.*\b(?:crater|hole)\b/.test(s))return 'about_engine'
  const time=/\b(10[2-9]|11\d|12[0-4]) ([0-5]\d)\b/.exec(s)
  if(time&&!/\b(?:mean|means|stand for)\b/.test(s)){
    const gap=h=>Math.abs(hours[h].t-at(+time[1],+time[2]))
    return (telling.test(s)||timing.test(s)?'when_':'hour_')+order.reduce((a,h)=>gap(h)<gap(a)?h:a)
  }
  let h=/\b(?:buy|sell|owns?|piece of) (?:(?:some|a|the|any) )?land\b/.test(s)?null:hourIn(s)
  if(h==='now'){
    if(turning.test(s)&&!telling.test(s))return 'hour_now'
    if(topicIn(s)||/\byou\b/.test(s))h=null
  }
  if(!h&&s!=='step back'&&!/^(?:its )?time to\b/.test(s)&&every(spin,s)){
    if(any(before,s)||s.includes('back')&&any(clocks,s))return 'earlier'
    if(any(after,s))return 'later'
  }
  // The way home, and home itself. It takes a clear sentence to end a walk.
  if(!h&&/^(?:how (?:do|can|could|would|will|to)|where (?:do|did|can)|which way|whats the way|where is the|wheres the|is there a)\b(?!.*\bcall\b).*\b(?:back|home|out|exit|come in|came in|way in|leave|return)\b/.test(s)||
    /^(?:go|take me|bring me|let me) (?:in|inside)$/.test(s))return 'where_way'
  if((!h||/^(?:leave|fly|(?:take|bring|get|let) me|go|come)\b/.test(s))&&every(homeward,s)&&any(goal,s)&&!/^(?:am|is|from|in|of|the|up)\b|\bto the moon\b/.test(s)||
    /^(?:return|(?:take|bring|fly|send) me) (?:back )?to (?:the )?earth$|^beam me (?:up|home|back)(?: \w+)?$|^(?:im|i am) (?:done|finished)(?: (?:here|now|outside|out here|with (?:this|it)))*$/.test(s))return 'home'
  if(/^(?:what|whats|who|is there|anything|look|where|which)\b.*\b(?:around|nearby|near me|close by|close to me|near here|over there|in the distance|on the horizon)\b|^how far(?: (?:is it|away))*$/.test(s)&&!thingIn(s)&&!/\b(?:photo|picture)/.test(s))return 'around'
  const side=/^(?:what|whats|who|is there|anything|look)\b.*\b(?:(?:to|on) (?:my|the|your) (left|right)|(ahead|in front|(?<!leave |left )behind)(?: of)?(?: (?:me|us))?)$/.exec(s)
  if(side)return 'side_'+(side[1]??(side[2]==='behind'?'behind':'ahead'))

  // A word goes to all photographs of the archive, as with the slash key.
  const word=/^(?:(?:(?:is|are) there|show|find|bring|search|look|ask|any|get|are|there)(?: me| for| us)* )?(?:(?:some|any|all|the|more|a) )*(?:photos?|photographs?|pictures?|images?)(?: archive)? (?:of|with|for|about|showing|that show) (?:(?:the|a|an|some|my) )*([a-z]+(?: [a-z]+){0,2})$/.exec(s)?.[1]
  if(word&&isSearch('search_'+word)&&!/\b(?:me|this|that|here|myself|home|neil|armstrong)\b/.test(word))return 'search_'+word
  if(/^(?:which|what|when|how)\b.*\b(?:took|take|taken|made|shot)\b.*\b(?:photo|photograph|picture|this)\b|^when\b.*\b(?:photo|photograph|picture)\b.*\b(?:took|taken|made|shot)$|^when was (?:this|that)(?: one)? (?:taken|shot|photographed)$|^whats? (?:is )?in the visor$/.test(s)&&!/\bi\b/.test(s))return 'when_door'

  const t=thingIn(s),about=topicIn(s)
  // Who made or named a thing, why that flag and no other, and where the stones are
  // now: nobody wrote that down here.
  if(t&&/^who (?:made|makes|sewed|wrote|designed|painted|signed|invented|chose|decided|bought|paid)\b/.test(s)&&!about||t==='flag'&&/^(?:why|how come)\b(?!.*\bshadows?\b).*\b(?:american|usa?|world|not|no|only|other)\b|^how many flags\b/.test(s)||t==='crater'&&/^what(?:s| is| are) (?:a )?craters?$/.test(s)||
    /^(?:who|why|how)\b.*\b(?:named?|called)\b.*\b(?:sea|tranquil+ity|moon|crater)\b/.test(s)||about==='stone'&&/\b(?:happened to|made (?:of|from|out of)|what (?:kind|sort|type)|where are (?:the|all the|those) (?:moon )?(?:rocks?|stones?)(?: (?:now|today|that they \w+))?$)/.test(s)||about==='wonder'&&/\b(?:neil|armstrong|buzz|aldrin|collins|he|they)\b/.test(s))return null
  if(special.has(about))return 'tell_'+about
  // What a thing weighs, costs or is worth is not written down here, nor is its age.
  if(t&&/\byears? old\b/.test(s))return null
  if(/^how (?:old|heavy|fast|strong|loud|expensive|much (?:did|does|do|is|was))\b/.test(s)&&(t||['stone','soil','dust','bright','air'].includes(about)))return t==='crater'&&/^how old/.test(s)?'when_crater':null
  if(t&&!sized.has(t)&&/^how (?:big|tall|high|large|wide|long|deep|small|thick)\b/.test(s)&&!asking.test(s)&&!timing.test(s))return null
  if(t&&/^(?:(?:touch|break|burn|destroy|smash|damage|kick|knock|push|hit|pull|shoot|tear|move) |(?:pee|spit|sit|climb|jump) (?:in|on)|blow up)/.test(s))return 'tell_break'
  if(t&&/^(?:climb|plant|buy|eat) /.test(s))return null
  // How they went to the toilet is not written down here, and what the crew had to
  // do with the Earth is no question about the place.
  if(/\b(?:pee|poop?|toilet|bathroom|diapers?)\b/.test(s)||/\b(?:hurt|die[ds]?|dead|killed|injured)\b/.test(s)&&!/\bim?\b/.test(s)||['earth','feel'].includes(about)&&/\b(?:they|he|neil|buzz|columbia|the (?:crew|astronauts?|men)|was it)\b/.test(s)||
    about==='houston'&&/\bweather\b/.test(s))return null
  if(about==='alone'&&t==='eagle')return 'tell_alone'
  if(t==='eagle'&&/\b(?:top|upper|ascent)\b/.test(s))return 'about_eagle'
  // One of the two is asked for by his name. The place knows where he was.
  const [one,other]=people.filter(id=>things[id].words.test(s))
  if(other&&/\bdoing\b/.test(s))return 'tell_alone'
  if(one&&!other&&!h&&!t&&(!about||about==='alone')){
    if(timing.test(s))return 'when_'+one
    if(leading.test(s))return 'lead_'+one
    if(asking.test(s)||showing.test(s)||/^is\b|\bdoing\b/.test(s)||only(s,things[one].words,small))return 'where_'+one
  }
  // “Is that a mountain?” is a question about whatever lies before the eyes.
  // “Is that the flag?” Where it stands is the answer. “Is that a stone?” asks what lies there.
  if(t&&/^is (?:this|that|it) (?:the |eagle\b)(?!(?:real|original|actual|same|only|first)\b)/.test(s)&&isOutside('where_'+t))return 'where_'+t
  if(/^is (?:this|that|it) (?:an?|the|one of the) (?!real\b)/.test(s)&&(t||!h&&!about))return 'near'
  if(/\bcraters\b/.test(s)&&/^(?:how many|why|what (?:made|makes|caused))\b/.test(s))return /^how many/.test(s)?'tell_real':null
  if(t==='foil'&&/^(?:is|are|was|were|did they (?:find|look for)|can (?:i|we|you) (?:find|dig|mine))\b.*\bgold\b(?!.*\b(?:foil|coloured|colored)\b)(?:.*\b(?:on|in) the (?:moon|ground|dust|soil|rocks?)\b|$)/.test(s))return null
  if(t==='foil'&&/^(?:is|are) there\b/.test(s))return 'about_foil'
  // The colour of a thing is not written down. That of the ground is.
  if(about==='bright'&&t&&t!=='foil'&&/\bcolou?r/.test(s))return null
  // The visitor's own stones and jumps are one thing, and those of the crew another.
  if(about==='stone'&&t!=='ring'&&/\b(?:they|he|neil|armstrong|buzz|aldrin|the (?:crew|astronauts?|men))\b/.test(s))return 'tell_did'
  if(about==='jump'&&/\b(?:they|he|neil|armstrong|buzz|aldrin|the (?:crew|astronauts?|men))\b/.test(s))return /^how/.test(s)?null:showing.test(s)?'hour_ways':'when_ways'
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
    return t==='way'?'where_way':about&&strong.has(about)&&!['ring','foil'].includes(t)?'tell_'+about:'about_'+t
  }
  if(about)return 'tell_'+about
  if(h&&!/^why\b/.test(s))return 'when_'+h
  // How they got away again is the story of the upper half.
  if(/^how\b.*\b(?:they|he|the (?:crew|astronauts?|men))\b.*\b(?:back|home|away|off|up again)\b/.test(s))return 'about_eagle'
  return /^(?:what|why|how|who (?:put|left|made|built|used|set))\b(?!.*\b(?:these|those) (?:two|three|men|people|guys|astronauts)\b).*\b(?:this|that|it|these|those)\b|^whats? (?:is )?there$/.test(s)&&!/\b(?:smell|taste|feel|felt|like|cost|they)\b|^how long\b.*\bit (?:take|takes|took)\b/.test(s)?'near':null
}
