// A stretch of a mission tape without a break. The archive cut the tapes at every
// pause. Laid end to end on their own samples the cuts are the recording again,
// with the breath between the words. Every cut is checked like any other tape
// before it sounds (shuttle.js), and nothing is added.
const RATE=16000,LEAD=1105/RATE // what the coder puts before a cut: see pickup.js
// The coder rings a little around both edges of a cut, and so does the browser when it stretches
// the cut to its own rate. Cut off there, two of three joins ticked. Laid over the ringing of its
// neighbour an edge is gone.
const RING=.002

export function reel(head,{output}){
  let job=0,voice=null
  const kept=new Map()
  // Fetches and decodes a stretch ahead of its minute: {code, cuts:[{id,at}], seconds}.
  function load(s){
    const key=s.cuts[0].id,known=kept.get(key)
    if(known)return known.ready
    for(const [k,w] of kept){if(kept.size<2)break;w.abort.abort();kept.delete(k)}
    const abort=new AbortController(),{context:ctx}=output(),list=[]
    let next=0
    async function hand(){
      while(next<s.cuts.length){
        const i=next++,{bytes}=await head.cut(s.cuts[i].id,s.code,abort.signal)
        if(!bytes)throw Error('Missing tape')
        const buffer=await ctx.decodeAudioData(bytes)
        abort.signal.throwIfAborted()
        const span=(s.cuts[i+1]?.at??s.seconds)-s.cuts[i].at,extra=buffer.duration-span
        if(buffer.numberOfChannels!==1||extra>.2)throw Error('Unexpected tape channels or duration')
        list[i]={buffer,span,extra}
      }
    }
    const ready=Promise.all([hand(),hand(),hand()]).then(()=>{
      // Some decoders have already taken the lead off. A longer silence was cut
      // short by the archive, so one cut alone cannot tell.
      const offset=list.some(c=>c.extra>LEAD-.004)?LEAD:0
      // No cut runs into the next.
      return list.map(c=>({buffer:c.buffer,offset,span:Math.min(c.span,c.buffer.duration-offset)}))
    })
    ready.catch(()=>{abort.abort();if(kept.get(key)?.ready===ready)kept.delete(key)})
    kept.set(key,{abort,ready})
    return ready
  }
  const loudness=data=>{let sum=0,n=0;for(let i=0;i<data.length;i+=11){sum+=data[i]*data[i];++n}return sum/Math.max(1,n)}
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
    // Sounds a stretch from its cut number 'from'. False when something else came between.
    async play(s,from=0){
      halt();const mine=job,list=await load(s)
      if(mine!==job)return false
      const {context:ctx,bus}=output(),gain=ctx.createGain(),zero=s.cuts[from].at,nodes=[]
      gain.connect(bus.input)
      let loud=null
      for(let i=from;i<list.length;i++){const v=loudness(list[i].buffer.getChannelData(0));if(!loud||v>loud[0])loud=[v,list[i].buffer]}
      bus.balance?.(loud[1].getChannelData(0))
      // Weighed first, then the clock: a late start would push the first cut into the second.
      const t=ctx.currentTime+.04;let end=0
      for(let i=from;i<list.length;i++){
        const {buffer,offset,span}=list[i],node=ctx.createBufferSource(),at=t+s.cuts[i].at-zero,ring=i>from&&offset?RING:0
        node.buffer=buffer;node.connect(gain);node.start(at-ring,offset-ring,ring+span+RING);nodes.push(node);end=at+span
      }
      gain.gain.value=0
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+.006)
      gain.gain.setValueAtTime(1,Math.max(t+.006,end-.008));gain.gain.linearRampToValueAtTime(0,end)
      voice={ctx,gain,nodes,bus,s,t,zero,end}
      nodes[nodes.length-1].onended=()=>{if(voice?.nodes===nodes){voice=null;for(const n of nodes)n.disconnect();gain.disconnect();bus.active(false)}}
      bus.active(true)
      return true
    },
    get playing(){return !!voice},
    // Seconds of the stretch that have been heard, counted from its first cut.
    get seconds(){return voice?Math.max(0,voice.ctx.currentTime-voice.t)+voice.zero:0}
  }
}
