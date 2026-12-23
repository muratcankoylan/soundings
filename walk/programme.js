// The edited sequence and the wider survey use one history and one voice.
// All clocks are mission elapsed seconds, except the integer offsets on disk.
// HR1.15 and HR2.17 both carry the orbiting-base joke at 102:58:48.704.
// Different routing and machine spelling, same exchange.
const identity=id=>id==='radio-1-15-370200-8459264'?'radio-2-17-370200-8459264':id

// Constant gain for one excerpt, preserving dynamics and the original file.
// Target about -23 dBFS RMS. Bound gain to +12 dB and mono peak to -3 dBFS.
export function balance(samples){
  let power=0,peak=0
  for(let i=0;i<samples.length;i++){
    const x=samples[i]
    power+=x*x
    peak=Math.max(peak,Math.abs(x))
  }
  if(!Number.isFinite(power)||!power)return 0
  return Math.min(4,.7/peak,.071/Math.sqrt(power/samples.length))
}
// The same for a tape that sounds from a place in a room. Two ears and a step of distance
// take five decibels away, and a receiver should be as loud as the radio.
export const away=1.5
export const placed=samples=>away*balance(samples)
// When a tape begins. The clock tells how far the loudspeaker has got, and it is already past
// that moment when the order arrives. A fade that begins "now" would be over before it is heard.
// Ask for it last. To weigh a whole tape takes as long again.
export const soon=ctx=>ctx.currentTime+.025
// Starts a whole tape. The coder left 69 ms of nothing at the head of every file and a little more
// at its end, but the tape itself begins and ends at full strength. So its fades belong to the
// tape and not to the file. Some decoders have already taken the head off. Returns the moment at
// which the file would have begun.
// A gain lets everything through until its first order, and the loudspeaker may count the start of
// a tape one sample before the start of its fade. That is a needle, so every gain begins at nothing.
const lead=1105/16000
export function roll(ctx,node,gain,level,seconds){
  const whole=node.buffer.duration,from=whole-seconds>lead-.004?lead:0,long=Math.min(seconds,whole-from)
  const at=soon(ctx),fade=Math.min(.012,long/3)
  gain.value=0
  gain.setValueAtTime(0,at);gain.linearRampToValueAtTime(level,at+fade)
  gain.setValueAtTime(level,at+long-fade);gain.linearRampToValueAtTime(0,at+long)
  node.start(at,from,long)
  return at-from
}

export function history(storage,key){
  let saved
  try{saved=JSON.parse(storage?.getItem(key))}catch{}
  const ids=new Set(),phrases=new Set(),recent=[]
  for(const id of Array.isArray(saved?.ids)?saved.ids:[])if(typeof id==='string')ids.add(identity(id))
  for(const id of [...ids].slice(-6))recent.push(id.split('-').slice(1,3).join('-'))
  for(const k of Array.isArray(saved?.phrases)?saved.phrases:[])if(Number.isInteger(k))phrases.add(k)
  const state={cursor:Number.isInteger(saved?.cursor)?saved.cursor:0,minute:Number.isInteger(saved?.minute)?saved.minute:0}
  function save(){
    if(!storage)return
    try{storage.setItem(key,JSON.stringify({...state,ids:[...ids].slice(-320),phrases:[...phrases].slice(-320)}))}
    catch{storage=null}
  }
  function note(id){
    if(!id?.startsWith('radio-')||ids.has(identity(id)))return
    ids.add(identity(id))
    recent.push(id.split('-').slice(1,3).join('-'))
    if(recent.length>6)recent.shift()
  }
  return {save,state,has:id=>ids.has(identity(id)),note,phrases,recent}
}

// A pause of up to twelve seconds still belongs to the same conversation.
const reach=12,turns=4

export function itinerary(script,memory,desks,seed){
  const {state}=memory
  if(state.cursor<0||state.cursor>script.length)state.cursor=0
  let survey=null,previous=-Infinity,thread=null
  const failed=new Set()
  function load(data){
    if(!data.minutes?.length||data.minutes.reduce((n,[,r])=>n+r.length,0)!==data.count)throw Error('Invalid listening index')
    survey=data.minutes
    if(state.minute<0||state.minute>=survey.length)state.minute=0
  }
  // The next unheard voice on the same desk, if somebody is still talking.
  function following(minute,desk,end){
    let best=null
    for(const k of [minute,minute+1]){
      if(!survey[k])continue
      const [t,rows]=survey[k]
      for(const [other,ms,len,phrase] of rows){
        const start=(t*1000+ms)/1000
        if(other!==desk||start<end||start>end+reach||best&&start>=best.start||memory.phrases.has(phrase)||failed.has(phrase))continue
        best={channel:desks[desk],start,duration:len/1000,phrase,minute:k,wait:start-end}
      }
    }
    return best
  }
  // A question without its answer teaches nothing. Stay for a short exchange.
  const reply=()=>thread&&thread.turns<turns?following(thread.minute,thread.desk,thread.end):null
  function choose(minute,low,high){
    const [t,rows]=survey[minute]
    if(t+60<=low||t>=high)return null
    let best=-Infinity,result
    for(const [desk,ms,len,phrase] of rows){
      const start=(t*1000+ms)/1000
      if(start<low||start+len/1000>high||memory.phrases.has(phrase)||failed.has(phrase))continue
      const channel=desks[desk],code=channel.slice(2,6).replace('.','-')
      const distance=Math.abs(start-previous)
      if(distance<8)continue
      // Rotate desks and favour a complete sentence over an isolated syllable.
      const mix=(Math.imul(phrase+seed,2654435761)>>>0)/4294967296
      const score=mix+Math.min(1,len/3500)+(following(minute,desk,start+len/1000)?.8:0)-(memory.recent.includes(code)?3:0)
      if(score>best){
        best=score
        result={channel,start,duration:len/1000,phrase,minute}
      }
    }
    return result
  }
  function chapter({start:t,channel}){
    const phase=t<600?'Launch':t<369960?'Approach and descent':t<392760?'After landing':
      t<404220?'The moonwalk':t<438060?'Back inside Eagle':t<702600?'Before lunar ascent':'Recovery'
    return {chapter:'Open archive',line:phase+' · '+channel.slice(7)}
  }
  function next(){
    while(state.cursor<script.length&&memory.has(script[state.cursor].id))state.cursor++
    const i=state.cursor,r=script[i]
    if(r)return {...r,index:i}
    if(!survey)return null
    const answer=reply()
    if(answer)return {...answer,...chapter(answer)}
    // Visit each indexed minute before coming back for a different exchange.
    for(let offset=0;offset<survey.length;offset++){
      const k=(state.minute+offset)%survey.length
      const other=choose(k,-Infinity,Infinity)
      if(other){
        return {...other,...chapter(other)}
      }
    }
    return null
  }
  function commit(r,good){
    if(r.index!=null)state.cursor=r.index+1
    else state.minute=(r.minute+1)%survey.length
    if(good){
      memory.note(r.id)
      if(r.phrase!=null)memory.phrases.add(r.phrase)
      previous=r.start
      thread=r.index==null?{desk:desks.indexOf(r.channel),minute:r.minute,end:r.start+r.duration,
        turns:r.wait==null?1:(thread?.turns??0)+1}:null
      memory.save()
    }else if(r.phrase!=null)failed.add(r.phrase)
  }
  return {next,commit,load,reply,leave(){thread=null}}
}
