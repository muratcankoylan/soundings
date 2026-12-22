import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Box3,Group,Matrix4,Vector3} from 'three'
import {architecture,studyHeader} from '../walk/lab/stage.js'
import {passage} from '../walk/passage.js'
import {returnWall} from '../walk/return.js'

// Inspect the actual geometry, including individual instances in metal batches.
function bounds(root,material){
  const boxes=[]
  root.traverse(mesh=>{
    if(mesh.material!==material)return
    if(!mesh.isInstancedMesh){boxes.push(new Box3().setFromObject(mesh));return}
    mesh.geometry.computeBoundingBox()
    for(let i=0;i<mesh.count;i++){
      const matrix=new Matrix4()
      mesh.getMatrixAt(i,matrix)
      boxes.push(mesh.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld)))
    }
  })
  return boxes
}

test('Investigations walls meet, lamps hang from the ceiling and entrances clear adjacent prints',async t=>{
  const gradient=()=>({addColorStop(){}})
  const ctx={createLinearGradient:gradient,createRadialGradient:gradient,fillRect(){},scale(){},
    save(){},restore(){},translate(){},rotate(){},beginPath(){},arc(){},clip(){},stroke(){},fill(){},
    moveTo(){},lineTo(){},strokeRect(){},fillText(){}}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  globalThis.Image=class {async decode(){}}
  t.after(()=>{delete globalThis.document;delete globalThis.Image})
  const hash=createHash('sha256').update('tile').digest('hex')
  t.mock.method(globalThis,'fetch',async()=>new Response('tile'))
  const room=new Group()
  const kit=await architecture(room,new Proxy({},{get:()=>hash}))
  room.updateMatrixWorld(true)
  const walls=bounds(room,kit.stone)
  const sides=walls.filter(w=>w.max.z-w.min.z>12)
  assert.equal(sides.length,2)
  for(const side of sides){
    assert.equal(walls.filter(w=>w!==side&&w.intersectsBox(side)).length,2)
  }
  const ceiling=bounds(room,kit.black).find(b=>b.min.y>6)
  const brass=bounds(room,kit.brass)
  for(const bay of Object.values(kit.groups)){
    const metal=brass.filter(b=>Math.abs((b.min.x+b.max.x)/2-bay.position.x)<6.5)
    const fixtures=metal.filter(b=>b.min.y>5.8&&b.max.x-b.min.x>2)
    assert.equal(fixtures.length,5)
    const header=new Box3().setFromObject(studyHeader(bay,100,10).mesh)
    for(const lamp of fixtures){
      assert.ok(lamp.min.y>header.max.y)
      assert.equal(metal.filter(b=>b.intersectsBox(lamp)&&b.intersectsBox(ceiling)).length,2)
    }
  }
  const print={image:{width:1,height:1}}
  returnWall(room,kit,{portrait:print,pages:[print,print],register:Array(5).fill(print)})
  room.updateMatrixWorld(true)
  const mounts=bounds(room,kit.black).filter(b=>b.min.z>10)
  assert.equal(mounts.length,10)
  for(const mount of mounts)assert.ok(walls.some(wall=>wall.intersectsBox(mount)))
  const hall=passage(new Group(),kit,()=>{})
  hall.updateMatrixWorld(true)
  const trim=bounds(hall,kit.brass),cases=bounds(hall,kit.black)
  const sign=hall.getObjectByName('doorLab')
  // The nearest receiver upright in relay.js is scaled with the entire bank.
  const inside=(3.32-1.148-.026)*.79
  const frame=trim.find(b=>b.containsPoint(new Vector3(0,sign.position.y,sign.position.z+.06)))
  assert.ok(frame.max.x<inside&&frame.min.x>-inside)
  const receiver=(2.51-.85/2)*.79
  for(const b of [...cases,...bounds(hall,kit.stone)]){
    if(b.min.z<7.953&&b.max.z>7.767&&b.min.y<2.613){
      assert.ok(b.max.x<receiver&&b.min.x>-receiver)
    }
  }
  const transoms=hall.children.filter(m=>m.name.endsWith(' · transom'))
  assert.equal(transoms.length,2)
  for(const panel of transoms){
    const p=panel.position.clone()
    p.x+=Math.sign(p.x)*.01
    assert.ok(cases.some(b=>b.containsPoint(p)&&Math.max(b.max.x,-b.min.x)>=7.86))
  }
})
