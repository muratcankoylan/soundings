// Eagle's lower stage, built alone and without a browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {steps} from '../walk/moon/lander-lower.js'
import {toEagle,pose as eagle} from '../walk/moon/lander.js'
import {poses} from '../walk/moon/poses.js'
import {sky} from '../walk/moon/ephemeris.js'

function stage(quality){
  const pen=()=>new Proxy({},{get:(o,k)=>o[k]??(k==='measureText'?()=>({width:10}):/Gradient/.test(String(k))?()=>({addColorStop(){}}):()=>{}),set:(o,k,v)=>(o[k]=v,true)})
  const before=globalThis.document,group=new T.Group(),uniforms=new Proxy({},{get:()=>({value:null})})
  globalThis.document={createElement:()=>({getContext:pen})}
  try{
    for(const _ of steps({T,group,quality,reduced:false,renderer:{capabilities:{getMaxAnisotropy:()=>1}},ground:{height:()=>0},regolith:{uniforms},
      sun:{light:new T.Vector3(),direction:new T.Vector3(1,.2,0),touch(){},uniforms},matter:look=>new T.MeshStandardMaterial(look),patch:m=>m,
      foil:name=>new T.MeshStandardMaterial({name}),at:(x,y,z)=>new T.Vector3(x,y,z)}));
  }finally{globalThis.document=before}
  return group
}
test('the gold sleeves on the ladder leg hang straight, as in AS11-40-5917, and are creased all the same',()=>{
  const p=stage('medium').getObjectByName('pad_gold').geometry.attributes.position,all=[]
  for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i);if(v.z>Math.abs(v.x))all.push(v)}
  // The line through the middle of the leg, from its lowest points to its highest.
  all.sort((a,b)=>a.y-b.y);const n=Math.round(all.length*.08),middle=list=>list.reduce((a,b)=>a.add(b),new T.Vector3()).divideScalar(list.length)
  const low=middle(all.slice(0,n)),way=middle(all.slice(-n)).sub(low),long=way.length();way.normalize()
  const parts=Array.from({length:9},()=>[])
  for(const v of all){const d=v.sub(low),s=d.dot(way);parts[Math.max(0,Math.min(8,Math.floor(s/long*9)))].push(d.addScaledVector(way,-s).length())}
  const thick=parts.filter(q=>q.length>20).map(q=>q.reduce((a,b)=>a+b,0)/q.length),radii=parts.flat().sort((a,b)=>a-b),at=q=>radii[Math.floor(q*(radii.length-1))]
  assert.ok(thick.length>5&&Math.max(...thick)-Math.min(...thick)<.013,'thick and thin along the leg: '+thick.map(v=>(v*1000).toFixed(0)))
  assert.ok(at(.95)-at(.05)>.012,'a smooth pipe: '+(at(.95)-at(.05)))
})
const shot=id=>poses.find(p=>p.id==='as11-40-'+id)
test('the Sun shines through the left leg where AS11-40-5850 and 5871 show lit soil in its shadow',()=>{
  // As the Sun sees her, every place of Eagle is so many metres to the south and so many up,
  // both across its rays. First places with lit soil behind them: beside the struts, right
  // under the lower rod, and both halves between the crossing rods and the body. Then dark ones:
  // the side struts toward the back and toward the ladder.
  const ray=new T.Raycaster(),parts=stage('medium').children.filter(m=>m.isMesh&&m.name!=='soil'&&m.name!=='lid')
  for(const m of parts)m.material.side=T.DoubleSide
  for(const [id,lit,dark] of [
    ['5850',[[2.935,.875],[1.985,.735],[2.385,.885],[2.155,.855]],[[3.055,.665],[2.785,1.215]]],
    ['5871',[[2.765,.895],[1.985,.735],[2.495,1.235],[2.135,.885]],[[3.055,.665],[2.785,1.215]]]]){
    const {azimuth,elevation}=sky(shot(id).t).sun,[az,el]=[azimuth,elevation].map(v=>v*Math.PI/180),flat=Math.cos(el),sun=[Math.sin(az)*flat,Math.sin(el),-Math.cos(az)*flat]
    const south=[Math.cos(az),0,Math.sin(az)],up=[-Math.sin(az)*Math.sin(el),flat,Math.cos(az)*Math.sin(el)]
    const met=([a,b])=>{
      const from=[0,1,2].map(i=>a*south[i]+b*up[i]+9*sun[i]),o=new T.Vector3(...toEagle(...from)),way=new T.Vector3(...toEagle(...from.map((v,i)=>v-sun[i]))).sub(o)
      ray.set(o,way.normalize());return ray.intersectObjects(parts).map(h=>h.object.name)
    }
    for(const place of lit)assert.deepEqual(met(place),[],id+' shows sunlight at '+place)
    for(const place of dark)assert.ok(met(place).length,id+' shows a rod at '+place)
  }
})
test('at the knees and at the main struts the side struts end where the photographs show it',()=>{
  // A pale ring sits at each end of their sleeves. Leg (left, rear, right), side, end, and
  // the middle of that ring in a photograph.
  const rings=stage('medium').getObjectByName('panel_pale').geometry.attributes.position,all=[]
  for(let i=0;i<rings.count;i++)all.push(new T.Vector3().fromBufferAttribute(rings,i))
  const own=[null,([x,y,z])=>[-z,y,x],([x,y,z])=>[-x,y,-z],([x,y,z])=>[z,y,-x]]
  for(const [id,leg,side,end,u,v] of [
    ['5927',1,1,'strut',323,709.5],['5927',1,1,'knee',406,699],['5928',1,1,'strut',617,650],['5928',1,1,'knee',696,636.7],['5929',1,1,'strut',63,627.5],['5929',1,1,'knee',154,618],['5927',1,-1,'knee',293.5,695],
    ['5914',2,1,'strut',700,541.7],['5914',2,1,'knee',754,534],['5927',2,-1,'strut',817.3,700.5],['5927',2,-1,'knee',729.2,692.5],['5928',2,-1,'strut',1129.6,626.1],['5928',2,-1,'knee',1031.9,619.7],
    ['5914',3,-1,'strut',1121,550.2],['5915',3,-1,'strut',680.5,554.5],['5870',3,1,'strut',927,443],['5870',3,1,'knee',1071,428]]){
    const near=all.filter(p=>{const [x,y,z]=own[leg](p.toArray());return x*side>0&&y>1.05&&y<1.45&&(end==='knee'?z>2.6&&z<3.05:z>3.05&&z<3.8)})
    assert.ok(near.length>15,'no ring: '+[leg,side,end])
    const at=near.reduce((a,b)=>a.add(b),new T.Vector3()).divideScalar(near.length),pose=shot(id)
    const from=at.clone().applyMatrix4(eagle(T)).sub(new T.Vector3(...pose.position)).applyQuaternion(new T.Quaternion(...pose.quaternion).invert()),k=pose.focal/-from.z
    const off=Math.hypot(pose.centre[0]+k*from.x-u,pose.centre[1]-k*from.y-v)/k
    assert.ok(off<.07,id+' shows the ring '+(off*100).toFixed(1)+' cm away: '+[leg,side,end])
  }
})
test('the gold sleeves at the rear foot hang as thick as AS11-40-5925 and 5926 show them from two metres',()=>{
  // The upper one is 19 to 23 centimetres wide, the lower one 22 to 26.
  const p=stage('medium').getObjectByName('pad_gold').geometry.attributes.position,wide=(low,high)=>{
    const x=[];for(let i=0;i<p.count;i++)if(p.getZ(i)<-3.5&&p.getY(i)>low&&p.getY(i)<high)x.push(p.getX(i))
    return Math.max(...x)-Math.min(...x)
  }
  const upper=wide(.74,.92),lower=wide(.47,.6)
  assert.ok(upper>.18&&upper<.24&&lower>upper&&lower<.27,'widths '+[upper,lower].map(v=>(v*100).toFixed(1)))
})
