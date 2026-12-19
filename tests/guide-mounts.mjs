// Optional, after the local Pages build. Run node tests/guide-mounts.mjs [_site].
// Exercise the installed gallery meshes, collision bounds and picker without
// WebGL. Only canvas lettering, image decoding and input devices are stubbed.
import assert from 'node:assert/strict'
import {resolveObjectURL} from 'node:buffer'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as T from 'three'
import {body} from '../walk/body.js'
import {createRoute} from '../walk/guide-route.js'
import {createAtlas} from '../walk/guide-atlas.js'

const root=pathToFileURL(resolve(process.argv[2]||'_site','museum')+'/')
const study=JSON.parse(readFileSync(new URL('lab/data.json',root)))
globalThis.fetch=async input=>{
  const file=new URL(input,root)
  assert.ok(file.href.startsWith(root.href),file.href)
  return new Response(readFileSync(file))
}
globalThis.Image=class {
  async decode(){
    // The vault verifies the JPEG digest. Read its dimensions from the frame header.
    const bytes=Buffer.from(await resolveObjectURL(this.src).arrayBuffer())
    const header=bytes.indexOf(Buffer.from([255,192]))
    const at=header<0?bytes.indexOf(Buffer.from([255,194])):header
    assert.ok(at>0)
    this.naturalWidth=bytes.readUInt16BE(at+7)
    this.naturalHeight=bytes.readUInt16BE(at+5)
  }
}
const win=Object.assign(new EventTarget(),{matchMedia:()=>({matches:false})})
globalThis.document=Object.assign(new EventTarget(),{defaultView:win,
  createElement:()=>({getContext:()=>({fillRect(){},fillText(){},measureText:()=>({width:0})})})})
const canvas=Object.assign(new EventTarget(),{ownerDocument:document,style:{}})
const camera=new T.PerspectiveCamera()
camera.position.set(0,1.64,3.6)
const {photographs}=await import(new URL('photographs.js',root))
const vault=await photographs(T)
vault.asked.study=study
// The transform in crossing.js places the entrance across Shadow's central aisle.
vault.root.position.set(8,0,3.6)
vault.root.rotation.y=-Math.PI/2
vault.root.updateMatrixWorld(true)
vault.update(0,camera)
const walker=body(T,camera,canvas,{gamepad:false,reduced:false,constrain:vault.constrain})
const atlas=createAtlas(vault),route=createRoute({body:walker,atlas})
const ray=new T.Raycaster(),dt=1/24
const rows=vault.asked.rows
assert.equal(rows.length,1361)
let maxAngle=0,minMargin=Infinity
for(const [i,row] of rows.entries()){
  const p=atlas.find(row.frame),s=study.atlas.shelves[i]
  assert.equal(p.id,row.id)
  for(const [mode,index] of [['image',s.image[0]],['title',s.mixed[0]],['match',row.partner],['next',s.next?.[0]]]){
    const peer=atlas.neighbour(p,mode)
    assert.equal(peer?.index,index,row.frame+' '+mode)
    if(peer){
      const evidence=atlas.evidence(p,peer)
      assert.ok(evidence,row.frame+' '+mode+' missing ranks')
      if(mode==='image'||mode==='title')assert.equal(evidence[mode],1)
      if(mode==='match'&&row.reason==='overlap')assert.equal(evidence.points,row.support)
    }
  }
  assert.ok(route.lead('photographs','walk',p),row.frame)
  for(let frame=0;frame<60/dt&&route.snapshot().state==='moving';frame++){
    route.update(dt)
    walker.update(dt)
  }
  assert.equal(route.snapshot().state,'arrived',row.frame)
  camera.updateMatrixWorld(true)
  ray.setFromCamera({x:0,y:0},camera)
  const hit=vault.pick(ray)
  assert.equal(hit?.id,row.id,row.frame+' at '+JSON.stringify(walker.pose()))
  const {point,normal}=vault.point(i)
  const err=ray.ray.at(hit.distance,new T.Vector3()).sub(point)
  const half=(i===1360?7.89:.383)/2
  const dx=Math.abs(err.x*normal.z-err.z*normal.x)
  minMargin=Math.min(minMargin,half*Math.min(1,row.w/row.h)-dx,half*Math.min(1,row.h/row.w)-Math.abs(err.y))
  maxAngle=Math.max(maxAngle,ray.ray.direction.angleTo(point.sub(camera.position)))
}
assert.ok(minMargin>0&&maxAngle<.03)
walker.dispose()
vault.dispose()
console.log('Gallery camera verified',{mounts:rows.length,maxAngleRadians:maxAngle,minMarginMetres:minMargin})
