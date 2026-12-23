const loopback=()=>['127.0.0.1','[::1]'].includes(globalThis.location?.hostname)
// Push-to-talk runs exclusively on the loopback origin. A cancelled request
// cannot replace a newer answer. Audio and text are intentionally absent
// from the visitor history.
export function address({show,interrupt,play,record,local}){
  let epoch=0,pending=false,session=null,request=null,limit,clear
  function status(text,ms){
    clearTimeout(clear);show(text)
    if(ms)clear=setTimeout(()=>show(''),ms)
  }
  function stop(){
    local().stop()
    ++epoch
    pending=false
    request?.abort();request=null
    clearTimeout(limit)
    if(session){
      const {rec,stream}=session
      session=null
      rec.onstop=null
      if(rec.state!=='inactive')rec.stop()
      stream.getTracks().forEach(t=>t.stop())
    }
    status('')
  }
  async function submit(id,body,voice){
    if(epoch!==id)return
    if(!loopback())return status('Questions require the local archive.')
    const began=performance.now()
    status(voice?'Listening…':'Locating the recording…')
    const ctrl=request=new AbortController()
    const deadline=setTimeout(()=>ctrl.abort(),8000)
    try{
      const result=await fetch(voice?'/spoken':'/query',{method:'POST',body,mode:'same-origin',redirect:'error',signal:ctrl.signal})
      if(epoch!==id)return
      if(!result.ok){
        status(result.status===503?'Local listening is busy. Type a question in Pause.':'I couldn’t hear a clear question.',3000)
        return
      }
      const answer=await result.json()
      if(epoch!==id)return
      if(await local().respond(answer,ctrl.signal,()=>performance.now()-began,status))return
      if(epoch!==id)return
      if(!Array.isArray(answer.path)||!answer.path.length){
        status('No passage matched. Try the alarm, the countdown or the first step.',4200)
        record('unanswered',null);return
      }
      status('')
      record('answer',{intent:answer.intent,path:answer.path,resolveMs:performance.now()-began})
      await play(answer.path,answer.reason)
    }catch{
      if(epoch===id)status('This passage is unavailable. Try another recording.',3400)
    }finally{clearTimeout(deadline);if(request===ctrl)request=null}
  }
  function type(query){
    stop()
    const text=query.trim()
    if(!text)return
    interrupt()
    return submit(epoch,JSON.stringify({query:text}),false)
  }
  async function press(){
    stop()
    const id=epoch
    if(!loopback())return status('Voice requires the local archive.')
    pending=true
    interrupt()
    status('Microphone requested')
    let stream
    try{
      if(navigator.audioSession)navigator.audioSession.type='auto' // see context() in walk.js
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(id!==epoch||!pending){stream.getTracks().forEach(t=>t.stop());return}
      const rec=new MediaRecorder(stream,{audioBitsPerSecond:64000})
      const chunks=[]
      session={rec,stream}
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      rec.onstop=()=>{
        if(id!==epoch)return
        stream.getTracks().forEach(t=>t.stop())
        session=null
        const blob=new Blob(chunks,{type:rec.mimeType})
        if(blob.size>0&&blob.size<=524288)submit(id,blob,true)
        else status('No usable recording. Try a shorter question.',3000)
      }
      rec.onerror=()=>{
        if(id===epoch){stop();status('Recording interrupted. Type a question in Pause.',3000)}
      }
      rec.start()
      status('Listening on this device')
      record('listening',null)
      limit=setTimeout(release,7200)
    }catch{
      stream?.getTracks().forEach(t=>t.stop())
      if(id===epoch){stop();status('Microphone unavailable. Type a question in Pause.',3400)}
    }
  }
  function release(){
    clearTimeout(limit)
    pending=false
    if(session){
      const {rec,stream}=session
      if(rec.state==='recording')rec.stop()
      stream.getTracks().forEach(t=>t.stop())
    }else if(!request)status('')
  }
  return {get voice(){return loopback()},get busy(){return !!(pending||request||session)},held:v=>v?press():release(),type,stop}
}
