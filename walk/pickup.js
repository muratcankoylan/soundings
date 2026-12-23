import {soon} from './programme.js'

// One visitor, one head. The caller owns the shared AudioContext and bus.
// head.open() owns the checked read. Never request a second copy here.
export function pickup(head,{output,onChange=()=>{},issue=()=>{}}){
  let generation=0,voice=null,freeAt=0,busContext=null,elapsed=0
  const stats={playing:false,pending:false,error:null,record:null,uncertainty:null,
    source:null,duration:0,
    get seconds(){return voice?Math.min(this.duration,Math.max(0,voice.ctx.currentTime-voice.at)):elapsed},
    get position(){return this.duration?this.seconds/this.duration:0}}
  function release(){
    const old=voice
    if(!old)return
    elapsed=stats.seconds
    voice=null
    old.signal.removeEventListener('abort',halt)
    old.bus.active(false)
    // At most one release. The new source cannot start until it has ended.
    const now=old.ctx.currentTime
    if(now<=old.at||now>=old.end){
      old.node.stop();old.detach()
      return
    }
    const level=Math.min(1,(now-old.at)/old.edge,(old.end-now)/old.edge)
    freeAt=Math.min(now+.008,old.end)
    old.gain.cancelScheduledValues(now)
    old.gain.setValueAtTime(level,now)
    old.gain.linearRampToValueAtTime(0,freeAt)
    old.node.stop(freeAt)
  }
  function halt(){
    if(!stats.playing&&!stats.pending)return
    generation++
    release()
    head.stop()
    stats.playing=stats.pending=false
    onChange(stats)
  }
  async function play(){
    const ticket=++generation
    release()
    elapsed=0
    const record=head.current
    Object.assign(stats,{playing:false,pending:!!record,error:null,record,
      source:record?.id??null,uncertainty:null,duration:0})
    onChange(stats)
    if(!record||generation!==ticket)return false
    let opened
    try{
      opened=await head.open()
      if(generation!==ticket)return false
      const {signal,rights,bytes}=opened
      signal.throwIfAborted()
      if(record!==opened.record||record!==head.current||record.id!==rights.record||
         record.desk!==rights.channel||rights.playable!==record.playable||
         !Number.isFinite(rights.uncertainty))throw Error('Tape identity changed')
      stats.uncertainty=rights.uncertainty
      if(!record.playable){
        stats.pending=false
        onChange(stats)
        return false
      }
      if(!bytes?.byteLength||!Number.isFinite(record.clipSeconds)||record.clipSeconds<=0||
         record.clipSeconds>20)throw Error('Missing or excessive tape')
      const {context:ctx,bus}=output()
      const buffer=await ctx.decodeAudioData(bytes)
      if(generation!==ticket)return false
      signal.throwIfAborted()
      if(record!==head.current)throw Error('Tape moved')
      const seconds=record.clipSeconds
      const extra=buffer.duration-seconds
      // See the 16 kHz MP3 calibration in cycle 201. Gapless decoders
      // can already have removed the prefix. Never run past support.
      const offset=Math.min(1105/16000,Math.max(0,extra))
      if(buffer.numberOfChannels!==1||!Number.isFinite(extra)||extra< -1/ctx.sampleRate||extra>.15)
        throw Error('Unexpected tape channels or duration')
      if(busContext!==ctx){busContext=ctx;freeAt=0}
      bus.balance?.(buffer.getChannelData(0),record)
      const at=Math.max(soon(ctx),freeAt),end=at+seconds
      const edge=Math.min(.006,seconds/3)
      const node=ctx.createBufferSource(),shape=ctx.createGain(),gain=shape.gain
      const detach=()=>{node.onended=null;node.disconnect();shape.disconnect()}
      try{
        node.buffer=buffer
      node.connect(shape);shape.connect(bus.input)
        gain.value=0
        gain.setValueAtTime(0,at)
        gain.linearRampToValueAtTime(1,at+edge)
        gain.setValueAtTime(1,end-edge)
        gain.linearRampToValueAtTime(0,end)
        node.onended=()=>{
          detach()
          if(ticket!==generation)return
          signal.removeEventListener('abort',halt)
          voice=null
          bus.active(false)
          elapsed=seconds;stats.playing=false
          onChange(stats)
        }
        bus.active(true)
        node.start(at,offset,seconds)
      }catch(error){detach();bus.active(false);throw error}
      voice={node,ctx,gain,signal,bus,at,end,edge,detach}
      signal.addEventListener('abort',halt,{once:true})
      Object.assign(stats,{playing:true,pending:false,duration:seconds})
    }catch(error){
      if(ticket!==generation)return false
      stats.pending=false
      if(!opened?.signal.aborted&&error.name!=='AbortError'){
        stats.error='This recording could not be played.'
        issue(stats.error)
      }
      onChange(stats)
      return false
    }
    onChange(stats)
    return true
  }
  return {play,halt,stats}
}
