import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {createGround} from '../walk/moon/ground.js'
import {FORMS,SHADE,TALLER,TURNS,castMap,createRocks,formMap} from '../walk/moon/rocks.js'
import {formOf,lumpsOn,shown,stonesOn} from '../walk/moon/stones.js'

const ground=createGround()

// One stone, half a metre wide, twenty metres to the west, with the Sun behind the visitor.
function lay(slope,elevation=10,s={x:-20,z:0,d:.5,yaw:0,wide:.8,tall:.6,sunk:.2,tone:1,shape:0,id:'a'}){
  const e=elevation*Math.PI/180,uniform=()=>({value:null})
  const sun={direction:new T.Vector3(Math.cos(e),Math.sin(e),0),tangent:Math.tan(e),uniforms:{moonSun:uniform(),moonSunTangent:uniform(),moonShare:uniform()}}
  const rocks=createRocks({T,sun,regolith:{uniforms:{}},ground:{height:x=>Math.max(0,-20-x)*slope},stones:{within:()=>[s]},quality:'low'})
  rocks.update(0,0)
  const shadows=rocks.group.children.filter(m=>m.material.blending===T.CustomBlending),strips=shadows.find(m=>m.geometry.attributes.from),stones=rocks.group.children.filter(m=>!shadows.includes(m))
  return {strips,stones,shadows,long:strips.geometry.attributes.from.array[2],many:strips.geometry.instanceCount}
}
test('a stone is drawn after its own shadow, or the shadow lies across its foot',()=>{
  const {stones,shadows,many}=lay(0)
  assert.equal(many,1);assert.ok(stones.length>1);assert.equal(shadows.length,2,'those of the near stones and those of the far ones')
  for(const m of stones)for(const s of shadows){assert.ok(m.renderOrder>s.renderOrder);assert.equal(m.material.transparent,s.material.transparent);assert.ok(m.material.depthWrite&&!s.material.depthWrite)}
})
test('the shadow of a stone ends where the ground meets it',()=>{
  const high=.5*.6*.8*TALLER,level=high/Math.tan(10*Math.PI/180) // a stone stands a little higher than its measure
  assert.ok(Math.abs(lay(0).long-level)<.01)
  assert.ok(Math.abs(lay(.2).long-high/(Math.tan(10*Math.PI/180)+.2))<.01,'sooner on a wall that rises')
  assert.ok(Math.abs(lay(-.08).long-high/(Math.tan(10*Math.PI/180)-.08))<.05,'later on land that falls')
})

const land={height:(x,z)=>-.03*x+.01*z}
const outside=(list,quality='medium')=>{
  const uniform=()=>({value:null}),sun={direction:new T.Vector3(.97,.25,0).normalize(),tangent:.25,uniforms:{moonSun:uniform(),moonSunTangent:uniform(),moonShare:uniform()}}
  return createRocks({T,sun,regolith:{uniforms:{}},ground:land,stones:{within:()=>list},quality})
}
const far=Array.from({length:900},(_,i)=>{const a=i*2.39996,r=40+i%90;return {x:r*Math.sin(a),z:-r*Math.cos(a),d:.28+.2*(i%7)/7,yaw:a,wide:.8,tall:.5,sunk:.2,tone:1,shape:i%8,id:'far'+i}})
const eye=(heading,pitch=0,fov=60)=>{const c=new T.PerspectiveCamera(fov,16/9,.05,6000);c.position.set(0,1.6,0);c.rotation.set(pitch,-heading,0,'YXZ');c.updateMatrixWorld();return c}
test('of the far stones only those before the camera are drawn, and none of them is left out',()=>{
  const rocks=outside(far);rocks.update(0,0)
  const sees=new T.Vector3(),crowds=rocks.group.children.filter(m=>m.material.defines?.FAR)
  assert.equal(crowds.length,2,'the stones, and before them their shadows')
  for(const crowd of crowds)assert.equal(crowd.geometry.instanceCount,far.length)
  for(const crowd of crowds)for(let k=0;k<24;k++){
    const camera=eye(k*Math.PI/12),{geometry}=crowd;crowd.onBeforeRender(null,null,camera)
    const place=geometry.attributes.place,drawn=new Set()
    for(let i=0;i<geometry.instanceCount;i++)drawn.add(place.getX(i).toFixed(3)+','+place.getZ(i).toFixed(3))
    for(const s of far){
      sees.set(s.x,land.height(s.x,s.z),s.z).project(camera)
      if(Math.abs(sees.x)<1&&sees.z<1)assert.ok(drawn.has(Math.fround(s.x).toFixed(3)+','+Math.fround(s.z).toFixed(3)),'a stone in view is not drawn')
    }
    assert.ok(geometry.instanceCount<far.length*.5)
  }
  for(const crowd of crowds){crowd.onBeforeRender(null,null,eye(1,-1.2));assert.equal(crowd.geometry.instanceCount,far.length,'an eye that looks down may see any of them')}
  rocks.dispose()
})
test('stones, their shadows and the lumps of far soil follow the curve of the Moon, as the ground does',()=>{
  const rocks=outside(far)
  for(const m of rocks.group.children)assert.match(m.material.vertexShader,/dot\((p,p|world\.xz,world\.xz)\)\/3474800\.0/)
  rocks.dispose()
})
test('all stones and lumps in one view cost at most a hundred and fifty thousand triangles',()=>{
  const rocks=createRocks({T,sun:{direction:new T.Vector3(.97,.25,0).normalize(),tangent:.25,uniforms:{}},regolith:{uniforms:{}},ground,stones:stonesOn(ground),quality:'medium'})
  assert.ok(rocks.group.children.length<=9,'no more pieces of work for the graphics card than before')
  let most=0
  for(const [x,z] of [[0,0],[17,10],[-14,4],[-1.3,-12],[5,5]]){
    rocks.update(x,z)
    for(let k=0;k<12;k++){
      let sum=0;const camera=eye(k*Math.PI/6,0,50);camera.position.set(x,2,z);camera.updateMatrixWorld()
      for(const m of rocks.group.children){m.onBeforeRender(null,null,camera);sum+=(m.geometry.instanceCount??0)*(m.geometry.index?.count??m.geometry.attributes.position.count)/3}
      most=Math.max(most,sum)
    }
  }
  assert.ok(most<150000,`${most} triangles`)
  rocks.dispose()
})
test('from forty metres on there lies as much as the photographs show: much in the north-east, little in the west',()=>{
  const all=stonesOn(ground).within(0,0,130,.11).filter(s=>!s.id.startsWith('photo')&&!s.id.startsWith('block')),per=(low,high)=>{
    let n=0
    for(const s of all){const r=Math.hypot(s.x,s.z),a=(Math.atan2(s.x,-s.z)*180/Math.PI+360)%360;if(r>45&&r<130&&a>=low&&a<high)n++}
    return n/((130**2-45**2)*Math.PI*(high-low)/360)*1000
  }
  // Fragments wider than eleven centimetres on a thousand square metres.
  const east=per(15,165),west=per(225,315)
  assert.ok(east>120&&east<300,`${east} in the east`);assert.ok(west>8&&west<60,`${west} in the west`)
})
test('no lump of far soil is so wide that a photograph would show it by itself',()=>{
  const list=lumpsOn().within(0,0);assert.ok(list.length>1500)
  for(const s of list){assert.ok(s.d<=shown(s.x,s.z)+1e-9);assert.ok(s.many>0&&s.many<=1)}
})

// How stones look (docs/tranquility.md): these would be lost without anybody seeing it in the numbers of the other tests.
const map=formMap(),casts=castMap(map),outline=(f,t)=>[...casts.subarray((f*TURNS+t)*16,(f*TURNS+t)*16+16)]
const points=f=>Array.from({length:642},(_,k)=>[...map.data.subarray((f*map.wide+k)*4,(f*map.wide+k)*4+3)])
const ways=f=>Array.from({length:642},(_,k)=>[...map.data.subarray(((f+FORMS)*map.wide+k)*4,((f+FORMS)*map.wide+k)*4+3)])
test('every form of a stone is broken rock: from no side a pyramid, and none as smooth as an egg',()=>{
  for(let f=0;f<FORMS;f++){
    const p=points(f),n=ways(f)
    let mean=0,turn=0,many=0
    for(let t=0;t<12;t++){
      // How wide it is near its top, over the whole width that stands above the soil.
      const a=t*Math.PI/12,span=low=>{const v=p.filter(q=>q[1]>low).map(q=>q[0]*Math.cos(a)+q[2]*Math.sin(a));return Math.max(...v)-Math.min(...v)},top=span(.36)/span(-.2)
      assert.ok(top>.39,`form ${f} is a pyramid: ${top}`);mean+=top/12
    }
    assert.ok(mean>.5&&mean<.85,`form ${f}: ${mean}`)
    // An egg looks everywhere straight away from its middle.
    p.forEach((q,k)=>{if(q[1]>-.1){const l=Math.hypot(...q);turn+=Math.acos(Math.min(1,q.reduce((s,v,i)=>s+v/l*n[k][i],0)));many++}})
    assert.ok(turn/many*180/Math.PI>12,`form ${f} is an egg: ${turn/many*180/Math.PI} degrees`)
  }
})
test('coming nearer, a stone keeps its form: a coarser one uses the first points of a finer one',()=>{
  const rocks=outside(far);rocks.update(0,0)
  const near=rocks.group.children.filter(m=>!m.material.defines?.AWAY&&m.geometry.attributes.look).map(m=>m.geometry.attributes.position)
  assert.deepEqual(near.map(p=>p.count).sort((a,b)=>a-b),[42,162,642])
  for(const p of near)for(let k=0;k<p.count;k++)assert.equal(p.getX(k),k)
  rocks.dispose()
})
test('the shadow of a stone is the outline of that very stone, as the Sun sees it',()=>{
  for(let f=0;f<FORMS;f++)for(let t=0;t<TURNS;t++){
    assert.equal(Math.max(...outline(f,t)),255)
    assert.deepEqual(outline(f,(t+TURNS/2)%TURNS),outline(f,t).reverse(),'seen from behind it is the same the other way round')
  }
  let own=0,wrong=0
  for(let i=0;i<24;i++){
    const s={x:-20,z:0,d:.5,yaw:i*.7,wide:.6+.05*(i%9),tall:.6,sunk:.2,tone:.9+.01*i,shape:i,id:'a'+i},size=lay(0,10,s).strips.geometry.attributes.size
    const row=Math.floor(size.getY(0)*FORMS*TURNS),c=Math.cos(s.yaw),n=Math.sin(s.yaw),seen=Array(16).fill(0)
    // The stone turned as the card turns it, and looked at from the east, where the Sun stands.
    for(const [x,y,z] of points(formOf(s))){const k=Math.min(15,Math.max(0,Math.floor(((x*n-z*s.wide*c)*s.d/size.getX(0)+.5)*16)));seen[k]=Math.max(seen[k],(y+.2)/.7*255)}
    const off=t=>outline(Math.floor(row/TURNS),(row+t)%TURNS).reduce((sum,v,k)=>sum+Math.abs(v-seen[k])/16,0)
    assert.equal(Math.floor(row/TURNS),formOf(s));own+=off(0);wrong+=off(4)
  }
  assert.ok(own<wrong*.6,`${own} against ${wrong} for one that is turned`)
})
test('the dark side of a stone is as dark as its shadow, and none is lighter than the soil in the shade',()=>{
  const soil=+fs.readFileSync(new URL('../walk/moon/regolith.js',import.meta.url),'utf8').match(/float bounce=(\.\d+)\+/)[1]*6
  assert.ok(SHADE<=soil*1.01,`${SHADE} against ${soil}`)
  const {strips,stones,shadows}=lay(0),side=(SHADE/2.6).toFixed(5)
  for(const m of shadows)assert.ok(m.material.fragmentShader.includes(`sunLight*(${SHADE}*min(1.,4.*moonSun.y)`))
  for(const m of stones){
    assert.ok(m.material.fragmentShader.includes(`float bounce=${side}*`),'at its foot')
    assert.ok(m.material.fragmentShader.includes(`bounce=mix(${side}*min(1.,4.*moonSun.y)`),'in the shadow of the land: nobody sees a stone in the black of a crater')
  }
  assert.ok(strips)
})
test('the rocks on the floor of Little West are one low broken ridge, and no row of pins',()=>{
  const all=stonesOn(ground).within(73,-4,()=>12).filter(s=>s.id.startsWith('block')),high=s=>s.d*s.tall*(1-s.sunk)
  assert.ok(all.length>350,`${all.length}`)
  for(const s of all){assert.ok(s.sunk>.33&&s.sunk<.66);assert.ok(s.d>1.3*high(s),`${s.id} stands`);assert.ok(high(s)<.6)}
  assert.ok(all.filter(s=>s.d>.4).length>=15,'large ones');assert.ok(all.filter(s=>s.d<.2).length>150,'and rubble between them')
})
