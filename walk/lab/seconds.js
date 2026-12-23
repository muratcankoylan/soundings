import * as T from 'three'
import {screen,studyHeader,box,bank,ink,label,amber,mint,paper,clamp,fade} from './stage.js'

import {ribbons} from './ribbons.js'
import {board as stand} from './board.js'
import {steps} from '../keys.js'

export const deskAt=x=>clamp(Math.floor((x+5.76)/2.88),0,3)
export const pathAt=x=>clamp(Math.floor((x+5.46)/.21),0,51)
export const bands=['GUIDANCE','FLIGHT','CAPCOM','RELAY']
export const modeAt=(z,base)=>z>7.65?'reset':z<2.55?'paths':z<3.95&&!base?'hold':'flow'
export const stamp=t=>'102:38:'+String(Math.floor(t-369480)).padStart(2,'0')+'.'+String(Math.floor(t*10)%10)
export function seconds(g,kit,data,audio,baseline){
  const {start,channels,focus,lines,matches}=data
  const desks=focus.map(code=>channels.find(c=>c.code===code))
  const status={t:0,mode:'reset',name:'time',channel:'',ids:[]}
  const unfold=ribbons(g,channels)
  const baseY=1.945,dy=.094
  const clear=new T.Color('#94d5bf'),weak=new T.Color('#314344'),activity=new T.Color('#ffbc67')
  const rowCount=26
  const field=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.54,metalness:.31}),52*rowCount)
  const obj=new T.Object3D()
  channels.forEach((d,i)=>{
    for(let j=0;j<rowCount;j++){
      let recorded=0,spoken=0
      for(const c of d.clips){
        const n=Math.max(0,Math.min(c.start+c.duration,start+j+1)-Math.max(c.start,start+j))
        recorded+=n
        if(c.status!=='noise')spoken+=n
      }
      const height=.01+.057*recorded
      const depth=.022+.107*spoken
      obj.position.set((i-25.5)*.21,baseY+j*dy,.242+depth/2)
      obj.scale.set(.163,height,depth);obj.updateMatrix()
      field.setMatrixAt(i*rowCount+j,obj.matrix)
      const col=weak.clone().lerp(focus.includes(d.code)?activity:clear,spoken)
      if(!recorded)col.set('#151f20')
      field.setColorAt(i*rowCount+j,col.multiplyScalar(.43+.23*j/rowCount))
    }
  })
  g.add(field)
  const xAt=i=>(i-25.5)*.21
  const codes=screen(g,10.92,.19,0,1.796,.275,3120,68,c=>{
    c.fillStyle='#0b1616';c.fillRect(0,0,3120,68)
    channels.forEach((r,i)=>label(c,r.code.slice(2),30+60*i,33,22,focus.includes(r.code)?amber:paper,'center',54))
  })
  const rail=box(g,11.1,.018,.034,0,baseY,.486,ink('#ffbd63'))
  const gleam=fade(g,13,.24,0,baseY,.505,0xff9245,.24)
  const link=new T.InstancedMesh(new T.SphereGeometry(.042,8,6),ink('#fff2c6'),52)
  link.frustumCulled=false;g.add(link)
  const cursor=box(g,.012,2.55,.012,0,3.12,.56,ink('#ffeeb8'))
  let marked=false,sealed=false
  function drawLines(c,w,h){
    c.fillStyle='#0c1416';c.fillRect(0,0,w,h)
    lines.forEach((l,i)=>{
      if(marked && ['record-line-314-369528-2','record-line-314-369533-3'].includes(l.id)){
        c.fillStyle=i===3?'#45321d':'#153a35'
        c.fillRect(0,10+102*i,w,92)
        c.fillStyle=i===3?amber:mint
        c.fillRect(0,10+102*i,14,92)
      }
      label(c,stamp(l.start).slice(0,9),64,55+102*i,44,mint)
      label(c,l.role,498,55+102*i,44,amber)
      // The answer stays a blank line until it has been heard or asked for.
      if(sealed&&i===4){c.fillStyle='#8f7446';c.fillRect(710,70+102*i,900,4)}
      else label(c,l.text,710,55+102*i,48,paper,'left',1570,'Georgia')
    })
  }
  const printed=screen(g,10.74,2.38,0,3.13,.48,2340,520,drawLines)
  const tags=[]
  const legend=screen(g,10.94,.29,0,4.49,.25,2250,70,(c,w,h)=>{
    c.fillStyle='#182424';c.fillRect(0,0,w,h)
    label(c,'One column for each recording. Time climbs. Bright means somebody may be speaking.',w/2,h/2,35,mint,'center',2150,'Georgia')
  })
  for(let i=0;i<4;i++){
    const x=(i-1.5)*2.88
    box(g,2.79,.83,.4,x,.882,.362,kit.brass)
    const tag=screen(g,2.70,.73,x,.882,.572,840,222,()=>{})
    tags.push(tag)
    bank(g,kit.black,Array.from({length:24},(_,j)=>[.045,.21,.036,x+(j-11.5)*.095,.351,.332]))
  }
  // A travelling optical readout follows the visitor along the four desk fronts.
  const caption=screen(g,4.94,.45,0,1.49,.665,1482,162,()=>{},true)
  const strip=screen(g,2.42,.327,0,1.893,.692,960,130,()=>{})
  let band=''
  const schema=studyHeader(g,1780,120,true)
  const spots=Array.from({length:4},(_,i)=>fade(g,3,1.05,(i-1.5)*2.88,1,.594,0xf8b960,.16))
  const board=stand(g)
  let tick='',selected='',lastMode='',wait=0,peak='',previous=-1,staged=null
  function reset(t=0){
    audio.stop();lastMode='';status.t=t;tick=peak=selected='';wait=0
  }
  function drawTags(key){
    if(key===selected)return
    selected=key
    desks.forEach((d,i)=>{
      const on=d.code===key
      spots[i].visible=on
      tags[i].paint((c,w,h)=>{
        c.fillStyle=on?'#28443f':'#111e1e';c.fillRect(0,0,w,h)
        label(c,'0'+(i+1)+'    '+d.code,45,48,33,on?amber:mint)
        label(c,bands[i],45,133,64,on?paper:'#b7c7bf')
        c.fillStyle=on?amber:'#3d5755';c.fillRect(42,192,743,6)
      })
    })
  }
  function update(x,z,dt,active,replay,span=1.4,muted=false){
    const m=modeAt(z,baseline)
    const i=deskAt(x),select=m==='paths'?channels[pathAt(x)]:desks[i]
    let t=status.t
    if(active){
      const crossed=lastMode!==m
      if(crossed){
        if(lastMode==='flow'&&audio.time!=null)t=clamp(audio.time-start,0,26)
        audio.stop();wait=0
      }
      if(m==='reset')t=Math.max(0,t-dt*18)
      else if(m==='flow'&&t<26){
        if(muted)t=clamp(t+dt,0,26)
        else if(audio.ready){
          audio.run(desks,start+t,start+26,i);audio.mix(x)
          if(audio.time!=null)t=clamp(audio.time-start,0,26)
        }
        if(replay!=null&&Math.abs(replay-t)>.35){audio.stop();t=replay}
      }
      if(t>=26&&m==='flow'&&audio.key)audio.stop()
      if(m==='hold'||m==='paths'){
        if(replay!=null)t=replay
        if(previous!==select.code){audio.stop();wait=0}
        wait+=dt
        if(wait>.19&&!muted){
          const anchor=start+Math.min(25,t)
          const cuts=select.clips.map(c=>{
            const a=Math.max(anchor,c.start),b=Math.min(c.start+c.duration,anchor+1,start+26)
            return {c,offset:a-c.start,duration:b-a,at:a-anchor}
          }).filter(k=>k.duration>.009)
          if(cuts.length)audio.cue('held '+select.code,cuts,{repeat:1.1})
        }
      }
      previous=select.code;lastMode=m;status.t=t
    }
    // At the tape tail, hold the final complete second and display that start.
    const held=m==='hold'||m==='paths'
    const now=start+(held?Math.min(25,t):t)
    const ref=lines.filter(l=>l.start<=now).at(-1)
    const concurrent=matches.filter(e=>now>=e.start&&now<e.start+e.duration+1.42).at(-1)
    unfold(z,t,select.code,concurrent,!baseline&&!muted&&!staged)
    const cut=select.clips.find(c=>now>=c.start&&now<c.start+c.duration)
    const a=Math.min(25,t)
    status.mode=m;status.channel=select.code
    status.ids=[ref.id,...select.clips.filter(c=>c.start<start+a+1&&c.start+c.duration>start+a).map(c=>c.id)]
    status.evidence='Printed air-to-ground • '+ref.role+'   '+stamp(ref.start)+'    “'+ref.text+'”  (printed page '+(ref.page-2)+', scan page '+ref.page+')\n'+select.code+'   '+select.name+'   '+stamp(now)+'  ±2.5 s\n'+
      (cut?'Archive tag • '+cut.status+(cut.caption?'\nMachine caption • '+cut.caption:''):'No retained sample at that instant.')+
      (concurrent?'\n'+concurrent.name+' • '+(concurrent.peers.length+1)+' paths including reference. Timing differences do not identify who heard it.':'')+'\nPrinted code to printed reply • 23 s. This is not the duration of deliberation.'
    printed.mesh.visible=muted&&!staged
    if(muted){
      status.ids=[ref.id]
      status.evidence='Air-to-ground transcript, printed page '+(ref.page-2)+', scan page '+ref.page+'   '+stamp(ref.start)+'   '+ref.role+'   “'+ref.text+'”\nRecording evidence excluded.'
    }
    link.visible=field.visible=cursor.visible=rail.visible=gleam.visible=!muted&&!staged
    legend.mesh.visible=codes.mesh.visible=caption.mesh.visible=!staged
    board.update(staged,dt,x,z,span)
    const state=marked?'on printed page 312':muted?'the printed page only':m==='reset'?(t>0?'rewinding':'ready'):m==='flow'?(t>=26?'end of the tapes':'playing'):'one second, held'
    rail.position.y=gleam.position.y=baseY+(Math.min(25,t))*dy
    cursor.position.x=xAt(channels.indexOf(select))
    drawTags(staged?staged.desk==null?'':desks[staged.desk].code:select.code)
    if(peak!==concurrent?.name){
      peak=concurrent?.name;link.count=0
      if(concurrent)for(const r of [{code:concurrent.channel,start:concurrent.start},...concurrent.peers]){
        const k=channels.findIndex(d=>d.code===r.code)
        obj.position.set(xAt(k),baseY+(r.start-start)*dy,.54);obj.scale.setScalar(1);obj.updateMatrix()
        link.setMatrixAt(link.count++,obj.matrix)
      }
      link.instanceMatrix.needsUpdate=true
    }
    const scale=clamp((z-.665)*span*.87/4.94,.12,1)
    caption.mesh.scale.set(scale,Math.max(.39,scale),1)
    caption.mesh.position.x=clamp(x,-5.81+2.47*scale,5.81-2.47*scale)
    caption.mesh.position.y=1.49+(1-scale)*.16
    strip.mesh.visible=m==='hold'&&!muted&&!staged
    if(strip.mesh.visible){
      const bin=Math.round(a*50)
      strip.mesh.position.x=clamp(x,-4.5,4.5)
      strip.mesh.scale.setScalar(Math.min(1,scale*1.73))
      const channel=select.code+' '+bin
      if(band!==channel){
        band=channel
        strip.paint((c,w,h)=>{
          c.fillStyle='#122223';c.fillRect(0,0,w,h)
          label(c,'How loud '+select.code+' is in this second',w/2,24,34,mint,'center',930,'Georgia')
          c.fillStyle=amber
          select.peaks?.slice(bin,bin+50).forEach((p,j)=>{
            if(p)c.fillRect(20+18.4*j,81-p*.152,13,1+p*.304)
          })
        })
      }
    }
    const id=[state,Math.floor(t*10),select.code,peak].join()
    if(id!==tick){
      tick=id
      caption.paint((c,w,h)=>{
        c.fillStyle='#091719';c.fillRect(0,0,w,h)
        label(c,(m==='paths'?select.code+' '+select.name:bands[i])+'   ·   '+stamp(now)+'  ± 2.5 s   ·   '+state,36,40,43,amber,'left',w-72)
        label(c,'On the page, '+ref.role+':  “'+ref.text+'”',36,109,47,paper,'left',w-72,'Georgia')
      })
      schema.paint((c,w,h)=>{
        c.fillStyle='#191d1c';c.fillRect(0,0,w,h)
        label(c,marked?'Five seconds from the request to the reply. Twenty-three from the first 1202.':muted?'The printed page only. No tape is used here.':concurrent?'“'+concurrent.name+'” sounds alike on '+(concurrent.peers.length+1)+' recordings':'From the first 1202 to Houston’s reply, on 52 recordings',w/2,h/2,45,amber,'center',1690,'Georgia')
      })
    }
    status.heldSecond=a
    status.matches=concurrent?1+concurrent.peers.length:0
    status.line=m==='reset'?'Walk forward and the tapes start.':
      m==='flow'?(t>=26?'Walk back past the gold line to hear it again.':select.note):
      (cut?cut.status==='noise'?'The archive marked this part as noise.':'One second, held. Listen to it as long as you like.':'No tape for this second. The gap stays empty.')+
        (concurrent?' “'+concurrent.name+'” sounds alike on '+(1+concurrent.peers.length)+' recordings.':'')
    status.hint=steps(m==='reset'?'←  The missing voice       ↑  The 1202       Beyond the photograph  →':
      m==='flow'?'←  →  another desk     ↑  '+(baseline?'all 52 recordings':'hold one second')+'     ↓  start again':
      (m==='hold'?'←  →  the same second at another desk     ↑  all 52 recordings     ↓  go on':'←  →  one recording at a time     ↓  back to the desks'))
    return status
  }
  function inspect(ray){
    if(!printed.mesh.visible)return null
    const hit=ray.intersectObjects([printed.mesh],false)[0]
    if(!hit)return null
    // The scale, row spacing and gutters are those of drawLines above.
    const y=(1-hit.uv.y)*520-10
    const line=lines[Math.floor(y/102)]
    return line&&y%102<=92?{kind:'transcript',line,distance:hit.distance}:null
  }
  return {update,reset,status,inspect,stage(state){if(!!state!==!!staged){tick='';selected=null};staged=state},
    seal(value){if(sealed!==value){sealed=value;printed.paint(drawLines)}},mark(value){if(marked!==value){marked=value;printed.paint(drawLines)}}}
}
