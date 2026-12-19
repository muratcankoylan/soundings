import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {lexicon} from '../walk/words.js'
import {flock} from '../walk/flock.js'
import {thread} from '../walk/thread.js'
import {createCatalog,matchingMount,onPrint,selectPrints} from '../walk/guide-catalog.js'

const file=name=>readFileSync(new URL('../site/'+name,import.meta.url))
const raw=file('words.bin')
const book=lexicon(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
const rows=JSON.parse(file('projection.json')).map(([frame],i)=>({
  frame,id:'print-'+i,sha:'scan-'+i,label:'Title '+frame,w:640,h:428
}))
const houston=['S69-39600','S69-39817','S69-39601']
const crew=['AS11-36-5396','AS11-36-5393','AS11-36-5291']
const at=frame=>rows.findIndex(r=>r.frame===frame)

test('guided groups rank only their eligible catalogue entries using the published word table',()=>{
  for(const [kind,frames] of [['houston',houston],['crew',crew],['controllers',houston.slice(1)]]){
    const {seats}=selectPrints(kind,book,rows)
    assert.deepEqual(seats.map(i=>rows[i].frame),frames)
  }
  assert.deepEqual(selectPrints('team',book,rows).seats.map(i=>rows[i].frame),[crew[0],houston[1],houston[0]])
  for(const text of ['no people','Michael Collins','rover','constructor'])
    assert.equal(selectPrints(text,book,rows),null)
  const sparse=rows.slice()
  sparse[at(houston[0])]=null
  assert.deepEqual(selectPrints('houston',book,sparse).seats.map(i=>rows[i].frame),houston.slice(1))
})

test('first steps retrieves three distinct details without claiming the instant of first contact',()=>{
  const rank=term=>{
    const answer=book.ask(book.find(term))
    while(answer.consult());
    return rows[book.choose(answer.p,answer.feeling,1)[0]].frame
  }
  // The phrase alone retrieves a rendezvous photo. The ladder alone
  // retrieves a commemorative plaque rather than a person descending.
  assert.equal(rank('first step'),'AS11-44-6629')
  assert.equal(rank('ladder'),'AS11-40-5897')
  const result=selectPrints('first_steps',book,rows)
  const frames=result.seats.map(i=>rows[i].frame)
  assert.deepEqual(frames,['AS11-40-5866','AS11-40-5878','AS11-40-5880'])
  assert.deepEqual(frames,['astronaut ladder','footprint','boot'].map(rank))
  assert.deepEqual(result.roles,['Ladder','Boot print','Boot'])
  assert.match(result.note,/separate exposures/i)
  assert.match(result.note,/none shows Armstrong’s first step/i)
})

test('first steps reranks within each reviewed set and fails closed if a detail is missing',()=>{
  const sparse=rows.slice()
  sparse[at('AS11-40-5866')]=null
  sparse[at('AS11-40-5878')]=null
  const result=selectPrints('first_steps',book,sparse)
  assert.deepEqual(result.seats.map(i=>sparse[i].frame),['AS11-40-5867','AS11-40-5877','AS11-40-5880'])
  sparse[at('AS11-40-5880')]=null
  assert.equal(selectPrints('first_steps',book,sparse),null)
  const incomplete={...book,find:q=>book.find(q==='astronaut ladder'?'ladder':q)}
  assert.equal(selectPrints('first_steps',incomplete,rows),null)
})

function study(){
  const shelves=rows.map(({id,sha})=>({id,sha}))
  const cells=rows.map(r=>[r.frame])
  Object.assign(shelves[0],{image:[at('AS11-40-5941'),0,1,3],mixed:[at('AS11-37-5502'),0,14,1],
    next:[1,0,725,292],links:[[1,1,725,292]]})
  return {atlas:{a:0,b:1,cells,shelves,captionQuery:true},photo:{a:rows[0],b:rows[1],points:[[.9,.35,.24,.37]]}}
}

test('5930 stays fixed, and a changed comparison or scan disables its unverified result',()=>{
  const data=study()
  for(const [method,companion] of [['image','AS11-40-5941'],['title','AS11-37-5502'],['next','AS11-40-5931'],['overlap','AS11-40-5931']]){
    const result=selectPrints(method,book,rows,data)
    assert.deepEqual(result.seats.map(i=>rows[i].frame),['AS11-40-5930',companion])
    if(companion.endsWith('5931'))assert.deepEqual(result.pair,data.photo.points[0])
  }
  data.atlas.shelves[0].image[2]=2
  assert.equal(selectPrints('image',book,rows,data),null)
  data.atlas.shelves[1].id='wrong record'
  assert.equal(selectPrints('next',book,rows,data),null)
  data.atlas.shelves[1].id=rows[1].id
  data.photo.points[0][2]=1.5
  assert.equal(selectPrints('overlap',book,rows,data),null)
  data.atlas.shelves[0].sha='different'
  assert.equal(selectPrints('title',book,rows,data),null)
})

test('guided flight lifts just the chosen frames, accepts no votes and keeps the person clear',()=>{
  const places=rows.map((_,i)=>({p:{x:i%2?3:-3,y:1.6,z:-40},n:{x:i%2?-1:1,y:0,z:0},width:.383}))
  const air=flock({places,rows,book,edge:s=>s*3})
  const eye=[0,1.64,-4],dir=[0,0,-1]
  const answer={seats:houston.map(at),settled:true}
  air.ask(answer,eye,dir)
  assert.ok(!air.arrived(answer.seats[0]))
  for(let i=0;i<180;i++){
    air.update(.05,eye,dir)
    for(const k of answer.seats){
      const [x,y,z]=air.at.subarray(k*3,k*3+3)
      assert.ok(Math.hypot(x,y-eye[1],z-eye[2])>=.739)
    }
  }
  for(let i=0;i<rows.length-1;i++){
    if(answer.seats.includes(i)){assert.ok(air.arrived(i));continue}
    assert.equal(air.at[i*3+2],-40)
  }
  assert.equal(air.held,answer.seats[0])
  assert.equal(air.chance(air.held),null)
  assert.equal(air.answer(true),null)
  air.update(.05,[0,1.64,-9],dir)
  assert.equal(air.out,false)
})

test('changing methods holds the first print fixed after turning to inspect its companion',()=>{
  const places=rows.map(()=>({p:{x:3,y:1.5,z:-7},n:{x:-1,y:0,z:0},width:.383}))
  const air=flock({places,rows,book,edge:s=>s*3,reduced:true})
  const eye=[0,1.64,-4],left=[-.4,0,-.916]
  const show=(method,dir)=>{
    air.ask({...selectPrints(method,book,rows,study()),settled:true},eye,dir)
    for(let i=0;i<8;i++)air.update(.05,eye,dir)
    return air.at.slice(0,3)
  }
  const anchor=show('image',[0,0,-1])
  assert.deepEqual(show('title',left),anchor)
  assert.deepEqual(show('next',left),anchor)
  assert.ok(air.arrived(1))
})

test('portrait labels clear the guide panel, with the primary frame closest to the gaze',()=>{
  const places=rows.map(()=>({p:{x:3,y:1.5,z:-7},n:{x:-1,y:0,z:0},width:.383}))
  const cabin=rows.map(r=>({...r,w:1224,h:1280}))
  const air=flock({places,rows:cabin,book,edge:s=>s*3,reduced:true})
  const eye=[0,1.64,-4],dir=[0,0,-1]
  const advance=portrait=>{for(let i=0;i<12;i++)air.update(.05,eye,dir,false,portrait)}
  air.ask({seats:crew.map(at),settled:true},eye,dir,true)
  advance(true)
  assert.equal(air.held,at(crew[0]))
  const camera=new T.PerspectiveCamera(74,360/720,.035,105)
  camera.position.set(...eye);camera.updateMatrixWorld()
  const xyz=new Float32Array(12*rows.length)
  air.write(xyz,xyz.slice())
  let previous=1
  for(const f of [crew[1],crew[0],crew[2]]){
    const i=12*at(f)
    const bottom=new T.Vector3().fromArray(xyz,i)
    const top=new T.Vector3().fromArray(xyz,i+9)
    const up=top.clone().sub(bottom).normalize()
    assert.ok(top.project(camera).y<previous)
    previous=bottom.addScaledVector(up,-.057).project(camera).y
    assert.ok(360*(1+previous)>180)
  }
  advance(false)
  assert.ok(air.at[3*at(crew[1])]>.4)
})

test('a carried scan takes precedence over nearby easels and transfers once',()=>{
  const index={...study(),voice:{rows:[]},time:{start:10,lines:[{start:6,id:'prior'}],
    channels:[{clips:[{id:'alarm',start:7,duration:2.76}]}]}}
  const vault={asked:{},stats:{printed:rows.length,active:[rows[0].id]}}
  const link=thread(index,new T.Group(),{vault,bank:{stats:{count:0,alarm:'alarm'}}})
  const {selectPhoto}=vault.asked.study
  const print=rows[at(houston[0])]
  for(const key of ['sha','id','frame'])assert.equal(selectPhoto({...print,[key]:'changed'}),false)
  assert.equal(link.carried,null)
  assert.ok(selectPhoto(print))
  link.observe('The Photographs')
  link.observe('Shadow')
  assert.equal(link.take(),at(print.frame))
  assert.equal(vault.asked.study.selected,null)
  assert.equal(link.take(),null)
})

function quad(x=0){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-.2,-.2,0,.2,-.2,0,.2,.2,0,-.2,.2,0],3))
  const m=new T.Mesh(g)
  m.position.set(x,0,-1.1);m.updateMatrixWorld()
  return m
}
test('match points follow the moving quad and read image y from its top',()=>{
  const m=quad(.5)
  const x=onPrint(m,.25,.25)
  assert.ok(x.distanceTo(new T.Vector3(.4,.1,-1.097))<1e-5)
  m.rotation.y=Math.PI/2;m.updateMatrixWorld()
  assert.ok(onPrint(m,.25,.25).distanceTo(new T.Vector3(.503,.1,-1))<1e-5)
})

function room(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.6,.035,105)
  const row=rows[at(houston[0])]
  const mesh=new T.Mesh(new T.PlaneGeometry(2.81,1.88),new T.MeshBasicMaterial({map:new T.Texture()}))
  const wall={frame:row.frame,id:row.id,hash:row.sha,mesh}
  const mounts=new Map([[row.id,wall]])
  const images=new Map(houston.map((f,i)=>[at(f),{mesh:quad([0,.47,-.47][i])}]))
  const gallery={rows,load:()=>book,held:{frame:row.frame},mark(i){this.marked=i},display:i=>images.get(i)??{},
    study:{...study(),selectPhoto(p){this.selected=p?.frame??null;return true}}}
  const asking={present(name,seats){gallery.selection=seats;return true},dismiss(){gallery.selection=null}}
  return {catalog:createCatalog({asking,photos:{asked:gallery},descent:{mounts},camera,scene}),gallery,images,scene,camera,wall,mounts,row}
}

test('a cancelled or superseded lookup cannot start a presentation',async()=>{
  const {catalog,gallery}=room()
  let resolve
  gallery.load=()=>new Promise(done=>{resolve=done})
  const controller=new AbortController()
  const cancelled=catalog.present('houston',controller.signal)
  controller.abort();resolve(book)
  assert.equal(await cancelled,false)
  const late=catalog.present('houston')
  const old=resolve
  const current=catalog.present('crew')
  resolve(book)
  assert.ok(await current)
  old(book)
  assert.equal(await late,false)
  assert.equal(catalog.snapshot().kind,'crew')
  const stopped=catalog.present('controllers')
  catalog.stop();resolve(book)
  assert.equal(await stopped,false)
  assert.equal(gallery.selection,null)
})

test('screen order, missing textures, loss of sight and stable explicit focus are separate observations',async()=>{
  const {catalog,images,gallery,camera}=room()
  await catalog.present('houston')
  assert.equal(catalog.snapshot().ready,false)
  const i=at(houston[2]),ok=images.get(i)
  images.set(i,{failed:true})
  catalog.update(.016)
  assert.deepEqual(catalog.snapshot().failed,[houston[2]])
  assert.equal(catalog.snapshot().ready,false)
  assert.equal(catalog.focus(houston[2]),null)
  images.set(i,ok)
  catalog.update(.016)
  assert.deepEqual(catalog.snapshot().frames,[houston[2],houston[0],houston[1]])
  assert.equal(catalog.snapshot().held,houston[0])
  assert.ok(catalog.snapshot().ready)
  assert.equal(catalog.focus(houston[2]).frame,houston[2])
  catalog.update(.016)
  assert.equal(gallery.marked,i)
  camera.rotation.y=Math.PI;camera.updateMatrixWorld()
  catalog.update(.016)
  assert.equal(catalog.carry(),null)
  assert.equal(catalog.snapshot().held,null)
  assert.deepEqual(catalog.snapshot().frames,[])
})

test('manual dismissal invalidates focus and carry before the next draw',async()=>{
  const {catalog,gallery}=room()
  await catalog.present('houston');catalog.update(.016)
  assert.ok(catalog.focus())
  gallery.selection=null
  assert.equal(catalog.focus(),null)
  assert.equal(catalog.carry(),null)
})

test('the receiving wall requires all three identities and a rendered bracket in view',async()=>{
  const {catalog,row,mounts,wall,gallery,scene,camera}=room()
  assert.equal(matchingMount(row,mounts),wall)
  for(const key of ['sha','frame','id'])assert.equal(matchingMount({...row,[key]:'other'},mounts),null)
  await catalog.present('houston');catalog.update(.016)
  assert.equal(catalog.carry().frame,row.frame)
  assert.equal(gallery.selection,null)
  assert.equal(catalog.snapshot().carried,row.frame)
  assert.equal(scene.children[0].material.map,wall.mesh.material.map)
  camera.position.z=-12;camera.updateMatrixWorld()
  wall.mesh.position.z=-17
  catalog.update(.016)
  assert.equal(catalog.snapshot().matched,false)
  const bracket=wall.mesh.children[0].children[0]
  camera.position.z=-9;camera.updateMatrixWorld()
  bracket.onAfterRender({getRenderTarget:()=>null},scene,camera)
  catalog.update(.016)
  assert.equal(catalog.snapshot().matched,false)
  camera.position.z=-12;camera.updateMatrixWorld()
  bracket.onAfterRender({getRenderTarget:()=>null},scene,camera)
  catalog.update(.016)
  assert.equal(catalog.snapshot().mounted,row.frame)
  catalog.stop()
  assert.equal(scene.children.length,0)
  assert.equal(wall.mesh.children.length,0)
  assert.equal(gallery.study.selected,null)
})
