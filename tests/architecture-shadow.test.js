import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Group,Matrix4,Vector3} from 'three'
import {fitShadow} from '../walk/room.js'
import {worktops} from '../walk/reading.js'
import {relay} from '../walk/relay.js'

const {layout}=JSON.parse(readFileSync(new URL('../museum/room/room.json',import.meta.url)))
const {parts}=worktops(layout)
const fitted=fitShadow(structuredClone(parts))
const bounds=b=>new Box3().setFromCenterAndSize(new Vector3(...b.p),new Vector3(...b.d))
const boxes=name=>fitted.filter(b=>b.name===name).map(bounds)

test('Shadow keeps its lights and visitor boundaries while routing trays around exhibits',()=>{
  const fixed=b=>b.solid||b.mat==='emitter'
  assert.deepEqual(fitted.filter(fixed),parts.filter(fixed))
  const trays=boxes('Service tray'),wires=boxes('Signal wire')
  assert.equal(trays.length,4)
  assert.equal(wires.length,4)
  for(const tray of trays){
    assert.equal(wires.filter(w=>w.intersectsBox(tray)).length,1)
    for(const beam of boxes('Web'))assert.ok(beam.min.z<tray.max.z&&beam.max.z>tray.min.z)
  }
  for(const part of fitted){
    if(part.name==='Service tray'||part.name==='Signal wire')continue
    const box=bounds(part)
    for(const run of [...trays,...wires])assert.ok(!box.intersectsBox(run),part.name)
  }
})

test('trim, lights and rails meet their supports on both sides of Shadow',()=>{
  for(const [name,seat,support] of [
    ['Side threshold','Threshold channel','Track lintel'],
    ['Splayed jamb','Jamb cap','Exit head'],
    ['Door head','Head lining','Exit head'],
    ['Door edge','Jamb channel','Sound lock'],
    ['Reveal trim','Reveal angle','Splayed jamb'],
    ['Reflector','Reflector mount','Lower flange'],
    ['Light table inspection','Inspection channel','Light table hood'],
    ['Projection mask','Hanging rail','Image wall'],
    ['Lintel beam','Lintel bearer','Hanging rail']
  ]){
    const fixtures=boxes(name)
    assert.ok(fixtures.length,name)
    for(const fixture of fixtures){
      assert.ok(boxes(seat).some(s=>s.intersectsBox(fixture)&&boxes(support).some(b=>b.intersectsBox(s))),name)
    }
  }
  for(const fin of boxes('Acoustic fin')){
    assert.equal(Math.max(-fin.min.x,fin.max.x),8)
    for(const solid of [...boxes('Column'),...boxes('Lower flange')])assert.ok(!fin.intersectsBox(solid))
  }
})

test('all sixteen receivers stand on the floor and all six wall panels clear the overhead runs',async t=>{
  const ctx={save(){},translate(){},restore(){},fillRect(){},strokeRect(){},fillText(){},
    measureText:()=>({width:1}),createLinearGradient:()=>({addColorStop(){}})}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  t.after(()=>{delete globalThis.document})
  const levels={}
  t.mock.method(globalThis,'fetch',async path=>{
    const stops={},media={}
    for(let i=0;i<8;i++){
      const audio='radio-'+(path==='/journey'?1:2)+'-0-0-'+i
      stops[audio]={audio,reviewed:[],interpretation:'Test'}
      media[audio]={start:i,end:i+1,sha256:audio}
      levels[audio]={source:audio,peaks:Array(184).fill(0)}
    }
    return Response.json({stops,media})
  })
  const scene=new Group(),print={image:{width:1,height:1}},scan={diff:null,nor_gl:null}
  await relay(scene,{levels,media:{surfaces:{metal:scan,wood:scan},pages:[print,print],register:Array(5).fill(print)}})
  const bodies=[],runs=[...boxes('Service tray'),...boxes('Signal wire')]
  scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return
    mesh.geometry.computeBoundingBox()
    for(let i=0;i<mesh.count;i++){
      const matrix=new Matrix4()
      mesh.getMatrixAt(i,matrix)
      const body=mesh.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld))
      for(const run of runs)assert.ok(!body.intersectsBox(run))
      bodies.push(body)
    }
  })
  assert.equal(bodies.filter(b=>Math.abs(b.min.y)<1e-6).length,16)
  assert.equal(bodies.filter(b=>b.min.y>2.6&&Math.abs(b.max.z-8)<1e-6).length,6)
})
