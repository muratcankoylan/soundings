import {deskNames} from './shuttle.js'

const tapes='Machine captions in spindle/393840.json, 109:24:24 ±2.5 s'
const copies='Installed cuts cross-correlated with HR1.03, see sentence.js'
const page='Air-to-ground transcript, printed page 377 (scan 379), 109:24:48'
const minute='firststep.json, clips per channel'
const order='The numbered plates over the dials, register.js'

// Somebody asks for a desk by its name. Three names fit two dials.
const spoken=name=>name.split(' ').slice(1).join(' ')
// The plates count the shorter way round. One dial is halfway.
export const plate=i=>i-24>26?i-76:i-24
const steps=i=>Math.abs(plate(i)),side=i=>steps(i)===26?'far side':plate(i)>0?'right':'left'
export function route(i){
  const far=steps(i)
  if(i===24)return 'That’s the red one, by the door. Follow the light.'
  if(far===26)return spoken(deskNames[i])+' is right behind the drum. Follow the light.'
  return spoken(deskNames[i])+' is '+far+(far===1?' dial':' dials')+' to the '+side(i)+' of the red one. Follow the light.'
}
const say=s=>s.toLowerCase().replace(/[^a-z0-9 ]+/g,' ').trim()
const shared=new Map()
for(const [i,name] of deskNames.entries()){
  const key=say(spoken(name)).replace(/ [lr]$/,'')
  shared.set(key,[...(shared.get(key)??[]),i])
}
const go='^(?:(?:can|could) (?:we|you) )?(?:please )?(?:take me to|go to|lead me to|bring me to|find|where is|wheres|show me|walk to|lets go to) (?:the )?'
const finds=[],pairs=[],places={}
for(const [key,found] of shared){
  for(const i of found){
    const name=say(spoken(deskNames[i])),code=say(deskNames[i].split(' ')[0])
    places['step.find.'+i]={text:route(i),source:order}
    finds.push({ask:new RegExp(go+(found.length>1&&name===key?code:'(?:'+name+'|'+code+')')+'(?: dial| desk| channel| tape)?$'),id:'step.find.'+i,room:'The First Step'})
  }
  if(found.length<2)continue
  const id='step.which.'+key.replace(/[^a-z0-9]/g,'')
  const at=i=>deskNames[i]+', '+steps(i)+' '+side(i)
  places[id]={text:'Two of those. '+at(found[0])+' of the red dial. '+at(found[1])+'. Which one?',source:order}
  pairs.push({ask:new RegExp(go+key+'(?: dial| desk| channel| tape)?$'),id,room:'The First Step'})
}

const room='The First Step'
const answers=[
  {ask:/^(?:please )?(?:(?:can|could) (?:you|we|i) )?(?:play|hear|replay|repeat|let me hear|start)(?: (?:it|this|that|this dial|that dial|this tape|this one|that one|the tape|the sentence|this sentence|armstrong|neil|him))?(?: again| once more| one more time)?(?: please)?$/,id:'step.replay',room},
  {ask:/^(?:again|once more|one more time|i missed (?:it|that)|say (?:it|that) again|what was that|come again)$/,id:'step.replay',room},
  {ask:/^(?:when (?:was|is) (?:it|this|that|the (?:first )?step|the sentence)(?: .*)?|when (?:did|was) (?:he|neil|armstrong|neil armstrong|they) (?!.*\b(?:sleep|slept|rest|eat|ate|drink|wake|born|die|died|pray|sing|laugh|call|land|touch(?:ed)? down|launch|lift|t(?:ake|ook) off|splash|return|(?:come|came|get|got|go|went) (?:home|back)|leave|left)).*|what time (?:is|was|did) (?:it|this|that|he|the (?:first )?step)(?: (?!.*\b(?:now|today|moon)\b).*)?)$/,id:'step.when',room},
  {ask:/\b(?:why|whats with|what are)\b.*\b(?:52|fifty two|so many|all these|these) ?(?:dials|clocks|channels|tapes)?\b|^how many (?:dials|clocks|channels|tapes)\b/,id:'step.fifty',room},
  {ask:/\bwhat (?:do|does|are|is) (?:the|these|those|this|that) (?:numbers?|plus|minus|plates?|signs?|\d+)\b|\b(?:plus|minus) \d+\b.*\bmean\b|^what (?:do|does) \d+ mean$|\bdials from red\b/,id:'step.numbers',room},
  {ask:/^what (?:did|does|is|was) (?:he|armstrong|neil|neil armstrong|the astronaut) (?:say|saying)(?: .*)?$|^what (?:is|was|are) (?:the|this|that) (?:sentence|words|line)$|^what (?:am i|are we) (?:hearing|listening to)$/,id:'step.said',room},
  {ask:/\bfor a man\b|^(?!.*\b(?:is|was) there a man\b)(?!.*\ba man (?:on|in) the moon\b).*\ba man\b|\bthe missing a\b|\b(?:did|does) he (?:say|forget) (?:the )?a\b/,id:'step.aman',room},
  {ask:/^(?:who is|whos|who was) (?:speaking|talking|that|this|it|he|saying (?:this|that|it))$|^whose voice (?:is|was) (?:it|this|that)$/,id:'step.who',room},
  {ask:/\b(?:which|why|what)\b.*\b(?:dials?|ones|lamps|these)\b.*\b(?:empty|dark|silent|dead|off|blank)\b|\bwhy (?:is it|are they|is this one) (?:so )?(?:dark|silent|empty)\b/,id:'step.empty',room},
  {ask:/\bwhy\b.*\b(?:twice|two times|echo|repeat)\b|^(?:is that an echo|why is there an echo)$/,id:'step.copies',room},
  {ask:/\bhow (?:many|long)\b(?!.*\b(?:moon|fly|flew|flight|space|get (?:here|there|to)|days?|nights?|hours?)\b).*\b(?:seconds?|gap|pause|silence|between|it takes?)\b|\bhow long (?:is|was) (?:it|that|this)\b/,id:'step.seconds',room},
  {ask:/^(?!.*\b(?:music|songs?)\b).*\b(?:was(?:nt)?|is(?:nt)?|did(?:nt)?)\b.*\b(?:he|she|they|anyone|anybody|nobody)\b.*\b(?:listen|listening|hear|paying attention)\b/,id:'step.headset',room},
  {ask:/\b(?:who|what) (?:wrote|made|writes|makes|is|are)\b.*\b(?:slips?|captions?|machine|papers?)\b|\bwhat is the machine\b|\bwhy (?:does|did) (?:it|the machine) (?:say|write)\b/,id:'step.machine',room},
  {ask:/^(?:walk|take|lead|show) me (?:around|round|something)(?: .*)?$|^(?:where next|whats next|where now|which one (?:is )?different)$/,id:'step.round',room},
  {ask:/\bwalk (?:the|those|these) seconds\b|\bwalk (?:from one (?:line )?to the other|the gap|the minute|that again|it again)\b/,id:'step.walk',room},
  {ask:/\b(?:two|both|same) (?:lines|times?|stamps?|seconds?)\b/,id:'step.stamps',room},
  {ask:/^(?:what|why) (?:is|are|do|does)\b.*\b(?:lights?|circles?|rings?|spots?|discs?)\b(?:.*\bfloor\b|(?: mean| for)?$)/,id:'step.lights',room},
  {ask:/^(?!.*\b(?:he|his|him|their|they|your|my|neil|armstrong|buzz|aldrin|astronauts?|shake|shook)\b)(?:what|why|how|which)\b.*\b(?:hands?|needles?|pointers?)\b|^what (?:is|does|are) (?:the |this |that )?levels?(?: (?:mean|for|scale))*$/,id:'step.hands',room},
  ...finds,...pairs
]

export default {
  lines:{
    'step.crowd':{text:'One sentence, on tape after tape. Go right up to a dial.',source:copies},
    'step.side':{text:'Now step sideways. Same three seconds, another tape.',source:copies},
    'step.further':{text:'Keep going to the right. One of these tapes isn’t saying it at all.',source:tapes+', HR2.15'},
    'step.wall':{text:'The machine wrote “one wall step for man” here. What do you hear?',sure:false,source:tapes+', HR1.24'},
    'step.other':{text:'Same three seconds. The machine’s caption here is about a checkpoint tape.',source:tapes+', HR2.15'},
    'step.twice':{text:'This tape has it twice, just over a second apart. I don’t know why.',sure:false,source:copies},
    'step.hiss':{text:'I think it’s in here too, under the hiss. Can you find it?',sure:false,source:copies+', HR1.13, r .35'},
    'step.buildings':{text:'The machine wrote “one of the back buildings”. I wouldn’t bet on that.',sure:false,source:tapes+', HR2.26'},
    'step.dark':{text:'It goes dark here. Six dials have no sound for this minute.',source:minute},
    'step.lean':{text:'Lean right in to a dial, and its tape runs on past the sentence.',source:'transport.js, the inner lane'},
    'step.back':{text:'There’s something odd on the page over the red dial. Shall we go and look?',source:page},
    'step.follow':{text:'This way. Follow the light.',source:'host'},
    'step.later':{text:'Then we keep wandering. The page can wait.',source:'host'},
    'step.invite':{text:'Look up. The page gives both lines the same second. Shall we walk from one to the other?',source:page},
    'step.carry':{text:'I’ll carry the tape. Walk with me while it runs.',source:'host'},
    'step.look':{text:'Now look back. One light for every second on this tape.',source:'HR1.03, 109:24:24.6 to 109:24:47.9 on one tape clock'},
    'step.touch':{text:'On the page, there’s no time at all between those two lines.',source:page},
    'step.both':{text:'The page and the tape don’t agree. I can’t tell you which one is right.',sure:false,source:page+'. HR1.03'},
    'step.broken':{text:'That tape won’t start. Let’s try again in a moment.',source:'host'},
    'step.again':{text:'Still the same three seconds in here.',source:copies},
    // For somebody who has been out on the Moon, see lines-outside.js
    'step.there':{text:'This was said at the foot of the ladder, a few steps from where you came out.',source:'Air-to-ground transcript, printed page 377, 109:23:38, “I’m at the foot of the ladder”. The camera of AS11-40-5903, walk/moon/poses.js'},
    'step.there.hour':{text:'Out there you turned the clock to this. In here you can walk around it.',source:'The hours the visitor turned to outside. '+minute},
    'step.hint.near':{text:'Go right up to a dial. Then step sideways and listen to the next one.',source:'host'},
    'step.hint.walk':{text:'Just walk with me. Every second leaves a light on the floor.',source:'host'},

    'step.round':{text:'This way round. One of these tapes isn’t saying it at all.',source:tapes+', HR2.15'},
    'step.replay':{text:'Here it comes.',source:'host'},
    'step.walk':{text:'I’ll carry the tape. Walk with me while it runs.',source:'host'},
    'step.when':{text:'The page says 109:24:48 into the flight. This tape says 109:24:24, give or take 2.5 seconds. Neither one gives the moment of the foot.',source:page+'. HR1.03'},
    'step.fifty':{text:'The archive has 52 channels for this minute. Each dial is one of them.',source:minute},
    'step.numbers':{text:'They count dials from the red one. Plus is to the right, minus is to the left.',source:order},
    'step.hands':{text:'Red is the second on the clock. The dark one says how loud the tape is there.',source:'firststep.json, marks per quarter of a second, and walk/firststep-needles.js'},
    'step.said':{text:'The page prints “That’s one small step for man, one giant leap for mankind.” Compare it with your own ears.',source:page},
    'step.aman':{text:'The page prints “for man”. No machine caption in this minute has an “a” there. Listen, and decide for yourself.',source:page+'. '+tapes},
    'step.stamps':{text:'The page gives both lines the same second. On this tape they’re more than twenty seconds apart.',source:page+'. HR1.03'},
    'step.who':{text:'The page gives the sentence to CDR, the commander. That was Neil Armstrong. The other voices have no names here.',source:page},
    'step.empty':{text:'Six of the 52 have no sound for this minute. Five of them start 21 dials to the right of the red one.',source:minute},
    'step.copies':{text:'Two copies of the sentence run through these tapes, about 1.4 seconds apart. I don’t know why.',sure:false,source:copies},
    'step.seconds':{text:'About 23 until the voice comes back, about 26 until “surface”. That’s one tape, HR1.03, and nobody has checked it by ear.',sure:false,source:'HR1.03, onsets at 24.64, 47.86 and 51.07 s'},
    'step.lights':{text:'One light for each second. A full one has a voice in it. An open ring has none.',source:'HR1.03, voice read from its waveform'},
    'step.headset':{text:'I can’t know that. This is what the channel carried, not what anyone had in a headset.',source:'PAPER.md'},
    'step.machine':{text:'A speech program called Whisper wrote those slips from the tapes. Nobody corrected them.',source:'PAPER.md, machine captions'},
    ...places
  },
  answers
}
