// A stretch of a mission tape without a break. The archive cut the tapes at every
// pause. Laid end to end on their own samples the cuts are the recording again,
// with the breath between the words. Every cut is checked like any other tape
// before it sounds (shuttle.js), and nothing is added.
const RATE=16000,LEAD=1105/RATE // what the coder puts before a cut: see pickup.js
// The coder rings a little around both edges of a cut, and so does the browser when it stretches
// the cut to its own rate. Cut off there, two of three joins ticked. Laid over the ringing of its
// neighbour an edge is gone.
const RING=.002
// A stretch may take two minutes to speak, and half a minute to arrive. It begins as soon as so
// many seconds of it are here, and each later cut takes its place when it comes.
const FIRST=6,LATE=.35

export function reel(head,{output}){
  // Some decoders have already taken the lead off. A longer silence was cut short by the
  // archive, so one cut alone cannot tell. One that still has it tells for all.
  let job=0,voice=null,lead=false
  const kept=new Map()
  const loudness=data=>{let sum=0,n=0;for(let i=0;i<data.length;i+=11){sum+=data[i]*data[i];++n}return sum/Math.max(1,n)}
  // One cut, fetched and decoded. All of them are asked for at once, and what lies side by
  // side in the archive comes in one request: see archive.js.
  function cut(w,i){
    return w.jobs[i]??=(async()=>{
      const {s,abort}=w,{bytes}=await head.cut(s.cuts[i].id,s.code,abort.signal)
      if(!bytes)throw Error('Missing tape')
      const buffer=await output().context.decodeAudioData(bytes)
      abort.signal.throwIfAborted()
      const span=(s.cuts[i+1]?.at??s.seconds)-s.cuts[i].at,extra=buffer.duration-span
      if(buffer.numberOfChannels!==1||extra>.2)throw Error('Unexpected tape channels or duration')
      lead||=extra>LEAD-.004
      return w.list[i]={buffer,span,loud:loudness(buffer.getChannelData(0))}
    })().catch(error=>{w.jobs[i]=null;throw error})
  }
  // The cuts that have to be here before it can begin at number 'from'.
  const first=(s,from)=>{let n=from+1;while(n<s.cuts.length&&s.cuts[n].at<s.cuts[from].at+FIRST)++n;return n}
  // Fetches a stretch ahead of its minute, from the cut number 'from' on:
  // {code, cuts:[{id,at}], seconds}. Resolves as soon as it can begin there.
  function load(s,from=0){
    const key=s.cuts[0].id;let w=kept.get(key)
    if(!w){
      for(const [k,old] of kept){if(kept.size<2)break;if(old!==voice?.w){old.abort.abort();kept.delete(k)}}
      kept.set(key,w={s,abort:new AbortController(),jobs:[],list:[]})
    }
    const jobs=s.cuts.slice(from).map((_,i)=>cut(w,from+i)),ready=Promise.all(jobs.slice(0,first(s,from)-from))
    for(const job of jobs)job.catch(()=>{})
    ready.catch(()=>{if(kept.get(key)===w&&voice?.w!==w){w.abort.abort();kept.delete(key)}})
    return ready
  }
  function finish(){
    const old=voice;if(!old)return
    voice=null;for(const n of old.nodes)n.disconnect();old.gain.disconnect();old.bus.active(false)
  }
  function halt(){
    ++job
    const old=voice;if(!old)return
    voice=null
    const {ctx,gain,nodes,bus}=old,now=ctx.currentTime
    gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.004)
    for(const n of nodes){n.onended=null;try{n.stop(now+.03)}catch{}}
    setTimeout(()=>{for(const n of nodes)n.disconnect();gain.disconnect()},120)
    bus.active(false)
  }
  return {
    load,halt,
    // Whether the stretch could begin at this cut at once.
    ready(s,from=0){const w=kept.get(s.cuts[0].id);for(let i=from;i<first(s,from);i++)if(!w?.list[i])return false;return true},
    // Sounds a stretch from its cut number 'from'. False when something else came between.
    // 'wait' is how many seconds ahead of that cut the clock is. Whoever tells it hears
    // nothing when the cut comes too late for that second.
    async play(s,from=0,wait=null){
      halt();const mine=job,{context:ctx,bus}=output(),due=ctx.currentTime+(wait??0);await load(s,from)
      const w=kept.get(s.cuts[0].id);if(!w||mine!==job||wait!==null&&ctx.currentTime>due+LATE)return false
      const {list}=w,gain=ctx.createGain(),zero=s.cuts[from].at,nodes=[],last=s.cuts.length-1
      gain.connect(bus.input)
      // One volume for all of it, set by the loudest cut that is here.
      let loud=-1
      const weigh=()=>{
        let top=null;for(let i=from;i<=last;i++)if(list[i]?.loud>loud){loud=list[i].loud;top=list[i].buffer}
        if(top)bus.balance?.(top.getChannelData(0))
      }
      weigh()
      // Weighed first, then the clock: a late start would push the first cut into the second.
      const t=Math.max(ctx.currentTime,due)+.04,v=voice={w,ctx,gain,nodes,bus,s,t,zero,ahead:t-ctx.currentTime-.04,open:0,top:-1,over:-1}
      const done=()=>{if(voice===v&&!v.open&&v.over>=v.top)finish()}
      const sound=i=>{
        const {buffer,span:whole}=list[i],offset=lead?LEAD:0,at=t+s.cuts[i].at-zero,ring=i>from&&offset?RING:0
        // No cut runs into the next. One that comes late is joined where the tape is by then.
        const span=Math.min(whole,buffer.duration-offset),late=i>from?Math.max(0,ctx.currentTime+.02-at+ring):0
        if(late>=span)return
        const node=ctx.createBufferSource();node.buffer=buffer;nodes.push(node)
        if(late){
          const soft=ctx.createGain();nodes.push(soft);soft.gain.value=0
          soft.gain.setValueAtTime(0,at+late);soft.gain.linearRampToValueAtTime(1,at+late+.006)
          node.connect(soft);soft.connect(gain);node.start(at+late,offset+late,span-late+RING)
        }else{node.connect(gain);node.start(at-ring,offset-ring,ring+span+RING)}
        v.top=Math.max(v.top,i);node.onended=()=>{v.over=Math.max(v.over,i);done()}
        if(i<last)return
        const end=at+span
        gain.gain.setValueAtTime(1,Math.max(t+.006,end-.008));gain.gain.linearRampToValueAtTime(0,end)
      }
      gain.gain.value=0
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+.006)
      for(let i=from;i<=last;i++){
        if(list[i]){sound(i);continue}
        ++v.open
        cut(w,i).then(()=>{if(voice===v){weigh();sound(i)}},()=>{}).finally(()=>{--v.open;done()})
      }
      bus.active(true)
      return true
    },
    // A cut that never came does not keep the tape running past its end.
    get playing(){if(voice&&voice.ctx.currentTime>voice.t+voice.s.seconds-voice.zero+.5)finish();return !!voice},
    // Seconds of the stretch that have been heard, counted from its first cut.
    get seconds(){return voice?Math.max(-voice.ahead,voice.ctx.currentTime-voice.t)+voice.zero:0}
  }
}
