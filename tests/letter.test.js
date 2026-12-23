// The easel with a photograph that came as a link, or that somebody chose on the plan.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createLetter} from '../walk/letter.js'
import {read,write} from '../walk/moon/tour.js'

const written=[]
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='fillText'?t=>written.push(t):o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const rest=()=>new Promise(setImmediate)
const make=(letter,more={})=>{written.length=0;const outside={letter};return {outside,easel:createLetter({T,outside,...more})}}

test('a photograph of the crew is there at once, in its own shape and with its own name',async()=>{
  const asked=[],image=new T.Texture()
  const {easel}=make({id:'as11-40-5874',scan:true,from:'plan',state:'ready'},{photo:async id=>{asked.push(id);return image},title:()=>({w:1224,h:1280,label:'The flag'})})
  easel.update(.1);await rest();for(let i=0;i<12;i++)easel.update(.1)
  assert.deepEqual(asked,['as11-40-5874']);assert.ok(easel.ready);assert.deepEqual(written,['THE PHOTOGRAPH YOU CHOSE','AS11-40-5874 · The flag'])
  const {uniforms}=easel.group.children.find(o=>o.material.uniforms).material;assert.equal(uniforms.image.value,image);assert.equal(uniforms.wide.value,1224/1280)
})
test('the same photograph in a link that somebody passed on is not called one that the visitor chose',()=>{
  const {easel}=make({id:'as11-40-5874',scan:true,from:'',state:'ready'},{photo:()=>new Promise(()=>{}),title:()=>({w:1224,h:1280,label:'The flag'})})
  easel.update(.1);assert.deepEqual(written,['A PHOTOGRAPH FOR YOU','AS11-40-5874 · The flag'])
})
test('a scan that does not come is said to be missing',async()=>{
  const {easel}=make({id:'as11-40-5874',scan:true,from:'plan',state:'ready'},{photo:async()=>{throw Error('offline')}})
  for(let i=0;i<30;i++){easel.update(.1);await rest()}
  assert.equal(easel.ready,false);assert.match(written.at(-1),/could not be shown/)
})
test('what somebody sent comes up once this computer has made it, and says whose it is',()=>{
  const {easel,outside}=make({id:'for-you',from:'',state:'waiting'})
  easel.update(1);assert.match(written.join(' '),/SOMEBODY SENT YOU A PHOTOGRAPH/);assert.equal(easel.ready,false)
  outside.letter={id:'for-you',from:'',state:'ready',canvas:{},t:398580};for(let i=0;i<20;i++)easel.update(.1);assert.equal(easel.ready,false,'it takes five seconds')
  for(let i=0;i<40;i++)easel.update(.1);assert.ok(easel.ready);assert.match(written.at(-1),/Taken by a visitor at 110:43:00/)
  const chosen=make({id:'for-you',from:'plan',state:'ready',canvas:{},t:398580});chosen.easel.update(.1);assert.deepEqual(written,['THE VIEW YOU CHOSE','110:43:00 mission time, in this museum’s reconstruction.'])
})
test('nobody walks through the easel, and nobody is caught on it',()=>{
  let seed=7;const roll=()=>(seed=seed*16807%2147483647)/2147483647
  for(const narrow of [false,true]){
    const {easel}=make({id:'for-you',from:'',state:'waiting'},{narrow}),{x:X,z:Z}=easel.group.position,turn=easel.group.rotation.y
    const deep=p=>{const x=p.x-X,z=p.z-Z,u=x*Math.cos(turn)-z*Math.sin(turn),v=x*Math.sin(turn)+z*Math.cos(turn);return Math.abs(u)<.79&&v<.61&&v>-.71}
    for(let n=0;n<300;n++){
      const a=roll()*6.28;let p={x:X+2.4*Math.cos(a),z:Z+2.4*Math.sin(a)},way=Math.atan2(Z-p.z,X-p.x)+(roll()-.5)*1.2
      for(let i=0;i<160;i++){const q={x:p.x+.05*Math.cos(way),z:p.z+.05*Math.sin(way)};easel.block(q,p);assert.ok(!deep(q),'inside');p=q}
      // Whoever turns round is free at once.
      const before=Math.hypot(p.x-X,p.z-Z),out=Math.atan2(p.z-Z,p.x-X)
      for(let i=0;i<20;i++){const q={x:p.x+.05*Math.cos(out),z:p.z+.05*Math.sin(out)};easel.block(q,p);p=q}
      assert.ok(Math.hypot(p.x-X,p.z-Z)>before+.9)
    }
  }
})
test('a number that the archive does not have is no fault of the visitor’s line',async()=>{
  const {easel}=make({id:'as11-40-5899',scan:true,from:'',state:'ready'},{photo:async()=>{throw Error('no such record')},title:()=>({})})
  for(let i=0;i<30;i++){easel.update(.1);await rest()}
  assert.equal(easel.ready,false);assert.match(written.join(' '),/The archive here has no photograph with this number\./);assert.doesNotMatch(written.join(' '),/connection|could not/)
})
test('a picture of our own time comes as more than twenty letters',()=>{
  const {easel}=make({id:'for-you',from:'',state:'waiting'});easel.update(1);assert.match(written.join(' '),/It came as a few letters/);assert.doesNotMatch(written.join(' '),/twenty/)
})
// A walk that somebody laid out for somebody else: see walk/moon/tour.js.
const walk=(more={},words=['Look.','And here?'])=>read(write({title:'For Ben',by:'Anna',stops:words.map(w=>({at:'as11-40-5874',words:w})),...more}))
const first=(tour,more)=>({tour,from:'',id:'as11-40-5874',scan:true,state:'ready',...more})
const sign=(letter,more)=>{const {easel,outside}=make(letter,{photo:async()=>new T.Texture(),...more});easel.update(.1);return {easel,outside,text:written.map(t=>t.replace(/[\u2068\u2069]/g,''))}}
test('the sign of a walk says that somebody made it, its title, how many places it has, and who speaks',()=>{
  assert.deepEqual(sign(first(walk())).text,['SOMEBODY MADE A WALK FOR YOU','“For Ben”','2 places on the Moon, each with a few words.','Written by a visitor, signed “Anna”'])
  assert.deepEqual(sign(first(walk({title:'',by:''},['Look.','']))).text,['SOMEBODY MADE A WALK FOR YOU','2 places on the Moon.','Written by a visitor'])
  assert.deepEqual(sign(first(walk({title:'',by:''},['']))).text,['SOMEBODY MADE A WALK FOR YOU','One place on the Moon.','Chosen by a visitor'])
  assert.equal(sign(first(walk(),{from:'plan'})).text[0],'THE WALK FROM THE MAP')
  assert.deepEqual(sign({tour:false,from:'',id:'',state:'broken'}).text,['THIS LINK IS NOT COMPLETE','Some of its letters are missing.','Ask for the link once more.'])
  // Before anybody has read the letters it says only what is known.
  assert.deepEqual(sign({tour:null,from:'',id:'',state:'waiting'}).text,['SOMEBODY MADE A WALK FOR YOU','This computer is making the picture.'])
})
test('whoever comes back from a walk finds the picture of the place where they go on',async()=>{
  const gone=[],pictures=[],photo=async id=>{const t=new T.Texture();t.dispose=()=>gone.push(id);pictures.push(id);return t}
  const {easel,outside}=sign(first(walk()),{photo}),{uniforms}=easel.group.children.find(o=>o.material.uniforms).material
  await rest();for(let i=0;i<12;i++)easel.update(.1);assert.ok(easel.ready)
  written.length=0;outside.letter=first(walk(),{id:'as11-40-5903',n:2,of:2,begun:true});easel.update(.1)
  assert.equal(easel.ready,false);assert.deepEqual(gone,['as11-40-5874']);assert.equal(uniforms.image.value,null);assert.equal(written[0],'YOUR WALK GOES ON HERE');assert.equal(written[2],'Place 2 of 2.')
  await rest();for(let i=0;i<12;i++)easel.update(.1);assert.ok(easel.ready);assert.deepEqual(pictures,['as11-40-5874','as11-40-5903'])
  // A place that nobody photographed: the picture is made here, and comes up like a letter's.
  outside.letter=first(walk(),{id:'stop-1',scan:undefined,state:'waiting',n:1,of:2,begun:true});easel.update(.1);assert.equal(easel.ready,false);assert.ok(written.includes('This computer is making the picture.'))
  outside.letter={...outside.letter,state:'ready',canvas:{}};for(let i=0;i<60;i++)easel.update(.1);assert.ok(easel.ready)
})
test('a photograph that arrives when another one stands there already is thrown away',async()=>{
  let come;const gone=[],{easel,outside}=sign(first(walk()),{photo:id=>new Promise(done=>{const t=new T.Texture();t.dispose=()=>gone.push(id);if(id==='as11-40-5874')come=()=>done(t);else done(t)})})
  outside.letter=first(walk(),{id:'as11-40-5903',n:2,of:2,begun:true});easel.update(.1);await rest();come();await rest()
  for(let i=0;i<12;i++)easel.update(.1);assert.ok(easel.ready);assert.deepEqual(gone,['as11-40-5874'])
})
