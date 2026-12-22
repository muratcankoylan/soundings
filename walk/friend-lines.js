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
  'host.still':{text:'Take your time. I’ll wait here.',source:'host'}
}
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
export const answers=Object.freeze([shadow,descent,step,photographs,investigations].flatMap(set=>set.answers??[]))
