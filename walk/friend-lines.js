import shadow from './lines-shadow.js'
import descent from './lines-descent.js'
import step from './lines-step.js'
import photographs from './lines-photographs.js'
import investigations from './lines-investigations.js'
import outside from './lines-outside.js'

// Everything the companion can say on its own, read by the page and by the
// voice server. Each entry has {text, source}. 'host' marks a sentence that
// speaks for the companion and makes no claim about the archive. `sure:false`
// makes the lamp tremble, as the photographs do when they are unsure. `private`
// marks a line about an earlier visit. It is written on the page and never sent.
const common={
  'host.hello':{text:'Hello. I’m the light next to you. Where shall we go?',source:'host'},
  'host.back':{text:'You’re back. So are your footprints.',source:'host'},
  'host.alone':{text:'I’ll walk quietly. Tell me to come back when you want me, or open the guide again.',source:'host'},
  'host.still':{text:'Take your time. I’ll wait here.',source:'host'},
  'any.landed':{text:'On 20 July 1969. The page prints “The Eagle has landed” at 102:46:04, counted from liftoff.',
    source:'Air-to-ground transcript, scan 319 (printed page 317), 102:46:04 (mission.js, met 369964)'},
  'any.when':{text:'The page prints the words of the first step at 109:24:48, counted from liftoff. One tape puts them about 23 seconds earlier.',
    source:'Air-to-ground transcript 109:24:48. HR1.03 cut at 109:24:24.6 (guide-floor.js, step), ±2.5 s'},
  'any.joke':{text:'The man in Columbia made a better one than I could. Say “play Columbia”.',source:'Air-to-ground transcript, scan 322 (printed page 320), 102:57:19, command module pilot (guide-floor.js, columbia)'},
  'any.real':{text:'You don’t need my word for it. In The Descent, thirty-four recorders sound like one remark from the way down. Walk along them and listen.',
    source:'front.json, match:true on 34 of 98 cuts'}
}
// A room's own answers come first.
const everywhere=[
  {ask:/^when did (?:he|neil|armstrong|neil armstrong|they|the first man) (?:first )?(?:step|walk|set foot)(?:ped)? on the moon$|^when was the first step$/,id:'any.when'},
  {ask:/^when did (?:he|neil|armstrong|neil armstrong|they|we|eagle|the eagle|apollo 11|the lunar module) (?:first )?(?:land|touch down)(?: on the moon)?$|^when was the (?:moon )?landing$|^what time (?:did they land|was the landing)$/,id:'any.landed'},
  {ask:/^(?:tell (?:me|us) a joke|do you know (?:a |any )?jokes?|(?:say|tell (?:me|us)) something funny|make (?:me|us) laugh)$/,id:'any.joke'},
  {ask:/^(?:did|have) (?:they|we|people|humans) (?:really|actually) (?:go|went|been|walk|land)(?: to| on)? the moon$|^(?:was|is) (?:it|the moon landing|this) (?:all )?(?:fake|faked|a hoax|staged)$/,id:'any.real'}
]
const merged={}
for(const set of [{lines:common},shadow,descent,step,photographs,investigations,outside]){
  for(const [id,line] of Object.entries(set.lines)){
    if(Object.hasOwn(merged,id))throw Error('Two companion lines share '+id)
    merged[id]=Object.freeze(line)
  }
}
export const lines=Object.freeze(merged)
export const isLine=id=>typeof id==='string'&&Object.hasOwn(lines,id)
// Answers to plain questions in a visitor's own words: {ask:RegExp, id, room?,
// when?}. 'when' looks at the same things as the small talk in friend-talk.js.
export const answers=Object.freeze([shadow,descent,step,photographs,investigations,outside].flatMap(set=>set.answers??[]).concat(everywhere))
