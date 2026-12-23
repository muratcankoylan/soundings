// Two rooms can ask for the same record. While it is on its way they share
// one download, named by its digest. Nothing is kept once it has been handed
// over: a finished record belongs to whoever asked for it.
const jobs=new Map()
let meter=null

// Tell the opening page how many bytes have come in.
export function onArrival(listener){meter=listener}

// A small record that a room is certain to ask for in a moment. It waits here
// for that one visitor and is then let go.
export function readAhead(url,expected){
  if(jobs.has(expected))return
  begin(url,expected,{},true).work.catch(()=>{})
}

export async function readRecord(url,expected,options={}){
  const {signal}=options
  let job=jobs.get(expected)
  // Only an unabortable read may be shared, so that no visitor who walks off
  // can cancel somebody else's record.
  if(!expected||!job&&signal)return load(url,expected,options)
  job??=begin(url,expected,options)
  const early=job.early
  job.early=false
  if(job.settled)jobs.delete(expected)
  job.people++
  try{
    const bytes=await (signal?withdrawable(job.work,signal):job.work)
    // decodeAudioData empties the buffer it is given. Everyone but the last gets a copy.
    return --job.people?bytes.slice(0):bytes
  }catch(error){
    job.people--
    signal?.throwIfAborted()
    // Somebody else's copy, or one fetched ahead, did not make it. Ask for this one.
    if(!early&&job.url===url)throw error
    return load(url,expected,options)
  }
}

function begin(url,expected,options,early=false){
  const job={url,early,people:0,settled:false}
  job.work=load(url,expected,options).finally(()=>{
    job.settled=true
    if(!job.early)jobs.delete(expected)
  })
  jobs.set(expected,job)
  return job
}
function withdrawable(work,signal){
  return new Promise((resolve,reject)=>{
    const leave=()=>reject(signal.reason)
    if(signal.aborted)return leave()
    signal.addEventListener('abort',leave,{once:true})
    work.then(resolve,reject).finally(()=>signal.removeEventListener('abort',leave))
  })
}

// While the opening page is up, count the bytes as they come in.
async function receive(response,url){
  if(!meter||!response.body)return response.arrayBuffer()
  const reader=response.body.getReader(),parts=[]
  let size=0
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    parts.push(value);size+=value.length
    meter?.(value.length,url)
  }
  const bytes=new Uint8Array(size)
  let at=0
  for(const part of parts){bytes.set(part,at);at+=part.length}
  return bytes.buffer
}

// Retry only the failed read. A stale response must pass the same digest
// check on the second attempt, even when it came from the HTTP cache.
async function load(url,expected,options){
  const {signal}=options
  const path=url instanceof URL?url.pathname:url
  for(let attempt=0; ;attempt++){
    signal?.throwIfAborted()
    try{
      const response=await fetch(url,attempt?{...options,cache:'reload'}:options)
      if(!response.ok)throw Object.assign(Error('HTTP '+response.status),{status:response.status??0})
      const bytes=await receive(response,path)
      // A browser hashes only on https and on the computer that serves the page. Whoever tries
      // the museum over http at home, on a phone, gets it unchecked.
      if(!globalThis.crypto?.subtle)return bytes
      const digest=await crypto.subtle.digest('SHA-256',bytes)
      const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
      if(hash!==expected)throw Error('Checksum mismatch')
      return bytes
    }catch(error){
      signal?.throwIfAborted()
      const status=error.status
      if(error.name==='AbortError')throw error
      if(attempt||(status<500&&status!==408))
        throw Error('Could not load '+path+' ('+error.message+')',{cause:error})
      console.warn('Soundings: retrying',path,error.message)
      await new Promise(resolve=>setTimeout(resolve,350))
    }
  }
}
