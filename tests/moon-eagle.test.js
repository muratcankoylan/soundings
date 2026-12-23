// Eagle's lower stage, built alone and without a browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {steps} from '../walk/moon/lander-lower.js'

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
