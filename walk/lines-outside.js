import {tidy} from './friend-trip.js'
import {night,now} from './day.js'

// What the companion says while the visitor is on the Moon, and once they are
// back. It stayed at home. So every line is about something that can be worked
// out from here, or that the outing itself wrote down. The voice service gets
// only the id of a line and says it as it stands below. The page may put in a
// number, so each line has to be true without one.
const light='Distance of the Earth in walk/moon/ephemeris.js. Light travels 299,792 kilometres a second'
const sky='The Sun and the Earth over the landing site, walk/moon/ephemeris.js'
const globe='The side of the Earth that faces the landing site, and where it is day there, walk/moon/ephemeris.js'
const weight='Gravity on the Moon, 1.622 m/s², a sixth of the 9.81 at home (walk/moon/frame.js)'
const run='The run to the crater Little West, https://lroc.im-ldi.com/images/484 and https://www.planetary.org/space-images/apollo-11-from-lro'
const stays='The lower half of Eagle in pictures taken from orbit, https://lroc.im-ldi.com/images/484'
const wish='Control room tape, 111:24:38 and 111:25:00, machine captions. The page has no such call to the crew (walk/moon/voices.js)'
const bright='Air-to-ground transcript, 103:22:30, from the cabin. Machine captions of that minute in spindle/372120.json'
const pair='plates.json AS11-40-5923 and 5924, “Earth in the sky behind the lunar module”'

// Whoever asks has been out there, and may have called.
const out=c=>!!c.trip?.out,called=c=>out(c)&&c.trip.called,left=c=>out(c)&&c.trip.prints>0

const outside={
  lines:{
    // The answer to a call from the Moon
    'outside.first':{text:'I’m here. Your call took more than a second to reach me, and my answer took as long again. Nothing is faster than that.',source:light},
    'outside.here':{text:'Still here.',source:'host'},
    'outside.alone':{text:'Your call has reached the Earth. You chose to walk alone, so nobody answers.',source:'host'},
    // Only true for a minute or two
    'outside.hark':{text:'Go to the ladder and listen. The sentence everybody knows is less than a minute away.',source:'HR1.03 cut at 109:24:24.6, ±2.5 s'},
    'outside.washington':{text:'The President is on the line as well. His words reach you no faster than mine do.',source:'Air-to-ground transcript, printed page 391, 110:16:30. '+light},
    'outside.wish':{text:'There’s somebody in Houston who would like to see one jump. So would I.',source:wish},
    'outside.leaving':{text:'Don’t look at me now. The upper half of Eagle is about to leave.',source:'Liftoff at 124:22:01 (walk/moon/frame.js)'},
    // The clock can be turned on to this very minute
    'outside.today':{text:'Your clock says today. So that’s the Earth of this very minute, and I’m on it.',source:'walk/moon/hours.js, today. The Earth over the landing site at that second, walk/moon/sky.js'},
    'outside.ahead':{text:'You’re ahead of me now. What you see over there hasn’t happened yet.',source:'walk/moon/hours.js, twilight: the next sunset or sunrise, calculated'},
    'outside.night':{text:'The Sun is down where you are. All the light you have out there comes from here.',source:'walk/day.js, night. walk/moon/sky.js: at night the Earth is the only lamp, and the museum shows it brighter than it is'},
    // Where they are, and when
    'outside.light':{text:'Look back into the frame you came through. The small green light in there is me.',source:'The museum through the open photograph, walk/moon/pane.js'},
    'outside.words':{text:'What Armstrong said at the ladder took as long to reach the Earth as your call did.',source:'Air-to-ground transcript, printed page 377. HR1.03, 109:24:24.6. '+light},
    'outside.inside':{text:'They’re back inside now, and the hatch is shut. You can stay as long as you like.',source:'Air-to-ground transcript, printed page 409, 111:39:13'},
    'outside.left':{text:'They’ve left. The lower half of Eagle still stands there today.',source:stays},
    'outside.america':{text:'That’s South America you’re looking at. It’s late in the afternoon there.',source:globe},
    'outside.houston':{text:'It’s night in Houston. That’s in the dark part of what you see.',source:globe},
    'outside.pacific':{text:'The side of the Earth that faces you now is mostly the Pacific.',source:globe},
    'outside.atlantic':{text:'That’s the Atlantic you’re looking at. In the west of Africa the Sun is just going down.',source:globe},
    'outside.shadows':{text:'The Sun is right behind you. Every shadow out there points my way.',source:sky},
    'outside.far':{text:'You’re a good way from Eagle. Near the end one of them ran about that far, to look into a crater.',source:run},
    'outside.further':{text:'You’re a long way out now. Keep an eye on Eagle. The frame that leads home stands beside it.',source:'The visitor’s distance from Eagle, and the frame of the photograph (walk/moon/index.js)'},
    'outside.size':{text:'You’re looking straight at me. From there the Earth is nearly four times as wide as the Moon is from here.',source:'1.89 degrees against 0.52, walk/moon/ephemeris.js'},
    'outside.flag':{text:'There’s no wind out there. The flag only moves when somebody touches it.',source:'The Moon has no air. The flag stood from 110:09:43 until liftoff (walk/moon/flag.js)'},
    'outside.mirror':{text:'Lasers still hit the mirror in the south today. There and back takes as long as you’ve just waited for me.',source:'International Laser Ranging Service, see walk/moon/reflector.js. '+light},
    'outside.stars':{text:'You won’t see any stars, though the sky is black. The ground is too bright for that.',source:bright+'. The film was set for sunlit ground'},
    'outside.weight':{text:'Out there you weigh a sixth of what you weigh here. I never weighed anything.',source:weight},
    'outside.road':{text:'On foot I’d need about ten years to reach you, day and night. So I’ll wait here.',source:'Distance in walk/moon/ephemeris.js at 4.4 kilometres an hour'},
    // What they did
    'outside.flown':{text:'I couldn’t have helped you with the landing. My advice would have come more than two seconds late.',source:'A landing of the visitor’s own (walk/moon/ride.js). '+light},
    'outside.matched':{text:'You’ve stood where a camera stood. I only ever stand in front of the pictures.',source:'The photographs the visitor has matched outside (walk/moon/views.js)'},
    'outside.thrown':{text:'Your stone came down without a sound. There’s no air to carry one.',source:'A throw of the visitor’s outside (walk/moon/throw.js). The Moon has no air'},
    'outside.bright':{text:'Soon after the landing one of them looked up at the Earth too. The page has “It’s big and bright and beautiful.”',source:bright},
    'outside.looked':{text:'On our tapes of the walk, neither of the two talks about the Earth. But they photographed it, high over Eagle.',
      source:'Seven kept stretches of tape, page and machine captions, where only the President names it. '+pair},
    // What they could do next
    'outside.pins':{text:'Look for the small pins. A camera stood at each of them. Go and stand there too.',source:'walk/moon/poses.js, places worked out from the photographs'},
    'outside.stone':{text:'Pick up a stone and throw it. It’ll take its time coming down.',source:weight},
    'outside.picture':{text:'Two photographs from the walk have the Earth in them. Look for the pins a few steps east of Eagle.',source:pair+'. Their places in walk/moon/poses.js'},
    'outside.jump':{text:'Jump once, if you like. You’ll have time to look round before you land.',source:weight},
    'outside.instrument':{text:'There’s an instrument south of Eagle that can feel a footstep. Go and walk around it.',source:'Passive seismometer, set down at about 111:01 (walk/moon/seismometer.js)'},
    'outside.crater':{text:'Near the end one of them ran to a crater in the east. Walk towards the Sun and you’ll find it.',source:run},
    'outside.clock':{text:'Turn your clock to liftoff, then look up again. The Earth will have turned, and I with it.',source:globe},
    'outside.frame':{text:'You’re a very long way from home. The short way back is the frame beside Eagle.',source:light+'. The frame of the photograph (walk/moon/index.js)'},

    // The way out, from inside
    'door.stood':{text:'Somebody stood there to take this. Walk into it, and you’ll stand in the same place.',source:'The place of the camera of AS11-40-5903, walk/moon/poses.js'},
    'door.again':{text:'See the big photograph of the astronaut? It’s a door. Walk into it, and you’re on the Moon.',source:'host'},
    'door.prints':{text:'There are footprints behind the big photograph, from an earlier visit. Maybe they’re yours. There’s no wind out there to take them.',sure:false,
      source:'soundings.prints, footprints kept in this browser only. The Moon has no air',private:true},

    // Back home. One thing the companion has noticed
    'after.flown':{text:'You set Eagle down yourself. In 1969 the last part was flown by hand too.',
      source:'A landing of the visitor’s own (walk/moon/ride.js). NASA TN D-6846, manual control from 410 feet'},
    'after.wish':{text:'You jumped for Houston. Nobody had passed the wish on to the two who were there.',source:wish},
    'after.hatch':{text:'You were out there before anybody had opened the hatch.',source:'The hatch was open at 109:07:33 (walk/moon/frame.js). The hours the visitor turned to'},
    'after.through':{text:'You went out through one photograph and came home through another. It’s the same place behind both.',source:'Both cameras stood at Tranquility Base, walk/moon/poses.js'},
    'after.crater':{text:'You went all the way to the crater in the east. One of them ran there too, near the end.',source:run},
    'after.stood':{text:'You stood where one of our photographs was taken. The print hangs in The Photographs. I’ll show you when we get there.',source:'The photographs the visitor has matched outside. plates.json'},
    'after.quake':{text:'The seismometer felt your steps. The real one listened to the Moon for three weeks.',source:'https://ga.gov.au/news/news-archive/seismic-recording-marks-first-moon-walk. 21 days of work in the 1969 science report (walk/moon/seismometer.js)'},
    'after.stone':{text:'Your stone flew a long way. Here on Earth the same throw would have ended much sooner.',source:'The visitor’s own throw, worked out for both gravities and without air (walk/moon/throw.js)'},
    'after.today':{text:'You turned the clock on to today. It’s more than half a million hours since the rocket left.',
      source:'walk/moon/hours.js, today. Liftoff at 13:32 in Greenwich on 16 July 1969'},
    'after.last':{text:'You went to the hour of the liftoff. The lower half of Eagle never left.',source:stays},
    'after.step':{text:'You went to the minute of the first step. There’s a whole room in here for that one sentence.',source:'The hours the visitor turned to. firststep.json'},
    'after.leap':{text:'You jumped, and came down slowly. Leave the ground as fast in here, and you’re down in a sixth of the time.',source:weight},
    'after.call':{text:'You’re back. Thank you for calling.',source:'host'},
    'after.pictures':{text:'You’ve brought pictures home. They’re drying on the line by the door to The Photographs.',source:'The pictures the visitor took outside, walk/drying.js'},
    'after.steps':{text:'You just walked. Your footprints stay out there, because there’s no wind.',source:'The visitor’s own footprints, walk/moon/prints.js. The Moon has no air'},
    // And at most one question
    'after.earth':{text:'Did you look up at the Earth out there? I was on it.',source:'host'},
    'after.earth.yes':{text:'Good. From out there it’s nearly four times as wide as the Moon looks from here.',source:'1.89 degrees against 0.52, walk/moon/ephemeris.js'},
    'after.earth.no':{text:'It stands high in the west out there, two thirds of the way up the sky. It’ll still be there next time.',source:sky},

    // What people ask somebody who stayed at home
    'after.where':{text:'I waited here. Somebody has to be on Earth to answer when you call.',source:'host'},
    'after.kept':{text:'I kept the light on for you.',source:'host'},
    'after.see':{text:'No. Somebody who stands on the Moon is far too small to see from here. So I waited.',
      source:'1.8 metres at 386,000 kilometres is a thousandth of a second of arc. Distance in walk/moon/ephemeris.js'},
    'after.heard':{text:'Yes, more than a second after you had called. My answer took as long again.',source:light},
    'after.unheard':{text:'No call came in. Look up at the Earth next time, and you can call me.',source:'host'},
    'after.prints':{text:'Yes. There’s no wind out there to take them. You can smooth them out yourself on the page where you pause.',
      source:'The visitor’s own footprints, walk/moon/prints.js, and “Smooth out my footprints” in index.html. The Moon has no air'},
    'after.real':{text:'The land and two thousand stones are rebuilt from the photographs. The soil between them is made up. The voices on the radio are real.',source:'docs/tranquility.md'},
    'after.smooth':{text:'You can do that yourself, on the page where you pause.',source:'“Smooth out my footprints on the Moon” in index.html'},
    'moon.mine':{text:'Your pictures from the Moon dry by the door to The Photographs. The page where you pause saves them, and makes a link for a friend.',
      source:'walk/drying.js. “Save my pictures” and the list of pictures in index.html'},
    'moon.film':{text:'After a walk the big photograph shows a piece of it, like a television of 1969. The pause page saves that film, if your device can.',
      source:'walk/moon/broadcast.js and souvenir.js. “Save my television film” in index.html'},
    'moon.fly':{text:'At the far end of The Descent, walk on against the console. Then you stand at Eagle’s window, and can watch the landing or fly it.',source:'walk/stepin.js, the way into the landing'},
    'after.late':{text:'It came by radio, all the way to the Moon. That takes more than a second each way, and leaves only the middle of a voice.',
      source:light+'. 300 to 3000 Hz, walk/guide-line.js'},
    'moon.stay':{text:'I stay here. Somebody has to be on Earth to answer when you call.',source:'host'},
    'moon.never':{text:'No. I only know the pictures and the voices, like most people.',source:'host'}
  },
  // Most of these only make sense once they have been out there.
  answers:[
    {ask:/^(?:where (?:were|have) you(?: been)?|were you (?:there|with me|out there|outside)|did you come (?:along|with me)|why (?:didnt you|did (?:you not|not you)|dont you|do not you|wont you|cant you) come(?: along| with me)?)(?: too| as well| out there| outside| to the moon| all that time| all the time| when i was (?:gone|away|out there|outside|on the moon))?$/,id:'after.where',when:out},
    {ask:/^(?:did you miss me|(?:hello |hi |hey )?(?:im|i am) (?:back|home)(?: again| now)?|what did you do(?: all that time| in the meantime| (?:while|when) i was (?:gone|away|out there|outside|on the moon))?)$/,id:'after.kept',when:out},
    {ask:/^(?:did|could) you (?:see|watch|spot) me(?: out there| up there| outside| on the moon| from here| walking| jump(?:ing)?)*$/,id:'after.see',when:out},
    {ask:/^(?:did|could) you (?:really )?(?:hear|get) (?:me|my call)(?: call(?:ing)?| out there| up there| outside| on the moon| from here)*$/,id:'after.heard',when:called},
    {ask:/^(?:did|could) you (?:really )?hear me(?: out there| up there| outside| on the moon)*$/,id:'after.unheard',when:out},
    {ask:/^(?:did i leave (?:any |some )?(?:foot)?(?:prints|tracks)|are (?:my|our|the) (?:foot)?(?:prints|steps|tracks) (?:still )?(?:there|out there|up there|outside|on the moon))(?: out there| up there| outside| on the moon| now| still)*$/,id:'after.prints',when:left},
    {ask:/^(?:please |can (?:you|i) |how (?:do|can) i |i want to )*(?:smooth(?: out)?|erase|delete|remove|wipe(?: out| away)?|clear) (?:all )?(?:my |our |the )?(?:foot)?(?:prints|steps|tracks)(?: (?:out there|on the moon|please|now))*$/,id:'after.smooth',when:left},
    {ask:/^(?:(?:was|is) (?:that|it|this|the ground|the moon)(?: out there)? (?:the )?real(?: moon| place| thing)?(?: out there)?|(?:was|did) i really (?:there|on the moon|walk(?:ing)? on the moon|go to the moon))$/,id:'after.real',when:out},
    {ask:/^(?:where (?:are|do|did|can i (?:find|see))|how (?:do|can) i (?:save|keep|send|share|see|find|get|print|download)|can (?:i|you) (?:save|keep|send|share|show|see|print|download)|show me|what (?:happens|happened) (?:to|with)|save|send|share)(?: me)? (?:all )?my (?:own )?(?:moon )?(?:pictures?|photos?|photographs?|shots)\b/,id:'moon.mine'},
    {ask:/^(?:why |when )?(?:am|was|were|will) (?:i|we)(?: be)? (?:really )?(?:on|in) (?:the )?(?:tv|television|telly|film|movie|video|screen|camera)\b|\b(?:films?|videos?|movies?|recordings?|footage) of (?:me|us|myself|my (?:own )?(?:moon ?)?walk(?:ing)?)\b|\bmy (?:own )?(?:(?:tv|television|moon) )*(?:films?|videos?|movie|footage)\b|\bmy (?:own )?(?:moon ?)?walk (?:being )?(?:recorded|filmed|saved|kept|televised)\b|\b(?:see|watch|save|keep|download|replay) my (?:own )?(?:moon ?)?walk\b/,id:'moon.film'},
    {ask:/^(?:(?:please|can|could|may|let|i|we|me|us|want|would|like|to|id|how|do|is|it|possible) )*(?:fly|land|steer|pilot)(?: (?:the|a|in|with|eagle|lander|lunar|module|lm|spaceship|spacecraft|ship|rocket|it|myself|moonlander))*$|^(?:(?:please|can|could|may|let|i|we|me|us|want|would|like|to|id) )*(?:see|watch|join|ride|show|play)(?: me| us)? (?:in )?(?:the |a )?(?:moon )?landing$/,id:'moon.fly'},
    {ask:/^why (?:did|were|was|are|is|do) (?:you|your (?:answers?|voice|words|radio))\b.*\b(?:late|slow\w*|long|delay\w*|strange|weird|odd|funny|different|thin|bad|quiet)\b/,id:'after.late',when:out},
    {ask:/^(?:please |and |so |(?:will|would|can|could|wont) you |do you want to |why (?:dont|wont|cant) you |lets )*come (?:along |with (?:me|us) |too )*(?:(?:to|onto|on) the moon|outside|out there)(?: with (?:me|us)| too| then| please)*$/,id:'moon.stay'},
    {ask:/^(?:have you (?:ever )?(?:been|walked|stood) (?:there|to the moon|on the moon)|were you (?:there|on the moon))(?: yourself| too| ever)?$/,id:'moon.never'}
  ]
}
export default outside

const object=v=>v&&typeof v==='object'?v:{}
const between=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b?v:NaN
const at=(h,m=0,s=0)=>h*3600+m*60+s,during=(a,b)=>c=>c.t>=a&&c.t<b
const tens=n=>Math.round(n/10)*10,km=c=>(Math.round(c.km/1000)*1000).toLocaleString('en-US')

// When a line is true, and what it says with its numbers in place. 't' is the
// mission clock at the moment of the call. The Moon is not loaded with the
// museum, so its hours are written down here once more, and
// tests/friend-outside.test.js compares them with walk/moon. A call can only be
// made by somebody who is looking at the Earth.
// Long after the mission the Sun stands somewhere else, or not at all. Nobody leaves
// a print there then or picks up a stone.
const always=()=>true,then=c=>!(c.t>at(125)),today=c=>Math.abs(c.t-now())<900
export const rules=[
  ['outside.first','first',always,c=>c.way&&`I’m here. I heard you ${c.way.toFixed(1)} seconds after you called, and my answer took as long again. Nothing is faster than that.`],
  ['outside.hark','now',during(at(109,23,20),at(109,24,12))],
  ['outside.washington','now',during(at(110,16,11),at(110,18,15))],
  ['outside.wish','now',c=>c.t>=at(111,24,41)&&c.t<at(111,27,20)&&!c.did('wish')],
  ['outside.leaving','now',during(at(124,19,30),at(124,21,48))],
  ['outside.today','now',today],
  ['outside.ahead','now',c=>c.t-now()>900],
  ['outside.night','now',c=>today(c)&&night(c.t-7200)&&night(c.t+7200)],
  ['outside.light','place',c=>c.light],
  ['outside.words','place',during(at(109,24,40),at(109,57))],
  ['outside.left','place',c=>c.t>=at(124,22,8)],
  ['outside.far','place',c=>c.metres>=45&&c.metres<=75,c=>`You’re about ${tens(c.metres)} metres from Eagle. Near the end one of them ran about that far, to look into a crater.`],
  ['outside.further','place',c=>c.metres>75,c=>`You’re about ${tens(c.metres)} metres from Eagle. Keep an eye on it. The frame that leads home stands beside it.`],
  ['outside.shadows','place',then],
  ['outside.america','place',during(at(102,45,40),at(103,30))],
  ['outside.houston','place',during(at(109),at(110,50))],
  ['outside.atlantic','place',during(at(124),at(125))],
  ['outside.pacific','place',during(at(109),at(111,50))],
  // Later they opened it once more, to throw out the two backpacks.
  ['outside.inside','place',during(at(111,39,20),at(113))],
  ['outside.flag','place',during(at(110,9,43),at(124,21,48))],
  ['outside.size','place',always],
  ['outside.mirror','place',c=>c.t>=at(111,2)],
  ['outside.weight','place',always],
  ['outside.stars','place',then],
  ['outside.road','place',always],
  ['outside.flown','you',c=>c.did('land'),c=>c.way&&`I couldn’t have helped you with the landing. My advice would have come ${(2*c.way).toFixed(1)} seconds late.`],
  ['outside.matched','you',c=>c.matched.length>0],
  ['outside.thrown','you',c=>c.stone>0],
  ['outside.bright','you',c=>c.t>at(103,22,30)],
  ['outside.looked','you',always],
  ['outside.pins','next',c=>!c.matched.length],
  ['outside.stone','next',c=>!c.stone&&then(c)],
  // Their pins are there from the second on in which the pictures were taken.
  ['outside.picture','next',c=>c.t>=at(110,51,15)&&!c.matched.some(id=>/-592[34]$/.test(id))],
  ['outside.jump','next',c=>!c.leap],
  ['outside.instrument','next',c=>c.t>=at(111,1)&&!c.did('quake')&&then(c)],
  ['outside.crater','next',c=>c.metres<25&&!c.did('crater')&&then(c)],
  ['outside.clock','next',c=>c.t<at(112)&&!c.hours.includes('before')],
  ['outside.frame','next',always,c=>c.km&&`You’re ${km(c)} kilometres away. The short way back is the frame beside Eagle.`],
  ['outside.here','here',always]
].map(([id,kind,when,say])=>({id,kind,when,say}))

// The same for a call and for coming home. 'did' is one of the tasks on the cuff.
function read(story){
  const s=tidy(story),{today:t,best}=s
  return {...s,did:id=>s.done.includes(id)||t.done.includes(id),leap:t.leap||best.leap,stone:t.stone?.metres||best.stone,throw:t.stone}
}
// What there is to know at the moment of a call. Whatever is missing or cannot
// be right is not a number, and no line is about it.
function moment({call,story,look,light}){
  const l=object(look),q=object(call)
  return {...read(story),light:light===true,
    way:between(q.way,1,2),km:between(q.km,3e5,4.2e5),t:between(l.clock,0,4e9),metres:between(l.metres,0,5000)}
}

// Picks the answer to a call. 'question' is {call:{way,km}, story, look} as
// walk/moon/scenes.js gives it, and 'light' if the companion is waiting beside
// the frame that the visitor went through. The first answer is about the delay
// itself. Then what is only true at this moment comes first, and the place, the
// visitor and what they could do next take turns. Nothing is said twice before
// everything that is true has been said once. 'said' holds the ids of the lines
// used so far. Asked to be quiet, the companion says that it is there and
// nothing else.
export function replies(said=new Set()){
  const times=new Map(),uses=id=>said.has(id)?times.get(id)??1:0,kinds=['place','you','next']
  let last=null,turn=0
  return function reply(question,{quiet=false}={}){
    const c=moment(object(question))
    if(!said.has(last))last=null
    const fit=rules.filter(r=>r.id!==last&&(!quiet||r.kind==='first'||r.kind==='here')&&r.when(c))
    const least=Math.min(...fit.map(r=>uses(r.id)))
    const order=[uses('outside.first')?'':'first','now',...kinds.slice(turn),...kinds.slice(0,turn),'first','here']
    const open=fit.filter(r=>uses(r.id)===least),r=order.flatMap(kind=>open.filter(r=>r.kind===kind))[0]
    if(kinds.includes(r.kind))turn=(kinds.indexOf(r.kind)+1)%kinds.length
    times.set(r.id,uses(r.id)+1);said.add(r.id);last=r.id
    const {text,source}=outside.lines[r.id]
    return {id:r.id,text:r.say?.(c)||text,source}
  }
}
// For whoever has no companion at hand.
export const reply=replies()

// One thing that somebody who comes home has really done, the rarest first.
// 'news' is what the outing added, see since() in friend-trip.js. 'said' keeps
// it from being told twice, 'rooms' are the rooms they have seen, and 'through' says
// that they had walked out into a print in The Photographs.
const sights=[
  ['after.flown',n=>n.did('land')],
  ['after.wish',n=>n.did('wish')],
  ['after.hatch',n=>n.hours.includes('landed'),n=>n.today.early&&'You left footprints out there before anybody had opened the hatch.'],
  ['after.through',(n,o)=>o.through],
  ['after.crater',n=>n.did('crater')],
  // Whoever walked into a print has stood in that one, and knows where it hangs.
  ['after.stood',(n,o)=>n.matched.length>(o.through?1:0),n=>n.matched.length>1&&`You stood where ${n.matched.length} of our photographs were taken. They hang in The Photographs. I’ll show you when we get there.`],
  ['after.quake',n=>n.did('quake')],
  // The other gravity was worked out with the throw. A sixth would be wrong,
  // because the hand is well above the ground.
  ['after.stone',n=>n.stone>=8,n=>`Your stone flew ${Math.round(n.stone)} metres. Here on Earth the same throw would have ended ${n.throw?'after about '+Math.max(1,Math.round(n.throw.home)):'much sooner'}.`],
  ['after.today',n=>n.hours.includes('now')],
  ['after.last',n=>n.hours.includes('before')],
  ['after.step',(n,o)=>n.hours.includes('step')&&!o.rooms?.includes('The First Step')],
  ['after.leap',n=>n.leap>=2,n=>`Your longest jump lasted ${n.leap.toFixed(1)} seconds. Here it would have been over in ${(n.leap*1.622/9.81).toFixed(1)}.`],
  ['after.call',n=>n.calls>0],
  ['after.pictures',n=>n.pictures>0],
  // Nothing else at all. To look at things and to hear the radio is part of a walk.
  ['after.steps',n=>n.prints>=12&&![...n.done,...n.today.done].some(id=>!/^(?:label|radio)$/.test(id))&&!(n.matched.length+n.hours.length+n.calls+n.pictures+n.stone+n.leap),
    n=>n.today.steps>=12&&`You just walked, about ${tens(n.today.steps)} steps. Your footprints stay out there, because there’s no wind.`]
]
export function notice(news,{said=new Set(),rooms=[],through=false}={}){
  const n=read(news),found=sights.find(([id,when])=>!said.has(id)&&when(n,{rooms,through}))
  if(!found)return null
  const [id,,say]=found
  return {id,text:say?.(n)||outside.lines[id].text}
}
