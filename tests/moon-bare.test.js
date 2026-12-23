// What stands before somebody who holds a photograph against the place itself, and what
// somebody reads who waits out there. Played on the whole Moon without a graphics card.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {apply} from '../walk/moon/gate.js'
import {pack} from '../walk/moon/landfall.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
console.warn=()=>{}
const el=id=>document.getElementById(id)
async function visit({still=false,coarse=false,...link}={}){
  const m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,link:{reduced:()=>still,device:{coarse},...link}}),{outside}=m,{scenes,world}=outside,read=[],notes=[]
  m.lively=true
  const say=scenes.words.say.bind(scenes.words),aside=scenes.words.aside.bind(scenes.words)
  scenes.words.say=(w,rank,seconds)=>{const ok=say(w,rank,seconds);if(ok)read.push({...w,rank,seconds});return ok}
  scenes.words.aside=(text,...more)=>{if(text)notes.push(text);return aside(text,...more)}
  const v=visitor(m,{x:4,z:9,rate:20})
  async function run(seconds,until=()=>false){for(let t=0;t<seconds&&!until();t+=.05){v.step();outside.draw(.05);await new Promise(setImmediate)}}
  const named=name=>world.bare.children.find(o=>o.name===name)
  return {m,v,outside,scenes,world,read,notes,run,named,door:named('The way back'),paper:named('Chart paper'),pins:named('Pins where a camera stood'),ring:named('Where somebody else landed')}
}
const a=await visit({landed:pack({x:9,z:-14,down:1,over:.5,left:20,good:true})})

test('while a photograph hangs before the visitor, only what stood there in 1969 stands there',async()=>{
  const {outside,scenes,run,named,door,paper,pins,ring}=a
  // Through the photograph itself, which is drawn aside: nothing of the museum's comes out from under it.
  outside.home();assert.ok(await outside.into('as11-40-5948'));await run(.2);assert.equal(scenes.snapshot().match.id,'as11-40-5948')
  assert.equal(paper.visible,false);assert.equal(door.visible,false);assert.ok(pins.position.y<-.4&&ring.position.y<-1.3)
  // Nor does the visitor's own sleeve, when they turn to draw it across.
  assert.equal(named('What the visitor sees of themselves').visible,false)
  await run(3.5);assert.equal(paper.visible||door.visible,false)
  // Then it has gone, and all of that is there again, softly.
  const seen=[];await run(4,()=>{seen.push(pins.position.y);return scenes.views.held===0&&paper.scale.y===1})
  assert.equal(scenes.snapshot().match,null);assert.ok(paper.visible&&door.visible&&named('What the visitor sees of themselves').visible);assert.ok(Math.abs(pins.position.y+ring.position.y)<1e-9);assert.ok(new Set(seen).size>9)
})
test('the door of the museum grows small before the photograph that it hid, and comes back',async()=>{
  const {outside,scenes,run,door,read}=a,size=()=>door.visible?Math.hypot(...door.matrix.elements.slice(0,3)):0
  outside.home();assert.ok(await outside.into('as11-40-5872'));await run(9,()=>!scenes.views.held&&scenes.views.close);assert.equal(scenes.views.near.pose.id,'as11-40-5872');const full=size();assert.ok(full>.1)
  // It stands before Eagle for an eye at that place.
  const middle=apply(outside.door.outside,[0,1.6*full,0]),eye=outside.eye.position
  // The button below keeps its words, and after a while no dark patch lies round them.
  const {classList}=el('act'),faint=[],{toggle}=classList;classList.toggle=(name,on)=>{if(name==='faint')faint.push(on);return toggle(name,on)}
  assert.ok(scenes.covers(eye,middle,2.4*full));const steps=[];scenes.key('KeyE');await run(1.2,()=>{steps.push(size());return false});assert.equal(size(),0);assert.equal(scenes.snapshot().match.id,'as11-40-5872')
  assert.ok(steps.filter(s=>s>0&&s<full*.98).length>5,'not in one picture: '+steps.map(s=>s.toFixed(2)));assert.ok(steps.every((s,i)=>!i||s<=steps[i-1]+1e-9))
  await run(6);assert.equal(size(),0);assert.deepEqual(faint,[true]);
  // What is said of the photograph can be read until the visitor draws it across with their own hand.
  assert.equal(el('chapter').textContent,'AS11-40-5872');assert.equal(el('dispatch').hidden,false);assert.equal(scenes.snapshot().match.edge,.5)
  a.v.look(-.15);await run(.3);assert.ok(Math.abs(scenes.snapshot().match.edge-.5)>.1);assert.ok(el('dispatch').hidden||el('chapter').textContent!=='AS11-40-5872',el('chapter').textContent+': '+el('line').textContent);scenes.key('KeyE');await run(2);assert.ok(Math.abs(size()-full)<.02);assert.deepEqual(faint,[true,false]);classList.toggle=toggle
})
test('whoever compares has no dark patch of a button on the photograph, and its words stand beside it',()=>{
  const css=readFileSync(new URL('../walk/dark.css',import.meta.url),'utf8'),rule=start=>css.split('\n').find(l=>l.startsWith(start))??''
  for(const start of ['.outside #act.faint:not(','.outside:has(#act.faint) :is(#hours,#guide-open):not('])assert.match(rule(start),/\{background:none;box-shadow:none;/,start)
  // The frame begins 42 % of the window's height left of the middle: the words end before it, with a mouse and on glass.
  const wide=[...css.matchAll(/^@media(.*)\{\.outside:not\(\.escorted\) #dispatch\.beside\{max-width:clamp\((\d+)px,calc\(50vw - 42vh - (\d+)px\),(\d+)px\)\}\}$/gm)].map(m=>[/coarse/.test(m[1]),+m[2],+m[3],+m[4]])
  assert.deepEqual(wide.map(w=>w[0]),[false,true])
  for(const [w,h] of [[1280,720],[1440,900],[1920,1080],[1366,768]])for(const [glass,least,less,most] of wide){
    const left=glass?120:28,end=left+8+Math.min(most,Math.max(least,w/2-.42*h-less));assert.ok(end<=w/2-.42*h,`${w} × ${h}${glass?' on glass':''}: ${end}`)
  }
})
test('nor does it stand before something of 1969 in a picture that the visitor takes',async()=>{
  const {v,outside,scenes,world,run,door,paper}=a,{render}=world,shown=[],middle=()=>[paper.position.x,paper.position.y+.26,paper.position.z]
  const take=async()=>{shown.length=0;v.hold(['KeyF']);await run(1);scenes.shutter();await run(1,()=>shown.length);v.hold([]);await run(.6)}
  world.render=(camera,to,more)=>{if(to)shown.push({door:door.visible,paper:paper.visible});return render(camera,to,more)}
  try{
    await take();assert.deepEqual(shown,[{door:false,paper:false}]);assert.ok(door.visible,'the visitor still sees it')
    outside.home();assert.ok(await outside.into('as11-40-5948'));await run(8,()=>paper.scale.y===1&&!scenes.views.held);await run(.5);assert.ok(paper.visible&&scenes.covers(outside.eye.position,middle(),.65))
    await take();assert.equal(shown.length,1);assert.equal(shown[0].paper,false);assert.ok(paper.visible)
  }finally{world.render=render}
  // From between it and Eagle nothing stands behind the paper.
  assert.equal(scenes.covers({x:middle()[0],y:1.6,z:middle()[2]-3},middle(),.65),false)
})
test('where he stepped round in a circle, the spot of each of his photographs counts as the place',async()=>{
  // Frame 5915 was taken more than a metre from the middle of its panorama.
  const {outside,scenes,run}=a;outside.home();assert.ok(await outside.into('as11-40-5915'));await run(9,()=>!scenes.views.held&&scenes.views.close)
  assert.ok(scenes.views.close);await run(.2);assert.equal(el('act').lastElementChild.textContent,'See all twelve photographs from here');scenes.key('KeyE');await run(2);assert.equal(scenes.snapshot().match.id,'as11-40-5915');scenes.key('KeyE');await run(2)
})
// Last, because it brings its own page along.
test('whoever waits out there waits in real seconds, however long the computer draws at one picture',async()=>{
  const slow=await visit(),{outside,scenes,read,run}=slow;outside.gait.place(26,-31);await run(.3);read.length=0
  // One picture a second, in which things move by no more than a short step.
  const wait=async seconds=>{for(let i=0;i<seconds;i++){outside.step(.075,1);outside.live(.075,1);await new Promise(setImmediate)}}
  scenes.words.say({title:'A line',line:'For five seconds.'},3,5);assert.equal(el('dispatch').hidden,false)
  await wait(4);assert.equal(el('line').textContent,'For five seconds.');await wait(2);assert.notEqual(el('line').textContent==='For five seconds.'&&!el('dispatch').hidden,true)
  // The first hint comes within half a minute, and not after six.
  await wait(30);assert.ok(read.length>1,'nothing was said for half a minute')
})
