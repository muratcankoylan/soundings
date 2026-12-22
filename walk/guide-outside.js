// The companion stays at home while the visitor stands on the Moon. What the two
// of them can talk about by radio is written here once, for the page, the voice
// service and the tests. Every list is closed: an id that is not here is never
// passed on. The Moon is not loaded with the museum, so its ids are repeated
// here, and tests/guide-outside.test.js compares them with walk/moon.
import {outside,clean,isSearch} from './guide-intent.js'
export {outside}

// Mission time in seconds. It began when the rocket left Florida.
const at=(h,m,s=0)=>h*3600+m*60+s,two=n=>String(n).padStart(2,'0')
export const LANDING=at(102,45,40),LIFTOFF=at(124,22,1),LIGHT=299792.458
export const print=t=>Math.floor(t/3600)+':'+two(Math.floor(t/60)%60)+':'+two(Math.floor(t)%60)


// The hours that the clock can be turned to: see walk/moon/hours.js. 'say' goes
// with the turn of the clock and 'when' answers the question for the time.
const hour=(t,name,words,say,when,source)=>({t,name,words,say,when,source})
export const hours=Object.freeze({
  landed:hour(at(102,50),'the landing',/\b(land(?:ing(?! (?:site|pads?|gear|legs?|probe|feet))|ed|s)?|touch(?:es|ed)? ?down|arriv(?:al|ed)|the (?:very )?(?:beginning|start)|first hour)\b/,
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
  flag:hour(at(110,10,1),'the flag',/\b(flag (?:is |was |being |goes |going |went |go |gets |got )*(?:up|raised|raising|planted|put up|set up)|(?:rais|plant|putt?|put|sett?|set)(?:e|ed|ing)?(?: up)? (?:of )?(?:the )?(?:american )?flag(?: up)?|flag (?:raising|ceremony|planting))\b/,
    'It’s up, a short walk from the ladder.',
    'It was up by 110:09:43. In that second Houston told Columbia so.',
    'Transcript 110:09:43. Its place: walk/moon/flag.js'),
  ways:hour(at(110,13,11),'the ways to walk',/\b(ways? (?:to|of) walk(?:ing)?|kangaroo(?: hops?)?|(?:try|trie[sd]|trying)(?: out)? (?:the |his |different )?(?:paces?|walking|ways|to walk)|(?:different )?paces|how (?:did )?they (?:walk|move)(?:ed|d)?)\b/,
    'Buzz Aldrin tries one pace after another. Do it with him, if you like.',
    'At 110:13, in front of the television camera.',
    'Transcript 110:13:15 to 110:14:41, page 390'),
  washington:hour(at(110,16,6),'the call from Washington',/\b((?:phone |telephone )?calls?(?: \w+)? (?:from|with|by) (?:washington|the (?:white house|president)|nixon)|president(?:s|ial)?(?: call| nixon| phone call| telephone call)?|nixon|washington|white house|(?:phone|telephone) call)\b/,
    'The President calls from the White House. It takes almost two minutes.',
    'At about 110:16. It lasted almost two minutes, and both of them stood still for it.',
    'Transcript 110:16:30, page 391. Tape 110:16:28 to 110:18:21'),
  door:hour(at(110,43),'the photograph you came through',/\b((?:photo(?:graph)?|picture|portrait|image)(?: that| which)? i (?:came|walked|stepped) (?:through|in|out of)|frame 5903|5903|(?:the )?visor (?:photo(?:graph)?|picture|portrait))\b/,
    'This is the minute of the photograph you came through. It’s quiet, because no tape of it was kept.',
    'It was taken at about 110:43. No tape of that minute was kept.',
    'AS11-40-5903. walk/moon/hours.js, door and kept'),
  instruments:hour(at(110,55,38),'the instruments',/\b((?:the )?(?:instruments|experiments|science)(?: (?:come|came|are|were|being) (?:carried |taken |set )?(?:out|up|down))?|(?:unpack|set)(?:s|ing|ting)?(?: up)? the (?:instruments|experiments))\b/,
    'They’re taking the instruments out. Soon these will stand in the south.',
    'They were taken out at about 110:55. By 111:02 both of them stood in the south.',
    'Transcript 110:52:53, page 399. walk/moon/seismometer.js and reflector.js, TIMES'),
  wish:hour(at(111,24,32),'the wish for one jump',/\b(one jump(?: please)?|(?:the |houstons )?wish|houston (?:asked|asks|wanted|wants) (?:for )?(?:one |a |them to |him to )?jump|jump (?:that )?houston (?:asked for|wanted)|end of the (?:moon ?)?walk)\b/,
    'Listen to the control room. Then jump, if you like.',
    'At 111:24. Somebody said it in the control room, and nobody passed it on.',
    'Tape 111:24:38. walk/moon/voices.js, One jump, please'),
  inside:hour(at(111,37,28),'the closing hatch',/\b((?:go(?:es|ing)?|went|are|were|climb(?:s|ed|ing)?|get(?:ting)?|got|come|came) back (?:in(?:side)?|into)(?! time)|back (?:inside|in the lander|into eagle)|(?:the )?hatch (?:is |was |being )?(?:clos(?:e|es|ed|ing)|shut)|clos(?:e|es|ed|ing) (?:of )?the hatch|closing hatch)\b/,
    'The boxes are going up. In less than two minutes you’ll hear the hatch close.',
    'The hatch was closed at 111:39:13, after two and a half hours outside.',
    'Transcript 111:39:13, page 409. walk/moon/frame.js, HATCH and INSIDE'),
  before:hour(at(124,20),'liftoff',/\b(lift(?:s|ed|ing)? ?off|take(?:s|n)? ?off|took off|blast(?:s|ed)? ?off|launch(?:es|ed)?|depart(?:s|ed|ure)?|(?:they|them|eagle|crew) (?:leave|leaves|left)|left the moon|leav(?:e|es|ing) (?:the moon|again)|(?:fl(?:y|ew|ies) (?:away|home|off))|the (?:very )?(?:end|last hour))\b/,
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
  'reflector':['mirror','the mirror for lasers',at(111,2)],
  'reflector-cubes':['mirror','one of the glass corners of the mirror',at(111,2)],
  'reflector-tilt':['mirror','the mirror, tilted toward home',at(111,2)],
  'reflector-pin':['mirror','the pin that shows how the mirror stands',at(111,2)],
  'seismometer':['seismometer','the seismometer',at(111,1)],
  'seismometer-level':['seismometer','the level on the seismometer',at(111,1)],
  'seismometer-wings':['seismometer','the eastern wing of the seismometer',at(111,6,20)],
  'seismometer-aerial':['seismometer','the aerial of the seismometer',at(111,1)],
  'seismometer-heaters':['seismometer','the heaters of the seismometer',at(111,1)],
  'seismometer-needle':['seismometer','the trace of your own footsteps',at(111,1)],
  'solar-wind':['sheet','the solar wind sheet',at(110,3,20),at(111,20)],
  'solar-wind-shade':['sheet','the word on the solar wind sheet',at(110,3,20),at(111,20)],
  'solar-wind-staff':['sheet','the bare staff of the solar wind sheet',at(111,20),LIFTOFF],
  'television-table':['television','the television camera on its table',at(109,21,18),at(109,53,38)],
  'television':['television','the television camera',at(109,58,2)],
  'television-cable':['cable','the cable of the television camera',at(109,58,2)],
  'jettison-bag':['bag','a bag of rubbish',at(109,31)],
  'boom':['mirror','a part of the mirror’s handle',at(111,4,30)],
  'strip':['strip','a red and white strip',at(111,2)],
  'core-tube':['core','a core tube',at(111,16,30),at(111,20,30)],
  'stereo-camera-1':['stick','the walking-stick camera',at(110,53),at(110,58)],
  'stereo-camera-2':['stick','the walking-stick camera',at(111,2),at(111,10,55)],
  'stereo-camera-3':['stick','the walking-stick camera',at(111,11,40),at(111,13,30)],
  'stereo-camera-4':['stick','the walking-stick camera',at(111,16)],
  // Asked for, and not in walk/moon yet. Until they are, nobody hears a distance.
  'crater':['crater','the crater in the east'],
  'way-back':['way','the photograph you came through']
})

// The same things as a visitor names them. 'of' lists the spots in the order in
// which they are looked for. 'lies' tells where, for an hour that is not now.
const thing=(name,words,of,about,source,lies='')=>({name,words,of,about,source,lies})
export const things=Object.freeze({
  painted:thing('the painted flag',/\b(?:painted flag|flag (?:on|painted on) (?:the )?(?:side|lander|eagle))\b/,['flag-plate'],
    'It’s painted on the half of Eagle that stayed behind.','AS11-40-5872'),
  case:thing('the case of the flag',/\b(?:(?:long |flag )case|case (?:of|for) the flag)\b/,['flag-case'],
    'The flag travelled in it, rolled up, beside the ladder.','NASA CR-188251. AS11-40-5866'),
  cable:thing('the television cable',/\b(?:(?:tv |television |camera )?(?:cable|wire|cord))\b/,['television-cable'],
    'It kept the curl of its reel. At 110:21 Neil Armstrong was told that he stood on it.','Transcript 110:21:24, page 395'),
  stick:thing('the walking-stick camera',/\b(?:walking ?stick(?: camera)?|stereo(?:scopic)? camera|close ?up camera)\b/,['stereo-camera-1','stereo-camera-2','stereo-camera-3','stereo-camera-4'],
    'Pressed on the soil, it took pairs of pictures of a patch no wider than a hand.','Apollo 11 close-up stereo camera, 72 by 83 mm. AS11-40-5931'),
  flag:thing('the flag',/\b(?:flags?|flagpole|stars and stripes)\b/,['flag','flag-fallen'],
    'The rod along the top would not pull out all the way, so the cloth kept its folds. It looks like wind, and there is none.','Transcript 110:10:16, page 392. AS11-40-5905','ten metres north-west of Eagle'),
  sheet:thing('the solar wind sheet',/\b(?:solar ?wind(?: \w+)?|foil|sheet|swiss (?:experiment|flag))\b/,['solar-wind','solar-wind-staff'],
    'For 77 minutes its foil caught atoms that the Sun blows out. Then it was rolled up and taken home.','Geiss and others, Space Science Reviews 110, 2004. AS11-40-5873','nine metres north of Eagle'),
  seismometer:thing('the seismometer',/\b(?:seism\w*|sesm\w*|siesm\w*|(?:moon|earth) ?quakes?(?: \w+)?|instruments?|experiments?)\b/,['seismometer'],
    'It could feel a footstep. It listened to the Moon for three weeks.','AS11-40-5946 to 5953. Geoscience Australia, seismic recording of the first Moon walk','28 metres south of Eagle'),
  mirror:thing('the mirror for lasers',/\b(?:(?:laser )?(?:mirrors?|reflectors?|retro ?reflectors?)(?: for (?:the )?lasers?)?|lasers?(?: ranging)?)\b/,['reflector'],
    'A hundred corners of glass. A laser beam from the Earth comes back exactly the way it came, and it’s still used.','AS11-40-5952. International Laser Ranging Service','21 metres south of Eagle'),
  television:thing('the television camera',/\b(?:(?:tv|television|video|t v) ?(?:cam(?:era)?)?|telly)\b/,['television','television-table'],
    'Most of what people saw at home came through this camera.','Transcript 109:58:02 to 110:02:53, pages 388 to 390. AS11-40-5907','25 metres north-west of Eagle'),
  plaque:thing('the plaque',/\b(?:plaques?|inscription|metal (?:plate|sign)|sign on the ladder)\b/,['plaque'],
    'Here men from the planet Earth first set foot upon the Moon, it says. It was read aloud, but not on a tape that we have.','AS11-40-5899. Read at 109:52:40, between two tapes','on the leg with the ladder'),
  ladder:thing('the ladder',/\b(?:ladder|rungs?|stairs|steps of the ladder)\b/,['ladder'],
    'Nine rungs, and the lowest hangs about a metre above the ground. The way back up takes a jump.','Measured on AS11-40-5862 and 5899. Transcript 109:23:10, page 377'),
  table:thing('the equipment table',/\b(?:(?:equipment |tool |work ?)(?:table|shelf|bench)|mesa|shelf)\b/,['table'],
    'It folded down from the side. Tools, sample boxes and the television camera travelled on it.','Transcript 109:21:18. AS11-40-5872','on the side of Eagle'),
  bag:thing('the bag of rubbish',/\b(?:rubbish|trash|garbage|waste|bag)\b/,['jettison-bag'],
    'Empty food packets and other waste. Even here somebody had to take it out.','Place measured on AS11-40-5872 and 5927','under Eagle'),
  core:thing('the core tube',/\b(?:core (?:tube|sample)s?|drill)\b/,['core-tube'],
    'It was driven fifteen to twenty centimetres into the ground. The blows left dents in its handle.','NASA SP-214. AS11-40-5963','near the solar wind sheet'),
  strip:thing('the red and white strip',/\b(?:red (?:and|or) white (?:strip|thing|tape)|strip)\b/,['strip'],
    'It lies there in several photographs. I’ve found no word about what it was.','AS11-40-5948 to 5953','near the instruments'),
  probe:thing('the broken probe',/\b(?:probe|(?:broken |bent )rod)\b/,['probe'],
    'This rod touched the Moon first. Then it broke off and was bent back up.','Transcript 109:46:30. AS11-40-5865'),
  engine:thing('the engine',/\b(?:engine|nozzle|bell|blast crater|exhaust)\b/,['bell'],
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
  way:thing('the photograph you came through',/\b(?:way (?:back|home|out|in)|exit|portal|gate|(?:photo(?:graph)?|picture|frame|door|place)(?: (?:that |which |where )?i (?:came|walked|stepped) (?:through|in|out)| home| back))\b/,['way-back'],
    'Walk into it and you’re back in Shadow. Or say “bring me home”.','walk/moon/index.js','where you came out')
})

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
  bye:topic(/^(?:good ?bye|bye(?: bye)?|see you(?: later| soon)?|good ?night|talk (?:to you )?later|over and out|out)$/,
    'I’m here if you call again.','host'),
  thanks:topic(/^(?:thanks?|thank you|cheers|thx|ty)(?: (?:you|so much|very much|a lot|again|friend|my friend|for (?:that|everything|your help|being there)))*$/,
    'Any time.','host'),
  there:topic(/^(?:(?:hello|hey|hi) )?(?:(?:are|r) (?:you|u) (?:still |even )?(?:there|here|listening|awake|with me|home|back)|(?:can|do|did) (?:you|u) (?:still )?(?:hear|read|copy)(?: me| this| us)?(?: now)?|(?:is )?(?:anyone|anybody|someone) (?:there|home|listening)|(?:do you )?copy|come in|come back|radio check|you there|still there|talk to me|say something|where are you)$/,
    ({way})=>'I’m here, by the photograph. You asked '+(2*way).toFixed(1)+' seconds ago.','host, and the light time of this hour'),
  who:topic(/^(?:who (?:are you|is this|is that|am i (?:talking|speaking) (?:to|with))|whos (?:this|there|that)|what are you|(?:what is|whats) your name|are you (?:(?:a|an|really|the) )*(?:real|human|person|people|ai|bot|robot|machine|program|computer|alive|someone|recording|astronaut))$/,
    'I’m a program, not a person. I’m at home in the museum, and only my words reach you.','host, and the pause page'),
  see:topic(/^(?:(?:can|do|could|did) you (?:see|watch)(?: (?:me|this|that|it|us|what i see|where i am|my (?:view|screen)|the (?:moon|flag|earth)))?(?: (?:now|from there|too|as well))?|are you (?:watching|looking)(?: at)?(?: me| this)?)$/,
    'No. I only know where you stand, what you look at and what the clock says.','walk/moon/scenes.js, look()'),
  missing:topic(/\b(?:(?:magnificent )?desolation|beautiful view|(?:hear|play|listen to|recording of|tape of|sound of)\b.*\b(?:plaque|aldrin (?:on|com\w*|climb\w*|go\w*)|(?:down|on) the ladder|(?:flag (?:being )?(?:raised|raising|go\w*|planted))|core tubes?))\b/,
    'That isn’t on the tapes we have. The transcript prints those minutes, but the sound was not kept here.','walk/moon/hours.js, kept. Not kept: 109:26 to 109:55, 110:05 to 110:10 and 111:00 to 111:18'),
  shadow:topic(/\bshadows?\b/,
    'There’s one lamp, the Sun, and no sky that lights the dark side. Only the bright ground shines back a little.','docs/tranquility.md, One Sun'),
  delay:topic(/\b(?:why\b.*\b(?:slow\w*|late|long|delay\w*|wait\w*|lag\w*)|what takes (?:you )?so long|(?:the|this|your|any|is there a) (?:delay|lag|gap)|(?:so |very |too )slow|how long\b.*\b(?:signal|message|words?|answer|light|radio)|speed of light|hurry up|faster)\b/,
    ({way})=>'My words are not slow, the way is long. Light needs '+way.toFixed(1)+' seconds from me to you, and as long back.','walk/moon/ephemeris.js, fitted to JPL DE421'),
  far:topic(/\bhow (?:far|close|near)\b.*\b(?:home|earth|museum|houston|you|away|am i|are we)\b|\bdistance (?:to|from) (?:the )?(?:home|earth|museum|houston)\b|\bhow (?:many|much) (?:kilomet(?:re|er)s|miles|km)\b/,
    ({way})=>'About '+thousands(way*LIGHT)+' kilometres. Light takes '+way.toFixed(1)+' seconds for that, and so does every word of ours.','walk/moon/ephemeris.js, fitted to JPL DE421'),
  beep:topic(/\b(?:be+ps?|bleeps?|tones?|(?:sounds?|noises?)(?= (?:do|did|can|am|is|was|that|i|in|at|when|before|after)\b)|(?:that|this|the|a|those|these|strange|weird) (?:sounds?|noises?)|hum(?:ming)?|hiss\w*|breath(?:ing)?|fan|pump)\b/,
    'Two short tones open and close my line, as they did for Houston. Breath and fan are your own suit. The museum made those sounds.','walk/guide-line.js, 2525 and 2475 Hz. walk/moon/sound.js'),
  quiet:topic(/\b(?:(?:why|how come)\b.*\b(?:quiet|silent|silence|sounds?|noise|hear)|(?:so|very|really|too) (?:quiet|silent)|no (?:sounds?|noise)|(?:hear|makes?) (?:nothing|no)|(?:cant|cannot|dont|can|could|do) (?:(?:i|you|we) )?(?:not )?hear (?:anything|any|my (?:own )?(?:steps|footsteps))|(?:sounds?|noises?) (?:in space|on the moon|out here|here)|^hear anything|anything to hear)\b/,
    'There’s no air out there, so nothing carries a sound. What you hear is your own suit, and the radio.','docs/tranquility.md. Breath and fan are made by the museum: walk/moon/sound.js'),
  air:topic(/\b(?:air|atmosphere|(?<!solar )wind|windy|breathe|oxygen|vacuum|weather(?! in)|helmet|space ?suit|my suit)\b/,
    'There’s no air at all, and so no wind and no weather. Your suit brings its own.','docs/tranquility.md, No haze, no blue shade'),
  stars:topic(/\b(?:stars?|constellations?|milky way|sirius|orion|venus|planets)\b/,
    'They’re there. But the sunlit ground is so bright that eyes and film are set for it, and the stars drown. Neil Armstrong saw none from the window either.','Transcript 103:22:30. Film set for sunlit ground, 1/250 s at f/11'),
  black:topic(/\b(?:sky|(?:so|pitch|this|all) (?:dark|black)|why\b.*\b(?:dark|black|night)|night ?time|day ?(?:light|time))\b/,
    'A blue sky is air with sunlight in it. There’s no air, so it stays black in the middle of the day.','docs/tranquility.md, No haze, no blue shade'),
  dust:topic(/\b(?:dust\w*|soil|sand\w*|powder\w*|regolith|(?:grey|gray) (?:stuff|ground|colou?r)|(?:the|this) (?:ground|floor|surface))\b/,
    'No air holds it up. Every grain flies its own arc, like a thrown stone, and takes its time, because the pull is one sixth of ours.','1.622 m/s², walk/moon/frame.js and dust.js'),
  jump:topic(/\b(?:jump\w*|leap\w*|hop\w*|bounc\w*|how high (?:can|could|do|did|will|would))\b/,
    'About two metres at best, with three seconds in the air. Stay on the jump a little longer and it gets higher.','Calculated for 1.622 m/s² in walk/moon/gait.js: 1.96 m and 3.1 s'),
  weight:topic(/\b(?:gravity|weigh\w*|(?:so|feel|this) (?:light|heavy|floaty)|float\w*|(?:hard|difficult|cant|easy) (?:to )?(?:stop|walk|turn|move)|slid(?:e|ing)|(?:walk|move|run) (?:like|so|faster|better|strange\w*|funny))\b/,
    'You have one sixth of your weight and all of your mass. So it’s easy to start and hard to stop.','docs/tranquility.md, What a visitor does there'),
  columbia:topic(/\b(?:columbia|collins|command module|mother ?ship|third (?:man|astronaut|one)|(?:in|the) orbit)\b/,
    'In orbit above you, with Michael Collins alone on board. I can’t tell you where it is at this minute. The museum has no track of it.','Transcript 110:09:43 and 110:09:50, Houston and the command module pilot'),
  said:topic(/\b(?:what (?:did|does|do) (?:he|neil|armstrong|neil armstrong|they|the first man)\b.*\bsay|(?:his|armstrongs|the|famous) (?:first |famous )?(?:words|quote|sentence))\b/,
    '“That’s one small step for man, one giant leap for mankind.” The transcript prints it without an “a”. Shall I turn the clock there?','Transcript 109:24:48, page 377','hour_step'),
  crew:topic(/\b(?:who (?:was|were|is|are|walked|landed|stood|came|stepped) (?:the )?(?:first|second|on (?:the )?(?:moon|here)|here first|out first)|first (?:man|person|human|astronaut)|who (?:were|was|are) (?:they|the (?:crew|astronauts?|men))|the crew|names of)\b/,
    'Neil Armstrong went first, then Buzz Aldrin. Michael Collins stayed in orbit, in Columbia.','Transcript pages 377 and 381, and 110:09:50 for the command module pilot'),
  alone:topic(/\b(?:am i|are we|im|i am) (?:all |really |completely |the only one )?(?:alone|here$)|\b(?:is|are) (?:there )?(?:any(?:one|body)|some(?:one|body)|people|astronauts?)\b|\bwhere(?:s| is| are| did| have)? (?:everyone|everybody|all the people|the (?:crew|others|astronauts?|people|men)|they(?! land)|neil|buzz|armstrong|aldrin)\b|\b(?:see|find|meet|visit|show(?: me)?) (?:everyone|everybody|neil|buzz|armstrong|aldrin|the (?:crew|astronauts?))\b|\bwho is (?:here|there|with me)\b|\b(?:nobody|no ?one|any ?one|anybody)\b/,
    'Nobody stands out there. The people of that day are in the photographs, the footprints and the voices.','docs/tranquility.md, Honesty'),
  prints:topic(/\b(?:foot ?(?:prints?|steps?|marks?)|boot ?(?:prints?|marks?)|(?:my|their|these|those|the|whose|made) (?:tracks?|prints?|trail|traces?))\b/,
    'Yours stay in this browser until you smooth them out. The crew’s come and go with the clock.','walk/moon/index.js, prints.js and tracks.js'),
  pictures:topic(/\b(?:(?:take|taking|make|shoot|snap)\b.*\b(?:photos?|pictures?|photographs?|shots?|selfies?)|(?:my|the|a|your) camera|selfie)\b/,
    ({touch})=>touch?'Rest a finger on the right side and your camera comes up. It holds twelve pictures.':'Hold F and your camera comes up. It holds twelve pictures.','walk/moon/magazine.js, MOST'),
  stone:topic(/\b(?:stones?|rocks?|boulders?|pebbles?|throw\w*|pick (?:it |this |that |something )?up)\b/,
    ({touch})=>touch?'Look down at a small stone, and the button at the bottom picks it up. Then it throws it.':'Look down at a small stone and press E. Then hold E and let go to throw it.','walk/moon/scenes.js and throw.js'),
  sun:topic(/\b(?:sun|sunlight|sunrise|sunset|sunny|noon|time of day|morning|evening|afternoon)\b/,
    ({clock})=>'It’s in the east, '+Math.round(sunHeight(clock))+' degrees high. It climbs only half a degree in an hour.','walk/moon/ephemeris.js: 10.7 degrees at the landing, 21.7 at liftoff'),
  earth:topic(/\b(?:earth|(?:our|home|blue) planet|blue (?:thing|dot|ball|marble|light)|(?:wheres?|see|find|show)\b.*\b(?:home|houston))\b/,
    ({touch})=>'Look up, high in the west. It’s almost four times as wide as the Moon looks from home. '+(touch?'Look straight at it, and a button calls me.':'Look straight at it and press E, and you call me.'),'walk/moon/ephemeris.js: 59 degrees up, 1.9 degrees wide'),
  houston:topic(/\b(?:houston|mission control|capcom)\b/,
    'I’m not Houston. Houston is on the tapes. I’m your friend at home.','host'),
  radio:topic(/\b(?:radio|tapes?|recordings?|channel|static|voices?|(?:who|whos|what)(?: is| was| are)? (?:talking|speaking|they (?:saying|talking)))\b/,
    'The archive kept seven pieces of the walk, ten minutes each. Between them there is nothing to play. The first step is one of them. Shall I turn the clock there?','walk/moon/hours.js, kept','hour_step'),
  stay:topic(/\bhow long (?:did|were|was|have|had|does|do|are|is|could|can) (?:they|the (?:crew|astronauts|(?:moon ?)?walk)|eagle|it|we|i|you|neil|buzz|armstrong)\b/,
    'Eagle stood there for 21 hours and 36 minutes. The walk took two and a half of them.','walk/moon/frame.js, LANDING, HATCH, INSIDE and LIFTOFF'),
  real:topic(/\b(?:real(?:ly|istic)?|fake|hoax|studio|made up|cgi|simulat\w*|accurate|exact|true|how do you know|rebuilt|reconstruct\w*|vr)\b/,
    'What stands there and the large craters are placed from photographs and measurements. Small craters and most stones are made up. What throws no shadow was put there by the museum.','docs/tranquility.md, Honesty. walk/moon/ground.js'),
  where:topic(/\b(?:where (?:am i|are we|did (?:they|eagle|it) land)|what (?:is this place|place is this|happened here)|whats this place|which (?:place|part)|tranquil+ity|sea of|landing site|apollo(?: 11| eleven)?|(?:to|on) the moon$)\b/,
    'On the Sea of Tranquility, where Eagle landed on 20 July 1969. You came out where frame 5903 was taken.','walk/moon/frame.js, SITE and LANDING. walk/moon/poses.js, portrait'),
  feel:topic(/\b(?:scar(?:ed|y)|afraid|frighten\w*|lonely|creepy|dizzy|(?:feel(?:ing)?|im|i am) (?:sick|lost|nervous|small|strange|weird)|lost)\b/,
    'I’m only a call away. Say “bring me home” whenever you like.','host'),
  wonder:topic(/\b(?:wow|amazing|beautiful|incredible|awesome|unbelievable|gorgeous|stunning|lovely|magical|cool|nice|great|love (?:it|this)|i like (?:it|this))\b/,
    'Take your time. I’m not going anywhere.','host'),
  lead:topic(/^(?:(?:take|lead|guide|walk|bring) (?:me|us)(?: (?:around|there|somewhere|along|with you|over there|further|on|for a walk))*|(?:come|walk|go|run)(?: (?:with me|here|along|outside|out|out here|over here|to me|too|there|over there|and (?:see|join me|help me).*))+|(?:will |are |why (?:dont|cant|arent|wont) )?(?:you )(?:com\w*|join\w*|walk\w*|be here)\b.*|(?:come|follow me|join me|join us|help me)|(?:lead|show me) the way|lead on|(?:give me )?(?:a |the )?tour|show me around|guide me)$/,
    'You walk alone out there. I can only talk.','host'),
  museum:topic(/\b(?:descent|investigations|(?:photo(?:graphs?)?|picture|step|other|next|first step) rooms?|the photographs|gallery|missing voice|twenty three seconds|beyond the photograph|projector|film|movie|video|museum|red dial|reel|tape deck|screen|desks?)\b/,
    'That’s here in the museum. Come home first, and we’ll go together.','host')
})
const say=(value,facts)=>typeof value==='function'?value(facts):value
// What the companion has to say about the place. 'facts' are {way,clock,touch}.
export const told=(id,facts)=>say(topics[id].text,{way:1.29,clock:hours.door.t,touch:false,...facts})

// ----- The closed list -----

const ids=Object.keys,order=ids(hours),sides=['left','right','ahead','behind']
// Orders that mean the same on both sides of the photograph.
export const everywhere=['stop','stay','end_visit','help','clarify']
export const outsideActions=Object.freeze([...new Set([
  ...order.map(id=>'hour_'+id),'later','earlier','hours','time',...[...order,...ids(things)].map(id=>'when_'+id),
  ...['where_','find_','lead_','about_'].flatMap(k=>ids(things).map(id=>k+id)),
  'near','around',...sides.map(s=>'side_'+s),'todo','done','repeat','home',...ids(topics).map(id=>'tell_'+id),...everywhere
])])
const known=new Set(outsideActions)
export const isOutside=action=>known.has(action)||isSearch(action)
// These change something out there. A denied one changes nothing.
export const moves=action=>/^(?:hour|find|lead|search)_|^(?:later|earlier|hours|home|tell_lead)$/.test(action??'')

// ----- What the page may tell the voice service about the place -----

const listed=(table,id)=>typeof id==='string'&&Object.hasOwn(table,id)?id:null
const number=(n,low,high)=>Number.isFinite(n)?Math.max(low,Math.min(high,Math.round(n))):low
// The photographs whose cameras have a place out there: walk/moon/poses.js.
export const frames=new Set(['5862','5863','5866','5869','5872','5894','5903','5914','5915','5922','5923','5924','5927','5929','5931'].map(n=>'as11-40-'+n))
// Ids from these lists and plain numbers, nothing else. Both ends of the line
// use the same check. Null when it is no such note at all.
export function checkLook(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
  return {hour:listed(hours,raw.hour),clock:number(raw.clock,at(102,30),at(124,30)),near:listed(spots,raw.near),
    match:frames.has(raw.match)?raw.match:null,metres:number(raw.metres,0,9999),holding:raw.holding===true,done:number(raw.done,0,99)}
}

// ----- Where and when -----

// Is it there at this second of the mission?
export const stands=(spot,t)=>{const [,,from=0,until=Infinity]=spots[spot];return t>=from&&t<until}
export const present=(id,t)=>things[id].of.some(spot=>stands(spot,t))
// The first hour on the clock at which a thing can be seen, or null.
export const hourOf=id=>order.find(h=>stands(things[id].of[0],hours[h].t))??null
// The hour that comes next, or the one before. Turning back within an hour
// goes to its beginning first, like the key.
export function beside({clock},step){
  return step>0?order.find(h=>hours[h].t>clock+5)??null:order.findLast(h=>hours[h].t<clock-5)??null
}
// “110:43, the photograph you came through”
export const nameOf=h=>print(hours[h].t).slice(0,-3)+', '+hours[h].name
const minute=t=>print(t).slice(0,-3)
// When something came and went, for things that no hour is named after.
export function since(id){
  const [,,from=0,until=Infinity]=spots[things[id].of[0]]
  if(id==='crater'||id==='way')return id==='way'?hours.door.when:'Long before anybody came. Nobody here can tell you how long.'
  if(from&&until<LIFTOFF)return 'It stood there from '+minute(from)+' to '+minute(until)+'.'
  if(from)return 'It stood there from '+minute(from)+' on.'
  return until<LIFTOFF?'It was there from the landing until '+minute(until)+'.':'It came with Eagle, at 102:45:40.'
}

// ----- From words to an action -----

const yes=/^(?:oh |well |ok )?(?:yes|yeah|yep|yup|sure|of course|ok|okay|please|please do|do it|do that|go ahead|go on|show me|lets see|lets do it|alright|all right|turn it)(?: please| do it| do that| show me| go ahead| turn it| lets| do)*$/
// Said to the friend and to nobody else. The whole sentence has to fit.
const orders=[
  ['stay',/^(?:no|nope|nah|not now|not really|no thanks|no thank you|never ?mind|forget it|stay(?: here| there)?|wait)$/],
  ['stop',/^(?:please )?(?:stop|cancel|enough|quiet|be quiet|shut up|hush|sh+|silence|leave me alone|stop talking|dont talk|no more|give me (?:a (?:moment|minute)|some (?:peace|quiet))|(?:i want )?(?:silence|quiet|to be alone))(?: now| please| it| that| talking| for a (?:while|moment))*$/],
  ['end_visit',/^(?:please )?(?:end|finish|close|hang up|disconnect|switch off)(?: (?:the|this|our))?(?: (?:call|visit|guide|line|radio|voice|conversation|connection))?$/],
  ['repeat',/^(?:(?:sorry|pardon|please|what) )*(?:(?:can|could) you )?(?:(?:say|repeat) (?:that|it|this)(?: again)?|say again|repeat|again|once more|what did you (?:just )?say|come again|pardon|sorry|what|excuse me|i (?:didnt|did not|cant|couldnt) (?:hear|get|catch|read|understand) (?:that|it|you)|you said what)(?: please)?$/],
  ['todo',/^(?:and )?(?:what now|now what|what next|what else)$/],
  ...['hello','bye','thanks','there','who','see'].map(id=>['tell_'+id,topics[id].words])
]
const unwanted=/^(?:no )?(?:please )?(?:dont|do not|never|(?:i|we) (?:really )?(?:dont|do not|never) (?:want|wish|need)(?: you)?(?: to)?|not) (.+)$/
const polite=/^(?:(?:please|hey|hello|hi|ok|okay|so|and|but|well|um|uh|oh|now|then|friend|can you|could you|would you|will you|can we|could we|can i|could i|may i|let me|lets|let us|i want to|i wanna|i want you to|i would like to|i would like you to|id like to|id love to|i need to|just|also|do you know|i wonder|maybe|(?:tell|show) me(?= (?:where|whos?|whats|what (?!you)|why|which|if)\b)|tell me(?= when\b)) )+/
const ending=/(?: (?:please|now|then|for me|thanks|thank you|if you can|if you like|my friend|friend))+$/
const asking=/^(?:where|wheres|which way|(?:which|what|in what|in which) direction|how far(?: away)?|how close|how (?:do|can|could) (?:i|we) (?:get to|find|reach|see)|locate|find|point(?: me)?|directions?)\b/
const telling=/^(?:what|whats|tell|about|describe|explain|who|whos|how|why|does|did|do|is|was|are|were|can|read)\b/
const showing=/^(?:show|see|look at|watch|look)\b/
const leading=/^(?:take|lead|guide|walk|bring|follow|come|go|get|fly|drive|run)\b/
const turning=/^(?:show|take|bring|turn|go|jump|skip|move|set|switch|put|wind|change|get|start|return|travel|fast forward|rewind|see|hear|play|listen|watch|replay|back|just|fly|when)\b/
const timing=/^(?:when|what time|at what time|what hour|which hour|how (?:long|late|soon) (?:after|before|until|till))\b/
const every=(list,s)=>s.split(' ').every(w=>list.has(w)),any=(list,s)=>s.split(' ').some(w=>list.has(w))
const set=text=>new Set(text.split(' '))
// “Back” alone is the way home. With an hour or a clock it is about time.
const clockwork=set('go turn move jump skip take set wind step run put fast bring travel switch change spin let the a an one two some mission clock time hour hours minutes it me us to on in by of for bit little stop moment event chapter further please back'),
  after=set('later next forward forwards ahead onward onwards'),before=set('earlier previous backward backwards rewind'),
  clocks=set('hour hours time clock it bit minutes moment')
const homework=set('take bring get lead carry beam fly pull let guide walk send go come coming going return returning head heading travel be leave leaving exit quit back home inside in indoors out up away to into the from here of again museum earth shadow you room moon this place im i am done finished ready tired time for its is me us my'),
  goal=set('home museum indoors back out beam leave leaving exit quit away returning')
const small=set('the a an this that please one us american and its')

const thingIn=s=>topics.columbia.words.test(s)?null:ids(things).find(id=>things[id].words.test(s))??null
const hourIn=s=>order.find(id=>hours[id].words.test(s))??null
const topicIn=s=>ids(topics).find(id=>topics[id].words.test(s))??null
// “Why does the dust fall like that near the flag” is about the dust.
const strong=set('missing delay far beep quiet air stars shadow black dust jump weight columbia prints stone real')

// The action that a sentence asks for, or null. 'offer' is an action that the
// friend has just proposed, so that a bare yes means something.
export function outsideIntent(text,offer=null){
  let s=clean(String(text).slice(0,320))
  if(!s)return 'clarify'
  if(offer&&yes.test(s))return offer
  const order=orders.find(([,words])=>words.test(s))
  if(order)return order[0]
  const no=unwanted.exec(s)
  if(no)return moves(outsideIntent(no[1]))?'stay':null
  s=s.replace(ending,'').replace(polite,'').replace(/^(.+) (?:show me|take me there|go there)$/,'show me $1')
  const h=hourIn(s)

  // The clock, and the way home.
  if(/^(?:(?:what|whats|the|mission)(?: is)?(?: the)?(?: mission)? time(?: is it)?(?: here| in houston)?|what (?:hour|minute|day|date|year) (?:is (?:it|this|today)|are we (?:in|at))|which hour (?:is this|am i in|are we in)|what(?:s| does)? the clock says?|when (?:is this|am i|are we|is it)|(?:what is|whats) the date)$/.test(s))return 'time'
  if(/^(?:(?:what|which|how many|list|show me|the)(?: \w+)? (?:hours|times|moments|stops|events|chapters)\b|(?:what|which) .*\b(?:on|of) the clock$|what (?:else )?can (?:i|we) (?:visit|turn to|choose)$|(?:turn|change|set|use|wind) the (?:mission )?(?:clock|time|hour)$|another (?:hour|time|moment)$|(?:mission )?(?:clock|hours)$)/.test(s))return 'hours'
  if(!h&&s!=='step back'&&!/^(?:its )?time to\b/.test(s)&&every(new Set([...clockwork,...after,...before]),s)){
    if(any(before,s)||s.includes('back')&&any(clocks,s))return 'earlier'
    if(any(after,s)||s==='skip')return 'later'
  }
  if(!h&&/^(?:how (?:do|can|could|would|will|to)|where (?:do|did|can)|which way|whats the way|where is the|wheres the|is there a|there a)\b.*\b(?:back|home|out|exit|come in|came in|way in|leave|return)\b/.test(s))return 'where_way'
  if((!h||/^(?:leave|(?:take|bring|get|let) me|go|come)\b/.test(s))&&every(homework,s)&&any(goal,s)&&!/^(?:am|is|from|in|out of|the)\b/.test(s)&&s!=='back up'||/^(?:return|take me|bring me|fly me|send me) (?:back )?to (?:the )?earth$|^let me out$|^(?:im|i am) (?:done|finished|tired)$/.test(s))return 'home'
  if(/^(?:go|take me|bring me|let me) (?:back )?(?:in|inside)$/.test(s))return 'where_way'

  // The list on the cuff, and what lies before the eyes.
  if(/^(?:what (?:do|can) i see(?: here)?|what (?:am i|are we) (?:looking at|seeing|facing|standing (?:at|by|next to|on)|near)|(?:what|whats)(?: is| are)? (?:this|that|these|those|it)(?: (?:thing|things|stuff|here|there|over there|object|one|in front of me|called|for|supposed to be))*|(?:what|whats)(?: is)? (?:that|this) (?:shiny|gold|golden|white|black|big|small|strange|weird|round|long|silver|orange) \w+|(?:describe|explain|identify|name) (?:this|that|it|what i see)|(?:whats|what is) (?:in front of me|here|before me|next to me)|(?:tell me |more )?(?:more )?about (?:this|that|it)|(?:tell me )?more(?: please)?|and then|tell me something(?: (?:else|interesting|new))?)$/.test(s))return 'near'
  if(/^(?:what (?:have|did) (?:i|we) (?:done|do|see|seen|finish\w*|achieve\w*|manage\w*)|(?:have|did) i (?:done?|see|seen|finish\w*) (?:everything|it all|all)|(?:show (?:me )?|read (?:me )?|whats on |what is on |open )?(?:my|the) (?:list|cuff|checklist|tasks|progress|score)|how (?:many|much) (?:have|did) i|how am i doing)\b/.test(s))return 'done'
  if(/^(?:(?:what|whats)(?: is| are| else is)?(?: there)? (?:left|still open|to (?:do|see))|what (?:else )?(?:can|could|should|shall|do|must) (?:i|we) (?:do|try|look at|see|visit|look for|explore|look)(?: (?:here|now|next|else|then|out here|on the moon|first))*$|what (?:now|next|else)|now what|whats next|anything (?:to do|else|interesting|to see)|(?:give me |any )?(?:an idea|something to do|a task|a job|ideas?|suggestions?|tips)|(?:im|i am) bored|(?:this is |its )?boring|surprise me|what do you (?:suggest|recommend)|where (?:should|do|shall) (?:i|we) (?:go|start|begin)|i (?:dont|do not) know what to do|what would you do|(?:whats|what is) (?:interesting|worth seeing)|next)\b/.test(s))return 'todo'
  if(/^(?:help|how does (?:this|it|the radio) work|what (?:can|should|do|could) i (?:ask|say|type|tell)|(?:what|which) (?:are|is) the (?:keys?|controls?|commands?|buttons?)|(?:which |what |the )?(?:keys?|controls?|commands?|options|instructions|buttons?)|how (?:do|can) i (?:move|walk|control|turn (?:the clock|time)|change|use (?:this|it)|run|play)|what do you (?:know|do|understand)|what can you (?:do|tell me)|i (?:dont|do not) (?:understand|get it))\b/.test(s))return 'help'
  if(/^(?:what|whats|who|is there|anything|look|where|which)\b.*\b(?:around|nearby|near me|close by|close to me|near here)\b/.test(s)&&!thingIn(s))return 'around'
  const side=/^(?:what|whats|who|is there anything|anything)\b.*\b(left|right|ahead|in front|behind)\b/.exec(s)
  if(side)return 'side_'+(side[1]==='in front'?'ahead':side[1])

  // Prints. A word goes to all photographs of the archive, as with the slash key.
  const word=/^(?:(?:show|find|bring|search|look|ask|any|get|are|there)(?: me| for| us)* )?(?:(?:some|any|all|the|more|a) )*(?:photos?|photographs?|pictures?|images?)(?: archive)? (?:of|with|for|about|showing|that show) (?:(?:the|a|an|some|my) )*([a-z]+(?: [a-z]+){0,2})$/.exec(s)
  if(word&&isSearch('search_'+word[1])&&!/\b(?:me|this|that|here|myself|home)\b/.test(word[1]))return 'search_'+word[1]
  if(/^(?:who|which|what|when|how)\b.*\b(?:took|take|taken|made|shot)\b.*\b(?:photo|photograph|picture|this)\b|^(?:when|who)\b.*\b(?:photo|photograph|picture)\b.*\b(?:took|taken|made|shot)$/.test(s)&&!/\bi\b/.test(s))return 'when_door'

  const t=thingIn(s),about=topicIn(s)
  if(timing.test(s)&&(h||t))return 'when_'+(h??t)
  if(about==='missing')return 'tell_missing'
  if(topics.museum.words.test(s)&&(leading.test(s)||showing.test(s)||asking.test(s)||turning.test(s)))return 'tell_museum'

  // An hour by its name. A question about it turns nothing.
  const bare=!!h&&s.replace(hours[h].words,'').split(' ').filter(w=>w&&!small.has(w)&&!/^(?:to|at|with|from|for|after|right|just|back|again)$/.test(w)).length===0
  if(h&&(bare||turning.test(s))&&!telling.test(s))return 'hour_'+h
  if(about==='said'||about==='crew')return 'tell_'+about
  if(t){
    if(/^(?:is|are) there\b/.test(s)||asking.test(s)||/^i (?:cant|dont|cannot|do not) (?:see|find)\b/.test(s))return 'where_'+t
    if(/^(?:hear|play|listen)\b/.test(s))return 'tell_radio'
    if(leading.test(s))return /^(?:get|bring) me (?:a|some)\b/.test(s)?'about_'+t:'lead_'+t
    if(showing.test(s))return 'find_'+t
    if(!s.replace(things[t].words,'').split(' ').some(w=>w&&!small.has(w)))return 'where_'+t
    if(about&&strong.has(about))return 'tell_'+about
    return 'about_'+t
  }
  if(about)return 'tell_'+about
  return h?'when_'+h:null
}
