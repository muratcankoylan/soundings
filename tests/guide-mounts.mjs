// After the Pages build. Run node tests/guide-mounts.mjs [_site].
// Exercise the installed gallery meshes, collision bounds and picker without
// WebGL. Only canvas lettering, image decoding and input devices are stubbed.
import assert from 'node:assert/strict'
import {root,win} from './installed-museum.mjs'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {OBB} from 'three/addons/math/OBB.js'
import {body} from '../walk/body.js'
import {createRoute} from '../walk/guide-route.js'
import {createAtlas} from '../walk/guide-atlas.js'

const study=JSON.parse(readFileSync(new URL('lab/data.json',root)))
const canvas=Object.assign(new EventTarget(),{ownerDocument:document,style:{}})
const camera=new T.PerspectiveCamera()
camera.position.set(0,1.64,3.6)
const {photographs}=await import(new URL('photographs.js',root))
const vault=await photographs(T)
checkReels(vault)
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
checkCarriages(vault)
walker.dispose()
vault.dispose()
console.log('Gallery camera verified',{mounts:rows.length,maxAngleRadians:maxAngle,minMarginMetres:minMargin})

function checkCarriages(vault){
  // The outer columns give the two extreme positions of the rising easel.
  // Its four corners must pass through the flat black slot, clear of the lip.
  const track=vault.root.getObjectByName('Gallery carriage track')
  const down=new T.Vector3(0,-1,0)
  for(let i=0;i<rows.length;i++){
    if(i%40!==0&&i%40!==39)continue
    assert.ok(vault.use({photo:true,index:i,id:rows[i].id}))
    vault.easel.updateWorldMatrix(true,false)
    for(const x of [-1.07,1.07])for(const z of [-.108,.086]){
      const corner=new T.Vector3(x,0,z).applyMatrix4(vault.easel.matrixWorld)
      ray.set(corner,down)
      const [hit]=ray.intersectObject(track,false)
      assert.ok(Math.abs(hit?.point.y-.045)<1e-5,`Carriage for ${rows[i].frame} misses its slot`)
    }
    vault.withdraw()
    vault.update(0,camera)
  }
}

function checkReels({root,stats}){
  const mesh=root.getObjectByName('Gallery structure')
  const {suspension}=mesh.userData
  assert.equal(suspension.length,4)
  assert.equal(stats.overheadCopies,480)
  mesh.geometry.computeBoundingBox()
  const unit=mesh.geometry.boundingBox
  const parts=Array.from({length:mesh.count},(_,i)=>{
    const m=new T.Matrix4()
    mesh.getMatrixAt(i,m)
    return {i,bounds:unit.clone().applyMatrix4(m),box:new OBB().fromBox3(unit).applyMatrix4(m)}
  })
  const roof=parts.find(({bounds:b})=>b.min.y>11 && b.max.z-b.min.z>47)
  const ceiling=roof.bounds.min.y
  const clearance=.12,tolerance=1e-5
  for(const [index,{first,end}] of suspension.entries()){
    // The ceiling is the one intended building contact. Test each reel
    // against every other reel as well as the cases, shoes and ribs.
    const other=parts.filter(p=>p!==roof&&(p.i<first||p.i>=end))
    let feet=0
    for(const {i,box,bounds} of parts.slice(first,end)){
      assert.ok(bounds.min.y>=4.95&&bounds.max.y<=ceiling+tolerance,`Reel ${index+1}, part ${i} out of bounds`)
      if(Math.abs(bounds.max.y-ceiling)<tolerance)feet++
      const padded=box.clone()
      padded.halfSize.addScalar(clearance)
      // A rotated corner can move by sqrt(3) times the padding.
      const broad=bounds.clone().expandByScalar(Math.sqrt(3)*clearance)
      for(const obstacle of other){
        if(!broad.intersectsBox(obstacle.bounds))continue
        assert.ok(!padded.intersectsOBB(obstacle.box),
          `Reel ${index+1}, part ${i} within ${clearance} m of structure ${obstacle.i}`)
      }
    }
    assert.equal(feet,6,`Reel ${index+1} ceiling plates`)
  }
}
