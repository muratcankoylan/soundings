// The visitor's own pictures: twelve on a film, kept in this browser, and never lost
// without a word.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createMagazine,whole,MOST} from '../walk/moon/magazine.js'

const STORE='soundings.magazine',JPEG='data:image/jpeg;base64,'
// What the page would draw with. 'out' says what a picture comes out as.
let out=()=>JPEG+'AAAA',drawn=[]
const pen={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},fillRect(){},fillText(){},drawImage:image=>drawn.push(image.src)}
globalThis.document={createElement:()=>({getContext:()=>pen,toDataURL:()=>out(),toBlob:done=>done({size:drawn.length})})}
globalThis.Image=class{decode(){return this.src.endsWith('BAD')?Promise.reject(Error('damaged')):Promise.resolve()}}
const box=(start={},room=Infinity)=>{
  const m=new Map(Object.entries(start))
  return {m,room,getItem:k=>m.get(k)??null,removeItem:k=>m.delete(k),setItem(k,v){if(v.length>this.room)throw Error('full');m.set(k,v)}}
}
let second=398000
const world={get clock(){return second},film:{uniforms:{crosses:{value:0}}},render(){}}
const film=storage=>createMagazine({T,renderer:{setRenderTarget(){},readRenderTargetPixels(){}},world,quality:'low',storage})
const eye=()=>{second+=60;const c=new T.PerspectiveCamera();c.position.set(second%97,1.6,-9);return c}
const there=s=>JSON.parse(s.getItem(STORE)??'[]').map(p=>p.clock)

test('two windows of the museum share one film, and every picture keeps its number',async()=>{
  const storage=box(),a=film(storage),b=film(storage)
  const one=await a.take(eye()),two=await a.take(eye()),three=await b.take(eye()),four=await a.take(eye()),all=[one,two,three,four].map(s=>s.clock)
  assert.deepEqual(there(storage),all);assert.deepEqual(a.shots.map(s=>s.clock),all);assert.equal(a.left,MOST-4)
  // A new film in one window takes only what that window has shown.
  await b.take(eye());const five=await b.take(eye());a.clear();assert.equal(a.shots.length,2);assert.equal(there(storage).at(-1),five.clock)
  a.clear();assert.deepEqual(a.shots,[]);assert.equal(storage.getItem(STORE),null)
})
test('a full film is full in both windows',async()=>{
  const storage=box(),a=film(storage),b=film(storage)
  for(let i=0;i<MOST;i++)assert.ok(await (i%2?a:b).take(eye()))
  assert.equal(await a.take(eye()),null);assert.equal(await b.take(eye()),null);assert.equal(new Set(there(storage)).size,MOST)
})
test('a browser without room keeps the newest, and says how many it cannot keep',async()=>{
  const storage=box(),a=film(storage)
  await a.take(eye());assert.equal(a.lost,0);storage.room=storage.getItem(STORE).length*2.5
  await a.take(eye());assert.equal(a.lost,0);await a.take(eye());assert.equal(a.lost,1)
  assert.deepEqual(there(storage),a.shots.slice(1).map(s=>s.clock));assert.equal(a.shots.length,3,'until then they are all there')
  const shut=film({getItem(){throw Error('shut')},setItem(){throw Error('shut')},removeItem(){throw Error('shut')}})
  await shut.take(eye());assert.equal(shut.lost,1);assert.equal(shut.shots.length,1);shut.clear();assert.equal(shut.lost,0)
})
test('a picture that comes out empty is not kept, and the camera goes on working',async()=>{
  const storage=box(),a=film(storage)
  out=()=>{throw Error('no memory')};await assert.rejects(a.take(eye()));assert.equal(a.left,MOST)
  out=()=>'data:,';await assert.rejects(a.take(eye()));assert.equal(a.left,MOST);assert.equal(storage.getItem(STORE),null)
  out=()=>JPEG+'AAAA';assert.ok(await a.take(eye()));assert.equal(a.shots.length,1)
})
test('what somebody else, or an accident, left in the store does not come onto the film',()=>{
  const good={clock:398580,position:[1,1.7,-9],quaternion:[0,0,0,1],image:JPEG+'AAAA'},old={clock:398580,image:good.image}
  const bad=[null,7,'x',{...good,clock:undefined},{...good,clock:'110:43'},{...good,position:[1,2]},{...good,position:[1,null,3]},{...good,quaternion:undefined},{...good,quaternion:[0,0,0]},{...good,image:'data:text/html,x'}]
  for(const s of bad)assert.equal(whole(s),false,JSON.stringify(s))
  assert.deepEqual(film(box({[STORE]:JSON.stringify([bad[4],good,...bad,old])})).shots,[good,old])
  for(const text of ['{','null','{"0":1}'])assert.deepEqual(film(box({[STORE]:text})).shots,[])
})
test('one picture that cannot be read leaves its place on the sheet empty',async()=>{
  const list=['A','BAD','C'].map((n,i)=>({clock:398580+i,image:JPEG+n})),a=film(box({[STORE]:JSON.stringify(list)}))
  drawn=[];assert.deepEqual(await a.sheet(),{size:2});assert.deepEqual(drawn,[JPEG+'A',JPEG+'C'])
})
