import {placed} from './programme.js'

// One sentence, thirty-four tapes. The sentence loops on a single clock that
// never restarts. Walking only changes which tape carries it. The machine's
// own words for that tape travel along the rail on a strip of paper.
const rate=16000,edge=.012,swap=.07
// Every matching cut holds at least .896 s before its alignment point and
// 1.792 s after it, so one window of the sentence fits all of them.
export const phrase={before:.896,spoken:2.688,rest:.74}
export const period=phrase.spoken+phrase.rest
export const phaseAt=(t,zero)=>((t-zero)%period+period)%period
// The next silence, and the moment the sentence may come back from its start.
export function pause(t,zero,seconds){
  const p=phaseAt(t,zero),from=p<phrase.spoken?t-p+phrase.spoken:t
  return {from,until:zero+Math.ceil((from+seconds-zero)/period-1e-9)*period}
}

// Which sleeve somebody is with, in metres of the hall. Facing a sleeve picks
// it. Looking down the aisle picks one far enough ahead to be in the picture.
export function beside({x,z,dx,dz,narrow=false},held,{count,rail,start,pitch}){
  const n=Math.hypot(dx,dz)||1,u=dx/n,w=dz/n
  // On the middle line a glance to one side is enough to choose that rail.
  const was=held==null?0:held%2?1:-1
  const side=Math.abs(u)>.42?+(u>0):was&&Math.abs(x)<.34?+(u*was<-.14?was<0:was>0):+(x>=0)
  const s=side?1:-1,gap=rail-x*s
  const most=narrow?3.8:3,lead=Math.max(-most,Math.min(most,gap*w/Math.max(.2,u*s)))
  const at=-z-lead,last=count/2-1
  // From the door, looking in is not enough. They have to come up to the rail.
  if(at<start-.62||at>start+last*pitch+.62||-z<start-2.1)return null
  if(held!=null&&held%2===side&&Math.abs(at-start-(held>>1)*pitch)<pitch/2+.04)return held
  return 2*Math.max(0,Math.min(last,Math.round((at-start)/pitch)))+side
}

// Two lines of paper. Both end where the sentence ends, so "Earth" and "front
// window" hold still while the words around them change.
const room=36
const crop=(s,n)=>s.length<=n?s:s.slice(0,s.lastIndexOf(' ',n-1)).replace(/[,.]$/,'')+' …'
export function strip(text){
  const s=String(text??'').trim().replace(/\s+/g,' ')
  if(!s)return ['','']
  const m=/\bearth\b[,.!?]?/i.exec(s)
  let at=m?m.index+m[0].length:0
  if(!m||at>room+4){
    if(s.length<=room)return ['',s]
    const stop=s.slice(0,room+1).search(/[.?!] (?!.*[.?!] )/)
    at=stop>8?stop+1:s.lastIndexOf(' ',Math.min(room,Math.ceil(s.length/2)+4))
    if(at<1)at=room
  }
  const [a,b]=[s.slice(0,at).trim(),s.slice(at).trim()]
  return b?[a,crop(b,room)]:['',a]
}

// The rule on the sleeve, and nothing more than the rule. A tape with a
// visitor's words goes beside the machine caption that has the most of the
// same words in the same order. Fewer other words wins a tie, then the shelf.
export const plain=s=>String(s??'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').trim().split(/\s+/).filter(Boolean)
export function common(a,b){
  let row=new Uint8Array(b.length+1)
  for(const x of a){
    const next=new Uint8Array(row.length)
    for(let j=0;j<b.length;j++)next[j+1]=x===b[j]?row[j]+1:Math.max(row[j+1],next[j])
    row=next
  }
  return row[b.length]
}
export function neighbour(words,shelf,caption){
  const mine=plain(words)
  let best=null
  for(const row of shelf){
    const theirs=plain(caption(row))
    if(!theirs.length)continue
    const n=common(mine,theirs)
    if(n>1&&(!best||n>best.shared||n===best.shared&&theirs.length<best.length))
      best={id:row.id,shared:n,length:theirs.length}
  }
  return {...best??{id:null,shared:0},words:mine.length}
}
// Two places on is the next sleeve along the same rail.
export function shelve(printed,notes){
  const order=[...printed]
  for(const [id,{beside:mate,hung}] of notes){
    if(!mate||!hung)continue
    const [row]=order.splice(order.findIndex(r=>r.id===id),1)
    order.splice(Math.min(order.length,order.findIndex(r=>r.id===mate)+2),0,row)
  }
  return order
}

async function decode(ctx,bytes){
  // Decode at the rate of the archive. The visitor's device runs at three
  // times that, and thirty-four loops would take three times the memory.
  try{return await new OfflineAudioContext(1,1,rate).decodeAudioData(bytes.slice(0))}
  catch{return ctx.decodeAudioData(bytes)}
}
const lead=(buffer,seconds)=>Math.min(1105/16000,Math.max(0,buffer.duration-seconds))
function fades(out,from,n,hz){
  const k=Math.min(n>>1,Math.round(edge*hz))
  for(let i=0;i<k;i++){out[from+i]*=i/k;out[from+n-1-i]*=i/k}
}
// The archived cut, unrepaired. Only its place in the loop is ours.
export function excerpt(samples,hz,at){
  const out=new Float32Array(Math.round(period*hz)),n=Math.round(phrase.spoken*hz)
  const from=Math.round((at-phrase.before)*hz)
  for(let i=Math.max(0,-from);i<n&&from+i<samples.length;i++)out[i]=samples[from+i]
  fades(out,0,n,hz)
  return {samples:out,gain:placed(out.subarray(0,n))}
}

export function singer({notify,read}){
  const loops=new Map(),busy=new Set(),retry=new Map()
  let ctx=null,bus=null,out=null,voice=null,zero=null,active=null,loud=0,spot=null
  function open(){
    if(ctx)return true
    const link=notify({type:'ready',descent:true,id:'chorus'})
    if(!link?.context||!link.destination)return false
    ctx=link.context;bus=link.destination
    out=ctx.createGain();out.gain.value=0;out.connect(bus)
    return true
  }
  // A dropped line is not a missing tape. Ask again a little later.
  // While the line itself is down, all of them wait together.
  let pause=0
  const failed=id=>!loops.has(id)&&Date.now()<Math.max(pause,retry.get(id)??0)
  async function prepare(row){
    if(loops.has(row.id)||busy.has(row.id)||busy.size>1||!open()||failed(row.id))return
    busy.add(row.id)
    try{
      const buffer=await decode(ctx,await read('/loops/media/'+row.id,row.hash))
      const cut=excerpt(buffer.getChannelData(0),buffer.sampleRate,lead(buffer,row.end-row.begin)+row.sync)
      const held=ctx.createBuffer(1,cut.samples.length,buffer.sampleRate)
      held.copyToChannel(cut.samples,0)
      loops.set(row.id,{buffer:held,gain:cut.gain})
    }catch(error){
      const later=Date.now()+6000,cause=error?.cause
      retry.set(row.id,later)
      if(cause instanceof TypeError||cause?.status>=500)pause=later
    }
    finally{busy.delete(row.id)}
  }
  function end(v,seconds=swap){
    if(!v)return
    const t=Math.max(ctx.currentTime,v.ready)
    v.gain.gain.setTargetAtTime(0,t,seconds/3)
    v.node.stop(t+seconds*2)
  }
  function sing(row,point,level,caption=''){
    const cut=loops.get(row.id)
    if(!cut?.buffer)return false
    const t=ctx.currentTime+.015
    zero??=t
    if(voice?.id!==row.id){
      const node=ctx.createBufferSource(),gain=ctx.createGain()
      node.buffer=cut.buffer;node.loop=true
      node.connect(gain);gain.connect(out)
      gain.gain.value=0
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(cut.gain,t+swap)
      node.onended=()=>{node.disconnect();gain.disconnect()}
      node.start(t,phaseAt(t,zero)%cut.buffer.duration)
      end(voice)
      voice={id:row.id,node,gain,ready:t+swap}
      active=row.id;spot=point
      notify({type:'play',id:row.id,descent:true,point,caption})
    }else if(Math.hypot(...point.map((v,i)=>v-spot[i]))>.2){spot=point;notify({type:'move',id:row.id,descent:true,point})}
    if(Math.abs(level-loud)>.02){loud=level;out.gain.setTargetAtTime(level,ctx.currentTime,.09)}
    return true
  }
  function rest(seconds=.25){
    if(!voice)return
    end(voice,seconds);voice=null
    notify({type:'stop',id:active,descent:true});active=null
  }
  return {prepare,sing,rest,
    // The label keeps its words while another attempt is under way.
    ready:id=>!!loops.get(id)?.buffer,failed,missing:id=>!loops.has(id)&&retry.has(id),
    get now(){return ctx?.currentTime??0},get zero(){return zero},get id(){return voice?.id??null},
    get loaded(){return loops.size}}
}

// HR1.15 as the archive holds it: five neighbouring cuts, end to end. Nothing
// is added between them. The second is only noise and may need the network. If
// it does not arrive its place stays silent, at its true length.
export const cuts=[
  ['radio-1-15-369000-7982592',null,0,2.944],
  ['radio-1-15-369000-8029696','24d0a437cd760fe404738f0d08e7a08573e38672b048ccc881c61ee07af69d44',2.944,1.792],
  ['radio-1-15-369000-8058368',null,4.736,6.112],
  ['radio-1-15-369000-8156160','d2c7304d5dadbe60b166ceca33c869643a64fbd01248904b02ef35af4c4d73db',10.848,.96],
  ['radio-1-15-369000-8171520','5929b295c9a67339c3083b99eadb4c25f8d11b5926a75daa6afecb4d938b63d4',11.808,2.848]
]
export const runtime=14.656
// Seconds on the tape, and the line of the scan that is being spoken. Placed
// against the waveform by forced alignment, to a tenth of a second or so.
export const spoken=[[0,1017],[3,1017],[4.7,1070],[6.3,1070],[6.75,1131],[7.35,1131],[7.6,1174],[runtime,1174]]
export const alarmAt=7.6
const printed='HR1.15 CAPCOM R · Uncut · The printed page has “Got the Earth right out our front window.” “Houston, you’re looking at our DELTA-H?” “That’s affirmative.” “PROGRAM ALARM.”'
export function lineAt(t){
  if(t<=0)return spoken[0][1]
  for(let i=1;i<spoken.length;i++){
    const [a,p]=spoken[i-1],[b,q]=spoken[i]
    if(t<=b){const k=(t-a)/(b-a);return p+(q-p)*k*k*(3-2*k)}
  }
  return spoken.at(-1)[1]
}
export function reel({notify,read,hashes}){
  let ticket=0,now=null,made=null,abort=null
  const stats={at:null,pending:false,plays:0,heard:false,gap:false,error:null}
  async function build(ctx,signal){
    const parts=await Promise.all(cuts.map(async([id,hash,,seconds],i)=>{
      try{
        const buffer=await decode(ctx,await read('/loops/media/'+id,hash??hashes[id],signal))
        return {buffer,seconds}
      }catch(e){
        if(i!==1||signal.aborted)throw e
        return null
      }
    }))
    const hz=parts[0].buffer.sampleRate,all=ctx.createBuffer(1,Math.round(runtime*hz),hz),out=all.getChannelData(0)
    parts.forEach((part,i)=>{
      if(!part)return
      const [,,begin,seconds]=cuts[i],from=Math.round(begin*hz),n=Math.min(out.length-from,Math.round(seconds*hz))
      const cut=part.buffer.getChannelData(0)
      out.set(cut.subarray(Math.round(lead(part.buffer,seconds)*hz)).subarray(0,n),from)
    })
    fades(out,0,out.length,hz)
    // One gain for the whole run. The hiss stays as quiet as it is.
    return {buffer:all,gain:placed(out),gap:!parts[1]}
  }
  async function play(point){
    stop()
    const mine=++ticket
    stats.pending=true;stats.error=null
    abort=new AbortController()
    try{
      const {context,destination}=notify({type:'play',id:cuts[2][0],descent:true,point,caption:printed})||{}
      if(!context||!destination)throw Error('Audio unavailable')
      now={context}
      // A run with a hole in it tries again for the missing piece.
      if(!made||made.gap)made=await build(context,abort.signal)
      if(mine!==ticket)return false
      const node=context.createBufferSource(),gain=context.createGain()
      node.buffer=made.buffer;gain.gain.value=made.gain
      node.connect(gain);gain.connect(destination)
      const start=context.currentTime+.6
      node.onended=()=>{node.disconnect();gain.disconnect();if(mine===ticket){stats.heard=true;finish()}}
      node.start(start)
      now={context,node,gain,start}
      stats.pending=false;stats.gap=made.gap;stats.plays++;stats.at=0
      return true
    }catch(e){
      if(mine!==ticket)return false
      stats.error=String(e);finish()
      throw e
    }
  }
  function finish(){
    if(!now&&!stats.pending)return
    now=null;stats.at=null;stats.pending=false
    notify({type:'stop',id:cuts[2][0],descent:true})
  }
  function stop(){
    ticket++
    abort?.abort()
    if(now?.node){
      now.gain.gain.setTargetAtTime(0,now.context.currentTime,.05)
      now.node.stop(now.context.currentTime+.3)
    }
    finish()
  }
  return {play,stop,stats,
    update(){if(now?.node)stats.at=Math.max(0,now.context.currentTime-now.start)},
    get busy(){return stats.pending||stats.at!=null}}
}

// Paper at reading height. The machine types. A visitor writes by hand.
const wide=1.32,sheetW=1536,sheetH=348,tall=wide*sheetH/sheetW
const type='"Courier New","Liberation Mono",Courier,monospace',hand='italic %px "Iowan Old Style",Baskerville,Georgia,serif'
function sheet(T,w,h){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const map=new T.Texture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return {map,pen:canvas.getContext('2d',{alpha:false})}
}
function stock(pen,w,h){
  const fade=pen.createLinearGradient(0,0,0,h)
  fade.addColorStop(0,'#d8c8a4');fade.addColorStop(.12,'#e9dcbf');fade.addColorStop(.86,'#e6d8b9');fade.addColorStop(1,'#cdbb95')
  pen.fillStyle=fade;pen.fillRect(0,0,w,h)
}
// Words by hand, wrapped to a width. The size gives way before the words do.
function write(pen,text,x,y,width,size,rows){
  let lines
  for(;;size*=.9){
    pen.font=hand.replace('%',Math.round(size))
    lines=['']
    for(const word of text.split(/\s+/)){
      const next=(lines.at(-1)+' '+word).trim()
      if(lines.at(-1)&&pen.measureText(next).width>width)lines.push(word)
      else lines[lines.length-1]=next
    }
    if(lines.length<=rows||size<22)break
  }
  pen.textAlign='left'
  lines.slice(0,rows).forEach((s,i)=>pen.fillText(s,x,y+i*size*1.16,width))
  return {x:x+Math.min(width,pen.measureText(lines.at(-1)).width),y:y+(Math.min(rows,lines.length)-1)*size*1.16}
}

export function reader(T,parent,{x,y,build}){
  const {map,pen}=sheet(T,sheetW,sheetH)
  const group=new T.Group();group.name='The words that travel with you'
  const page=new T.Group();group.add(page)
  page.position.y=tall/2
  build(page,wide,tall)
  const lit=color=>new T.MeshBasicMaterial({color,toneMapped:false})
  const plane=(w,h,material,px,py,pz)=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
    mesh.position.set(px,py,pz);page.add(mesh);return mesh
  }
  plane(wide,tall,new T.MeshBasicMaterial({map,color:0xe4dcca,toneMapped:false}),0,0,.012)
  // The needle is the sentence's own clock. It never jumps when the tape does.
  const needle=plane(.007,.05,lit(0xc8521f),0,-tall/2+.018,.016)
  const caret=plane(.009,.062,lit(0x3a2c20),-wide/2+.05,.004,.015)
  parent.add(group);group.visible=false
  let shown=null,rise=0,side=null,z=0,yaw=0,blink=0,mark=null
  function print({id,desk,label,lines=['',''],mine='',foot='',waiting=false}){
    const key=JSON.stringify([id,label,lines,mine,foot,waiting])
    if(key===shown)return
    shown=key
    stock(pen,sheetW,sheetH)
    pen.textBaseline='alphabetic'
    pen.fillStyle='#40331f';pen.textAlign='left';pen.font='bold 38px '+type
    pen.fillText(id,44,58,220)
    pen.font='32px '+type;pen.fillText(desk,54+pen.measureText(id).width*38/32+18,58,560)
    pen.fillStyle=mine?'#a63c14':'#7a6440';pen.textAlign='right';pen.font='bold 29px '+type
    pen.fillText(label,sheetW-44,57,790)
    pen.fillStyle='#8f784f';pen.fillRect(44,80,sheetW-88,2)
    mark=null
    if(mine){
      pen.fillStyle='#a63c14'
      mark=write(pen,mine,48,foot?168:184,sheetW-120,foot?78:84,2)
      pen.fillStyle='#5b4a2e';pen.font='bold 36px '+type
      pen.fillText(foot,48,314,sheetW-96)
    }else{
      pen.fillStyle='#17130d';pen.textAlign='right';pen.font='bold 66px '+type
      // A window keeps its place on the second line. Anything else sits in the middle.
      const lone=!lines[0]&&!/window/i.test(lines[1])
      lines.forEach((s,i)=>pen.fillText(s,sheetW-44,lone?228:178+i*98,sheetW-88))
    }
    caret.visible=waiting
    caret.position.set(((mark?.x??48)+12-sheetW/2)*wide/sheetW,(sheetH/2-(mark?.y??184)+24)*wide/sheetW,.015)
    map.needsUpdate=true
  }
  return {group,print,
    get z(){return z},
    update(dt,{to,side:s,phase,eye,still,narrow,glide}){
      const up=to!=null&&(side==null||side===s||rise<.04)
      if(up&&side!==s){side=s;z=to}
      const ease=still?1:1-Math.exp(-dt/.06)
      rise+=((up?1:0)-rise)*ease
      group.visible=rise>.02
      if(!group.visible){side=up?side:null;return}
      // It rides beside whoever walks. Carried, it goes no faster than a run.
      if(to!=null&&side===s){
        const step=(to-z)*(still?1:1-Math.exp(-dt/(glide?.3:.085))),most=glide&&!still?7.5*dt:Infinity
        z+=Math.max(-most,Math.min(most,step))
      }
      const sign=side?1:-1,square=-sign*Math.PI/2
      // An upright phone sees a third as much. Fit the paper to its frame.
      const k=narrow?Math.max(.55,Math.min(1,.46*Math.hypot(eye.x-sign*x,eye.z-z))):1
      let turn=Math.atan2(eye.x-sign*x,eye.z-z)-square
      turn=Math.max(-.66,Math.min(.66,Math.atan2(Math.sin(turn),Math.cos(turn))))
      yaw+=(turn-yaw)*(still?1:1-Math.exp(-dt/.16))
      // Turned towards the reader, its far end stays out of the shelf over the tapes.
      group.position.set(sign*Math.min(x,2.1-k*wide/2*Math.sin(Math.abs(yaw))),y,z)
      group.rotation.y=square+yaw
      group.scale.set(k,k*Math.max(.001,rise),k)
      needle.visible=phase!=null&&phase<phrase.spoken
      if(needle.visible)needle.position.x=(phase/phrase.spoken-.5)*(wide-.09)
      blink=(blink+dt)%1.06
      caret.scale.y=still||blink<.6?1:.001
    }}
}

// A small label for the tape itself. It says whose words these are and why the
// tape hangs where it does. The paper above it has the rule in full.
export const rule=note=>note.beside?'It hangs beside '+note.code+'. Most same words, in the same order: '+note.shared+'.':
  'No caption has two of these words in order. It hangs with the blanks.'
export function sticker(T,parent,note){
  const w=640,h=456,{map,pen}=sheet(T,w,h)
  stock(pen,w,h)
  pen.textBaseline='alphabetic';pen.textAlign='left'
  pen.fillStyle='#a63c14';pen.fillRect(0,0,w,64)
  pen.fillStyle='#fff3da';pen.font='bold 40px '+type
  pen.fillText('YOUR WORDS, THIS VISIT',24,45,w-48)
  pen.fillStyle='#a63c14'
  write(pen,note.text,26,134,w-52,66,3)
  pen.fillStyle='#8f784f';pen.fillRect(24,336,w-48,2)
  pen.fillStyle='#33291a';pen.font='bold 40px '+type
  const why=['Sorted by shared words.',note.beside?note.code+' has the most: '+note.shared+'.':'No machine shares two.']
  why.forEach((s,i)=>pen.fillText(s,24,384+i*48,w-48))
  map.needsUpdate=true
  const mesh=new T.Mesh(new T.PlaneGeometry(.3,.3*h/w),new T.MeshBasicMaterial({map,color:0xd9d0bd,toneMapped:false}))
  mesh.name='Written by the visitor · '+note.code
  parent.add(mesh)
  return mesh
}

export const label=(row,caption)=>row.channel+' · '+(caption?'Machine caption, whole cut · '+caption:'No machine caption')
const words='5502718bb67dfe7f02ae9e682b204ae5e6f7cc531ddc6f73f8057783cb67d0da'

// Everything above, held together. The bank tells it where the visitor is and
// what hangs where. It answers with the tape that is speaking.
export function chorus(T,{parent,rows,shelf,rail,start,pitch,centres,seat,notify,read,build,place}){
  const plan={count:rows.length,rail,start,pitch}
  const voice=singer({notify,read}),paper=reader(T,parent,{x:1.775,y:1.45,build})
  const matching=rows.filter(r=>r.match),notes=new Map(),labels=new Map()
  const state={at:null,row:null,passes:0,stay:0,sounding:false,phase:null,tired:false}
  const heard=[]
  let captions=null,asked=false,waited=0,hush=null,pinned=false,carried=null,limit=4,draft=null,clean=false,last=0,from=null,kept=false
  const caption=row=>captions?.get(row?.id)??null
  async function transcripts(){
    asked=true
    try{
      const book=JSON.parse(new TextDecoder().decode(await read('/spindle/369480',words)))
      captions=new Map(Object.values(book.tracks).flat().map(r=>[r[0],r[6]]))
    }catch{captions=new Map();captions.failed=true;setTimeout(()=>{asked=false},6000)}
  }
  // Nearest first. At most two at a time, and only the thirty-four.
  function fetchNear(order,at,z){
    if(voice.loaded>=matching.length)return
    const here=at??2*Math.max(0,Math.min(48,Math.round((-z-start)/pitch)))+1
    for(let k=0;k<49;k++)for(const step of k?[k,-k]:[0])for(const side of [here%2,1-here%2]){
      const row=order[2*((here>>1)+step)+side]
      if(row?.match&&!voice.ready(row.id)&&!voice.failed(row.id))return void voice.prepare(row)
    }
  }
  // A tape counts as heard after the whole sentence, never in passing.
  function remember(){if(state.row&&state.passes&&!kept){kept=true;heard.push(state.row.id)}}
  function settle(row,at){
    remember()
    Object.assign(state,{row,at,passes:0,stay:0,tired:false})
    kept=false
    waited=0;clean=false
  }
  function sheetFor(row){
    const [id,...desk]=row.channel.split(' '),note=notes.get(row.id),mine=draft?.id===row.id?draft.text:note?.text
    const words=caption(row)
    return {id,desk:desk.join(' '),mine:mine??'',foot:note?.hung&&!draft?rule(note):'',waiting:draft?.id===row.id||row.match&&!row.captioned&&!mine,
      lines:words?strip(words):['',''],
      label:row.match&&voice.missing(row.id)?'SOUND NOT AVAILABLE':draft?.id===row.id&&draft.open?'YOUR WORDS, THIS VISIT ONLY':mine?'YOU WROTE THIS. NOT IN THE ARCHIVE':
        row.captioned?captions?.failed?'WORDS NOT AVAILABLE':'THE MACHINE WROTE, FOR THE WHOLE CUT':'THE MACHINE WROTE NOTHING'}
  }
  function update(dt,v){
    const now=voice.now
    if(v.live&&!asked)void transcripts()
    if(v.live)fetchNear(v.order,state.at,v.z)
    if(!v.live){if(state.row)settle(null,null)}
    else if(carried){
      // Somebody has this tape in their hands. The sentence goes with it.
      const at=v.order.findIndex(r=>r.id===carried)
      if(v.order[at]!==state.row)settle(v.order[at],at)
      state.at=at
    }else if(!v.shifting){
      const at=pinned?state.at:beside(v,state.at,plan),row=at==null?null:v.order[at]
      if(row!==state.row){
        waited+=dt
        // The voice waits for the next tape rather than breaking off.
        if(!row?.match||voice.ready(row.id)||voice.failed(row.id)||!state.row||waited>1.2)settle(row,at)
      }else{state.at=at;waited=0}
    }
    if(!from||Math.hypot(v.x-from.x,v.z-from.z)>.35||v.dx*from.dx+v.dz*from.dz<.86){
      from={x:v.x,z:v.z,dx:v.dx,dz:v.dz}
      if(state.tired){state.tired=false;state.passes=0}
    }
    const {row}=state
    state.stay+=dt
    if(hush){
      hush.age+=dt
      // Without a running audio clock the frame clock has to do.
      const past=t=>now>=t||hush.age>=t-hush.asked
      if(hush.then&&past(hush.from+.3)){const {then}=hush;hush.then=null;then()}
      if(hush&&!hush.then&&past(hush.until))hush=null
    }
    const silent=hush&&(now>=hush.from||hush.age>=hush.from-hush.asked)
    const sings=v.live&&!v.busy&&!!row?.match&&!v.held&&!silent&&!state.tired
    const seatAt=row&&centres[state.at]
    const on=sings&&voice.sing(row,place(carried?{x:seatAt.x,y:seatAt.y,z:paper.z}:seatAt),v.level,label(row,caption(row)))
    if(!on)voice.rest(silent?.03:.25)
    state.sounding=on
    state.phase=voice.zero!=null?phaseAt(now,voice.zero):null
    if(on){
      if(state.phase<last){if(clean)state.passes++;clean=true}
      last=state.phase
      if(state.passes>=limit){state.tired=true;remember()}
    }else{clean=false;last=state.phase??0}
    if(row)paper.print(sheetFor(row))
    paper.update(dt,{to:row&&!v.hidden?seat(state.at):null,side:state.at==null?0:state.at%2,phase:on?state.phase:null,
      eye:v,still:v.reduced,narrow:v.narrow,glide:!!carried})
    return state
  }
  function hang(order,visible){
    for(const [id,mesh] of labels){
      const i=order.findIndex(r=>r.id===id)
      mesh.visible=visible&&i>=0
      if(!mesh.visible)continue
      mesh.position.copy(centres[i])
      mesh.rotation.set(-.707,-(i%2?1:-1)*Math.PI/2,0,'YXZ')
      mesh.translateY(-.142);mesh.translateZ(.017)
    }
  }
  return {state,update,hang,notes,caption,heard,
    get ready(){return !!captions},get zero(){return voice.zero},get loaded(){return voice.loaded},
    get resting(){return !!hush},
    // Let the sentence finish, keep quiet for a while, then let it return.
    hush(seconds,then){
      const now=voice.now
      hush={...(voice.zero==null||!state.sounding?{from:now,until:now+seconds}:pause(now,voice.zero,seconds)),asked:now,then,age:0}
    },
    speak(){hush=null},
    wake(){hush=null;state.tired=false;state.passes=0},
    pin(value){pinned=!!value},carry(id){carried=id??null},get z(){return paper.z},limit(n){limit=n},
    draft(id,text,open=true){draft=id?{id,text,open}:null},
    // Nothing leaves this page. The words last as long as the visit.
    note(row,text){
      const {id:mate,shared,words}=neighbour(text,shelf.filter(r=>r!==row&&!notes.has(r.id)),caption)
      const note={text,hung:false,beside:mate,shared,words,code:rows.find(r=>r.id===mate)?.channel.split(' ')[0]??row.channel.split(' ')[0]}
      notes.set(row.id,note)
      const old=labels.get(row.id)
      if(old){old.removeFromParent();old.geometry.dispose();old.material.map.dispose();old.material.dispose()}
      labels.set(row.id,sticker(T,parent,note))
      draft=null
      return note
    },
    stop(){voice.rest(.06);hush=null;state.sounding=false}}
}
