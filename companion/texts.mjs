// What the companion says aloud in the rooms, and what it only writes.
// 'node companion/texts.mjs' prints the list that companion/record.py reads out.
import {readFileSync} from 'node:fs'
import {landmarks} from '../walk/guide-map.js'
import {lines} from '../walk/friend-lines.js'
import {asides,tales} from '../walk/friend-talk.js'

// The museum promises that nobody's words were spoken anew. So a computer's voice never
// says a sentence of 1969, nor what a machine made of one. One word may be named, as in
// “battle”. What a visitor may say or press is no quotation.
const requests=new Set(['play Columbia','again','take me to Shadow','take me to The Descent','take me to the Moon','play the alarm','Show captions','Reduce motion','Background music','a riddle','read to me'])
const quotes=text=>[...text.matchAll(/“([^”]*)”/g)].map(m=>m[1].replace(/[.,?!]+$/,''))
export const quoted=text=>quotes(text).some(q=>!requests.has(q)&&/\S\s+\S/.test(q))

// Somebody is hurt, lost or in distress, or asks what only people should answer. A voice
// that nobody is behind does not say these.
const needy=new Set(['harm','trust','flash','motion','well','lost','ouch','sad','deep'].map(k=>asides[k].text))

// Why a sentence stays writing, or null for one that is spoken.
export function silent({id,text,private:own}){
  if(needy.has(text)||/tell somebody near you/.test(text))return 'It is for somebody who needs a person.'
  if(id==='host.alone')return 'It goes to somebody who wants quiet, in the panel.'
  if(own)return 'It repeats what a visitor confided.'
  if(quoted(text))return 'It quotes words of 1969, or what a machine made of them.'
  if(/^outside\./.test(id))return 'It goes to the Moon by radio, as writing.'
  if(/^fact\.dial(?!24\.)/.test(id))return 'It reads out a plate that hangs in front of the visitor.'
  if(/^step\.which\./.test(id))return 'Nobody keeps two tape names apart by ear.'
  return null
}

const ones='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const tens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety']
const two=n=>n<20?ones[n]:tens[n/10|0]+(n%10?'-'+ones[n%10]:'')
// In pairs, the way a frame, an alarm or a year is said.
const pairs=n=>two(n/100|0)+' '+(n%100===0?'hundred':n%100<10?'oh '+ones[n%100]:two(n%100))
const whole=n=>n<100?two(n):n<1000?ones[n/100|0]+' hundred'+(n%100?' '+two(n%100):''):two(n/1000|0)+' thousand'+(n%1000?' '+whole(n%1000):'')
const point=s=>s.split('.').map((part,i)=>i?[...part].map(d=>d==='0'?'oh':ones[+d]).join(' '):whole(+part)).join(' point ')
const nth={one:'first',two:'second',three:'third',five:'fifth',eight:'eighth',nine:'ninth',twelve:'twelfth'}
const ordinal=n=>whole(n).replace(/[a-z]+$/,w=>nth[w]??(w.endsWith('y')?w.slice(0,-1)+'ieth':w+'th'))
// Call signs as Mission Control says them, and names that a machine would get wrong.
const said=[
  [/\bLM\b/g,'lunar module'],[/\bIRIG\b/g,'eye-rig'],[/\bCAPCOM\b/g,'Capcom'],[/\bGUIDO\b/g,'Guy-doe'],[/\bFIDO\b/g,'Fie-doe'],
  [/\bRETRO\b/g,'Retro'],[/\bEECOM\b/g,'Ee-com'],[/\bINCO\b/g,'Inco'],[/\bMOCR\b/g,'Mo-ker'],[/\bGOSS\b/g,'Goss'],[/\bCCATS\b/g,'Sea-cats'],
  [/\bCMD\b/g,'command'],[/\bALSEP\b/g,'Al-sep'],[/\bSPAN\b/g,'Span'],[/\b(TM|TV|GNC|TIC|RTC|AFD|EAO|HR)(?=[\d\s,.]|$)/g,s=>[...s].join(' ')],
  [/\bVening Meinesz\b/g,'Vay-ning My-ness'],[/\bPurkyne\b/g,'Poor-kin-yeh'],[/\bSaenger\b/g,'Zenger'],[/\bSaha\b/g,'Sah-ha'],
  [/\bChaplygin\b/g,'Chap-lig-in'],[/\bMessier\b/g,'Mess-ee-ay'],[/\bSecchi\b/g,'Seckee'],[/\bBecvar\b/g,'Betch-var'],[/\bErro\b/g,'Air-oh'],
  [/\bCensorinus\b/g,'Sen-so-rye-nus'],[/\bMare Smythii\b/g,'Mah-ray Smith-ee-eye']]
export function spoken(text){
  let s=text
  s=s.replace(/\b(\d{1,3}):(\d\d):(\d\d)\b/g,(_,h,m,t)=>[pairs(+h),two(+m),two(+t)].join(', '))
  s=s.replace(/\bHR(\d)\.(\d\d)\b/g,(_,a,b)=>'HR '+ones[a]+' point '+(b[0]==='0'?'oh '+ones[+b[1]]:two(+b)))
  s=s.replace(/\bOn (\d\d?) July (\d{4})\b/g,(_,d,y)=>'On the '+ordinal(+d)+' of July, '+pairs(+y))
  s=s.replace(/\b(\d{1,3}),(\d{3})\b/g,(_,a,b)=>whole(+(a+b)))
  s=s.replace(/\b(\d+)(?:st|nd|rd|th)\b/g,(_,n)=>ordinal(+n))
  s=s.replace(/\b\d+\.\d+\b/g,point)
  s=s.replace(/\b[1-9]\d{3}\b/g,n=>pairs(+n))
  s=s.replace(/\b(page|scan) (\d)(\d\d)\b/gi,(_,w,a,b)=>w+' '+ones[a]+' '+(b[0]==='0'?'oh '+ones[+b[1]]:two(+b)))
  s=s.replace(/\b\d{1,3}\b/g,n=>whole(+n))
  for(const [from,to] of said)s=s.replace(from,to)
  // A word that is named, and one to be typed, stand a little apart.
  s=s.replace(/\b(wrote|Say) “/g,'$1: “').replace(/[“”]/g,'"').replace(/’/g,"'").replace(/\s*[—–·]\s*/g,', ')
  return s[0].toUpperCase()+s.slice(1)
}

// Which rooms a visitor meets a sentence in. The first word of its name says so.
const homes={host:'shadow',any:'shadow',shadow:'shadow',visor:'shadow',door:'shadow',after:'shadow',moon:'shadow',
  descent:'descent',step:'step',photographs:'photographs',call:'investigations',edge:'investigations',ear:'investigations'}
const halls={Shadow:'shadow','The Descent':'descent','The First Step':'step','The Photographs':'photographs'}
export function texts(){
  const all=[],seen=new Set()
  const add=(id,text,room,entry={})=>{if(!seen.has(text)){seen.add(text);all.push({id,text,room,silent:silent({id,text,...entry}),spoken:spoken(text)})}}
  for(const [id,line] of Object.entries(lines))add(id,line.text,homes[id.split('.')[0]]??'moon',line)
  for(const [id,place] of Object.entries(landmarks))place.facts.forEach((text,n)=>add('fact.'+id+'.'+n,text,halls[place.room]??'investigations'))
  // What it answers to a typed word stands between the patterns of friend-talk.js.
  for(const text of answers())add('talk.'+all.length,text,'talk')
  return all
}
function answers(){
  const source=readFileSync(new URL('../walk/friend-talk.js',import.meta.url),'utf8')
  // The live voice has its own sentences, two of these are only parts of others, and
  // whoever has switched the voice off or walks alone does not hear the answer.
  const other=/OpenAI|^All right\. From now on I only write|^Walk alone is on\.|^I can hear you|^I’m an AI|^I know the channel, not the person\.$|^Press Escape, or hold the top left corner\.$|^Touch “Pause” at the top left\.$/
  const said=[...source.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m=>m[1]).filter(t=>/^[A-Z“].*\s.*[.?!]$/.test(t)&&!other.test(t))
  const doubt=said.find(t=>t.startsWith('What I say was written'))
  return [...tales,'No answer is an answer too.',...said.map(t=>t===doubt?t+' When I’m not sure, my light trembles.':t),
    ...said.filter(t=>t.includes(corner)).map(t=>t.replace(corner,'Touch “Pause” at the top left.'))]
}
const corner='Press Escape, or hold the top left corner.'
if(process.argv[1]?.endsWith('texts.mjs'))console.log(JSON.stringify(texts(),null,1))
