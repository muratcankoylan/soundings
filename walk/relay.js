import {counter} from './follow.js'
import * as T from 'three'
import {spent} from './spent.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Every bay is also independently playable. The story graph supplies
// relationships, the original channel clock orders the physical stations.
const clock=s=>[Math.floor(s/3600),Math.floor(s%3600/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':')
// Show an interval's exact leading edge beside the separately printed onset.
// The leading edge often precedes the words on the page by a fraction of a second.
const tapeTime=s=>clock(s)+'.'+String(Math.round(s*1000)%1000).padStart(3,'0')
const time=()=>performance.now()
export async function relay(scene,{read,media,levels,record,describe,issue}){
  const graphs=await Promise.all(['/journey','/surface'].map(async path=>{
    const response=await fetch(path)
    if(!response.ok)throw Error('No listening index')
    return response.json()
  }))
  const stations=graphs.flatMap((g,i)=>Object.entries(g.stops).map(([key,s])=>{
    const m=g.media[s.audio]
    if(!/^radio-[12]-\d+-\d+-\d+$/.test(s.audio)||!Number.isFinite(m.start))throw Error('Unknown tape')
    const src=!i?'/voice/'+s.audio:m.assembled?'/surface/passage.wav':'/loops/media/'+s.audio
    return {key,s,m,src}
  }).sort((a,b)=>a.m.start-b.m.start))
  if(stations.length!==16||new Set(stations.map(r=>r.key)).size!==16)throw Error('Receiver mismatch')
  const byKey=new Map(stations.map(r=>[r.key,r]))
  const root=new T.Group()
  root.position.set(0,0,7.86);root.scale.x=.79
  root.rotation.y=Math.PI
  scene.add(root)
  const {metal,wood}=media.surfaces
  function skin(color,scan,roughness,metalness){
    return new T.MeshStandardMaterial({color,map:scan.diff,normalMap:scan.nor_gl,normalScale:new T.Vector2(.48,.48),roughness,metalness})
  }
  const dark=skin(0x414142,metal,.74,.23),trim=skin(0xe7b472,metal,.4,.46)
  const shell=skin(0xc2a387,wood,.62,.045)
  const bulb=new T.MeshBasicMaterial({color:0xffdba0})
  function set(geo,material,x,y,z,parts){
    const mesh=new T.InstancedMesh(geo,material,parts.length)
    const mat=new T.Matrix4()
    parts.forEach((pos,i)=>mesh.setMatrixAt(i,mat.makeTranslation(x+pos,y,z)))
    root.add(mesh)
    return mesh
  }
  const xs=stations.map((_,i)=>(i-7.5)*.88+(i<8?-2.07:2.07))
  const box=(w,h,d,mat,x,y,z,parts=xs)=>set(new RoundedBoxGeometry(w,h,d,1,.006),mat,x,y,z,parts)
  const main=box(.85,2.58,.186,shell,0,1.323,0)
  // The plinth bears on the floor. Keep the original cabinet and pick face.
  box(.844,.346,.189,dark,0,.173,.028)
  box(.805,1.123,.069,dark,0,1.084,.111)
  box(.786,.884,.069,trim,0,2.11,.112)
  box(.761,.856,.042,dark,0,2.11,.143)
  box(.834,.068,.223,trim,0,2.605,.019)
  box(.804,.012,.059,bulb,0,2.551,.115)
  box(.006,.019,.047,trim,0,1.531,.171)
  // Full-width slats and a slim pilot along the speaker's top edge.
  const tap=box(.696,.362,.019,dark,0,.85,.152)
  const lamps=set(new T.BoxGeometry(.68,.018,.009),
    new T.MeshBasicMaterial({color:0xffffff}),0,1.062,.17,xs)
  const bars=set(new T.BoxGeometry(.010,.351,.014),trim,0,.85,.17,
    xs.flatMap(x=>Array.from({length:35},(_,i)=>x+(i-17)*.019)))
  // The two banks run chronologically. Original pages refer to the
  // adjacent descent calls. The photographs are separate exposures.
  const panels=[...media.register.slice(0,2),media.pages[1],...media.register.slice(2)]
  const centers=[-8.02,-5.67,-3.32,3.32,5.67,8.02]
  // Carry the panel backs to the rear wall at z = 8. The muntins stop
  // below the lower flange and the lamps sit in the canopy underside.
  const wall=root.position.z-8
  box(2.32,2.86,.039-wall,dark,0,4.095,(wall+.039)/2,centers)
  box(2.24,2.759,.04,trim,0,4.095,.057,centers)
  box(2.22,2.74,.043,dark,0,4.095,.088,centers)
  box(.052,2.97,.099,trim,0,4.044,.038,centers.flatMap(x=>[x-1.148,x+1.148]))
  box(2.26,.07,.327,dark,0,5.468,.108,centers)
  box(2.16,.013,.108,bulb,0,5.43,.215,centers)
  for(const [i,map] of panels.entries()){
    const w=2.088,h=root.scale.x*w*map.image.height/map.image.width
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,color:i<3?0xc3b295:0xeee9e1}))
    mesh.position.set(centers[i],4.113,.122);root.add(mesh)
    if(i>=3){
      const support=document.createElement('canvas')
      support.width=1024;support.height=70
      const pen=support.getContext('2d')
      pen.fillStyle='#191612';pen.fillRect(0,0,1024,70)
      pen.font='30px Menlo,monospace';pen.textAlign='center';pen.fillStyle='#d9c6a0'
      pen.fillText('AS11–40–'+['5867','5878','5943'][i-3]+'     /     SEPARATE EXPOSURE',512,49)
      const t=new T.CanvasTexture(support)
      t.colorSpace=T.SRGBColorSpace
      const frame=new T.Mesh(new T.PlaneGeometry(2.096,.146),new T.MeshBasicMaterial({map:t}))
      frame.position.set(centers[i],2.858,.127);root.add(frame)
    }
  }
  const head=new T.Mesh(new T.BoxGeometry(.007,.183,.018),new T.MeshBasicMaterial({color:0xffb05b}))
  root.add(head)
  head.visible=false
  const card=document.createElement('canvas')
  card.width=4096;card.height=2048
  const ctx=card.getContext('2d')
  const atlas=new T.CanvasTexture(card)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  const xy=[],uv=[],ix=[]
  function plane(x,y,w,h,u,v,W,H){
    const n=xy.length/3
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      xy.push(x+w*(a-.5),y+h*(b-.5),.167)
      uv.push((u+W*a)/card.width,1-(v+H*(1-b))/card.height)
    }
    ix.push(n,n+1,n+2,n,n+2,n+3)
  }
  function draw(r,i){
    const {m,s}=r
    const u=i%8*512,v=Math.floor(i/8)*1024
    ctx.save();ctx.translate(u,v)
    const tint=ctx.createLinearGradient(0,0,0,510)
    tint.addColorStop(0,'#746250');tint.addColorStop(.105,'#ead4ab')
    tint.addColorStop(.4,'#d7bf93');tint.addColorStop(1,'#a18d69')
    ctx.fillStyle=tint;ctx.fillRect(0,0,512,512)
    ctx.fillStyle='#111915';ctx.fillRect(0,512,512,512)
    ctx.strokeStyle='#7f60512a'
    for(let y=42;y<507;y+=9)ctx.strokeRect(0,y,512,.6)
    const text=(str,y,size,ink='#342920')=>{
      ctx.font=size+'px Menlo,monospace';ctx.fillStyle=ink
      ctx.fillText(str,34,y,446)
    }
    text('TAPE   '+tapeTime(m.start),58,26)
    text(s.title,116,31,'#1d1613')
    const leaf=r.s.reviewed[0]
    const line=leaf?.text||s.interpretation
    const words=line.split(/\s+/)
    let row='',j=0
    ctx.font='23px Menlo,monospace'
    for(const word of words){
      if(ctx.measureText(row+' '+word).width>447){
        text(row,177+34*j++,23);row=''
      }
      row+=(row?' ':'')+word
    }
    text(row,177+34*j,23)
    const kind=leaf?'PRINT   '+clock(leaf.onset)+'   /   PDF '+leaf.page.split('-').pop():'INTERPRETATION'
    text(kind,442,21,'#813019')
    text(r.s.audio,482,19,'#2f251d')
    const meter=levels[s.audio]
    if(!meter||meter.source!==m.sha256||meter.peaks.length!==184)throw Error('Unverified meter')
    text(r.m.assembled?'4 ADJACENT CUTS':r.m.channel,584,27,'#fce1ad')
    ctx.fillStyle='#75bc91'
    meter.peaks.forEach((v,j)=>{
      const y=Math.max(.7,.24*v)
      ctx.fillRect(26+j*2.5,668-y,1.98,2*y)
    })
    text('−60 … 0 dBFS       '+(m.end-m.start).toFixed(3)+' s',767,20,'#a7b9a5')
    ctx.restore()
    plane(xs[i],2.11,.745,.819,u+1,v+1,510,510)
    plane(xs[i],1.362,.776,.404,u+1,v+535,510,266)
    r.position=[-xs[i]*root.scale.x,.85,7.63]
    r.index=i
  }
  stations.forEach(draw)
  spent(atlas,true)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xy,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(ix)
  const paper=new T.Mesh(geometry,new T.MeshBasicMaterial({map:atlas}))
  root.add(paper)
  root.updateMatrixWorld(true)
  function pick(ray){
    const h=ray.intersectObjects([main,tap,paper],false)[0]
    if(!h)return null
    const index=h.object===paper?Math.floor(h.faceIndex/4):h.instanceId
    return {id:stations[index].key,relay:true,distance:h.distance}
  }
  let context,bus,order=[],active=null,focus=-1,epoch=0,source,delay,request
  const cache=new Map()
  const stats={playing:null,seen:0,issued:0}
  const ink=new T.Color()
  function light(){
    stations.forEach((r,i)=>{
      const engaged=r===active
      lamps.setColorAt(i,ink.setHex(engaged?0xffd786:focus===i?0xf19b48:order.includes(r.key)?0xb66134:0x804728))
    })
    lamps.instanceColor.needsUpdate=true
  }
  light()
  function update(reduced){
    head.visible=!!active&&!!source&&!reduced
    if(head.visible){
      const phase=Math.max(0,Math.min(1,(context.currentTime-source.at)/source.node.buffer.duration))
      head.position.set(xs[active.index]+.694*(phase-.5),1.361,.181)
    }
  }
  function stop(){
    ++epoch;clearTimeout(delay)
    request?.abort()
    if(source){
      source.onended=null
      const {node,gain}=source
      gain.gain.setTargetAtTime(0,context.currentTime,.006)
      node.stop(context.currentTime+.04)
      source=null
    }
    if(active)describe('')
    order=[];active=null;stats.playing=null
    bus?.active(false);light()
  }
  async function start(path,reason=''){
    if(!context||!path.length||!path.every(k=>byKey.has(k)))throw Error('Unknown path')
    stop()
    const id=epoch,begin=time()
    stats.issued++
    order=path.slice()
    async function advance(){
      if(epoch!==id)return
      if(!order.length){stop();return}
      const row=byKey.get(order.shift())
      active=row;light()
      const {m,s,key,position,src}=row
      if(!cache.has(key)){
        request=new AbortController()
        const bytes=await read(src,m.sha256,request.signal)
        if(epoch!==id)return
        const buffer=await context.decodeAudioData(bytes)
        if(epoch!==id)return
        cache.set(key,buffer)
      }
      const node=context.createBufferSource()
      const gain=context.createGain()
      const at=context.currentTime
      bus.move(position);bus.active(true)
      node.buffer=cache.get(key)
      node.connect(gain);gain.connect(bus.input)
      gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(1,at+.009)
      const end=at+node.buffer.duration
      gain.gain.setValueAtTime(1,end-.012);gain.gain.linearRampToValueAtTime(0,end)
      node.onended=()=>{
        node.disconnect();gain.disconnect()
        if(id!==epoch)return
        api.complete(s.audio)
        source=null;bus.active(false)
        if(!order.length){stop();return}
        delay=setTimeout(()=>advance().catch(failure),.52*1000)
      }
      source={node,gain,at}
      node.start()
      stats.playing=key;stats.seen++
      record('relay',{key,audio:s.audio,point:position,ms:time()-begin})
      const print=s.reviewed[0]
      describe(s.title+' · Tape '+tapeTime(m.start)+(print?' · Print '+clock(print.onset):'')+
        ' · '+m.channel+' · '+s.interpretation)
    }
    function failure(){
      if(id===epoch){stop();issue('Recording unavailable. The other stations remain open.')}
    }
    await advance().catch(failure)
  }
  const display=counter(T,.738,.106)
  const api={localReceivers:stations,pick,start,stop,stats,update,
    get busy(){return !!active},
    indicate(r){
      if(!r){display(null);return}
      display(r,root,xs[byKey.get(r.mount).index],.569,.155)
    },
    init(ctx,audio){context=ctx;bus=audio.source({id:'Receiver',point:stations[0].position,level:1,priority:2})},
    focus(hit){const i=byKey.get(hit?.id)?.index??-1;if(focus!==i){focus=i;light()}},
    use(hit){return start([hit.id])}}
  return api
}
