import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createFocus} from '../walk/guide-focus.js'
import {rooms} from '../walk/guide-intent.js'
import {exposure} from '../walk/lab/panorama.js'
import {contactRank,slot} from '../walk/lab/shelves.js'

const plates=['5903','5906','5930','5931'].map(n=>({
  id:'record-photo-as11-40-'+n,frame:'AS11-40-'+n,sha:'sha-'+n,label:'Title '+n,note:'Magazine 40'
}))
function panel(x,z){
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial())
  mesh.position.set(x,0,z)
  if(z>0)mesh.rotation.y=Math.PI
  mesh.updateMatrixWorld()
  return mesh
}
function setup(){
  const camera=new T.PerspectiveCamera(90,1,.01,60)
  const mounts=new Map(plates.map(({id,frame,sha},i)=>[id,{
    id,frame,hash:sha,mesh:panel(i%2?2.7:-2.7,i<2?-5:5)
  }]))
  const bank={mounts,root:{visible:true},pick:()=>null}
  const clock={root:new T.Group()}
  const sheet=panel(0,-3)
  sheet.userData.study=[{id:plates[1].id}]
  sheet.visible=false
  clock.root.add(sheet)
  const vault={asked:{rows:plates}}
  const annex={active:false},shadow={}
  const read=createFocus({camera,wings:{vault,bank,clock},annex,shadow})
  return {camera,bank,clock,vault,annex,shadow,read}
}

test('left and right use the live lens, heading and viewport, including a view with no central print',()=>{
  const {read,camera}=setup()
  const side=s=>read(rooms.descent,s)?.name
  assert.equal(side('left'),plates[0].frame)
  assert.equal(side('right'),plates[1].frame)
  assert.equal(read(rooms.descent),null)
  camera.rotation.y=Math.PI
  assert.equal(side('right'),plates[2].frame)
  assert.equal(side('left'),plates[3].frame)
  camera.aspect=2
  camera.updateProjectionMatrix()
  assert.equal(read(rooms.descent,'left'),null)
  camera.zoom=2
  camera.updateProjectionMatrix()
  assert.equal(side('left'),plates[3].frame)
  assert.equal(read(rooms.descent,'behind'),null)
  assert.equal(read(rooms.descent,'constructor'),null)
})

test('reference marks require an actual surface and finite range',()=>{
  const {read,shadow}=setup()
  shadow.pick=()=>({id:'film'})
  assert.equal(read.probe(rooms.shadow,0,0),null)
  shadow.pick=()=>({id:'film',distance:Infinity})
  assert.equal(read.probe(rooms.shadow,0,0),null)
  const result=read.probe(rooms.descent,-.54,0)
  assert.equal(result.hit.id,plates[0].id)
  assert.ok(result.point.distanceTo(new T.Vector3(-2.7,0,-5))<1e-5)
  assert.equal(read.probe(rooms.descent,0,0),null)
})

test('a nearer sleeve wins over a photograph, and obscured or mismatched scans stay unidentified',()=>{
  const {read,bank}=setup()
  const left=()=>read(rooms.descent,'left')
  const m=bank.mounts.get(plates[0].id)
  let calls=0
  bank.localBank=()=>{calls++;return [{r:{id:'capcom',channel:'HR1.15',begin:0,end:2.32,captioned:true}}]}
  bank.pick=()=>({id:'capcom',distance:7})
  assert.equal(left().detail,plates[0].label)
  assert.equal(calls,0)
  bank.pick=()=>({id:'capcom',distance:1})
  assert.equal(left().name,'HR1.15')
  assert.match(left().detail,/2\.32 seconds/)
  assert.equal(calls,1)
  bank.pick=()=>({id:'unknown',distance:1})
  assert.equal(left(),null)
  bank.pick=()=>null
  m.mesh.visible=false
  assert.equal(left(),null)
  m.mesh.visible=true
  m.hash='changed'
  assert.equal(left(),null)
  bank.root.visible=false
  bank.pick=()=>assert.fail('hidden room')
  assert.equal(left(),null)
})

test('the gallery respects a blocked ray, a changing right panel, and a query in flight',()=>{
  const {read,vault}=setup()
  const gaze=()=>read(rooms.photographs)
  vault.pick=()=>({id:plates[0].id})
  assert.deepEqual(gaze(),{kind:'photo',id:plates[0].id,name:plates[0].frame,detail:plates[0].label,more:plates[0].note})
  vault.pick=()=>({id:null})
  assert.equal(gaze(),null)
  vault.pick=()=>({id:plates[0].id,drawer:true})
  vault.asked.easelPrint=ray=>ray.ray.direction.x>0?plates[1].id:null
  assert.equal(read(rooms.photographs,'right').name,plates[1].frame)
  assert.equal(gaze(),null)
  vault.asked.moving=true
  vault.pick=()=>assert.fail('wall hidden by moving prints')
  assert.equal(gaze(),null)
})

test('Shadow resolves the two contact prints, receiver, film and paper by interaction surface',()=>{
  const {read,shadow}=setup()
  const choices=[panel(-2.7,-5),panel(2.7,-5)]
  for(const p of choices)p.userData.contact='compare'
  shadow.objects={choices}
  shadow.pick=()=>({id:'compare'})
  assert.equal(read(rooms.shadow,'left').name,plates[0].frame)
  assert.equal(read(rooms.shadow,'right').name,plates[1].frame)
  assert.equal(read(rooms.shadow),null)
  shadow.pick=()=>({id:'film'})
  assert.equal(read(rooms.shadow).kind,'film')
  shadow.pick=()=>({id:'paper0'})
  assert.equal(read(rooms.shadow).name,'Page 315')
  shadow.pick=()=>({id:'go',relay:true})
  shadow.listening={localReceivers:[{key:'go',s:{audio:'tape1',title:'Houston',interpretation:'A reply.'}}]}
  assert.deepEqual(read(rooms.shadow),{kind:'tape',id:'tape1',name:'Houston',detail:'A reply.'})
})

test('the First Step distinguishes the printed page from the recording on the same channel',()=>{
  const {read,clock}=setup()
  clock.pick=()=>({id:'HR1.03',transcript:'record-page-379'})
  assert.equal(read(rooms.step).kind,'transcript')
  clock.pick=()=>({id:'HR1.03'})
  clock.localDesks=()=>[{r:{code:'HR1.03',desk:'Flight',clips:[{},{}]}}]
  assert.match(read(rooms.step).detail,/2 audio segments/)
  clock.pick=()=>({id:'HR1.03',reel:'feed'})
  assert.match(read(rooms.step).detail,/reels/)
  clock.pick=()=>({id:null})
  assert.equal(read(rooms.step),null)
  clock.root.children[0].visible=true
  clock.pick=()=>({id:null,distance:2})
  assert.equal(read(rooms.step),null)
  clock.pick=()=>({id:'HR1.03',distance:5})
  assert.equal(read(rooms.step).name,plates[1].frame)
})

test('an active investigation takes precedence over the adjoining room and reports only current evidence',()=>{
  const {read,annex}=setup()
  annex.active=true
  annex.inspect=(ray,centre)=>centre?{kind:'photo',id:plates[3].id}:null
  assert.equal(read(rooms.shadow).name,plates[3].frame)
  assert.equal(read(rooms.overlap,'right'),null)
  annex.inspect=()=>({kind:'tape',row:{id:'abc',channel:'HR1.06',duration:4.704,captioned:false}})
  assert.match(read(rooms.tapes).detail,/4\.70 seconds/)
  annex.inspect=()=>({kind:'transcript',line:{id:'314',role:'CDR',text:'Program alarm.',page:314}})
  assert.equal(read(rooms.alarm).detail,'“Program alarm.”')
  annex.inspect=()=>({kind:'photo',id:'unknown'})
  assert.equal(read(rooms.overlap),null)
})

test('the photograph under a panorama ray follows the live seam, registration and transparent margins',()=>{
  const photo={a:plates[2],b:plates[3]}
  const uniforms={leftMap:{value:new T.Matrix3()},rightMap:{value:new T.Matrix3()},
    frontier:{value:.8},alignment:{value:0}}
  const at=x=>exposure({x:(x+.51)/2.04,y:(1.16-.5)/1.54},uniforms,photo)
  assert.equal(at(-.2),null)
  assert.equal(at(.5),photo.a.id)
  uniforms.alignment.value=1
  assert.equal(at(.5),photo.b.id)
  uniforms.frontier.value=.29
  assert.equal(at(.5),photo.a.id)
  uniforms.frontier.value=1.5
  uniforms.rightMap.value.set(1,0,-.4,0,1,0,0,0,1)
  assert.equal(at(1.2),photo.b.id)
  assert.equal(at(1.45),null)
})

test('all contact prints map back to their slots in the rotated Investigations room, with gaps excluded',()=>{
  const group=new T.Group()
  group.rotation.y=Math.PI
  group.position.set(-13,0,24.6)
  group.updateMatrixWorld()
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,0,1)
  for(let i=0;i<1361;i++){
    const [x,y]=slot(i)
    ray.ray.origin.set(-13-x,y,22)
    assert.equal(contactRank(ray,group.matrixWorld),i)
    ray.ray.origin.x+=.064
    assert.equal(contactRank(ray,group.matrixWorld),-1)
  }
  ray.ray.direction.z=-1
  assert.equal(contactRank(ray,group.matrixWorld),-1)
})
