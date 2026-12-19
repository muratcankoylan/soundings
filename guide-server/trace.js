import {appendFileSync,mkdirSync,realpathSync,statSync,writeFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {isAbsolute,join,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

// Test traces are separate from the admission ledger. Only the loopback
// launcher can enable them. Keep a bounded file even if the browser misbehaves.
const checkout=realpathSync(fileURLToPath(new URL('../',import.meta.url)))
const limit=4*1024*1024
export function localTraces(directory){
  if(!isAbsolute(directory))throw Error('Choose an absolute private test directory')
  mkdirSync(directory,{recursive:true,mode:0o700})
  const root=realpathSync(directory)
  if(root===checkout||root.startsWith(checkout+sep)||(statSync(root).mode&0o777)!==0o700)
    throw Error('Keep traces outside the checkout in a private directory (0700)')
  return ()=>{
    const at=new Date().toISOString(),start=performance.now()
    const name=at.replace(/:/g,'-')+'-'+randomUUID()+'.jsonl'
    const path=join(root,name)
    writeFileSync(path,JSON.stringify({ms:0,event:'visit.open',at})+'\n',{mode:0o600,flag:'wx'})
    let bytes=128,open=true
    return (event,data={})=>{
      if(!open)return
      try{
        const ms=Math.round(performance.now()-start)
        let line=JSON.stringify({ms,event,data})+'\n'
        bytes+=Buffer.byteLength(line)
        if(bytes>limit-100){
          line=JSON.stringify({ms,event:'visit.truncated'})+'\n'
          open=false
        }
        appendFileSync(path,line)
      }catch{
        open=false
        console.warn('Test logging interrupted. The guide will continue without a trace.')
      }
    }
  }
}

// Deliberately pick fields. Never serialize a socket message, provider
// session, microphone data, HTTP headers, access code or WebRTC offer.
export function liveEvent(log,e){
  const {type,event_id,start_ms,end_ms,offset_ms}=e
  if(type==='session.input_transcript.delta'||type==='session.output_transcript.delta'){
    log(type.includes('.input_')?'speech.visitor':'speech.guide',{event_id,start_ms,end_ms,delta:e.delta})
  }else if(type==='session.delegation.created'){
    log('live.delegate',{event_id,offset_ms,id:e.delegation?.id,target:e.delegation?.target})
  }else if(type==='session.started'||type==='session.closed'||type==='session.usage.updated'||type==='error'){
    log(type,{event_id,seconds:e.usage?.seconds,reason:e.reason,error:e.error?.code})
  }
}

export function browserEvent(log,m){
  const {route,mode,paused,remaining,owner,state,channel,cut,mic,muted,speaking,background,radioLevel,broadcast,room,action,origin}=m
  const fields=values=>Object.fromEntries(Object.entries(values).filter(([,value])=>
    value===null||typeof value==='boolean'||Number.isFinite(value)||typeof value==='string'&&value.length<=200))
  const data=fields({room,mode,route,paused,remaining,owner,state,channel,cut,mic,muted,speaking,background,radioLevel,action,origin})
  if(broadcast==null)data.broadcast=null
  else data.broadcast=fields({id:broadcast.id,channel:broadcast.channel,title:broadcast.title})
  log('browser.state',data)
}
