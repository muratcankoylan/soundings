// Match this visit's current mounts, not a second copy of their geometry.
import {nearest,records,question,recap,reach} from './near.js'

export function mountView(T,wings,camera,listening,shadow,photos){
  const ray=new T.Raycaster(),dir=new T.Vector3()
  const inventory={shadow,photos,photoPoint(i){
    const q=wings.vault.point(i)
    return {id:q.id,p:q.point.toArray()}
  },get desks(){return wings.clock.localDesks()},
    bank:()=>wings.bank.localBank(),receivers:listening.localReceivers}
  const fixed=new Map()
  function current(room){
    if(room==='The Descent')return records(room,inventory)
    if(!fixed.has(room))fixed.set(room,records(room,inventory))
    return fixed.get(room)
  }
  function pick(r){
    ray.set(camera.position,dir.fromArray(r.p).sub(camera.position).normalize())
    ray.near=camera.near;ray.far=reach
    const target=wings.pick(ray)
    return target?.id===r.mount&&!target.drawer&&target.distance<=reach
  }
  return {
    choose(q,topic){
      const owner=wings.name(),eye=camera.position.toArray()
      camera.updateMatrixWorld()
      ray.near=camera.near;ray.far=reach
      ray.setFromCamera({x:0,y:0},camera)
      const strict=/\b(nearest|closest)\b/i.test(q)
      function inFrame(row){
        const v=dir.fromArray(row.p).project(camera)
        return Math.abs(v.x)<=1&&Math.abs(v.y)<=1&&Math.abs(v.z)<=1
      }
      const target=nearest(current(owner),topic,eye,strict?null:wings.pick(ray)?.id,pick,strict?null:inFrame)
      if(!target)return null
      return {...target,eye,room:owner}
    },
    recheck(r){
      if(r.room!==wings.name()||camera.position.distanceTo(dir.fromArray(r.p))>reach)return null
      if(!pick(r))return null
      const eye=camera.position.toArray()
      return {eye,d:camera.position.distanceTo(dir.fromArray(r.p))}
    },
    guided(keys){
      const room=wings.name(),eye=camera.position.toArray()
      const rows=current('Shadow')
      return {room,eye,receivers:keys.map(key=>{
        const r=rows.find(o=>o.mount===key)
        if(!r)throw Error('Unknown station')
        const d=camera.position.distanceTo(dir.fromArray(r.p))
        return {id:r.id,mount:key,p:r.p,d,reachable:room==='Shadow'&&d<=reach&&pick(r)}
      })}
    }}
}

// read() is the same SHA-checked reader as the installed room. No secondary
// microphone access, transcript persistence or new route server is needed.
export function pointAnswer({view,read,record,describe}){
  let speaker,ctx,current=null,pending=false,version=0
  const init=(context,audio)=>{
    ctx=context
    speaker=audio.source({id:'Nearby',point:[2.36,1.25,1.62],priority:2,level:1})
  }
  function stop(){
    version++;pending=false
    if(!current)return
    const {voice,level}=current
    current=null
    const t=ctx.currentTime
    level.gain.cancelScheduledValues(t);level.gain.setTargetAtTime(0,t,.006)
    voice.stop(t+.03)
    speaker.active(false);describe('')
  }
  async function respond(answer,signal,ms,status){
    const topic=question(answer.text)
    if(topic===null){
      if(answer.path?.length)record('guided-origin',view.guided(answer.path))
      return false
    }
    function decline(reason){
      record('local-miss',reason)
      status(reason==='moved'?'The recording is out of reach. Ask again nearby.':
        reason==='subject'?'No local subject matched. Try “What can I hear here?”':
        'No matching recording in reach. Move toward the nearest recording and ask again.',3900)
      return true
    }
    if(!topic)return decline('subject')
    if(!ctx||!speaker)throw Error('Audio unavailable')
    const hit=view.choose(answer.text,topic)
    if(!hit)return decline('distance')
    const token=++version
    pending=true
    try{
      const bytes=await read(hit.url,hit.sha,signal)
      if(version!==token)return true
      if(signal.aborted)throw Error('Local request expired')
      const sound=await ctx.decodeAudioData(bytes)
      if(version!==token)return true
      if(signal.aborted)throw Error('Local request expired')
      const check=view.recheck(hit)
      if(!check)return decline('moved')
      const t=ctx.currentTime,voice=ctx.createBufferSource(),level=ctx.createGain()
      voice.buffer=sound
      voice.connect(level);level.connect(speaker.input)
      const fade=Math.min(.012,sound.duration/3)
      level.gain.setValueAtTime(0,t)
      level.gain.linearRampToValueAtTime(1,t+fade)
      level.gain.setValueAtTime(1,t+sound.duration-fade)
      level.gain.linearRampToValueAtTime(0,t+sound.duration)
      voice.onended=()=>{
        voice.disconnect();level.disconnect()
        if(current?.voice!==voice)return
        current=null;speaker.active(false);describe('')
      }
      speaker.move(hit.p)
      voice.start()
      current={voice,level}
      speaker.active(true)
      status('');describe(recap(hit))
      record('local-answer',{...hit,atStart:check,ms:ms()})
      return true
    }finally{if(version===token)pending=false}
  }
  return {init,respond,stop,get busy(){return pending||current!==null}}
}
