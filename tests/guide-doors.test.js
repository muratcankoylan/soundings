import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {rooms} from '../walk/guide-intent.js'
import {doors,galleryNames} from '../walk/guide-doors.js'
import {story} from '../walk/guide-story.js'
import {landmarks,survey,facingSign} from '../walk/guide-map.js'
import {passage} from '../walk/passage.js'

test('every physical exit shares its destination with the guide',()=>{
  const exits=Object.keys(landmarks).filter(id=>/^(door|from|passage)[A-Z]/.test(id))
  assert.deepEqual(Object.keys(doors).sort(),exits.sort())
  for(const [id,{room,stop,name}] of Object.entries(doors)){
    assert.equal(room,landmarks[id].room,id)
    assert.equal(stop,landmarks[id].stop,id)
    assert.equal(name,stop==='alarm'?'Investigations':rooms[stop],id)
  }
  assert.deepEqual(galleryNames,{time:rooms.alarm,voice:rooms.tapes,photo:rooms.overlap,passage:'Investigations'})
})

test('door plaques face the approach, clear the walker and sit in front of their metalwork',t=>{
  const previous=globalThis.document
  const gradient=()=>({addColorStop(){}})
  globalThis.document={createElement(){
    const words=[]
    const ctx={createLinearGradient:gradient,createRadialGradient:gradient,fillRect(){},scale(){},
      save(){},restore(){},translate(){},rotate(){},beginPath(){},arc(){},clip(){},stroke(){},fill(){},
      moveTo(){},lineTo(){},strokeRect(){},fillText(text){words.push(text)}}
    return {words,getContext:()=>ctx}
  }}
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document})
  const metal=new MeshBasicMaterial()
  const frames=[]
  const group=passage(new Group(),{oak:metal,stone:metal,brass:metal,black:metal,strip:metal},
    (c,index)=>frames.push(index))
  assert.equal(frames.at(-1),1360)
  assert.deepEqual(frames.sort((a,b)=>a-b),Array.from({length:1361},(_,i)=>i))
  // The Descent adds its own lintel behind Shadow's wall in ribs().
  // Include its full depth, offset by the room origin in crossing.js.
  const lintel=new Mesh(new BoxGeometry(3.1,4.42,.171),metal)
  lintel.name='Descent lintel'
  lintel.position.set(0,5.71,-8-.1)
  group.add(lintel)
  group.updateMatrixWorld(true)
  const hub=[0,3.6],hall=[0,10.585]
  const approaches={doorPhotos:hub,doorStep:hub,doorDescent:hub,doorLab:hub,
    fromPhotos:[12,3.6],fromStep:[-12.3,3.6],fromDescent:[0,-14],fromLab:[0,19],
    passageIn:hall,passageOut:hall}
  for(const [id,[x,z]] of Object.entries(approaches)){
    const {name,detail,room,y,yaw}=doors[id],mesh=group.getObjectByName(id)
    assert.deepEqual(mesh.material.map.image.words,[name,detail],id)
    assert.ok(mesh.position.y-mesh.geometry.parameters.height/2>2.9,id)
    const eye=new Vector3(x,1.64,z)
    const pose={x,z,y:eye.y,room,yaw,pitch:Math.atan2(y-eye.y,Math.hypot(x-mesh.position.x,z-mesh.position.z))}
    assert.ok(facingSign(id,pose),id)
    assert.equal(facingSign(id,{...pose,pitch:0}),false,id)
    assert.equal(survey(pose).ahead,id)
    const guide=story({room:()=>room,pose:()=>pose,read:()=>null})
    const response=guide.describe('inspect',{})
    assert.ok(response.startsWith(name+' · '+detail.replace(/ +/g,' ')),response)
    assert.equal(guide.target('there'),id)
    const ray=new Raycaster(eye,mesh.position.clone().sub(eye).normalize())
    const hit=ray.intersectObjects(group.children).find(h=>!h.object.material.transparent)
    assert.equal(hit?.object.name,id)
    const gate=landmarks[id]
    const ahead=new Vector3(gate.x-x,0,gate.z-z).normalize()
    assert.ok(mesh.getWorldDirection(new Vector3()).dot(ahead)<-.999,id)
  }
})
