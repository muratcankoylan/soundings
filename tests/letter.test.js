// The easel with a photograph that came as a link, or that somebody chose on the plan.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createLetter} from '../walk/letter.js'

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
