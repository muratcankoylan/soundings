// An advancing decode clock for repeat projection. No further media fetches.
// These descriptors address the compressed picture data of a verified MP4.
const index={} // Use the standard video fallback without the private MP4 index.
const clocks=new WeakMap()
export function phase(v){
  const clock=clocks.get(v)
  return clock?v.currentTime%clock.duration:v.currentTime
}
export function duration(v){return clocks.get(v)?.duration??v.duration}
export function release(v){
  clocks.get(v)?.stop()
  clocks.delete(v)
  const url=v.src
  v.pause()
  v.removeAttribute('src');v.load()
  if(url)URL.revokeObjectURL(url)
}

async function reconstruct(source,entry){
  const body=new Uint8Array(entry.bytes)
  let start=0
  for(const [header,offset,count] of entry.parts){
    const head=Uint8Array.from(atob(header),letter=>letter.charCodeAt(0))
    body.set(head,start)
    start+=head.length
    body.set(new Uint8Array(source,offset,count),start)
    start+=count
  }
  if(start!==body.length)throw Error('Film layout changed')
  if(!globalThis.crypto?.subtle)return body // see records.js
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',body))
  if(Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')!==entry.sha)
    throw Error('Film fragments changed')
  return body
}

function thread(v,entry,body,fail){
  const stream=new MediaSource()
  const {duration}=entry
  const controller=new AbortController()
  const options={signal:controller.signal}
  let buffer,laps=0,trimmed=0
  const stop=()=>controller.abort()
  function pump(){
    if(options.signal.aborted||stream.readyState!=='open'||buffer.updating)return
    try{
      const lap=Math.floor(v.currentTime/duration)
      // Retain one full lap behind and at least one ahead. Append only
      // complete keyframe-aligned copies and serialize against removals.
      if(lap>trimmed+1){
        trimmed=lap-1
        buffer.remove(0,duration*trimmed)
      }else if(laps<=lap+1){
        buffer.timestampOffset=laps*duration
        buffer.appendBuffer(laps?body.subarray(entry.init):body)
        laps++
      }
    }catch(error){fail(error)}
  }
  stream.addEventListener('sourceopen',()=>{
    try{
      buffer=stream.addSourceBuffer(entry.mime)
      buffer.addEventListener('updateend',pump,options)
      buffer.addEventListener('error',()=>fail(Error('Cannot append film')),options)
      v.addEventListener('timeupdate',pump,options)
      pump()
    }catch(error){fail(error)}
  },{...options,once:true})
  clocks.set(v,{stop,duration})
  v.src=URL.createObjectURL(stream)
}

function open(bytes,seek,signal,entry,body){
  const v=document.createElement('video')
  v.loop=!entry;v.muted=v.playsInline=true;v.preload='auto'
  return new Promise((resolve,reject)=>{
    let done=false,nudge
    const cancel=()=>fail(Error('Film cancelled'))
    const alarm=setTimeout(()=>entry?fail(Error('Film decoder timed out')):dark(),entry?3500:12000)
    function detach(){
      done=true
      clearTimeout(alarm);clearTimeout(nudge)
      signal?.removeEventListener('abort',cancel)
      v.onloadedmetadata=v.onloadeddata=v.onseeked=v.onerror=v.oncanplay=null
    }
    // Size and length are enough to open a room with. The picture comes when the film runs.
    function dark(){
      if(!v.readyState)return fail(Error('Film decoder timed out'))
      if(!v.paused)v.pause()
      detach()
      if(v.readyState<2&&seek<duration(v))v.currentTime=seek
      resolve(v)
    }
    function ready(){
      // loadeddata/seeked can resolve on the first image, before there is
      // a second decoded frame to play. Do not hand off a stalled projector.
      if(v.readyState<3){v.oncanplay=ready;return}
      // It ran on while it was opened.
      if(!v.paused){v.pause();v.onseeked=ready;v.currentTime=seek;return}
      detach()
      resolve(v)
    }
    function fail(error){
      if(!done){
        detach()
        release(v)
        reject(error)
        return
      }
      // A running decoder can lose quota. Retire it and resume the same
      // original transfer on the same element, leaving the event meter intact.
      if(!clocks.has(v))return
      const t=phase(v),play=!v.paused
      release(v)
      v.loop=true
      v.addEventListener('loadedmetadata',()=>{
        v.currentTime=t
        if(play)v.play().catch(()=>v.dispatchEvent(new Event('error')))
      },{once:true})
      v.src=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
    }
    if(signal?.aborted)return cancel()
    signal?.addEventListener('abort',cancel,{once:true})
    v.onerror=()=>fail(Error('Cannot decode film'))
    v.onloadeddata=()=>{
      if(seek===0)return ready()
      if(seek>=duration(v))return fail(Error('Invalid saved position'))
      v.onseeked=ready
      v.currentTime=seek
    }
    try{
      if(entry)thread(v,entry,body,fail)
      else{
        v.src=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
        // An iPhone takes preload="auto" for "metadata" and fetches no picture until somebody
        // calls load() or play(). To save power it also refuses play() before a touch.
        v.onloadedmetadata=()=>{nudge=setTimeout(()=>{if(v.readyState<2)v.play().catch(()=>{if(!done)dark()})},1200)}
        v.load()
      }
    }catch(error){fail(error)}
  })
}

export async function loadFilm(bytes,sha,seek=0,signal){
  const entry=index[sha]
  if(entry&&window.MediaSource?.isTypeSupported(entry.mime)){
    try{return await open(bytes,seek,signal,entry,await reconstruct(bytes,entry))}
    catch(error){if(signal?.aborted)throw error}
  }
  return open(bytes,seek,signal)
}
