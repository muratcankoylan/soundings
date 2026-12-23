import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {createGround} from '../walk/moon/ground.js'
import {createRocks} from '../walk/moon/rocks.js'
import {farther,pebbles,shown,stonesOn,surveyed} from '../walk/moon/stones.js'

const ground=createGround(),stones=stonesOn(ground)
const near=stones.within(0,0,()=>26)

test('the small stones round Eagle are the ones that the photographs show, and the list is short',()=>{
  assert.ok(readFileSync(new URL('../walk/moon/pebbles.js',import.meta.url)).length<=16000)
  assert.ok(pebbles.length>2500,`${pebbles.length} of them`)
  assert.equal(new Set(pebbles.map(s=>s.id)).size,pebbles.length)
  for(const s of pebbles){
    // world.js keeps what begins like this, even where a foot of ours would tread.
    assert.ok(s.id.startsWith('photographed'))
    assert.ok(s.d>.015&&s.d<.36&&[s.x,s.z,s.tall,s.tone].every(Number.isFinite))
    assert.ok(Math.hypot(s.x,s.z)<26||Math.hypot(s.x-58.7,s.z-9.1)<13)
  }
  const drawn=new Set(near.map(s=>s.id));let missed=0
  for(const s of pebbles)if(Math.hypot(s.x,s.z)<24&&!drawn.has(s.id))missed++
  assert.equal(missed,0,'each of them is handed on to whoever draws them')
})
test('small stones are as common as the photographs count them',()=>{
  // On the ground that they show best, within six to thirteen metres of Eagle: on a hundred square metres.
  const area=Math.PI*(13**2-6**2)/100,per=(low,high)=>near.filter(s=>{const r=Math.hypot(s.x,s.z);return r>6&&r<13&&s.d>=low&&s.d<high}).length/area
  const small=per(.03,.06),middle=per(.06,.15)
  assert.ok(small>70&&small<230,`${small} of three to six centimetres`)
  assert.ok(middle>18&&middle<60,`${middle} of six to fifteen`)
})
test('what is made up keeps away from what was measured, and is never wide enough to be missed in a photograph',()=>{
  const known=[...pebbles,...surveyed,...farther]
  for(const s of near){
    if(s.id.startsWith('photographed')||s.id.startsWith('block'))continue
    assert.ok(s.d<=shown(s.x,s.z)+1e-9,`${s.id} is ${s.d} m wide`)
    for(const k of known)if(Math.abs(k.x-s.x)<.6&&Math.hypot(k.x-s.x,k.z-s.z)<(k.d+s.d)*.5)assert.fail(`${s.id} lies in ${k.id}`)
  }
})
test('every stone sits in the soil almost up to its widest place, and is wider than high',()=>{
  let high=0
  for(const s of near){
    if(s.id.startsWith('block'))continue
    assert.ok(s.sunk>=.33,`${s.id} stands on the ground like a thing that was set down: ${s.sunk}`)
    if(s.tall*(1-s.sunk)>.75)high++
  }
  assert.ok(high<near.length*.01,`${high} of ${near.length} are towers`)
})
test('the shadow of a stone begins under the stone, and shade on shade is no blacker',()=>{
  const rocks=createRocks({T,sun:{direction:new T.Vector3(.97,.25,0).normalize(),tangent:.25,uniforms:{}},regolith:{uniforms:{}},ground,stones,quality:'medium'})
  rocks.update(5,5)
  const shadows=rocks.group.children.filter(m=>m.material.blending===T.CustomBlending),strips=shadows.find(m=>m.geometry.attributes.from),{from,size}=strips.geometry.attributes
  for(const m of shadows)assert.equal(m.material.blendEquation,T.MinEquation)
  const at=new Set(stones.within(5,5,see=>see).map(s=>`${Math.fround(s.x)},${Math.fround(s.z)}`));let known=0
  for(let i=0;i<strips.geometry.instanceCount;i++){if(at.has(`${from.getX(i)},${from.getY(i)}`))known++;assert.ok(size.getX(i)>0&&from.getZ(i)>=0)}
  assert.ok(strips.geometry.instanceCount>60);assert.equal(known,strips.geometry.instanceCount)
  // Every stone that is drawn throws one: in the composed ground close by, as a strip, or with the crowd.
  const crowd=rocks.group.children.filter(m=>m.geometry.attributes.more?.isInterleavedBufferAttribute)
  assert.equal(crowd.length,2);assert.equal(crowd[0].geometry.attributes.place.data,crowd[1].geometry.attributes.place.data)
  rocks.dispose()
})
test('stones, their shadows and the lumps of soil lie on the ground as it is drawn, prints and small craters included',()=>{
  const windows=Object.fromEntries(['nearHeight','midHeight','nearAt','midAt','nearDatum','midDatum'].map(n=>[n,{value:null}]))
  const make=uniforms=>createRocks({T,sun:{direction:new T.Vector3(.97,.25,0).normalize(),tangent:.25,uniforms:{}},regolith:{uniforms},ground,stones,quality:'medium'})
  const rocks=make(windows),plain=make({})
  for(const m of rocks.group.children){
    assert.equal(m.material.defines.FIELD,1);assert.match(m.material.vertexShader,/seat\(/)
    for(const n in windows)assert.equal(m.material.uniforms[n],windows[n],n)
  }
  // Without the windows (field.js) there is only the bare land to lie on.
  for(const m of plain.group.children)assert.ok(!m.material.defines.FIELD&&!('nearHeight' in m.material.uniforms))
  rocks.dispose();plain.dispose()
})
test('whatever lies in the picture is drawn, however far the visitor looks down, and little of the rest',()=>{
  const rocks=createRocks({T,sun:{direction:new T.Vector3(.97,.25,0).normalize(),tangent:.25,uniforms:{}},regolith:{uniforms:{}},ground,stones,quality:'medium'})
  rocks.update(0,0)
  const crowds=rocks.group.children.filter(m=>m.geometry.attributes.place?.isInterleavedBufferAttribute),point=new T.Vector3(),share=[]
  let seed=1;const luck=()=>(seed=seed*16807%2147483647)/2147483647
  for(const [x,z] of [[5,5],[7.2,10.4],[-12,3],[57,9]]){
    rocks.update(x,z)
    for(let n=0;n<60;n++){
      const eye=new T.PerspectiveCamera(30+45*luck(),1.6,.05,6000),a=luck()*6.283,r=1.4*luck(),ex=x+r*Math.cos(a),ez=z+r*Math.sin(a)
      eye.position.set(ex,ground.height(ex,ez)+.6+1.1*luck(),ez);eye.rotation.set(.35-1.75*luck(),luck()*6.283,0,'YXZ');eye.updateMatrixWorld()
      for(const m of crowds){
        m.onBeforeRender(null,null,eye)
        const {data,offset}=m.geometry.attributes.place,{array,stride}=data,first=offset/stride,many=m.geometry.instanceCount,soil=!m.geometry.attributes.more,drawn=new Set()
        for(let i=first;i<first+many;i++)drawn.add(`${array[i*stride]},${array[i*stride+(soil?1:2)]}`)
        for(let i=0;i<data.updateRanges[0].count/2/stride;i++){
          const o=i*stride,px=soil?array[o]+array[o+2]/2:array[o],pz=soil?array[o+1]+array[o+2]/2:array[o+2]
          if(Math.hypot(px-ex,pz-ez)<(soil?15:1.9))continue
          point.set(px,soil?ground.height(px,pz):array[o+1],pz).applyMatrix4(eye.matrixWorldInverse)
          if(point.z>-.05)continue
          point.applyMatrix4(eye.projectionMatrix)
          if(Math.abs(point.x)<1&&Math.abs(point.y)<1)assert.ok(drawn.has(`${array[o]},${array[o+(soil?1:2)]}`),`${soil?'soil':'stone'} at ${px.toFixed(2)} ${pz.toFixed(2)} from ${ex.toFixed(2)} ${ez.toFixed(2)}, turned ${eye.rotation.x.toFixed(2)}`)
        }
        share.push(many/(data.updateRanges[0].count/2/stride))
      }
    }
  }
  assert.ok(share.reduce((a,b)=>a+b)/share.length<.6,'most of what lies behind the visitor is left out')
  rocks.dispose()
})
