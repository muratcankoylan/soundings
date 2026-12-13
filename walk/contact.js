import {counter} from './follow.js'
// A report can be related to a subject in a print without being a
// recording of the exposure. The clock on the receiver belongs to the voice.
import * as T from 'three'
import {photograph} from './finish.js'
const met=seconds=>[Math.floor(seconds/3600),Math.floor(seconds%3600/60),Math.floor(seconds%60)]
  .map(n=>String(n).padStart(2,'0')).join(':')
const printed=v=>'PRINT '+met(v.met)+'   /   PDF '+v.page
const description=v=>v.motif+' · Related radio · '+v.channel+' · '+printed(v)+' · '+v.note

export function contacts(vault,collection,{read,record,describe,issue,memory,narration=()=>false}){
  const {voices}=collection
  const probes=new Map(),seen=new Set(),cache=new Map()
  const stats={playing:null,failed:0,count:0,manual:0}
  if(collection.schema!==1||collection.platesSha!==vault.manifest)throw Error('Different photograph sequence')
  for(const v of voices){
    if(v.relation!=='thematic'||!v.photos.includes(v.anchor)||!/^radio-[12]-\d+-\d+-\d+$/.test(v.id))
      throw Error('Unverified image association')
    for(const i of v.photos){
      const key=vault.point(i).id
      if(!probes.has(key))probes.set(key,[])
      probes.get(key).push(v)
    }
  }
  stats.related=probes.size
  const heard=v=>seen.has(v.id)||memory?.has(v.id)
  const quiet=()=>ctx.state!=='running'||narration()
  function choose(pair){
    if(!pair)return
    const primary=probes.get(pair[0])??[],other=probes.get(pair[1])??[]
    // An inscribed negative always keeps its own label. Other prints may
    // have a second verified subject. Never borrow an unrelated voice.
    const shared=v=>other.includes(v)
    return primary.find(v=>vault.point(v.anchor).id===pair[0])??
      primary.find(v=>!heard(v)&&shared(v))??primary.find(v=>!heard(v))??
      primary.find(shared)??primary[0]
  }

  // A brass strip travels with the changing photographic easel. The rack
  // holds a matching strip and annunciator at each listening position.
  const pane=document.createElement('canvas')
  pane.width=2048;pane.height=128*voices.length*2
  const c=pane.getContext('2d')
  const map=photograph(pane)
  const mat=new T.MeshBasicMaterial({map})
  const trim=new T.MeshStandardMaterial({color:0x9e7542,metalness:.45,roughness:.42})
  const box=new T.BoxGeometry(2.034,.145,.037)
  const pilot=new T.BoxGeometry(.031,.086,.028)
  const rows=Array.from({length:voices.length*2},(_,i)=>{
    const v=voices[i%voices.length],rack=i>=voices.length
    c.save()
    c.translate(0,128*i)
    c.fillStyle='#171a17';c.fillRect(0,0,2048,128)
    // Leave clearance for a hand and for the grip's parallax when
    // looking obliquely down the print. Each clock belongs to one object.
    const stamp=(text,x,y,bold=false)=>{
      c.fillStyle=bold?'#f4d19b':'#f1e6cf'
      c.font=bold?'bold 47px Menlo,monospace':'38px Menlo,monospace'
      c.fillText(text,x,y,rack?945:624)
    }
    stamp(v.motif.toUpperCase(),44,54,true)
    stamp(rack?'TAPE  '+met(v.start)+'.'+String(Math.round(v.start*1000)%1000).padStart(3,'0'):'SEPARATE RECORDING',44,104)
    c.textAlign='right'
    stamp(v.channel,1976,54,true)
    stamp(rack?v.id:printed(v),1976,104)
    c.restore()
    const surface=new T.PlaneGeometry(2,.125)
    const uv=surface.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setY(j,1-(i+1-uv.getY(j))/(2*voices.length))
    return surface
  })
  function receiver(parent,v,y,offset){
    const body=new T.Mesh(box,trim)
    body.position.set(0,y,offset);parent.add(body)
    const station=parent===vault.easel?0:voices.length
    const plate=new T.Mesh(rows[station+voices.indexOf(v)],mat)
    plate.position.z=.023;body.add(plate)
    const lamp=new T.Mesh(pilot,new T.MeshBasicMaterial({color:0x99451e}))
    lamp.position.set(.982,0,.033);body.add(lamp)
    return {body,plate,lamp}
  }
  const labels=new Map()
  const slide=receiver(vault.easel,voices[0],-.769,.053)
  slide.body.visible=false
  // Group co-located anchors into the same base rail.
  const bays=new Map()
  for(const v of voices){
    const bay=Math.floor(v.anchor/40)
    if(!bays.has(bay))bays.set(bay,[])
    bays.get(bay).push(v)
  }
  for(const [bay,bank] of bays){
    const center=vault.point(bay===34?1360:bay*40+18)
    const rack=new T.Group()
    rack.position.copy(center.point)
    rack.position.y=.106
    rack.rotation.y=Math.atan2(center.normal.x,center.normal.z)
    vault.root.attach(rack)
    for(const [i,v] of bank.entries()){
      const unit=receiver(rack,v,0,bay===34?.57:.534)
      if(bank.length>1){
        unit.body.scale.setScalar(.516)
        unit.body.position.x=(i-(bank.length-1)*.5)*1.09
      }
      unit.body.rotation.x=-.44
      labels.set(v,unit)
    }
  }
  let ctx,bus,current,selected,epoch=0,cooldown=0,request=0
  function light(){
    for(const [v,r] of labels)r.lamp.material.color.setHex(current?.v===v?0xffdd72:0x99451e)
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
    old.level.gain.setTargetAtTime(0,ctx.currentTime,.009)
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
      // The launch loop is exceptionally quiet. Only apply gain on that
      // verified excerpt, with a decoded-peak bound. Keep the stored bytes.
      let scale=1
      if(v.anchor===1329){
        let peak=0
        for(const sample of buffer.getChannelData(0))peak=Math.max(peak,Math.abs(sample))
        scale=Math.min(18,.38/Math.max(.0001,peak))
      }
      const now=ctx.currentTime
      level.gain.setValueAtTime(0,now)
      level.gain.linearRampToValueAtTime(1,now+.011)
      level.gain.setValueAtTime(1,now+buffer.duration-.018)
      level.gain.linearRampToValueAtTime(0,now+buffer.duration)
      // Both paths share the edit fades. Only the spatial feed lifts quiet speech.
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
      node.start()
      current={v,node,level,time:now}
      stats.count++
      stats.playing=v.id
      seen.add(v.id)
      describe(description(v));light()
      record('association',{id:v.id,photo:at.id,point:p,manual:false,scale,relation:v.relation})
    }catch(error){
      if(ticket===epoch){
        stats.failed++;cooldown=ctx.currentTime+5
        issue('One related recording is unavailable. The photographs are still open.')
      }
    }finally{if(request===ticket)request=0}
  }
  function touch(hit){
    stop()
    slide.body.visible=false
    if(vault.queued){deferred=hit;return}
    if(!vault.lifting||vault.stats.active?.[0]!==hit.id)return
    selected=choose(vault.stats.active)
    if(!selected)return
    slide.plate.geometry=rows[voices.indexOf(selected)]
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
    if(current)return
    const p=camera.position,now=ctx.currentTime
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
  const api={stats,stop,touch,update,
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
