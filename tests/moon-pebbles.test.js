import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {createGround} from '../walk/moon/ground.js'
import {createRocks} from '../walk/moon/rocks.js'
import {farther,formOf,pebbles,seedOf,shown,stoneShape,stonesOn,surveyed} from '../walk/moon/stones.js'
import {create as createThrow,MOST} from '../walk/moon/throw.js'

const ground=createGround(),stones=stonesOn(ground)
const near=stones.within(0,0,()=>26)

test('the small stones round Eagle are the ones that the photographs show, and the list is short',()=>{
  assert.ok(readFileSync(new URL('../walk/moon/pebbles.js',import.meta.url)).length<=16000)
  // Each of them was looked at. Before that there were 3330, and every second one could not be told from a clod or a boot print.
  assert.ok(pebbles.length>1200&&pebbles.length<2500,`${pebbles.length} of them`)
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
  const crowd=rocks.group.children.filter(m=>m.material.defines?.FAR)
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
        const {data,offset}=m.geometry.attributes.place,{array,stride}=data,first=offset/stride,many=m.geometry.instanceCount,soil=!m.geometry.attributes.more,far=m.material.defines.AWAY,drawn=new Set()
        if(!data.updateRanges[0].count)continue
        for(let i=first;i<first+many;i++)drawn.add(`${array[i*stride]},${array[i*stride+(soil?1:2)]}`)
        for(let i=0;i<data.updateRanges[0].count/2/stride;i++){
          const o=i*stride,px=soil?array[o]+array[o+2]/2:array[o],pz=soil?array[o+1]+array[o+2]/2:array[o+2]
          if(Math.hypot(px-ex,pz-ez)<(soil?15:far?1.9:.2))continue
          point.set(px,soil?ground.height(px,pz):array[o+1],pz).applyMatrix4(eye.matrixWorldInverse)
          if(point.z>-.05)continue
          point.applyMatrix4(eye.projectionMatrix)
          if(Math.abs(point.x)<1&&Math.abs(point.y)<1)assert.ok(drawn.has(`${array[o]},${array[o+(soil?1:2)]}`),`${soil?'soil':'stone'} at ${px.toFixed(2)} ${pz.toFixed(2)} from ${ex.toFixed(2)} ${ez.toFixed(2)}, turned ${eye.rotation.x.toFixed(2)}`)
        }
        if(far)share.push(many/(data.updateRanges[0].count/2/stride))
      }
    }
  }
  assert.ok(share.reduce((a,b)=>a+b)/share.length<.6,'most of what lies behind the visitor is left out')
  rocks.dispose()
})
test('a measured stone can be picked up and thrown, nobody calls it made up, and its place stays empty',()=>{
  const own=stonesOn(ground),one=n=>({value:n}),added=[],none=new T.Group()
  const hand=createThrow({T,ground,stones:own,rocks:{touch(){}},field:null,prints:{add:p=>added.push(p)},moving:new T.Group(),bare:none,film:{uniforms:{size:one(new T.Vector2(1280,800))}},
    sun:{direction:new T.Vector3(.97,.25,0).normalize(),uniforms:{moonSun:one(0)}},regolith:{uniforms:{eye:one(0),soil:one(0),sunLight:one(0)}}})
  const reach=s=>{const c=new T.PerspectiveCamera(55,1.6,.05,6000);c.position.set(s.x+.7,ground.height(s.x+.7,s.z)+1.2,s.z);c.lookAt(s.x,ground.height(s.x,s.z)+s.d*.2,s.z);c.updateMatrixWorld();return c}
  let real=0,ours=0
  for(const s of own.within(0,0,()=>20).filter((s,i)=>i%40===0&&s.d>.02&&s.d<MOST)){
    const t=hand.nearest(reach(s));if(!t)continue
    const known=t.id.startsWith('photographed');known?real++:ours++
    assert.equal(t.kind,known?'measured':'reconstructed');assert.equal(/made up/.test(t.source),!known,t.source)
  }
  assert.ok(real>20&&ours>5,`${real} measured, ${ours} made up`)
  const s=pebbles.find(s=>Math.hypot(s.x,s.z)<20&&s.d>.05&&s.d<.08&&hand.nearest(reach(s))?.id===s.id),eye=reach(s)
  assert.equal(hand.take(hand.nearest(eye)).id,s.id);assert.equal(added.length,1)
  // It keeps its form in the hand: only its edges are rougher there than those on the ground (rocks.js).
  const lay=stoneShape(seedOf(formOf(s)),3).position,held=hand.held.mesh.geometry.attributes.position.array
  assert.equal(held.length,lay.length);assert.ok(held.every((v,i)=>Math.abs(v-lay[i])<.08),'another stone came up')
  assert.ok(!own.within(s.x,s.z,1).some(q=>q.id===s.id))
  hand.release(eye,.7);for(let i=0;i<2400;i++)hand.update(1/60,{camera:eye,here:{x:eye.position.x,z:eye.position.z}})
  const [thrown]=hand.laid.values();assert.ok(thrown,'it came to rest');assert.equal(thrown.d,s.d);assert.ok(!thrown.id.startsWith('photographed'),'where it lies now nobody photographed it')
  assert.ok(own.gone.has(s.id)&&!own.within(s.x,s.z,.5).some(q=>q.id===s.id),'nothing grows back where it lay')
  hand.dispose()
})
// Where a camera of the crew stood, and which way from it a small stone is seen: AS11-40-…
const SIGHTS={
  5961:[[58.39,1.12,9.82],[[-0.9331,-0.2021,-0.2975],[-0.9013,-0.217,-0.375],[-0.9231,-0.185,-0.337],[-0.9378,-0.287,-0.1953],[-0.8901,-0.2705,-0.3669],[-0.9398,-0.2922,-0.1772]]],
  5883:[[-14.94,2.88,2.77],[[-0.4319,-0.2155,-0.8758],[-0.6067,-0.097,-0.789]]],
  5884:[[-14.75,2.86,2.76],[[-0.359,-0.2299,-0.9046]]],
  5891:[[-14.72,2.8,4.12],[[-0.1556,-0.1682,0.9734]]],
  5854:[[-6.11,1.92,1.46],[[-0.9408,-0.0584,0.3339],[-0.9118,-0.0974,0.399]]],
  5912:[[-0.99,1.31,-11.79],[[0.9145,-0.2151,-0.3426],[0.9436,-0.2115,-0.2546],[0.9516,-0.2298,-0.204],[0.9867,-0.1605,0.0257]]],
  5940:[[16.83,0.44,9.91],[[-0.6197,-0.1268,0.7745]]],
  5945:[[4.38,0.94,14.82],[[-0.2212,-0.1408,0.965]]],
  5939:[[16.97,0.43,10.12],[[-0.7071,-0.1243,0.6961]]],
  5934:[[17.51,0.44,9.6],[[0.3183,-0.1322,-0.9387]]],
  5933:[[17.21,0.46,9.48],[[-0.1929,-0.1292,-0.9727]]],
  5932:[[16.95,0.48,9.51],[[-0.5976,-0.1877,-0.7795]]],
  5938:[[17.28,0.43,10.16],[[-0.0007,-0.2173,0.9761]]],
  5931:[[16.82,0.46,9.7],[[-0.8535,-0.1746,-0.491]]]
}
test('the measured stones lie where the photographs show them, on the ground as it is today',()=>{
  // Whoever moves the land by ten centimetres moves a stone ten metres away by half a metre
  // on its sight. Then the finds of the survey have to be laid on the new ground.
  for(const [frame,[eye,ways]] of Object.entries(SIGHTS))for(const way of ways){
    let least=Infinity
    for(const s of pebbles){
      const p=[s.x-eye[0],ground.height(s.x,s.z)+s.d*.12-eye[1],s.z-eye[2]],along=p[0]*way[0]+p[1]*way[1]+p[2]*way[2]
      if(along>1&&along<16)least=Math.min(least,Math.hypot(...p.map((v,i)=>v-way[i]*along)))
    }
    assert.ok(least<.035,`${frame}: the nearest stone passes ${(least*100).toFixed(1)} cm beside the sight ${way}`)
  }
})
test('a stone in a small crater lies in the shade of its rim',()=>{
  // One of them shone in the black shade at the visitor's feet: the land was looked at from thirty centimetres on.
  const t=.2126,a=.9962,b=-.0872,sun={direction:new T.Vector3(a,t,b).normalize(),tangent:t,uniforms:{}},rocks=createRocks({T,sun,regolith:{uniforms:{}},ground,stones,quality:'medium'})
  let shaded=0
  for(const [x,z] of [[10,-6.5],[19,.6]]){
    rocks.update(x,z)
    for(const s of stones.within(x,z,()=>2)){
      if(s.d>.12||!s.sunAt)continue
      const y=ground.height(s.x,s.z),high=s.d*s.tall*(1-s.sunk);let up=-9
      for(let r=.06;r<4;r+=.015)up=Math.max(up,ground.height(s.x+a*r,s.z+b*r)-y-r*t)
      if(up>high){shaded++;assert.ok(s.up>high*.6,`${s.id}: the shade reaches ${up} m up, and we say ${s.up}`)}
    }
  }
  assert.ok(shaded>0)
})
test('no measured stone lies in a foot pad of Eagle or under the soil that it pushed aside',()=>{
  // That soil is a thing of its own (lander-lower.js), up to eight centimetres high at two of the pads. A small stone on the measured ground
  // would lie below it: nobody could see it, but a visitor could still pick it up.
  for(const [x,z,r] of [[-4.144,1.023,.47],[1.032,4.148,.47],[4.179,-1.033,.62],[-.978,-4.091,.62]])for(const s of pebbles)assert.ok(Math.hypot(s.x-x,s.z-z)>r,s.id)
})
