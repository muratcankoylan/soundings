// What the machine wrote for these three seconds, on a paper slip under each
// dial's lamp. A slip prints while its own tape speaks and then stays, so the
// witnesses the visitor has met hang side by side.
import * as T from 'three'
import {held,count} from './sentence.js'
import {shuttle,deskCodes,deskNames} from './shuttle.js'

const pitch=Math.PI*2/count,drumZ=-9.6,radius=4.93,top=1.816
const width=.545,height=.236,W=768,H=332,most=16

// The part of a caption that its tape has reached.
export function printed(text,share){
  const words=text.split(/\s+/)
  return words.slice(0,Math.max(0,Math.min(words.length,Math.ceil(share*words.length)))).join(' ')
}
export function wrap(text,limit,measure){
  const lines=['']
  for(const word of text.split(/\s+/)){
    const next=(lines.at(-1)+' '+word).trim()
    if(lines.at(-1)&&measure(next)>limit)lines.push(word)
    else lines[lines.length-1]=next
  }
  return lines
}
// Short words large, a long remark small. It has to stay on the paper.
export function fit(text,measure,{limit=650,rows=[[78,1],[72,2],[52,3],[40,4],[34,5]]}={}){
  for(const [size,most] of rows){
    const lines=wrap(text,limit,s=>measure(s,size))
    if(lines.length<=most&&lines.every(s=>measure(s,size)<=limit))return {size,lines}
  }
  const [size]=rows.at(-1)
  return {size,lines:wrap(text,limit,s=>measure(s,size))}
}
// Right against the drum the paper draws together and comes down to the eyes,
// so its heading never leaves the frame. `tan` is half the view's height at
// one metre.
export function scaled({r,y,tan,aspect}){
  const d=Math.max(.1,r-radius)
  return {size:Math.min(1,.86*2*d*tan*aspect/width),high:Math.min(top,y+.84*d*tan)}
}
// On a narrow screen a small slip has room to spare above its dial. It slides
// towards the place on the drum that the visitor looks at, inside its own slot.
export function looked(x,z,dx,dz){
  const a=dx*dx+dz*dz,b=x*dx+z*dz,c=x*x+z*z-radius*radius,k=b*b-a*c
  if(k<0||b>0||!a)return Math.atan2(x,z)
  const t=(-b-Math.sqrt(k))/a
  return Math.atan2(x+dx*t,z+dz*t)
}
export function aside(a,at,size){
  const slack=Math.max(0,(pitch-size*width/radius)/2-.003)
  return Math.max(-slack,Math.min(slack,Math.atan2(Math.sin(at-a),Math.cos(at-a))))
}
// Out a little slower than back, and then perfectly still.
export const eased=(out,goal,dt)=>goal>out?Math.min(goal,out+dt*3.2):Math.max(goal,out-dt*4)
export function stamp(t){
  const n=Math.floor(t+1e-6)
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':')
}

function sheet(root,i){
  const image=document.createElement('canvas')
  image.width=W;image.height=H
  const c=image.getContext('2d',{alpha:false}),tex=new T.CanvasTexture(image)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,toneMapped:false}))
  const a=(i-24)*pitch
  mesh.name='First Step · machine caption'
  mesh.position.set(Math.sin(a)*radius,top,drumZ+Math.cos(a)*radius)
  mesh.rotation.set(-.1,a,0,'YXZ')
  mesh.visible=false
  root.add(mesh)
  const font=size=>size+'px Georgia, "Times New Roman", serif'
  const measure=(s,size)=>{c.font=font(size);return c.measureText(s).width}
  let out=0,shown=null,shift=0
  function draw({head,text,all,quiet,foot}){
    const key=[head,text,foot].join('|')
    if(key===shown)return
    shown=key
    const paper=c.createLinearGradient(0,0,0,H)
    for(const [stop,ink] of [[0,'#8d7352'],[.05,'#dcc18f'],[.16,'#f2dfb8'],[.86,'#f4e3bf'],[1,'#d9bd8b']])paper.addColorStop(stop,ink)
    c.fillStyle=paper;c.fillRect(0,0,W,H)
    c.fillStyle='#2a2119'
    for(let y=24;y<H-10;y+=40)for(const x of [13,W-25])c.fillRect(x,y,12,17)
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#8a2c14';c.font='600 25px Menlo,Consolas,monospace';c.fillText(head,W/2,42,660)
    c.fillStyle='#6d5a40';c.font='600 23px Menlo,Consolas,monospace';c.fillText(foot,W/2,H-32,670)
    // Set the whole caption first, so words do not move while it prints.
    const {size,lines}=fit(all,measure)
    let left=text.length
    c.fillStyle=quiet?'#7f6d53':'#241a14'
    c.font=(quiet?'italic ':'')+font(size)
    c.textAlign='left'
    lines.forEach((line,k)=>{
      const y=H/2+4+(k-(lines.length-1)/2)*size*1.12
      if(left>0)c.fillText(line.slice(0,left),W/2-c.measureText(line).width/2,y)
      left-=line.length+1
    })
    tex.needsUpdate=true
  }
  return {i,mesh,draw,
    feed(dt,goal,now,{size,high,at}){
      const to=at==null?0:aside(a,at,size)
      shift=now||!mesh.visible?to:shift+(to-shift)*(1-Math.exp(-dt*5))
      mesh.position.x=Math.sin(a+shift)*radius;mesh.position.z=drumZ+Math.cos(a+shift)*radius
      mesh.rotation.y=a+shift
      out=eased(out,goal,now?1:dt)
      const t=out*out*(3-2*out)
      mesh.visible=t>.01
      mesh.scale.set(size,Math.max(.01,size*t),1)
      tex.repeat.y=t
      mesh.position.y=high-t*size*height*.5
    },
    get out(){return out},
    dim(value){mesh.material.color.setScalar(value)},
    dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();tex.dispose()}}
}

export function witnesses(clock,{read,describe=()=>{}}){
  const slips=new Map(),notes=new Map(),stats={slips:0,known:0,text:null,failed:false}
  let loading=false,told='',index=-1,first=0,fits={size:1,high:top}
  // The machine's captions for one minute, 128 KB, once somebody is here.
  async function learn(){
    loading=true
    try{
      const head=shuttle(read)
      for(let i=0;i<count;i++){
        const w=held(i)
        if(!w||notes.has(i))continue
        const r=await head.seek(deskCodes[i],393840+w.from+(w.kind==='b'?.7:.5))
        notes.set(i,{caption:r.status==='speech'&&r.caption||null,start:r.start-393840,end:r.end-393840})
      }
      stats.known=notes.size;stats.failed=false
    }catch{
      stats.failed=true
      setTimeout(()=>{loading=false},6000)
    }
  }
  function line(i,t){
    const w=held(i),note=notes.get(i)
    if(!w)return null
    const foot=deskNames[i]+'  ·  '+stamp(393840+w.from)+' ± 2.5 s'
    if(w.silent)return {head:'THE ARCHIVE',text:'kept no sound here',all:'kept no sound here',quiet:true,foot}
    if(!note)return {head:'THE MACHINE',text:stats.failed?'could not be reached':'',all:stats.failed?'could not be reached':'…',quiet:true,foot}
    if(!note.caption)return {head:'THE MACHINE WROTE',text:'nothing',all:'nothing',quiet:true,foot}
    const share=t===null?1:(t-.12-note.start)/Math.max(.5,note.end-note.start-.3)
    return {head:'THE MACHINE WROTE',text:printed(note.caption,share),all:note.caption,quiet:false,foot}
  }
  function say(text){if(text!==told){told=text;describe(text)}}
  function update(dt,covered=-1,view=null){
    if(view)fits={...scaled(view),at:view.at}
    const {mode,reduced}=clock.stats
    if(mode&&!loading)void learn()
    // The paper draws back while one tape runs on, and goes with the visitor.
    const gone=!clock.seat,away=gone||mode==='tape'||mode==='loading'
    const now=mode==='hold'?clock.stats.index:-1
    if(now!==index){
      // Whatever a slip had left to say, it says as the visitor moves on.
      if(slips.has(index)){const rest=line(index,null);if(rest)slips.get(index).draw(rest)}
      index=now;first=0
    }
    if(index>=0){
      const t=clock.seconds(),full=clock.stats.passes>0||first>9
      if(t!==null)first+=dt
      const text=line(index,full||reduced?null:t??-1)
      if(text){
        if(!slips.has(index)){
          slips.set(index,sheet(clock.root,index))
          if(slips.size>most){
            const old=slips.keys().next().value
            slips.get(old).dispose();slips.delete(old)
          }
        }
        slips.get(index).draw(text)
        const note=notes.get(index)
        say(deskNames[index]+' · '+stamp(393840+held(index).from)+' ±2.5 s'+
          (held(index).silent?' · No sound was kept here':note?.caption?' · Machine caption · '+note.caption:note?' · No machine caption':''))
      }else say('')
    }else say('')
    for(const s of slips.values()){
      s.feed(dt,away||s.i===covered?0:1,reduced,fits)
      s.dim(s.i===index?1:.52)
    }
    if(gone)for(const s of [...slips.values()])if(!s.out){s.dispose();slips.delete(s.i)}
    stats.slips=slips.size;stats.text=index>=0?line(index,null)?.all??null:null
  }
  return {update,stats,caption:i=>notes.get(i)?.caption??null,
    dispose(){for(const s of slips.values())s.dispose();slips.clear()}}
}
