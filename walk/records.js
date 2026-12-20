// Retry only the failed read. A stale response must pass the same digest
// check on the second attempt, even when it came from the HTTP cache.
export async function readRecord(url,expected,options={}){
  const {signal}=options
  const path=url instanceof URL?url.pathname:url
  for(let attempt=0; ;attempt++){
    signal?.throwIfAborted()
    try{
      const response=await fetch(url,attempt?{...options,cache:'reload'}:options)
      if(!response.ok)throw Object.assign(Error('HTTP '+response.status),{status:response.status??0})
      const bytes=await response.arrayBuffer()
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
