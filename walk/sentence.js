// One sentence, held still, on every tape of the ring.
//
// Two copies of it run through these channels, 1.378 seconds apart on the tape
// clocks. Each installed cut was cross-correlated with HR1.03, in dial order:
//   a  the copy that starts at 24.600    b  the copy that starts at 25.978
//   x  both copies on one tape           o  other talk in the same seconds
//   n  no sound on this tape there       -  no tape for this minute at all
// The cause of the two copies is unknown. Nothing here may explain it.
export const copies='-bbbnaxanbbbaaabaabbbabaaabbaaaabaabxnobbbbab-nn----'
export const count=52,red=24
export const first=24.6,later=25.978,span=3,breath=1.25,rounds=3
const ends={x:later+span,o:28.96}

// The same three seconds, as this tape's own clock counts them. The desk that
// was busy with something else gets its whole remark from the second time on.
export function held(i,again=false){
  const kind=copies[i]
  if(!kind||kind==='-')return null
  const from=kind==='b'?later:kind==='o'&&again?20.512:first,to=ends[kind]??from+span
  return {kind,from,to,length:to-from,silent:kind==='n'}
}

// The passage from one printed line to the next, on HR1.03 alone. `back` is
// where the voice returns. HR1.08 carries the same sound there (r .94) and its
// machine caption reads “As the”. The page prints “And the - the surface”.
export const passage=Object.freeze({from:23.7,step:24.64,back:47.86,surface:51.072,end:53.8})
export const seconds=Math.floor(passage.back-passage.step)

// The crowd at the outer wall. Two dozen near-identical copies would smear, so
// twelve carry it, spread to both sides and across both recorders.
export const crowd=Object.freeze([13,16,21,23,24,28,31,34,15,19,26,35])

// Metres from the centre of the drum. A step across a line needs a little
// more than the line, or a visitor standing on it would hear both.
export function lane(radius,previous=null){
  const slack=.07
  const edge=(at,inside)=>previous===null?at:previous===inside?at+slack:at-slack
  if(!(radius>=5.12-1e-5)||radius>9.7)return null
  if(radius<=(previous==='near'?5.70:5.56))return 'near'
  return radius<=edge(6.9,'hold')?'hold':'all'
}

// Seconds into the sentence when the witness changes. That place is kept. A
// visitor who steps across in the pause hears it from the top at once.
export const handover=(phase,length)=>phase>=0&&phase<length-.12?phase:null

const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const apart=(a,b)=>Math.min((a-b+count)%count,(b-a+count)%count)
// Even out the recorders without hiding that one is clean and one is hiss.
function level(data,kept){
  let power=0,peak=0
  for(const x of data){power+=x*x;peak=Math.max(peak,Math.abs(x))}
  if(!power||!kept)return 0
  return Math.min(4,.7/peak,.071/Math.sqrt(power/kept))
}

// How loud it is, forty times a second, for the lamps.
const beats=40
function contour(data,rate){
  const step=rate/beats,out=new Float32Array(Math.ceil(data.length/step))
  let top=0
  for(let k=0;k<out.length;k++){
    let sum=0,n=0
    for(let j=Math.floor(k*step);j<Math.min(data.length,(k+1)*step);j+=4){sum+=data[j]*data[j];n++}
    out[k]=Math.sqrt(sum/Math.max(1,n));top=Math.max(top,out[k])
  }
  return top?out.map(x=>x/top):out
}

// Decoded windows, not decoded files. Twelve voices and the dials around the
// visitor need about a minute of mono sound, some 12 MB.
export const budget=60
export function shelf(rows,read,limit=budget){
  const ready=new Map(),work=new Map()
  let total=0,built=0
  const key=(i,from,to)=>i+'/'+from+'/'+to
  async function build(ctx,i,from,to,signal){
    const clips=rows[i].clips.filter(c=>Math.min(c.end,to)-Math.max(c.start,from)>.12)
    if(!clips.length)return null
    const decoded=await Promise.all(clips.map(async c=>{
      const b=await ctx.decodeAudioData(await read(c,signal))
      if(!(b.duration>0&&b.duration<=21)||b.numberOfChannels!==1)throw Error('Unexpected tape format')
      return b
    }))
    signal?.throwIfAborted()
    const rate=ctx.sampleRate,out=ctx.createBuffer(1,Math.ceil((to-from)*rate),rate)
    const data=out.getChannelData(0),edge=Math.round(.008*rate)
    let kept=0
    clips.forEach((c,k)=>{
      const b=decoded[k],source=b.getChannelData(0)
      // What the coder put before the cut (see pickup.js), bounded by what was really decoded.
      const pad=Math.min(1105/16000,Math.max(0,b.duration-(c.end-c.start)))
      const start=Math.max(from,c.start),stop=Math.min(to,c.end,c.start+b.duration-pad)
      const a=Math.round((start-c.start+pad)*rate),at=Math.round((start-from)*rate)
      const n=Math.min(Math.round((stop-start)*rate),source.length-a,data.length-at)
      for(let j=0;j<n;j++)data[at+j]=source[a+j]*Math.min(1,j/edge,(n-1-j)/edge)
      kept+=Math.max(0,n)
    })
    return {i,from,to,buffer:out,seconds:to-from,gain:level(data,kept),shape:contour(data,rate)}
  }
  function take(ctx,i,from,to,signal){
    const k=key(i,from,to)
    if(ready.has(k)){
      const cut=ready.get(k)
      ready.delete(k);ready.set(k,cut)
      return Promise.resolve(cut)
    }
    if(work.has(k))return work.get(k)
    const job=build(ctx,i,from,to,signal).then(cut=>{
      ready.set(k,cut);total+=cut?.seconds??0;built++
      for(const [old,c] of ready){
        if(total<=limit)break
        if(old===k)continue
        ready.delete(old);total-=c?.seconds??0
      }
      return cut
    }).finally(()=>work.delete(k))
    work.set(k,job)
    return job
  }
  return {take,peek(i,from,to){return ready.get(key(i,from,to))},clear(){ready.clear();work.clear();total=0},
    get seconds(){return total},get built(){return built},get size(){return ready.size}}
}

// Three distances, three ways to hear it. At the wall the whole drum speaks.
// In front of a dial one tape does, and a step sideways changes the witness and
// nothing else. Closer still, transport.js lets that one tape run on.
export function choir({rows,targets,read,open,stats}){
  const cuts=shelf(rows,read)
  let ctx=null,out=null,control=null,engaged=false,removed=false,dry=false
  let mode=null,where=null,index=-1,origin=null,passes=0,begun=false,whole=false,counted=false,mine=null,resting=false,patient=false,failed=false
  let voices=[],tape=null,rested=null
  const ear={x:0,z:0},right={x:1,z:0}
  const now=()=>ctx?.currentTime??0
  Object.assign(stats,{playing:false,pending:false,mode:null,lane:null,index:-1,passes:0,resting:false,
    lead:null,met:null,voices:[],error:null,seconds:0,decoded:0})

  function rig(i){
    const volume=ctx.createGain(),place=ctx.createStereoPanner(),filter=ctx.createBiquadFilter()
    const bypass=ctx.createGain(),wet=ctx.createGain()
    filter.type='lowpass';filter.Q.value=-3
    volume.connect(filter);filter.connect(wet);wet.connect(place)
    volume.connect(bypass);bypass.connect(out);place.connect(out)
    return {i,volume,place,filter,bypass,wet}
  }
  // The drum itself stands between the visitor and the far dials, and the edge
  // of the doorway bends what leaves the hall.
  function heardFrom(p,kind){
    const dx=p.x-ear.x,dz=p.z-ear.z,d=Math.max(.1,Math.hypot(dx,dz))
    if(kind==='carried'){
      const pan=clamp((dx*right.x+dz*right.z)/Math.max(1,d),-1,1)
      return {gain:.9,pan:pan*.55,hz:16000,d}
    }
    const outside=Math.max(ear.z,0)
    const cross=ear.x+dx*outside/Math.max(.001,outside-p.z),edge=clamp(cross,-1.54,1.54)
    const bend=outside>0?Math.abs(cross-edge):0,direct=Math.exp(-bend*1.35)
    const via=Math.max(.001,Math.hypot(edge-ear.x,outside))
    const lip=((edge-ear.x)*right.x-outside*right.z)/via
    const pan=clamp(direct*(dx*right.x+dz*right.z)/d+(1-direct)*lip,-1,1)
    const wall=1-.8*Math.max(0,(p.s*dx+p.c*dz)/d)
    const through=(.25+.75*direct)/(1+.58*outside**2)
    // One dial is as loud as the crowd at the wall and as a receiver in Shadow.
    const near={one:1.1,many:.7}[kind]
    // Another desk that is still talking is a voice behind a closed door
    // until the visitor walks up to it.
    const gain=(near?near/(1+.27*Math.max(0,d-.8)):.62*Math.exp(-Math.max(0,d-1.1)/.95))*wall*through
    return {gain,pan:pan*.72,hz:900+16000*wall*through,d}
  }
  function mix(v,instant=false){
    const t=now(),{bus}=v
    const s=heardFrom(v.at?v.at():targets[v.i],v.kind)
    let gain=s.gain*v.trim
    // The original channel without the room is one tape, never a crowd.
    if(dry)gain=v.kind==='one'||v.kind==='carried'||v.kind==='many'&&v.i===nearest()?v.trim:0
    const set=(p,x,tau)=>instant?p.value=x:p.setTargetAtTime(x,t,tau)
    set(bus.volume.gain,gain,.03);set(bus.place.pan,s.pan,.02)
    set(bus.filter.frequency,Math.min(ctx.sampleRate*.45,s.hz),.04)
    set(bus.bypass.gain,Number(dry),.015);set(bus.wet.gain,Number(!dry),.015)
    v.heard=gain;v.pan=s.pan;v.hz=dry?null:s.hz;v.distance=s.d
  }
  const nearest=()=>crowd.reduce((a,b)=>apart(b,where)<apart(a,where)?b:a)
  function sound(cut,kind,{at=now()+.02,offset=0,fade=.012,place=null}={}){
    if(!cut||offset>=cut.seconds-.02)return null
    const bus=rig(cut.i),shape=ctx.createGain(),node=ctx.createBufferSource()
    const v={i:cut.i,kind,bus,shape,node,at:place,trim:cut.gain,contour:cut.shape,offset,begun:at}
    node.buffer=cut.buffer;node.connect(shape);shape.connect(bus.volume)
    mix(v,true)
    shape.gain.value=0
    shape.gain.setValueAtTime(0,at);shape.gain.linearRampToValueAtTime(1,at+fade)
    node.onended=()=>{
      for(const n of [node,shape,...Object.values(bus).filter(n=>n?.disconnect)])n.disconnect()
      voices=voices.filter(x=>x!==v)
    }
    node.start(at,offset)
    voices.push(v)
    return v
  }
  function hush(fade=.05){
    const t=now()
    for(const v of voices){
      if(v.leaving)continue
      v.leaving=true
      v.shape.gain.cancelScheduledValues(t)
      v.shape.gain.setValueAtTime(t<v.begun?0:Math.min(1,(t-v.begun)/.012),t)
      v.shape.gain.linearRampToValueAtTime(0,t+fade)
      try{v.node.stop(t+fade+.01)}catch{}
    }
  }
  function fresh(keep=false){origin=mine=rested=null;begun=whole=counted=resting=false;if(!keep)passes=0}
  function set(next){
    if(next===mode)return
    // Walking in from the wall keeps the sentence going on the nearest tape.
    const tau=mode==='all'&&origin!==null?now()-origin+first:null
    hush(next==='hold'?.09:.22)
    mode=next;fresh();index=mode==='hold'?where:-1
    if(mode==='hold'&&tau!==null){
      const w=held(where),phase=w?tau-w.from:-1
      if(w&&phase>0&&phase<w.length-.4)origin=now()-phase
    }
  }
  async function engage(){
    if(removed)return false
    if(engaged)return true
    engaged=true;failed=false;stats.error=null
    control=new AbortController()
    const mine=control
    const bus=await open()
    if(mine!==control||!engaged)return false
    if(!bus?.context||bus.destination?.context!==bus.context){engaged=false;throw Error('Missing shared audio bus')}
    if(ctx!==bus.context){ctx=bus.context;out=null;cuts.clear()}
    out??=ctx.createGain()
    out.connect(bus.destination)
    return true
  }
  function want(i,from,to){
    const cut=cuts.peek(i,from,to)
    if(cut===undefined&&!failed)cuts.take(ctx,i,from,to,control?.signal).catch(error=>{
      if(error.name==='AbortError')return
      failed=true;stats.error=String(error.message??error)
      setTimeout(()=>{failed=false},4000)
    })
    return cut
  }
  const windowed=(i,w=held(i))=>w&&!w.silent?want(i,w.from,w.to):null

  function wall(t){
    const all=crowd.map(i=>[i,windowed(i)])
    // Silence after three times round. A few more dials along, it starts again.
    if(resting&&apart(rested,where)>4)fresh()
    if(resting)return
    if(origin===null){
      const missing=all.filter(([,cut])=>cut===undefined).length
      if(missing&&!(failed&&missing<6)){stats.pending=!failed;return}
      origin=t+.12;begun=counted=false
    }
    const length=later+span-first
    if(!begun&&t>=origin-.08){
      begun=true
      for(const [i,cut] of all)if(cut){
        // Sound needs time to cross the hall, about three milliseconds a metre.
        const d=Math.hypot(targets[i].x-ear.x,targets[i].z-ear.z)
        sound(cut,'many',{at:Math.max(t+.02,origin)+held(i).from-first+d/343})
      }
    }
    if(over(t,length,true)&&t-origin>length+breath+.6){origin=t+.03;begun=whole=counted=false}
  }
  function dial(t){
    if(!mine)mine=held(index)
    for(const step of [1,-1,2,-2,3,-3])windowed((index+step+count)%count)
    if(!mine){origin=null;return}
    const cut=windowed(index,mine)
    if(mine.kind==='o')windowed(index,held(index,true))
    if(resting)return
    if(origin===null){
      if(cut===undefined){stats.pending=!failed;return}
      origin=t+.05
    }
    const phase=t-origin
    if(!begun){
      if(cut&&phase>=-.06&&phase<mine.length-.1){
        const late=Math.max(0,phase+.02)
        // Only a pass heard from near its beginning counts as heard.
        begun=true;whole=late<mine.length*.4
        sound(cut,'one',{at:Math.max(t+.02,origin),offset:late,fade:late?.05:.012})
      }else if(cut===null&&phase>=0)begun=whole=true
    }
    if(over(t,mine.length,whole)&&phase>mine.length+breath){fresh(true);mine=held(index,passes>0)}
  }
  // A pass is over a moment after its last word. Then there is room for
  // somebody to say something, and the next one waits until they have.
  function over(t,length,full){
    if(t-origin<length+.35)return false
    if(!counted){
      counted=true
      if(full)passes++
      if(passes>=rounds){resting=true;rested=where}
    }
    return !resting&&!patient
  }
  function run(t){
    const tau=t-tape.start+passage.from
    if(tau>=passage.end){hush(.1);tape.done=true;mode='after';tape=null;return}
    for(const part of tape.parts){
      if(part.begun||tau<part.from-.1)continue
      part.begun=true
      const lead=part.from-tau
      sound(part.cut,part.i===red?'carried':'far',{at:t+Math.max(.02,lead),offset:Math.max(0,-lead),
        place:part.i===red?tape.carrier:null})
    }
  }
  function update(position,axis){
    ear.x=position.x;ear.z=position.z;right.x=axis.x;right.z=axis.z
    if(!engaged||!ctx||!out)return
    const t=now()
    stats.pending=false
    if(mode==='tape')run(t)
    else if(mode!=='after'&&mode!=='loading'){
      if(where===null||stats.lane===null)set(null)
      else if(stats.lane==='all')set('all')
      else if(stats.lane==='hold'){
        set('hold')
        if(where!==index){
          const old=mine,next=held(where)
          const phase=origin===null||resting||!old?-1:t-origin+old.from-held(index).from
          hush(.06);fresh();index=where
          const place=next&&handover(phase,next.length)
          if(place!=null)origin=t-place
        }
      }else set(null)
      if(mode==='all')wall(t)
      else if(mode==='hold'&&index>=0)dial(t)
    }
    for(const v of voices)if(!v.leaving)mix(v)
  }
  function report(){
    const sounding=voices.filter(v=>!v.leaving)
    const w=mode==='hold'?held(index):null
    Object.assign(stats,{mode,index,passes,resting,dry,seconds:cuts.seconds,decoded:cuts.built,
      playing:mode==='tape'||(mode==='all'||mode==='hold')&&origin!==null&&!resting&&(mode==='all'||!!w&&!w.silent),
      lead:mode==='tape'?rows[red].code:mode==='hold'?rows[index]?.code??null:null,
      met:at()===null?null:393840+at(),
      voices:sounding.map(v=>({channel:rows[v.i].code,gain:v.heard,pan:v.pan,cutoff:v.hz,kind:v.kind}))})
  }
  // The lamps follow the recordings. The matched dials that stay out of the
  // mix still show when their own tape reaches the sentence.
  function glow(out,steady=false){
    out.fill(0)
    const t=now()
    let any=false
    if(mode==='all'&&origin!==null&&!resting&&begun)for(let i=11;i<=36;i++){
      const w=held(i),u=t-origin+first-(w?.from??0)
      if(!w||w.silent||u<0||u>span)continue
      out[i]=.34*Math.min(1,u*7,(span-u)*4);any=true
    }
    for(const v of voices){
      const u=t-v.begun+v.offset
      if(v.leaving||t<v.begun||u*beats>=v.contour.length)continue
      const k=Math.floor(u*beats),x=v.contour[k]+(v.contour[Math.min(k+1,v.contour.length-1)]-v.contour[k])*(u*beats-k)
      out[v.i]=Math.max(out[v.i],steady?.6:.22+.78*Math.sqrt(x));any=true
    }
    return any
  }
  // Seconds into the minute, on the clock of the tape that is speaking.
  function at(){
    const t=now()
    if(mode==='tape')return t-tape.start+passage.from
    if(origin===null||resting)return null
    if(mode==='all')return clamp(t-origin,0,later+span-first)+first
    const w=mode==='hold'&&(mine??held(index))
    return w?w.from+clamp(t-origin,0,w.length):null
  }
  return {update,report,at,glow,engage,
    stand(next,i){stats.lane=next;where=i},
    get engaged(){return engaged},get mode(){return mode},get voices(){return voices},
    stop(){
      control?.abort();control=null
      if(ctx)hush(.07)
      engaged=patient=false;mode=null;tape=null;index=-1;fresh()
    },
    // Somebody is talking. The next time round waits for them.
    wait(value){patient=!!value},
    again(){if(mode==='all'||mode==='hold'){hush(.06);const i=index;fresh();index=i}},
    // One tape, run on. Every other desk still talking can be heard at its dial.
    async tape(carrier){
      if(!(await engage()))return false
      hush(.2);mode='loading';fresh();index=-1
      const mine=control,parts=[{i:red,from:24.6,to:39.1},{i:red,from:47.8,to:passage.end}]
      rows.forEach((row,i)=>{
        if(i!==red)for(const c of row.clips)if(c.speech&&c.end>34.5&&c.start<47.6)
          parts.push({i,from:Math.max(first,c.start),to:Math.min(passage.end,c.end)})
      })
      const loaded=await Promise.all(parts.map(async p=>{
        try{return {...p,cut:await cuts.take(ctx,p.i,p.from,p.to,mine.signal)}}
        catch(error){if(p.i===red)throw error;return null}
      })).catch(()=>null)
      if(mine!==control)return false
      if(!loaded){mode=null;stats.error='This tape is unavailable.';return false}
      tape={start:now()+.05,carrier,parts:loaded.filter(p=>p?.cut),done:false}
      mode='tape'
      return true
    },
    // After the walk the ring stays quiet until somebody goes to a dial, or a
    // few dials along the wall.
    rest(){
      if(mode!=='after')return
      mode=where===null?null:stats.lane==='hold'?'hold':'all';index=mode==='hold'?where:-1;fresh()
      resting=mode!==null;rested=where
    },
    setDry(v){dry=!!v},
    dispose(){removed=true;this.stop();cuts.clear();out?.disconnect()}}
}
