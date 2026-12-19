import {Vector3} from 'three'
import {landmarks} from './guide-map.js'
import {rooms} from './guide-intent.js'

const gold='#ffcf89',mint='#a0ead8',ivory='#fff7e9',ink='rgba(6,19,20,.91)'
const mono='11px Menlo, Consolas, monospace'
const medium={photo:'PRINT',tape:'AUDIO',transcript:'TRANSCRIPT',film:'16 MM'}
const samples=[[0,0],[-.45,.22],[.45,.22],[-.62,-.24],[.62,-.24],[0,.46],[0,-.36]]
const inFrame=p=>p.z>=-1&&p.z<=1&&Math.abs(p.x)<.99&&Math.abs(p.y)<.98
const short=p=>p.frame.split('-').at(-1)

function reticle(ctx,x,y,color){
  ctx.strokeStyle=color
  ctx.lineWidth=1.5
  for(let i=0;i<4;i++){
    ctx.beginPath()
    ctx.arc(x,y,9,(i+.11)*Math.PI/2,(i+.89)*Math.PI/2)
    ctx.stroke()
  }
  ctx.fillStyle=color
  ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill()
}

// Deduplicate by print, not by search. Agreement is itself a result.
function comparison(ctx,v,vault,width,top,limit,describe){
  const groups=new Map([[v.anchor,{point:v.anchor,labels:['Source']}]])
  for(const {mode,point,rank} of v.links){
    const group=groups.get(point)??{point,rank,labels:[]}
    const label={image:'DINOv2',title:'SigLIP 2',next:'Next',match:
      v.anchor.reason==='overlap'?v.anchor.support+' pts':v.anchor.reason==='next'?'Next':'Pair'}[mode]
    if(!group.labels.includes(label))group.labels.push(label)
    groups.set(point,group)
  }
  // In a narrow view the prints stack vertically. The top print already
  // shows its method, so reserve the header for the next exposure.
  if(v.floating&&(width<innerHeight||limit<420)){
    for(const {point,labels} of groups.values())describe.push(labels.join(', ')+' '+point.frame)
    const next=v.links.find(link=>link.mode==='next')?.point
    if(!next)return top
    const text='Next on the roll · '+short(next)+(next===v.links.find(link=>link.mode==='match')?.point&&
      v.anchor.reason==='overlap'?' · '+v.anchor.support+' matched points':'')
    ctx.font=mono
    const span=Math.min(width-24,Math.ceil(ctx.measureText(text).width)+24)
    ctx.fillStyle=ink
    ctx.fillRect((width-span)/2,top,span,24)
    ctx.fillStyle=ivory;ctx.textAlign='center'
    ctx.fillText(text,width/2,top+16,span-14)
    ctx.textAlign='left'
    return top+30
  }
  const count=groups.size,col=Math.min(124,Math.floor((width-24)/count))
  const extra=v.ranks&&limit-top>192?49:0
  const size=Math.min(74,col-19,limit-top-77-extra)
  if(size<24)return top
  const x=Math.round((width-count*col)/2),y=top+16
  ctx.fillStyle=ink
  ctx.fillRect(x,top,col*count,size+67+extra)
  ctx.textAlign='center'
  const image=vault.contactSheet.image
  let i=0
  for(const {point,labels,rank} of groups.values()){
    const cx=x+(i+.5)*col
    i++
    const color=point===v.anchor?gold:point===v.selected||point===v.approach?mint:ivory
    const [u,t,w,h]=vault.asked.rows[point.index].crop
    const scale=size/Math.max(w,h)
    ctx.drawImage(image,u,t,w,h,cx-w*scale/2,y+(size-h*scale)/2,w*scale,h*scale)
    if(color!==ivory){
      ctx.strokeStyle=color
      ctx.strokeRect(cx-size/2-3,y-3,size+6,size+6)
    }
    ctx.fillStyle=color
    ctx.font='15px Georgia, serif'
    ctx.fillText(short(point),cx,y+size+21,col-5)
    ctx.font=mono
    ctx.fillText(labels.join(' · '),cx,y+size+38,col-6)
    describe.push(labels.join(', ')+' '+point.frame)
    if(extra){
      const first=point===v.anchor
      for(const [row,key] of ['image','title'].entries()){
        const number=rank?.[key]
        const text=first?(row?'Title rank':'Image rank'):(number??'—')
        ctx.fillStyle=number===1?mint:ivory
        ctx.font=first?mono:'14px Menlo, Consolas, monospace'
        ctx.fillText(text,cx,y+size+63+row*19,col-6)
      }
      if(rank)describe.push('Image rank '+rank.image+', title rank '+rank.title)
    }
  }
  ctx.textAlign='left'
  return top+size+76+extra
}

export function createVision({camera,room,read,vault,bar}){
  const canvas=document.getElementById('guide-vision'),ctx=canvas.getContext('2d')
  const pos=new Vector3()
  let refreshed=0,area,focus,scan,hits=[],previous='',labels=[]
  const project=point=>pos.copy(point).project(camera)
  // Project likely subjects, but require an actual intersection with the
  // current room's picker. Map coordinates alone are never a visibility test.
  function measure(){
    hits=[]
    const add=(x,y,id)=>{
      const r=read.probe(area,x,y)
      if(!r||id&&r.hit.id!==id||hits.some(h=>h.hit.id===r.hit.id))return
      hits.push(r)
    }
    if(focus&&area===rooms.photographs){
      const p=project(focus)
      if(inFrame(p))add(p.x,p.y,focus.id)
    }
    if(!scan)return
    // A run of wall mounts can fill the label budget before the other
    // wall gets sampled. Give the centre and both sides first refusal.
    if(area===rooms.photographs){
      add(0,0);add(-.54,0);add(.54,0)
    }
    let budget=10
    for(const target of Object.values(landmarks)){
      if(target.room!==area)continue
      const p=project(target)
      if(!inFrame(p))continue
      add(p.x,p.y)
      if(hits.length>=5||!--budget)return
    }
    for(const [x,y] of samples){
      add(x,y)
      if(hits.length>=5)break
    }
  }
  function draw(v){
    const target=v?.approach??v?.selected
    if(!v||!v.links&&!v.scanning&&!target){
      if(!canvas.hidden)canvas.hidden=true
      if(previous)canvas.removeAttribute('aria-label')
      previous='';hits=[];labels=[];area=null
      return
    }
    const now=performance.now(),w=innerWidth,h=innerHeight,dpr=Math.min(2,devicePixelRatio)
    const limit=Math.floor(bar.getBoundingClientRect().top)-9
    const here=room()
    if(here!==area||target!==focus||v.scanning!==scan||now-refreshed>=220){
      area=here;focus=target;scan=v.scanning;refreshed=now
      measure()
    }
    const marks=[]
    for(const {point,hit} of hits){
      const p=project(point)
      if(!inFrame(p))continue
      marks.push({x:Math.round((1+p.x)*w/2),y:Math.round((1-p.y)*h/2),
        range:point.distanceTo(camera.position).toFixed(1),hit})
    }
    const key=JSON.stringify([w,h,dpr,limit,marks.map(m=>[m.x,m.y,m.range,m.hit.id]),
      v.anchor?.id,v.ranks,v.relation,target?.id,v.floating])
    if(previous===key)return
    previous=key
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
      ctx.setTransform(dpr,0,0,dpr,0,0)
    }
    ctx.clearRect(0,0,w,h)
    labels=[]
    const describe=[],occupied=[]
    const top=v.links?comparison(ctx,v,vault,w,12,limit,describe):10
    for(const {x,y,range,hit} of marks){
      if(y<top+10||y>limit-10)continue
      const name=hit.name,color=target?.id===hit.id&&(!v.links||v.anchor===target)?gold:mint
      const line=medium[hit.kind]+'   '+range+' m'
      ctx.font='16px Georgia, serif'
      const width=Math.min(211,Math.max(127,Math.ceil(ctx.measureText(name).width)+24))
      const side=x+width+55<w&&x<w*.64?1:-1
      let left=side===1?x+38:x-38-width
      const vertical=left<8||left+width>w-8
      if(vertical)left=Math.max(8,Math.min(w-width-8,Math.round(x-width/2)))
      const above=y-85>=top,base=above?y-38:y+38
      const bottom=above?base:base+48
      if(bottom>limit||occupied.some(b=>left<b.x+b.w+18&&left+width+18>b.x&&Math.abs(bottom-b.y)<67))continue
      occupied.push({x:left,y:bottom,w:width})
      labels.push({x:2*x/w-1,y:1-2*y/h,id:hit.id})
      ctx.strokeStyle=color;ctx.lineWidth=1
      ctx.beginPath();ctx.moveTo(x+(vertical?0:side*8),y+(above?-8:8))
      ctx.lineTo(vertical?x:x+side*38,base)
      ctx.moveTo(left,base);ctx.lineTo(left+width,base);ctx.stroke()
      reticle(ctx,x,y,color)
      ctx.fillStyle=ink;ctx.fillRect(left,bottom-48,width,48)
      ctx.fillStyle=ivory;ctx.font='16px Georgia, serif'
      ctx.fillText(name,left+11,bottom-27,width-22)
      ctx.fillStyle=color;ctx.font=mono
      ctx.fillText(line,left+11,bottom-10,width-22)
      describe.push(name+' · '+line)
      if(occupied.length>=(w<600?2:v.links?1:3))break
    }
    const label=describe.join('. ')
    if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label)
    canvas.hidden=!label
  }
  // The speaker and the renderer use the same subset after collision
  // avoidance. Re-check the surface if the viewer turned during the request.
  function visible(){
    if(area!==room()||canvas.hidden)return []
    return labels.flatMap(({x,y,id})=>{
      const hit=read.probe(area,x,y)
      return hit?.hit.id===id?[{...hit,x}]:[]
    }).sort((a,b)=>a.x-b.x)
  }
  return {draw,visible}
}
