import {checked,clamp} from './stage.js'

// Scheduled comparisons share the walk's clock, but bypass its room mixer.
// Cancel every pending start as a group before giving the guide the floor.
const holds=new WeakMap()
export function holdComparisons(context,active){
  holds.get(context)?.hold(active)
}
// A spoken sentence only lowers a comparison. It keeps its place on the clock.
export function lowerComparisons(context,level){
  holds.get(context)?.lower(level)
}

// Whoever wants to know whether a tape can be heard listens here too.
export function hearComparisons(context,ear){
  holds.get(context)?.hear(ear)
}

// One audio clock per visitor. Never fill a missing interval with another tape.
export function audio(){
  const cache=new Map(),sources=new Set(),buses=[],failures=new Set(),events=[]
  let ctx,ticket=0,key='',liveStart=null,played=0
  let held=false,out=null
  function init(shared){
    ctx=shared
    out=ctx.createGain()
    out.connect(ctx.destination)
    holds.set(ctx,{
      hold(flag){
        held=flag
        if(held)stop()
      },
      lower(level){out.gain.setTargetAtTime(level,ctx.currentTime,.09)},
      hear(ear){out.connect(ear)}
    })
  }
  function get(c){
    if(!ctx)return null
    const id=c.id
    if(!cache.has(id)){
      const result=checked('/loops/media/'+id,c.sha??c.sha256)
        .then(raw=>ctx.decodeAudioData(raw)).then(b=>{
          if(b.numberOfChannels!==1||b.duration<c.duration-.002||b.duration>c.duration+.16)throw Error(id)
          let power=0,peak=0
          const y=b.getChannelData(0)
          for(let i=0;i<y.length;i++){power+=y[i]*y[i];peak=Math.max(peak,Math.abs(y[i]))}
          const level=Math.min(4,.7/Math.max(.001,peak),.079/Math.max(.003,Math.sqrt(power/y.length)))
          return {b,level,pad:Math.min(1105/16000,Math.max(0,b.duration-c.duration))}
        }).catch(()=>{failures.add(id);cache.delete(id);return null})
      if(cache.size>=100)cache.delete(cache.keys().next().value)
      cache.set(id,result)
    }
    return cache.get(id)
  }
  function stop(){
    // A tape that is still missing says so again when it is next cued.
    ticket++;key='';liveStart=null;failures.clear()
    if(!ctx)return
    const now=ctx.currentTime
    for(const {bus,p} of buses){
      bus.gain.setTargetAtTime(0,now,.009)
      setTimeout(()=>{bus.disconnect();p.disconnect()},75)
    }
    for(const node of sources)node.stop(now+.046)
    sources.clear();buses.length=0
  }
  function bus(pan,gain){
    const g=ctx.createGain(),p=ctx.createStereoPanner()
    g.gain.value=gain;p.pan.value=pan;g.connect(p);p.connect(out)
    const entry={bus:g,p}
    buses.push(entry)
    return g
  }
  function emit(c,buff,g,when,offset,duration){
    if(!buff||duration<.009)return
    const {level,b,pad}=buff
    const n=ctx.createBufferSource(),e=ctx.createGain()
    n.buffer=b;n.connect(e);e.connect(g)
    const edge=Math.min(.007,duration/3)
    e.gain.value=0
    e.gain.setValueAtTime(0,when)
    e.gain.linearRampToValueAtTime(level,when+edge)
    e.gain.setValueAtTime(level,when+duration-edge)
    e.gain.linearRampToValueAtTime(0,when+duration)
    sources.add(n)
    n.onended=()=>{n.disconnect();e.disconnect();sources.delete(n)}
    n.start(when,offset+pad,duration)
    events.push({key,id:c.id,when,offset,duration})
    if(events.length>200)events.shift()
    played++
    return n
  }
  // Returns the audio time at which the first cut starts, or null if any cut
  // is missing. With `repeat` the same cuts come round again after a breath,
  // so somebody who stands still can compare the next desk with it.
  async function cue(name,cuts,{repeat=0}={}){
    if(held||!ctx||ctx.state!=='running'||name===key)return null
    stop();key=name
    const q=ticket, ready=await Promise.all(cuts.map(x=>get(x.c)))
    if(ticket!==q)return null
    const lines=cuts.map(({pan=0})=>bus(pan,1))
    const length=Math.max(...cuts.map(({c,at=0,offset=0,duration=c.duration-offset})=>at+Math.min(duration,c.duration-offset)))
    function lay(when){
      let last=null
      cuts.forEach(({c,at=0,offset=0,duration=c.duration-offset},i)=>{
        last=emit(c,ready[i],lines[i],when+at,offset,Math.min(duration,c.duration-offset))??last
      })
      if(repeat&&last)last.addEventListener('ended',()=>{
        if(ticket===q)lay(Math.max(ctx.currentTime+.02,when+length+repeat))
      })
      return last
    }
    const when=ctx.currentTime+.055
    return lay(when)&&ready.every(Boolean)?when:null
  }
  async function run(tracks,met,end,focus){
    if(held||!ctx||ctx.state!=='running'||key==='run')return
    stop();key='run'
    const q=ticket
    const items=tracks.flatMap((t,i)=>t.clips.filter(c=>c.start+c.duration>met&&c.start<end).map(c=>({c,i})))
    const ready=[]
    // Bound bursts on first entry. A cancelled walk should not fill the queue.
    for(let i=0;i<items.length;i+=4){
      if(ticket!==q)return
      ready.push(...await Promise.all(items.slice(i,i+4).map(v=>get(v.c))))
    }
    if(ticket!==q)return
    const when=ctx.currentTime+.075
    liveStart={when,met}
    const inputs=tracks.map((t,i)=>bus((i-1.5)*.36,i===focus?.87:.042))
    items.forEach(({c,i},j)=>{
      const from=Math.max(c.start,met)
      emit(c,ready[j],inputs[i],when+from-met,from-c.start,Math.min(c.start+c.duration,end)-from)
    })
  }
  function mix(x){
    if(key!=='run')return
    buses.forEach(({bus,p},i)=>{
      const dx=(i-1.5)*2.88-x
      const gain=.037+.865*Math.exp(-dx*dx/2.4)
      bus.gain.setTargetAtTime(gain,ctx.currentTime,.07)
      p.pan.setTargetAtTime(clamp(dx*.22,-.84,.84),ctx.currentTime,.06)
    })
  }
  return {cue,run,mix,stop,init,get,events,failures,get key(){return key},
    get current(){return events.findLast(v=>v.key===key&&ctx.currentTime>=v.when&&ctx.currentTime<v.when+v.duration)?.id},
    get ready(){return ctx?.state==='running'},get clock(){return ctx?.currentTime??0},get count(){return played},
    get time(){return liveStart?liveStart.met+Math.max(0,ctx.currentTime-liveStart.when):null}}
}
