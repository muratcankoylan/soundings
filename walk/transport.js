// At the inner listening distance the physical register feeds a printed slip
// under the selected dial's upper housing. The slip is a passive clock, never
// a hit target. Its location, audio and lettering belong to the same record.
import * as T from 'three'
import {adapter,station} from './firststep.js'
import {held,later} from './sentence.js'
import {shuttle,deskCodes} from './shuttle.js'
import {pickup} from './pickup.js'
import {looked,witnesses} from './witness.js'

const pitch=Math.PI*2/52,drumZ=-9.6
const top=1.884,radius=4.911,width=.466,height=.319

function strip(root){
  const {tex,c,paint,print}=paper(1024,704)
  const slip=new T.Mesh(new T.PlaneGeometry(width,height),paint)
  slip.name='First Step • tape log'
  slip.visible=false
  root.add(slip)
  function place(i){
    const a=(i-24)*pitch
    slip.position.set(Math.sin(a)*radius,top,drumZ+Math.cos(a)*radius)
    slip.rotation.y=a
  }
  function feed(t){
    slip.visible=t>0
    if(!slip.visible)return
    slip.scale.y=t
    slip.position.y=top-t*height*.5
    tex.repeat.y=t
  }
  function draw(code,line,status,notice){
    const wash=c.createLinearGradient(0,0,0,704)
    for(const [stop,ink] of [[0,'#4c382b'],[.074,'#b6966a'],[.19,'#ecd2a0'],[.77,'#f3dfba'],[.987,'#e1c896'],[1,'#725239']])
      wash.addColorStop(stop,ink)
    c.fillStyle=wash;c.fillRect(0,0,1024,704)
    for(const x of [25,982]){
      c.fillStyle='#2a2119'
      for(let y=47;y<700;y+=46)c.fillRect(x,y,16,21)
    }
    const ink='#2f231e',red='#7a2d19'
    c.fillStyle='#b68e55'
    for(const y of [182,363,559])c.fillRect(67,y,890,3)
    print('MISSION CONTROL   /   TAPE LOG',512,79,31,862,ink)
    print(line?.desk.toUpperCase()??code,512,135,48,868,red)
    if(line){
      const type={speech:'VOICE',unclear:'UNCLEAR',punctuation:'UNCLEAR',clock:'TIMING ONLY',silence:'SILENCE',noise:'NOISE'}[line.status]
      const tolerance=status.record===line&&status.uncertainty!=null?'   ± '+status.uncertainty+' s':''
      print(stamp(line.start)+tolerance,512,240,55,857,ink)
      const excerpt=line.playable&&line.clipSeconds<line.end-line.start-.002
      const duration=line.playable?'   /   '+(excerpt?'EXCERPT ':'')+line.clipSeconds.toFixed(3)+' s':''
      print(type+duration,512,312,40,865,ink)
      if(line.status==='speech'&&line.caption){
        print('MACHINE CAPTION',512,405,30,847,red)
        const cut=line.caption.length>58?line.caption.slice(0,57)+'…':line.caption
        const breakAt=cut.length<=30?cut.length:Math.max(cut.lastIndexOf(' ',30),22)
        print(cut.slice(0,breakAt),512,462,43,865,ink,'normal')
        print(cut.slice(breakAt).trim(),512,515,43,865,ink,'normal')
      }else{
        print('END   '+stamp(line.end),512,438,39,850,ink)
        print(line.playable?'NO MACHINE CAPTION':'NO PLAYABLE SOUND',512,502,34,850,red)
      }
      print(line.id,512,600,31,868,ink,'normal')
      const progress=status.record===line&&status.pending?'READING TAPE':status.playing?'FROM CLIP ONSET':''
      print(notice||progress,512,650,33,862,red)
    }else print(notice||'READING TAPE',512,336,49,847,ink)
    tex.needsUpdate=true
  }
  return {place,feed,draw}
}

// One reel has one gain. Here a tape runs on through the pauses, and hiss that was raised by
// itself was as loud as a voice. So a cut in which nobody speaks keeps the gain of the last
// voice on its tape. The sentence is a voice, also where the machine could not read it.
export function oneReel(bus){
  let known=true
  return {...bus,
    fresh(silent){known=silent;bus.balance()},
    balance(pcm,{status}){
      if(status!=='speech'&&(known||status!=='unclear'))return
      known=true;bus.balance(pcm)
    }}
}

export function register(clock,{read,record,issue,describe}){
  const frame=adapter(T,clock.root),head=shuttle(read),paperLog=strip(clock.root)
  const slips=witnesses(clock,{read,describe(text){if(text||!stats.open)describe(text)}})
  const foot=new T.Vector3(),point=new T.Vector3(),ahead=new T.Vector3()
  const stats={code:null,slot:null,open:false,focus:null,pending:false,reading:false,uses:0,failures:0,record:null}
  let ctx,bus,ticket=0,extension=0,dirty=true,notice='',firstID=null,elapsed=0
  const player=pickup(head,{output:()=>({context:ctx,bus}),issue,
    onChange(s){
      dirty=true
      if(s.playing&&s.record){
        const source=s.record
        record('audition',{id:source.id,desk:source.desk,cue:source.at,start:source.start,
          uncertainty:s.uncertainty,duration:s.duration,point:point.toArray()})
        describe(source.desk+' · '+stamp(source.start)+' · '+source.status+
          (source.caption&&source.status==='speech'?' · Machine caption · '+source.caption:''))
      }else describe('')
    }})
  stats.audio=player.stats;stats.slips=slips.stats
  function approach(camera,previous){
    frame.point(camera.getWorldPosition(foot))
    const seat=station(foot.x,foot.z,previous)
    if(!seat?.archive||!clock.log)return null
    const id='archive-'+deskCodes[seat.index]
    return {...seat,id,zone:id,tapeKey:'archive'}
  }
  function close(){
    ++ticket
    player.halt();head.stop()
    stats.open=stats.pending=stats.reading=false
    stats.focus=stats.record=stats.slot=stats.code=null
    firstID=null;elapsed=0
  }
  async function advance(start){
    const id=++ticket
    stats.pending=true
    elapsed=0
    try{
      let line
      if(start){
        // Each approach starts at the sentence, on this tape's own clock. A
        // step to the next dial can then be compared with this one.
        line=await head.seek(stats.code,held(stats.slot)?.kind==='b'?393840+later+.6:393864.9)
        if(id!==ticket)return false
      }else line=await head.step(1)
      if(id!==ticket)return false
      // At the far end of the surviving tapes, continue with mission time
      // zero. The slip warns about the restart. Never loop the initial cut.
      const restart=!line
      if(restart)line=await head.seek(stats.code,0)
      if(id!==ticket)return false
      if(line.id===firstID){
        notice='END OF INDEXED TAPE'
        stats.reading=false
        return true
      }
      firstID??=line.id
      stats.record=line
      notice=restart?'RETURN TO MISSION START':line.skipped?'GAP  '+stamp(line.skipped).slice(0,-4):''
      record('wind',{key:start?'approach':'advance',seat:stats.code,id:line.id,at:line.at,
        start:line.start,skipped:line.skipped,code:line.code})
      dirty=true
      const playing=await player.play()
      if(id!==ticket)return false
      if(!playing&&line.playable){
        notice='TAPE UNAVAILABLE'
        stats.failures++;stats.reading=false
        return false
      }
      return true
    }catch(error){
      if(id===ticket){
        stats.failures++;stats.reading=false
        notice='TAPE UNAVAILABLE'
        issue('This tape is unavailable. Step away and return to retry.')
      }
      return false
    }finally{
      if(id===ticket){stats.pending=false;dirty=true}
    }
  }
  function use(hit){
    if(hit?.tapeKey!=='archive'||!deskCodes[hit.index]||hit.id!=='archive-'+deskCodes[hit.index])return false
    if(stats.open&&stats.slot===hit.index)return true
    close()
    stats.uses++;stats.open=stats.reading=true
    stats.slot=hit.index;stats.code=deskCodes[hit.index]
    const a=(hit.index-24)*pitch
    point.set(Math.sin(a)*radius,top-height*.5,drumZ+Math.cos(a)*radius)
    clock.root.localToWorld(point)
    const said=held(hit.index)
    bus?.move(point.toArray());bus?.fresh(!said||!!said.silent)
    paperLog.place(hit.index)
    notice='';dirty=true;extension=0
    return advance(true)
  }
  function update(dt,camera,real=dt){
    const eye=frame.point(camera.getWorldPosition(foot))
    const x=eye.x,y=eye.y,z=eye.z+9.6
    const to=frame.point(camera.localToWorld(ahead.set(0,0,-1)))
    slips.update(dt,stats.open?stats.slot:-1,{r:Math.hypot(x,z),y,at:looked(x,z,to.x-x,to.z+9.6-z),
      tan:Math.tan(camera.fov*Math.PI/360),aspect:camera.aspect})
    if(!stats.open&&!extension)return
    if(stats.open&&camera.position.distanceTo(point)>2.1)close()
    const goal=stats.open?1:0
    extension=clock.stats.reduced?goal:Math.max(0,Math.min(1,extension+(stats.open?dt:-dt)*5))
    paperLog.feed(extension*extension*(3-2*extension))
    if(!stats.open)return
    const data=player.stats
    if(dirty){
      paperLog.draw(stats.code,stats.record,data,notice)
      dirty=false
    }
    if(!stats.reading||stats.pending||data.playing||data.pending)return
    elapsed+=real
    // One retained excerpt at a time. Leave a readable interval for silence,
    // deliberately short cuts, and marked discontinuities in mission time.
    const hold=Math.max(.32,(notice?2.5:1.8)-data.duration)
    if(elapsed>=hold)void advance(false)
  }
  return {stats,approach,pick:()=>null,focus(hit){stats.focus=hit?.tapeKey==='archive'?hit.id:null},
    use,close,update,init(context,audio){
      ctx=context
      bus=oneReel(audio.source({id:'Register',point:[-12.6,top-height*.5,3.6],level:1,priority:2}))
    }}
}

const pad=n=>String(n).padStart(2,'0')
function stamp(t){
  const ms=Math.round(1000*t)
  return [ms/3600000,ms/60000%60,ms/1000%60].map(v=>pad(Math.floor(v))).join(':')+'.'+String(ms%1000).padStart(3,'0')
}
function paper(w,h){
  const image=document.createElement('canvas')
  image.width=w;image.height=h
  const c=image.getContext('2d',{alpha:false})
  const tex=new T.CanvasTexture(image)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const paint=new T.MeshBasicMaterial({map:tex,toneMapped:false})
  function print(text,x,y,size,width,color='#ebdabb',font='bold'){
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.font=font+' '+size+'px Menlo,monospace'
    c.fillText(text,x,y,width)
  }
  return {tex,c,paint,print}
}
