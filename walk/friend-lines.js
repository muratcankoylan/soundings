import shadow from './lines-shadow.js'
import descent from './lines-descent.js'
import step from './lines-step.js'
import photographs from './lines-photographs.js'
import investigations from './lines-investigations.js'

// Everything the companion can say on its own, read by the page and by the
// voice server. Each entry has {text, source}. 'host' marks a sentence that
// speaks for the companion and makes no claim about the archive. `sure:false`
// makes the lamp tremble, as the photographs do when they are unsure.
const common={
  'host.hello':{text:'Hello. I’m the light next to you. Where shall we go?',source:'host'},
  'host.back':{text:'You’re back. So are your footprints.',source:'host'},
  'host.alone':{text:'I’ll walk quietly. Press G when you want me.',source:'host'},
  'host.still':{text:'Take your time. I’ll wait here.',source:'host'},
  'any.when':{text:'The page prints his words at 109:24:48, counted from liftoff. One tape puts them about 23 seconds earlier. Both clocks are in The First Step.',
    source:'Air-to-ground transcript 109:24:48. HR1.03 cut at 109:24:24.6 (guide-floor.js, step), ±2.5 s'},
  'any.joke':{text:'The man in Columbia made a better one than I could. Say “play Columbia”.',source:'Air-to-ground transcript, 102:58, command module pilot (guide-floor.js, columbia)'},
  'any.real':{text:'You don’t need my word for it. One sentence from the landing sits on fifteen recorders in here. Walk along them and check.',
    source:'spindle/369840.json, 15 captioned cuts starting 4.8 to 6.2 s into the minute'}
}
// A room's own answers come first.
const everywhere=[
  {ask:/^when did (?:he|neil|armstrong|neil armstrong|they|the first man) (?:first )?(?:step|walk|land|set foot)(?:ped)? on the moon$|^when was the first step$/,id:'any.when'},
  {ask:/^(?:tell (?:me|us) a joke|do you know (?:a |any )?jokes?|say something funny|make me laugh)$/,id:'any.joke'},
  {ask:/^(?:did|have) (?:they|we|people|humans) (?:really|actually) (?:go|went|been|walk|land)(?: to| on)? the moon$|^(?:was|is) (?:it|the moon landing|this) (?:all )?(?:fake|faked|a hoax|staged)$/,id:'any.real'}
]
const merged={}
for(const set of [{lines:common},shadow,descent,step,photographs,investigations]){
  for(const [id,line] of Object.entries(set.lines)){
    if(Object.hasOwn(merged,id))throw Error('Two companion lines share '+id)
    merged[id]=Object.freeze(line)
  }
}
export const lines=Object.freeze(merged)
export const isLine=id=>typeof id==='string'&&Object.hasOwn(lines,id)
// Answers to plain questions in a visitor's own words: {ask:RegExp, id, room?}.
export const answers=Object.freeze([shadow,descent,step,photographs,investigations].flatMap(set=>set.answers??[]).concat(everywhere))
