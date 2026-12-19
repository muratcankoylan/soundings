import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {landmarks,survey} from '../walk/guide-map.js'
import {createRoute} from '../walk/guide-route.js'

const hub={room:'Shadow',x:0,z:3.6,yaw:0}
const empty={left:null,right:null,ahead:null,behind:null}
const doors={left:'doorStep',right:'doorPhotos',ahead:'doorDescent',behind:'doorLab'}

test('the opening view and the crossroads name real exits in visitor coordinates',()=>{
  assert.deepEqual(survey({...hub,x:1.4,z:4.69,yaw:Math.atan2(2.87,10.99),pitch:.0315}),doors)
  assert.deepEqual(survey(hub),doors)
  assert.deepEqual(survey({...hub,yaw:-Math.PI/2}),
    {left:'doorDescent',right:'doorLab',ahead:'doorPhotos',behind:'doorStep'})
  assert.deepEqual(survey({...hub,yaw:Math.PI}),
    {left:'doorPhotos',right:'doorStep',ahead:'doorLab',behind:'doorDescent'})
  assert.deepEqual(survey({...hub,yaw:Math.PI*8}),doors)
  assert.equal(survey({...hub,x:.5,z:5.1,yaw:Math.atan2(-4.38,11.42),pitch:.015}).ahead,'portrait')
})

test('tilting the camera distinguishes stacked evidence without reversing the room',()=>{
  const near={...hub,x:-4.35,z:3.8}
  const high=survey({...near,pitch:.35}),low=survey({...near,pitch:-.4})
  assert.equal(high.ahead,'screen')
  assert.deepEqual(low,{...high,ahead:'projector'})
  const aisle={room:'The Descent',x:0,z:-16.806,yaw:Math.PI/2}
  assert.equal(survey({...aisle,pitch:-.55}).ahead,'westTapes1')
  assert.equal(survey({...aisle,pitch:.35}).ahead,'wall39600')
})

test('the passage and the three studies share the world frame across the half-turn in museum.js',()=>{
  assert.deepEqual(survey({room:'Investigations',x:0,z:10.585,yaw:Math.PI}),
    {left:'eastRuler',right:'westRuler',ahead:'passageIn',behind:'passageOut'})
  const landing={x:0,z:18.5,yaw:Math.PI,pitch:.24}
  assert.deepEqual(survey({...landing,room:'Twenty-three seconds'}),
    {left:'waveforms',right:'panorama',ahead:'timeline',behind:'fromLab'})
  const voice=survey({...landing,x:11.8,room:'The missing voice'})
  assert.equal(voice.ahead,'waveforms')
  assert.equal(voice.behind,'returnPages')
  const photo=survey({...landing,x:-14,yaw:Math.PI+.17,room:'Beyond the photograph'})
  assert.equal(photo.ahead,'panorama')
  assert.equal(photo.behind,'returnPrints')
})

test('every gallery pointer agrees with the published mount and frame number',()=>{
  const rows=JSON.parse(readFileSync(new URL('../site/projection.json',import.meta.url)))
  const room='The Photographs'
  for(let i=0;i<34;i++){
    const key='bay'+(i+1),p=landmarks[key]
    const [frame,,,,x,y,z]=rows[40*i+20]
    assert.ok(Math.hypot(p.x-x,p.y-y,p.z-z)<.0001,key)
    assert.ok(p.facts[0].includes(frame.slice(-4)),key)
    assert.equal(survey({room,x,z:3.6,yaw:i<17?0:Math.PI}).ahead,key)
  }
  const entrance={room,x:12,z:3.6,yaw:-Math.PI/2}
  assert.deepEqual(survey(entrance),{left:'bay2',right:'bay19',ahead:'earthPrint',behind:'fromPhotos'})
  // Same heading along the aisle. A fold in the wall now hides the end print.
  assert.notEqual(survey({...entrance,x:22,z:6.5}).ahead,'earthPrint')
})

test('all twelve descent photographs are addressable from the aisle',()=>{
  const room='The Descent',pitch=Math.atan2(3.385-1.64,4.73)
  const west=['39601','39600','39370','39817','5396','5531']
  const east=['6574','6565','5449','5454','5923','6642']
  for(let i=0;i<6;i++){
    const pose={room,x:0,z:-13.032-3.35*i,yaw:Math.PI/2,pitch}
    assert.equal(survey(pose).ahead,'wall'+west[i])
    assert.equal(survey({...pose,yaw:-Math.PI/2}).ahead,'wall'+east[i])
  }
  assert.deepEqual(survey({room,x:0,z:-16.382,yaw:0}),
    {left:'wall39600',right:'wall6565',ahead:'horizon',behind:'fromDescent'})
})

test('all 52 dial positions are reachable by sight, including the six silent ones, never through the drum',()=>{
  const room='The First Step'
  let silent=0
  for(let i=0;i<52;i++){
    const angle=(i-24)*Math.PI/26
    const x=-17.6+6.4*Math.cos(angle),z=3.6-6.4*Math.sin(angle)
    const view=survey({room,x,z,yaw:Math.PI/2+angle})
    assert.equal(view.ahead,'dial'+i)
    if(landmarks[view.ahead].facts[0].includes('no sample'))silent++
    for(const id of Object.values(view).filter(Boolean)){
      const p=landmarks[id]
      if(id==='fromStep')continue
      assert.ok((x-p.x)*(p.x+17.6)+(z-p.z)*(p.z-3.6)>=-1e-8,id)
    }
    if(i===24)assert.equal(view.behind,'fromStep')
    if(i===50)assert.ok(!Object.values(view).includes('fromStep'))
  }
  assert.equal(silent,6)
})

test('every reference has evidence and an accepted route, invalid inputs never invent a bearing',()=>{
  const route=createRoute({body:{pose:()=>hub,passable:()=>true,assist(){}}})
  for(const [id,p] of Object.entries(landmarks)){
    assert.ok(p.name&&p.room&&[p.x,p.y,p.z].every(Number.isFinite),id)
    assert.ok(p.facts.length>=2&&p.facts.every(line=>typeof line==='string'&&line.length>0),id)
    assert.ok(route.lead(p.stop,'point'),id)
  }
  for(const bad of [{room:'__proto__'},{x:NaN},{yaw:Infinity},{pitch:null},{z:'3.6'}]){
    assert.deepEqual(survey({...hub,...bad}),empty)
  }
  assert.equal(landmarks.constructor,undefined)
  assert.deepEqual(survey(),empty)
})
