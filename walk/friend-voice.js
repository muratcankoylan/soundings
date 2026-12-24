import {isLine,lines} from './friend-lines.js'
import {landmarks} from './guide-map.js'
import {rooms} from './guide-intent.js'
import {tidy} from './friend-talk.js'

// What may pass between this page and the voice service on the companion's
// behalf. Both sides hold the same sentences and the same places, so an id is
// enough. Nothing a visitor typed or said is ever part of it.
const fact=/^fact\.([A-Za-z0-9]{1,24})\.(\d)$/
export const cues=Object.freeze({
  request:'the crew’s 1202 call',reply:'Houston’s reply',earth:'the Earth call',echo:'its possible relay',
  step:'the words at the first step',columbia:'the line from Columbia'
})
// The museum promises that nobody's words were spoken anew. So a computer's voice never
// says a sentence of 1969, nor what a machine made of one. A single word may be named, as in
// “battle”. What a visitor may say or press is no quotation.
const requests=new Set(['Pause','play Columbia','again','take me to Shadow','take me to The Descent','take me to the Moon','play the alarm','Show captions','Reduce motion','Background music','a riddle','read to me'])
const quotes=text=>[...text.matchAll(/“([^”]*)”/g)].map(m=>m[1].replace(/[.,?!]+$/,''))
export const quoted=text=>{const all=quotes(text).filter(q=>!requests.has(q));return all.length>1||/\S\s+\S/.test(all[0]??'')}
// A companion line, or one fact from a landmark that it can point out. A line
// about an earlier visit is no line here, and none that quotes: the page writes it
// and sends nothing.
export function reviewed(id){
  if(isLine(id))return lines[id].private||quoted(lines[id].text)?null:lines[id]
  const [,place,n]=typeof id==='string'&&fact.exec(id)||[]
  const text=place&&Object.hasOwn(landmarks,place)?landmarks[place].facts[n]:null
  return text&&!quoted(text)?{text,source:'guide-map.js'}:null
}
// Whether what the voice said was the line it was given. A sourced line is said
// word for word, so half of its longer words will do for a transcript. Small
// talk may be reworded. Then only an answer to the visitor is something else.
export function voiced(id,text,answering=false){
  const line=reviewed(id)
  if(!line)return true
  if(line.source==='host'&&!answering)return true
  const all=new Set(tidy(line.text).split(' ')),long=[...all].filter(word=>word.length>3)
  const words=long.length?long:[...all],said=new Set(tidy(text).split(' '))
  return words.filter(word=>said.has(word)).length>=words.length/2
}
// Rooms may ask something that has no reviewed id. Say only that a question is open.
export const question=id=>isLine(id)&&reviewed(id)?id:'question'

const places=10,sentences=14
const isPlace=id=>typeof id==='string'&&Object.hasOwn(landmarks,id)
const isRoom=key=>typeof key==='string'&&Object.hasOwn(rooms,key)
const isCue=key=>typeof key==='string'&&Object.hasOwn(cues,key)
// The walk so far, as at most 24 ids. The visitor's own words, the prints they
// kept and the path they took stay in the page.
export function keepsakes(walk,room){
  const {seen=[],...rest}=walk.wire(room)
  return {...rest,seen:seen.slice(-places),said:[...walk.said].filter(reviewed).slice(-sentences)}
}
// The same list as it arrives. An id this build does not know is left out.
// Anything that is not a short list of strings is refused.
export function recall(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null
  const out={}
  for(const [key,most,known] of [['rooms',7,isRoom],['heard',6,isCue],['seen',places,isPlace],['said',sentences,reviewed]]){
    const ids=raw[key]??[]
    if(!Array.isArray(ids)||ids.length>most||!ids.every(id=>typeof id==='string'&&id.length<=60))return null
    out[key]=[...new Set(ids.filter(known))]
  }
  for(const key of ['longest','behind'])if(isPlace(raw[key]))out[key]=raw[key]
  return out
}
