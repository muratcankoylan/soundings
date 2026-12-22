import {loadFilm,duration,phase,release} from './repeat.js'
// Unloaded transfers are never shown as playing. Only change the label
// beneath the projection in the same turn that swaps every film sampler.
import {reels,projection} from './reels.js'
import {facing} from './develop.js'

export function fitFrame(width,height){
  const ratio=(640/298)/(width/height)
  return [Math.max(1,ratio),Math.max(1,1/ratio)]
}
function receipt(texture){
  const v=texture.image
  return {texture,duration:duration(v),width:v.videoWidth,height:v.videoHeight,position:()=>phase(v),
    release(){texture.dispose();release(v)}}
}
async function develop(T,renderer,bytes,seek,signal,sha){
  const v=await loadFilm(bytes,sha,seek,signal)
  let texture
  try{
    if(signal.aborted)throw Error('Film cancelled')
    texture=new T.VideoTexture(v)
    texture.needsUpdate=true
    texture.colorSpace=T.SRGBColorSpace
    texture.generateMipmaps=true
    texture.minFilter=T.LinearMipmapLinearFilter
    renderer.initTexture(texture)
    return receipt(texture)
  }catch(error){
    texture?.dispose()
    release(v)
    throw error
  }
}
function lettering(target,text,x,y,size,max,ink='#ede5d0',bold=true){
  const c=target.c
  c.font=(bold?'bold ':'')+size+'px Menlo,monospace'
  c.fillStyle=ink
  c.fillText(text,x,y,max)
}
function words(s,maxChars){
  const lines=[]
  for(const word of s.split(' ')){
    if(!lines.length||lines.at(-1).length+word.length>=maxChars)lines.push(word)
    else lines[lines.length-1]+=' '+word
  }
  return lines
}
function numbers(n){return String(n).padStart(2,'0')}
function time(s){
  return [Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s)%60].map(numbers).join('∶')
}
export function filmBench(T,registry,room,renderer,media,{read,record,thread}){
  const index=reels(registry)
  const location=new Map()
  registry.reels.forEach(({label,ids},i)=>ids.forEach((id,j)=>location.set(id,{
    reel:numbers(i+1),number:numbers(j+1),count:numbers(ids.length),label})))
  const {slip,brass}=room.changer
  const stats={active:index.origin,selection:index.origin,previous:null,pending:null,held:false,
    errors:0,changes:0,posters:0,posterErrors:0,poster:null,fit:[1,1],returnTime:0}
  let ready=null,err='',pendingImage,timer,candidate=index.lookup(index.origin),path='',guide=null
  function identify(r){
    const label=[r.credit,r.phase+'    /    FRAME TIME UNKNOWN']
    if(r.id===index.origin)return media.filmCredit
    if(r.notice)label.push(r.notice)
    return label
  }
  async function bounded(url,digest,signal){
    const controller=new AbortController()
    const stop=()=>controller.abort()
    const alarm=setTimeout(stop,12000)
    if(signal.aborted)stop()
    signal.addEventListener('abort',stop,{once:true})
    try{return await read(url,digest,controller.signal)}
    finally{signal.removeEventListener('abort',stop);clearTimeout(alarm)}
  }
  const transport=projection(index,{
    initial:receipt(media.video),read:bounded,
    decode:(r,bytes,seek,signal)=>develop(T,renderer,bytes,seek,signal,r.sha),
    commit(r,ticket){
      const {width,height,texture}=ticket
      const fit=fitFrame(width,height)
      const label=identify(r)
      const cut=location.get(r.id)
      const subject=r.id===index.origin?'SURFACE   /   LATER':
        r.phase==='Mission Control during descent'?'HOUSTON   /   DESCENT':
        r.phase==='Descent over the Moon'?'MOON   /   DESCENT':
        'REEL '+cut.reel+'   /   SHOT '+cut.number
      room.objects.identify(label,subject)
      room.rig.thread(texture,fit)
      media.video=texture
      stats.held=guide?.action==='hold'
      thread(texture.image)
      stats.previous=stats.active
      stats.active=r.id;stats.fit=fit;stats.changes++
      stats.returnTime=ticket.position()
      record('projection',r.id)
    },
    issue(error){
      stats.errors++
      err='TRANSFER UNAVAILABLE'
      record('film-error',error.message)
    }
  })
  function comparison(r){
    // The fitted candidates missed the simple same-reel control. Offer
    // a specific editorial question or a reviewed detail instead.
    return r.links.find(l=>l.basis==='comparison')||
      r.links.find(l=>l.basis==='study'&&l.to!==r.id)
  }
  function paint(){
    const c=slip.c,d=brass.c
    const {reel,number,count,label}=location.get(candidate.id)
    const isLive=candidate===transport.active
    stats.pending=transport.pending?.id??null
    stats.selection=candidate.id
    stats.comparison=comparison(candidate)?.to??null
    const tag=err||(stats.pending?'THREADING':stats.held?'HELD FRAME':isLive?'IN GATE':'ON BENCH')
    c.fillStyle='#171918';c.fillRect(0,0,1024,304)
    c.fillStyle='#0b0b0a';c.fillRect(8,10,380,282)
    // Film perforations frame the actual uncropped representative exposure.
    for(let i=0;i<12;i++)for(const y of [20,268]){
      c.fillStyle='#746957';c.fillRect(18+31*i,y,20,12)
      c.fillStyle='#d4c4a5';c.fillRect(18+31*i,y,20,3)
    }
    if(ready){
      const k=Math.min(360/ready.width,220/ready.height)
      c.drawImage(ready,198-ready.width*k/2,151-ready.height*k/2,k*ready.width,k*ready.height)
    }else lettering(slip,stats.posterError?'NO PRINT':'•',196,150,33,342)
    lettering(slip,tag,705,35,36,581,err?'#f2a28e':'#f6ba69')
    lettering(slip,label,705,89,34,585)
    const line=path||candidate.text
    const lines=words(line,33)
    const h=122/lines.length
    lines.forEach((s,i)=>lettering(slip,s,704,116+(i+.5)*h,Math.min(30,h*.87),577,'#deceaa',false))
    lettering(slip,'SOURCE  + '+time(candidate.transfer[0])+'   /   '+candidate.duration.toFixed(1)+' s',703,267,27,575)
    slip.map.needsUpdate=true
    d.fillStyle='#191b19';d.fillRect(0,0,1024,610)
    lettering(brass,'REEL        EXPOSURE',512,81,82,960)
    lettering(brass,reel+' / 12     '+number+' / '+count,512,195,88,940,'#ffcc77')
    d.fillStyle='#a48053';d.fillRect(52,267,920,4)
    const q=comparison(candidate)
    const cue=words(q?q.label:'No paired view',23)
    const step=285/cue.length
    cue.forEach((s,i)=>lettering(brass,s,512,293+(i+.5)*step,Math.min(72,step*.83),940,'#f7e7c4',false))
    brass.map.needsUpdate=true
  }
  function poster(r){
    clearTimeout(timer)
    pendingImage?.abort()
    ready=null;stats.poster=null;stats.posterError=false
    const job=new AbortController()
    pendingImage=job
    timer=setTimeout(async()=>{
      let url
      try{
        const bytes=await bounded(r.poster,r.posterSha,job.signal)
        if(job.signal.aborted)return
        if(bytes.byteLength!==r.posterBytes)throw Error('Changed print')
        const img=new Image()
        url=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}))
        img.src=url
        await img.decode()
        if(job.signal.aborted)return
        ready=img;stats.poster=r.id;stats.posters++
      }catch{
        if(job.signal.aborted)return
        stats.posterErrors++;stats.posterError=true
      }finally{
        if(url)URL.revokeObjectURL(url)
        if(!job.signal.aborted)paint()
      }
    },125)
  }
  function set(r,relation=''){
    transport.cancel()
    candidate=r;err='';path=relation
    poster(r);paint()
  }
  // The hanging frames recall a specific cut. Linger at the projector
  // for its comparison, then the whole collection in physical reel order.
  const order=registry.reels.flatMap(r=>r.ids)
  let here=false,seconds=0,next=-1
  function project(row,relation=''){
    set(row,relation)
    seconds=0
    const work=transport.select(row.id)
    paint()
    work.then(paint,paint)
    return work
  }
  // The decoder and a poster can both be ready while the screen is still
  // outside the camera. Receipt of a frame requires a draw of the actual gate.
  function settle(state){
    const job=guide
    if(!job?.resolve)return
    clearTimeout(job.deadline)
    if(job.draw)room.rig.screen.onAfterRender=job.previous
    job.draw=null
    job.resolve({state,shot:job.shot,poster:stats.poster===job.shot})
    job.resolve=null
  }
  function releaseGuide(){
    if(!guide)return
    settle('interrupted')
    guide=null
    if(stats.held){
      stats.held=false
      thread(media.video.image)
      paint()
    }
    if(transport.pending||(!err&&candidate!==transport.active))set(transport.active)
  }
  function control(shot,action){
    if(action==='release'){
      releaseGuide()
      return Promise.resolve({state:'released',shot:stats.active})
    }
    if(!['play','hold'].includes(action)||!location.has(shot))
      return Promise.resolve({state:'unavailable',shot:null})
    settle('interrupted')
    here=false
    return new Promise(resolve=>{
      const job=guide={shot,resolve,action}
      const fail=()=>{
        if(job!==guide)return
        settle('unavailable')
        // Leave an unsuccessful transfer labelled on the bench. The active
        // projection and its credit still belong to the previous shot.
        releaseGuide()
      }
      const inGate=stats.active===shot
      project(index.lookup(shot)).then(ok=>{
        if(job!==guide)return
        if(!ok||stats.active!==shot)return fail()
        const video=media.video.image
        // For new transfers commit() has already threaded the projector.
        if(inGate){
          stats.held=action==='hold'
          thread(video)
          paint()
        }
        job.position=video.currentTime
        const screen=room.rig.screen
        job.previous=screen.onAfterRender
        job.draw=function(...args){
          job.previous.apply(this,args)
          if(facing(renderer)&&screen.material.uniforms.film.value===media.video)
            job.presented=true
        }
        screen.onAfterRender=job.draw
        job.deadline=setTimeout(fail,5000)
      }).catch(fail)
    })
  }
  function rendered(){
    if(!guide?.presented||!guide.draw)return
    guide.presented=false
    const video=media.video.image
    if(video.readyState>=2&&!video.seeking&&!video.error&&video.paused===stats.held&&
       (stats.held||video.currentTime!==guide.position))
      settle(stats.held?'held':'playing')
  }
  function approach(hit){
    releaseGuide()
    here=!!hit.projector
    if(!here){project(index.lookup(hit.id));return}
    const link=comparison(transport.active)
    const row=index.lookup(link?.to??order[(order.indexOf(stats.active)+1)%order.length])
    next=(order.indexOf(row.id)+1)%order.length
    project(row,link?.label)
  }
  function update(dt){
    if(guide||!here||transport.pending||media.video.image.paused)return
    seconds+=dt
    if(seconds<Math.max(4,err?4:candidate.duration))return
    project(index.lookup(order[next]))
    next=(next+1)%order.length
  }
  function withdraw(){
    here=false
    if(transport.pending||candidate!==transport.active)set(transport.active)
  }
  function close(){
    settle('interrupted');guide=null
    clearTimeout(timer);pendingImage?.abort()
    transport.stop()
  }
  poster(candidate);paint()
  return {stats,approach,withdraw,update,close,control,rendered,releaseGuide}
}
