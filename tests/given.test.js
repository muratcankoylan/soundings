// The walk that came with a link, as the page behind Escape lists it: see walk/given.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createGiven} from '../walk/given.js'
import {read,write} from '../walk/moon/tour.js'
import {pack} from '../walk/moon/postcard.js'

// As much of a page as the list needs. Whoever writes markup into it is caught.
function node(tag='div'){
  let text='',inside=[];const marks={},classes=new Set()
  return {tag,hidden:false,marks,classes,get children(){return inside},append(...list){inside.push(...list)},replaceChildren(...list){inside=list},
    get textContent(){return inside.length?inside.map(c=>c.textContent).join(' '):text},set textContent(v){text=String(v);inside=[]},set innerHTML(v){throw Error('markup')},
    classList:{toggle(name,on){on?classes.add(name):classes.delete(name)}},setAttribute(k,v){marks[k]=v},focus(){node.focus=this},querySelector:()=>inside[0]?.children[0]??null}
}
globalThis.document??={};document.createElement=node
const letters=write({title:'For <b>Ben</b>',by:'Anna',stops:[{at:'as11-40-5874',words:'Look at <i>this</i> & https://example.org'},{at:'as11-40-5847',words:'From the window'},{at:'as11-40-5903',words:''},{at:'as11-40-5899',words:'Who is it from?'}]})
const walk=read(letters),PLACES=[{n:1,words:walk.stops[0].words,t:396712,known:true,id:'as11-40-5874'},{n:2,words:'',t:398553,known:false,id:'as11-40-5903'},{n:3,words:walk.stops[3].words,t:397800,known:false,id:''}]
function page(tour,more={}){
  const nodes={},did=[],el=id=>nodes[id]??=node(),outside={active:false,tour,stop:async i=>did.push('stop '+i)>0,unfollow(){did.push('leave');outside.tour={...outside.tour,phase:'off'}},...more}
  const given=createGiven({el,outside,ready:async()=>(did.push('ready'),more.load?.(outside),more.fails!==true),enter:()=>did.push('enter')})
  given.show();const rows=()=>el('gift-places').children.map(li=>li.children[0]);return {el,did,outside,given,rows,said:()=>rows().map(b=>b.children.map(c=>c.textContent))}
}
const COVERED='You have not been here yet.'

test('a museum without such a link has no such list',()=>{assert.equal(page(null).el('gift').hidden,true)})
test('it says who made the walk, and what somebody typed is text and nothing else',()=>{
  const {el,said,rows}=page({...walk,letters,n:1,phase:'here',begun:true,places:PLACES},{active:true})
  assert.equal(el('gift').hidden,false);assert.equal(el('gift-title').textContent,'For <b>Ben</b>');assert.ok(el('gift-title').classes.has('said'),'in quotation marks')
  assert.equal(el('gift-by').textContent.replace(/[\u2068\u2069]/g,''),'Written by a visitor, signed “Anna”. Choose a place, and you stand there.');assert.equal(el('gift-map').hash,'tour='+letters)
  assert.deepEqual(said(),[['1','110:11:52 · AS11-40-5874','Look at <i>this</i> & https://example.org'],['2','110:42:33 · AS11-40-5903',COVERED],['3','110:30:00',COVERED]])
  assert.deepEqual(rows().map(b=>b.marks['aria-current']),['step',undefined,undefined]);assert.ok(rows().every(b=>b.type==='button'))
  assert.doesNotMatch(readFileSync(new URL('../walk/given.js',import.meta.url),'utf8'),/innerHTML|insertAdjacent|\.title=/)
  assert.equal(page({stops:walk.stops,letters}).el('gift-title').textContent,'A walk on the Moon')
})
test('no two places look the same, also before the Moon is there: each has its hour, and its number if the crew took it',()=>{
  const view=pack({clock:398000,position:[-20,1.6,12],quaternion:[0,0,0,1]},()=>0),tour=read(write({stops:[{at:'as11-40-5903',words:'A riddle'},{at:view,words:''},{at:'as11-40-5874',words:''}]}))
  const at=page({...tour,letters}).said();assert.deepEqual(at.map(([n,,w])=>[n,w]),[['1',COVERED],['2',COVERED],['3',COVERED]])
  const [one,two,three]=at.map(r=>r[1]);assert.match(one,/^110:42:3\d · AS11-40-5903$/);assert.equal(two,'110:33:20');assert.match(three,/^\d+:\d\d:\d\d · AS11-40-5874$/)
})
test('the words of places that somebody has not reached stay covered until they ask',()=>{
  const {el,said}=page({...walk,letters,n:1,phase:'here',begun:true,places:PLACES});assert.equal(el('gift-words').hidden,false)
  el('gift-words').onclick();assert.deepEqual(said().map(([,,w])=>w),PLACES.map(p=>p.words));assert.equal(el('gift-words').hidden,true);assert.equal(node.focus,el('gift-places').children[0].children[0])
  assert.equal(page({...walk,letters,phase:'off',places:PLACES.map(p=>({...p,known:true}))}).el('gift-words').hidden,true)
})
test('a press on a place leads there, and one that nobody can stand at leads nobody astray',async()=>{
  const {rows,did}=page({...walk,letters,n:1,phase:'way',begun:false,places:PLACES});await rows()[2].onclick();assert.deepEqual(did,['ready','enter','stop 2'])
  // Before the Moon is there all four have a row, also the one from Eagle's window.
  const early=page({...walk,letters},{load:o=>{o.tour={...o.tour,n:1,phase:'way',begun:false,places:PLACES}}});assert.deepEqual(early.said().map(r=>r.length),[3,3,3,3])
  await early.rows()[2].onclick();assert.deepEqual(early.did,['ready']);assert.equal(early.rows().length,3);await early.rows()[2].onclick();assert.deepEqual(early.did,['ready','ready','enter','stop 2'])
  const lost=page({...walk,letters},{fails:true});await lost.rows()[0].onclick();assert.deepEqual(lost.did,['ready'])
})
test('whoever has had enough leaves the walk, and the list stays',()=>{
  assert.equal(page({...walk,letters,n:1,phase:'way',begun:true,places:PLACES}).el('gift-leave').hidden,true,'at home nothing has to be left')
  const {el,did,rows}=page({...walk,letters,n:1,phase:'way',begun:true,places:PLACES},{active:true});assert.equal(el('gift-leave').hidden,false)
  el('gift-leave').onclick();assert.deepEqual(did,['leave']);assert.equal(el('gift-leave').hidden,true);assert.equal(rows().length,3);assert.equal(node.focus,el('gift-map'))
})
// Below it that page is as long as three screens, and a laptop shows no sign of that.
test('the walk stands right behind the keys, and so on the first screen of that page',()=>{
  const html=readFileSync(new URL('../walk/index.html',import.meta.url),'utf8'),[keys,gift,next]=['id="keys"','id="gift"','id="walked"'].map(s=>html.indexOf(s))
  assert.ok(keys>0&&keys<gift&&gift<next&&!/<p[ >]/.test(html.slice(html.indexOf('</table>\n</div>',keys),gift)))
})
