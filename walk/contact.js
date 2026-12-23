import {counter} from './follow.js'
import {missionIndex,heardOnAnyChannel,evidence,comparisons} from './mission.js'
import * as T from 'three'
import {photograph} from './finish.js'
import {spent} from './spent.js'
import {placed,roll} from './programme.js'
import {merge} from './merge.js'

// A print is heard from two steps away, a receiver from one.
const near=pcm=>1.25*placed(pcm)
const met=seconds=>[Math.floor(seconds/3600),Math.floor(seconds%3600/60),Math.floor(seconds%60)]
  .map(n=>String(n).padStart(2,'0')).join(':')
const tape=v=>met(v.start)+'.'+String(Math.round(v.start*1000)%1000).padStart(3,'0')+' ±'+v.uncertainty+'s'
const printed=v=>'PRINT '+met(v.met)+' ±1s · PDF '+v.page
const relation=order=>order==='before'?'Radio before photo':order==='after'?'Radio after photo':'Subject only'
const description=(v,proof)=>'“'+v.printed+'” · '+v.role+' · '+printed(v)+
  ' · '+v.channel+' '+tape(v)+' · '+relation(proof.order)+'. '+v.note

export function contacts(vault,collection,{read,record,describe,issue,memory,narration=()=>false}){
  const {voices}=collection
  if(collection.schema!==1||collection.platesSha!==vault.manifest)throw Error('Different photograph sequence')
  const {choose,probes}=missionIndex(voices,i=>vault.point(i))
  const seen=new Set(),cache=new Map(),failed=new Map()
  const stats={playing:null,failed:0,count:0,manual:0,related:probes.size}
  // A dropped line is not a missing recording. It may come again.
  const heard=v=>ctx?.currentTime<failed.get(v.id)||heardOnAnyChannel(v.id,id=>seen.has(id)||memory?.has(id))
  const quiet=()=>ctx.state!=='running'||narration()

  // Rack inscriptions stay fixed. One reusable strip on the easel keeps the
  // printed quotation visible after the recording ends. Refresh it only on
  // a change of print, without adding a texture for each association.
  const strip=document.createElement('canvas')
  strip.width=2048;strip.height=128
  const stripMaterial=new T.MeshBasicMaterial({map:photograph(strip)})
  function inscribe(v,photo){
    const ctx=strip.getContext('2d')
    const order=evidence(v,photo).order
    ctx.fillStyle='#11211f';ctx.fillRect(0,0,2048,128)
    ctx.fillStyle='#fff2d9';ctx.font='bold 54px Georgia,serif'
    ctx.fillText('“'+v.printed+'”',40,55,1935)
    ctx.fillStyle='#f5c680';ctx.font='bold 36px Menlo,monospace'
    ctx.fillText(printed(v),40,107,715)
    ctx.textAlign='center';ctx.fillStyle='#a1e3d1'
    ctx.fillText(relation(order).toUpperCase(),980,107,410)
    ctx.textAlign='right';ctx.fillStyle='#f5c680'
    ctx.fillText(v.channel.split(' ')[0]+' · TAPE '+tape(v),1976,107,770)
    ctx.textAlign='left'
    stripMaterial.map.needsUpdate=true
  }

  const pane=document.createElement('canvas')
  pane.width=2048;pane.height=128*voices.length
  const c=pane.getContext('2d')
  const mat=new T.MeshBasicMaterial({map:photograph(pane)})
  const trim=new T.MeshStandardMaterial({color:0x9e7542,metalness:.45,roughness:.42})
  const box=new T.BoxGeometry(2.034,.145,.037)
  const pilot=new T.BoxGeometry(.031,.086,.028)
  const rows=voices.map((v,i)=>{
    c.save()
    c.translate(0,128*i)
    c.fillStyle='#171a17';c.fillRect(0,0,2048,128)
    const stamp=(text,x,y,bold=false)=>{
      c.fillStyle=bold?'#f4d19b':'#f1e6cf'
      c.font=bold?'bold 47px Menlo,monospace':'38px Menlo,monospace'
      c.fillText(text,x,y,945)
    }
    stamp(v.motif.toUpperCase(),44,54,true)
    stamp('TAPE  '+tape(v),44,104)
    c.textAlign='right'
    stamp(v.channel,1976,54,true)
    stamp(v.id,1976,104)
    c.restore()
    const surface=new T.PlaneGeometry(2,.125)
    const uv=surface.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setY(j,1-(i+1-uv.getY(j))/voices.length)
    return surface
  })
  spent(mat.map)
  const labels=new Map(),slide={body:new T.Mesh(box,trim),lamp:new T.Mesh(pilot,new T.MeshBasicMaterial({color:0x99451e}))}
  {
    const plate=new T.Mesh(new T.PlaneGeometry(2,.125),stripMaterial)
    plate.position.z=.023;slide.lamp.position.set(.982,0,.033)
    slide.body.position.set(0,-.769,.053);slide.body.visible=false
    slide.body.add(plate,slide.lamp);vault.easel.add(slide.body)
  }
  // Group co-located anchors into the same base rail.
  const bays=new Map()
  for(const v of voices){
    const bay=Math.floor(v.anchor/40)
    if(!bays.has(bay))bays.set(bay,[])
    bays.get(bay).push(v)
  }
  // The receivers never move. Their housings and pilot lamps join the furniture of the
  // room, and their plates are one mesh. What is hung on a receiver later still finds it.
  const parts=[],plates=[],seat=new T.Matrix4(),DARK=0xc05a28,LIT=new T.Color(1.5,1.02,.32)
  for(const [bay,bank] of bays){
    const center=vault.point(bay===34?1360:bay*40+18)
    const rack=new T.Group()
    rack.position.copy(center.point)
    rack.position.y=.106
    rack.rotation.y=Math.atan2(center.normal.x,center.normal.z)
    vault.root.attach(rack)
    for(const [i,v] of bank.entries()){
      const body=new T.Object3D()
      body.position.z=bay===34?.57:.534
      if(bank.length>1){
        body.scale.setScalar(.516)
        body.position.x=(i-(bank.length-1)*.5)*1.09
      }
      body.rotation.x=-.44
      rack.add(body);rack.updateWorldMatrix(true,true)
      const at=seat.copy(vault.root.matrixWorld).invert().multiply(body.matrixWorld).clone()
      const part=(x,z,w,h,d,colour)=>parts.push([at.clone().multiply(seat.makeTranslation(x,0,z)).scale(new T.Vector3(w,h,d)),colour])
      part(0,0,2.034,.145,.037,0xa87a49)
      labels.set(v,{body,lamp:parts.length})
      part(.982,.033,.031,.086,.028,DARK)
      plates.push(rows[voices.indexOf(v)].translate(0,0,.023).applyMatrix4(at))
    }
  }
  const paint=vault.fit?.(parts)
  vault.root.add(new T.Mesh(merge(plates),mat))
  let ctx,bus,current,selected,epoch=0,cooldown=0,request=0,called=0
  function light(){
    for(const [v,r] of labels)paint?.(r.lamp,current?.v===v?LIT:DARK)
    slide.lamp.material.color.setHex(current&&current.v===selected?0xffdd72:0x99451e)
  }
  let deferred=null,mounted=null,dwell=null
  function cancel(){
    if(request){++epoch;request=0}
    dwell=null
  }
  function stop(){
    cancel()
    deferred=mounted=null
    ++epoch
    if(!current)return
    const old=current
    old.level.gain.cancelScheduledValues(ctx.currentTime);old.level.gain.setTargetAtTime(0,ctx.currentTime,.009)
    old.node.stop(ctx.currentTime+.045)
    current=null;stats.playing=null;bus.active(false)
    cooldown=ctx.currentTime+2.4;describe('');light()
  }
  function fetchClip(v){
    if(!cache.has(v)){
      const work=read('/loops/media/'+v.id,v.sha)
        .then(data=>ctx.decodeAudioData(data))
        .then(buffer=>{
          if(Math.abs(buffer.duration-(v.end-v.start))>.17)throw Error('Different clip duration')
          return buffer
        }).catch(error=>{cache.delete(v);throw error})
      cache.set(v,work)
    }
    return cache.get(v)
  }
  async function start(v,index){
    if(current||request||heard(v)||quiet())return
    const ticket=++epoch
    request=ticket
    const at=vault.point(index),p=at.point.toArray()
    try{
      const buffer=await fetchClip(v)
      // Narration or another room may have claimed the cut during decoding.
      if(ticket!==epoch||heard(v)||quiet())return
      const node=ctx.createBufferSource(),level=ctx.createGain()
      node.buffer=buffer
      // Every line is as loud as the next one. The launch loop is exceptionally
      // quiet. Only that verified excerpt gets more gain than the others may have,
      // with a decoded-peak bound. Keep the stored bytes.
      let scale=near(buffer.getChannelData(0))
      if(v.anchor===1329){
        let peak=0
        for(const sample of buffer.getChannelData(0))peak=Math.max(peak,Math.abs(sample))
        scale=Math.min(18,.38/Math.max(.0001,peak))
      }
      // Both paths share the edit fades. Only the spatial feed changes the level.
      const boost=ctx.createGain()
      boost.gain.value=scale
      node.connect(level);level.connect(bus.original)
      level.connect(boost);boost.connect(bus.input)
      bus.move(p);bus.active(true)
      node.onended=()=>{
        node.disconnect();level.disconnect();boost.disconnect()
        if(ticket!==epoch)return
        api.complete(v.id)
        current=null;stats.playing=null;bus.active(false)
        cooldown=ctx.currentTime+3.1;describe('');light()
      }
      api.interrupt()
      roll(ctx,node,level.gain,1,v.end-v.start)
      current={v,node,level}
      stats.count++
      stats.playing=v.id
      seen.add(v.id)
      const proof=evidence(v,at.id)
      describe(description(v,proof));light()
      record('association',{id:v.id,photo:at.id,point:p,manual:false,scale,...proof})
    }catch(error){
      if(ticket===epoch){
        failed.set(v.id,ctx.currentTime+30)
        stats.failed++;cooldown=ctx.currentTime+5
        issue('One related recording is unavailable. The photographs are still open.')
      }
    }finally{if(request===ticket)request=0}
  }
  // One reviewed line on purpose, whether or not it was heard before. The
  // exhibit that asks for it decides when. Resolves when it has ended.
  async function cue(id,p){
    const v=comparisons.find(o=>o.id===id)??voices.find(o=>o.id===id)
    if(!v||!ctx||ctx.state!=='running')return false
    stop()
    const ticket=++epoch
    request=called=ticket
    try{
      const buffer=await fetchClip(v)
      if(ticket!==epoch||ctx.state!=='running')return false
      const node=ctx.createBufferSource(),level=ctx.createGain(),even=ctx.createGain()
      node.buffer=buffer
      even.gain.value=near(buffer.getChannelData(0))
      node.connect(level);level.connect(bus.original);level.connect(even);even.connect(bus.input)
      bus.move(p);bus.active(true)
      api.interrupt()
      current={v,node,level}
      stats.count++;stats.playing=v.id;seen.add(v.id)
      describe('“'+v.printed+'” · '+v.role+' · PRINT '+met(v.met)+' ±1s · scan page '+v.page+' · '+v.channel+' '+tape(v)+'.')
      light()
      record('audition',{id:v.id,point:p})
      return await new Promise(resolve=>{
        node.onended=()=>{
          node.disconnect();level.disconnect();even.disconnect()
          if(ticket!==epoch)return resolve(false)
          api.complete(v.id)
          current=null;stats.playing=null;bus.active(false)
          cooldown=ctx.currentTime+3.1;describe('');light()
          resolve(true)
        }
        roll(ctx,node,level.gain,1,v.end-v.start)
      })
    }catch{
      if(ticket===epoch)stats.failed++
      return false
    }finally{
      if(request===ticket)request=0
      if(called===ticket)called=0
    }
  }
  function touch(hit){
    stop()
    slide.body.visible=false
    if(vault.queued){deferred=hit;return}
    if(!vault.lifting||vault.stats.active?.[0]!==hit.id)return
    selected=choose(vault.stats.active,heard)
    if(!selected)return
    inscribe(selected,hit.id)
    slide.body.visible=true
    light()
    mounted={id:hit.id,v:selected,index:hit.index}
  }
  const anchors=voices.map(v=>({v,index:v.anchor,position:vault.point(v.anchor).point}))
  function nearest(p){
    let choice,cost=6.4
    for(const anchor of anchors){
      if(heard(anchor.v))continue
      const along=Math.abs(p.x-anchor.position.x)
      if(along>4.8)continue
      const d=along+.29*p.distanceTo(anchor.position)
      if(d<cost){choice=anchor;cost=d}
    }
    return choice
  }
  function update(camera,canInvite){
    if(!ctx)return
    if(deferred&&!vault.queued)touch(deferred)
    if(!vault.stats.active)slide.body.visible=false
    const p=camera.position,now=ctx.currentTime
    // Walking past a print must not cancel a line that was asked for. Out of the room it
    // would go on for ten seconds and hold up every other voice. There it fades.
    if(current&&!called){
      const {gain}=current.level
      if(!current.left&&p.x<6.5){current.left=now;gain.cancelScheduledValues(now);gain.setTargetAtTime(0,now,.3)}
      if(now>current.left+1.2)stop()
    }
    if(current||called)return
    if(quiet()||p.x<6.5||now<cooldown){cancel();return}
    const atPrint=mounted&&vault.lifting&&vault.stats.active?.[0]===mounted.id
    const pick=atPrint?mounted:canInvite?nearest(p):null
    if(!pick||heard(pick.v)){cancel();return}
    // Dwell is continuous and uses the same suspended clock as the source.
    // A pending decode loses its ticket on any change of subject.
    if(dwell?.pick!==pick){
      cancel()
      dwell={pick,after:now+(atPrint?.90:1.25)}
    }
    if(!request&&now>=dwell.after)start(pick.v,pick.index)
  }
  const display=counter(T,1.99,.124)
  const api={stats,stop,touch,update,cue,
    get busy(){return !!(request||current)},
    indicate(r){
      if(!r){display(null);return}
      const v=voices.find(o=>o.id===r.anchor&&o.anchor===r.mount)
      display(r,labels.get(v).body,0,0,.026)
    },init(context,audio){
    ctx=context
    bus=audio.source({id:'Photographs',point:anchors[0].position.toArray(),level:.96,priority:2,separateOriginal:true})
  }}
  return api
}
