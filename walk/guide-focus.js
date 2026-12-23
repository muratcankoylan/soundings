import * as T from 'three'
import {matchingMount} from './guide-catalog.js'
import {rooms} from './guide-intent.js'
import {landmarks} from './guide-map.js'

const probes={left:-.54,ahead:0,right:.54},doorway=/^(?:door|from|passage)/
const receipt=(kind,id,name,detail,more)=>({kind,id,name,detail,...(more?{more}:{})})
function print(row){
  return row?.frame&&row.label?receipt('photo',row.id,row.frame,row.label,row.note):null
}
function tape(row){
  if(!row?.channel||!row.id)return null
  const duration=row.duration??(row.end-row.begin)
  if(!(duration>0&&Number.isFinite(duration)))return null
  const description=row.captioned?'The archive has a machine caption for this cut.':'There’s no machine caption for this cut.'
  return receipt('tape',row.id,row.channel,'This recording lasts '+duration.toFixed(2)+' seconds. '+description,
    row.match?'The signal resembles the reference tape. Several channels can carry a single conversation.':null)
}

// Location and orientation alone can’t identify
// one of 1,361 prints. Each room tests just its own exhibit surfaces.
export function createFocus({wings,camera,annex,shadow}){
  const ray=new T.Raycaster()
  const {vault,bank,clock}=wings
  const rows=vault.asked.rows
  const photos=new Map(rows.map(row=>[row.id,row]))
  const walls=new Map([...bank.mounts.values()].map(m=>[m.mesh,m]))
  // register.js batches the drum's sixteen contact prints as two triangles
  // per record. Collect only those tagged surfaces once, after installation.
  const contacts=[]
  clock.root.traverse(o=>{if(o.userData.study)contacts.push(o)})
  let recordings,desks,distance

  function descent(){
    if(!bank.root.visible)return null
    const hit=bank.pick(ray)
    const wall=ray.intersectObjects([...walls.keys()].filter(m=>m.visible),false)[0]
    if(hit&&(!wall||hit.distance<=wall.distance)){
      distance=hit.distance
      // Bank ordering can change. The picker resolves the current sleeve to
      // a stable tape ID before this lookup.
      recordings??=new Map(bank.localBank().map(({r})=>[r.id,r]))
      return tape(recordings.get(hit.id))
    }
    if(!wall)return null
    distance=wall.distance
    const mount=walls.get(wall.object),row=photos.get(mount.id)
    return row&&matchingMount(row,bank.mounts)===mount?print(row):null
  }

  function step(){
    if(!clock.root.visible)return null
    const hit=clock.pick(ray)
    const sheet=ray.intersectObjects(contacts.filter(m=>m.visible),false)[0]
    if(sheet&&(!hit||sheet.distance<hit.distance)){
      distance=sheet.distance
      const record=sheet.object.userData.study[Math.floor(sheet.faceIndex/2)]
      return print(photos.get(record?.id))
    }
    if(!hit?.id)return null
    distance=hit.distance
    if(hit.transcript)return receipt('transcript',hit.transcript,'Page 377',
      'This is the printed transcript of the first step. The companion tape is on channel HR1.03.')
    desks??=new Map(clock.localDesks().map(({r})=>[r.code,r]))
    const row=desks.get(hit.id)
    if(!row)return null
    return receipt('tape',row.code,row.code+' · '+row.desk,
      hit.reel?'These two reels stand over channel HR1.03. Its dial is the red one below them.':
        'This dial covers one minute. The archive keeps '+row.clips.length+' audio segments from this channel.')
  }

  function opening(){
    const hit=shadow.pick(ray)
    if(!hit)return null
    distance=hit.distance
    const {id}=hit
    if(hit.relay){
      const stop=shadow.listening.localReceivers.find(s=>s.key===id)?.s
      return stop?receipt('tape',stop.audio,stop.title,stop.interpretation):null
    }
    if(id==='film')return receipt('film',id,'Projected film',
      'The film and the radio ran on separate clocks. The words you hear can come from a different moment.')
    if(id==='portrait')return print(photos.get('record-photo-as11-40-5903'))
    if(id==='compare'){
      // The two separate prints share one interaction target.
      const prints=shadow.objects.choices.filter(o=>o.userData.contact==='compare')
      const surface=ray.intersectObjects(prints,false)[0]?.object
      if(!surface||prints.length!==2)return null
      return print(photos.get(surface===prints[0]?'record-photo-as11-40-5903':'record-photo-as11-40-5906'))
    }
    if(id==='paper0')return receipt('transcript',id,'Page 315',
      'The transcript reads “Watch your shadow out there.” The first words are hard to hear on tape.')
    if(id==='paper1')return receipt('transcript',id,'Page 316',
      'The crew reports a faint shadow. The printed time is 77 seconds after the previous mention.')
    if(id==='tape')return receipt('tape',id,'The tape deck',
      'The two short recordings here go with the two pages under the screen.')
    return null
  }

  function cast(room,x,y,probe=false){
    distance=null
    camera.updateMatrixWorld()
    ray.near=camera.near
    ray.far=camera.far
    ray.setFromCamera({x,y},camera)
    if(annex.active){
      const hit=annex.inspect(ray,x===0&&y===0,probe)
      distance=hit?.distance
      if(hit?.kind==='photo')return print(photos.get(hit.id))
      if(hit?.kind==='tape')return tape(hit.row)
      if(hit?.kind==='transcript'){
        const {id,role,text,page}=hit.line
        return receipt('transcript',id,'Transcript scan '+page+' · '+role,'“'+text+'”')
      }
      return null
    }
    if(room===rooms.photographs){
      if(vault.asked.moving)return null
      const hit=vault.pick(ray)
      distance=hit?.distance
      const id=hit?.drawer?vault.asked.easelPrint(ray):hit?.id
      return id?print(photos.get(id)):null
    }
    if(room===rooms.descent)return descent()
    if(room===rooms.step)return step()
    if(room===rooms.shadow)return opening()
    return null
  }
  function read(room,side='ahead'){
    return Object.hasOwn(probes,side)?cast(room,probes[side],0):null
  }
  // A selected recording alone tells us nothing about the point on the wall.
  read.probe=(room,x,y)=>{
    const hit=cast(room,x,y,true)
    if(!hit||!Number.isFinite(distance)||distance<=0)return null
    return {hit,point:ray.ray.at(distance,new T.Vector3())}
  }
  // A doorway answers no ray, and a study in Investigations only where it lies open. Whoever
  // points at one means it anyway. Returns the name that guide-map.js has for it, or null.
  const spot=new T.Vector3()
  read.toward=(room,x,y)=>{
    camera.updateMatrixWorld();ray.setFromCamera({x,y},camera)
    let id=null,best=1
    for(const [key,t] of Object.entries(landmarks)){
      const way=doorway.test(key)
      if(t.room!==room||!way&&!annex.active)continue
      const along=spot.copy(t).sub(ray.ray.origin).dot(ray.ray.direction)
      // Not behind them, and not through the floor.
      if(along<1||ray.ray.at(along,spot).y<0)continue
      const off=spot.distanceTo(t)/(way?1.7:Math.max(1.1,.22*along))
      if(off<best){best=off;id=key}
    }
    return id
  }
  return read
}
