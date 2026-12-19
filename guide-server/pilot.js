import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID,timingSafeEqual} from 'node:crypto'
import {SidebandWS} from 'openai/resources/live/sideband/ws'
import {director,session,view} from './director.js'
import {edition,visitMilliseconds} from '../walk/guide-intent.js'

// Each slot consumes a whole prepaid allowance, even after a crash. Exclusive
// creation prevents a second server or a restart from reusing an admission.
export function allowance(directory,limit){
  if(!Number.isInteger(limit)||limit<1||limit>10)throw Error('Choose 1–10 prepaid visits')
  mkdirSync(directory,{recursive:true,mode:0o700})
  return ()=>{
    for(let i=1;i<=limit;i++){
      const name=join(directory,String(i))
      try{writeFileSync(name+'.reserved',JSON.stringify({time:Date.now(),edition,usd:1}),{flag:'wx',mode:0o600,flush:true})}
      catch(e){if(e.code==='EEXIST')continue;throw e}
      return usage=>writeFileSync(name+'.closed',JSON.stringify(usage),{flag:'wx',mode:0o600,flush:true})
    }
    throw Error('allowance')
  }
}
export function validOffer(sdp){
  if(typeof sdp!=='string'||sdp.length>32768||!sdp.startsWith('v=0'))return false
  const m=[...sdp.matchAll(/^m=(\S+)/gm)].map(x=>x[1]).sort()
  return m.join(',')==='application,audio'&&/^a=fingerprint:sha-256 /im.test(sdp)&&/^a=sendrecv\s*$/m.test(sdp)
}
const attach=(api,id)=>new SidebandWS(api,{session_id:id},{handshakeTimeout:7000,reconnect:null})

export function pilot({client,reserve,code,connect=attach,life=visitMilliseconds}){
  let busy=false,disabled=false,shutdown
  function accept(socket){
    let side,brain,started=false,closing=false,final=false,settle,ticket,offer=false
    let seconds=0,reason='closed',watchdog,timeout,deadline,heartbeat,alive=true
    const tokens=new Map()
    let dispatched=0
    const send=body=>{if(socket.readyState===1)socket.send(JSON.stringify(body))}
    function finish(verified=false){
      if(final)return
      final=true;closing=true
      for(const t of [watchdog,timeout,deadline,heartbeat])clearTimeout(t)
      brain?.close()
      if(settle){
        const incomplete=dispatched-tokens.size
        if(incomplete)verified=false
        try{settle({verified,seconds,reason,responses:[...tokens.values()],...(incomplete?{incomplete}:{})})}
        catch{disabled=true;console.error('Usage write failed. Further admissions disabled.')}
        if(!verified)disabled=true
        busy=false;shutdown=null
      }
      side?.close()
      socket.close()
    }
    function close(why){
      if(closing)return
      closing=true;reason=why
      if(why==='provider')disabled=true
      brain?.close()
      send({type:'end',reason:why})
      // If the browser disappeared during creation, close the late session too.
      if(!settle)return finish()
      if(side){
        try{side.send({type:'session.close',event_id:randomUUID()})}catch{}
        watchdog=setTimeout(()=>finish(false),3500)
      }
    }
    async function start(sdp,context){
      if(busy||disabled)return close('busy')
      try{settle=reserve()}catch{return close('limit')}
      busy=true;shutdown=()=>close('shutdown')
      timeout=setTimeout(()=>close('expired'),life)
      brain=director({client,send,tell:body=>side.send(body),fail:close,planning:()=>dispatched++,
        usage:r=>{
          if(r.id&&Number.isSafeInteger(r.usage?.input_tokens)&&Number.isSafeInteger(r.usage?.output_tokens))
            tokens.set(r.id,[r.usage.input_tokens,r.usage.output_tokens])
        }})
      let result
      try{
        result=await client.live.create({session,transport:{type:'webrtc',sdp}},{maxRetries:0,timeout:18000})
        side=connect(client,result.session.id)
      }catch(err){
        const denied=[401,403,429].includes(err.status)
        console.warn('Live admission failed',result?'attach':'create',err.status??'network',
          err.constructor.name,String(err.code||err.cause?.code||'').replace(/[^a-z0-9_]/gi,'').slice(0,60))
        close(denied?'provider':'connection');return finish(false)
      }
      side.on('error',e=>{
        if(closing)return
        console.warn('Sideband closed',String(e.error?.error?.code||'transport').replace(/[^a-z0-9_]/gi,'').slice(0,60))
        close('connection')
      })
      side.on('close',()=>{if(!final){close('connection');finish(false)}})
      side.on('event',e=>{
        if(final)return
        if(Number.isFinite(e.usage?.seconds))seconds=Math.max(seconds,e.usage.seconds)
        if(e.type==='session.closed'){
          send({type:'end',reason})
          return finish(e.session?.id===result.session.id&&Number.isFinite(e.usage?.seconds)&&e.usage.seconds===seconds)
        }
        if(closing)return
        if(e.type==='session.started'&&!started){
          if(e.session?.id!==result.session.id||typeof result.transport?.sdp!=='string')return close('connection')
          started=true;clearTimeout(deadline)
          send({type:'answer',sdp:result.transport.sdp})
          brain.observe(context)
        }else if(started)brain.event(e)
      })
      if(closing){closing=false;close(reason)}
    }
    deadline=setTimeout(()=>close('timeout'),25000)
    socket.on('pong',()=>{alive=true})
    heartbeat=setInterval(()=>{
      if(!alive){close('gone');socket.terminate();return}
      alive=false;if(socket.readyState===1)socket.ping()
    },10000)
    socket.on('close',()=>close('gone'))
    socket.on('error',()=>close('connection'))
    socket.on('message',(bytes,binary)=>{
      if(closing)return
      try{
        const m=JSON.parse(bytes.toString())
        if(!m||binary||bytes.length>(m.type==='offer'?40000:2048))return close('protocol')
        if(m.type==='end')return close('visitor')
        if(m.type==='join'&&!ticket&&!offer){
          if(disabled||busy)return close('busy')
          if(m.edition!==edition)return close('version')
          if(typeof m.code!=='string'||Buffer.byteLength(m.code)!==Buffer.byteLength(code)||
            !timingSafeEqual(Buffer.from(m.code),Buffer.from(code)))return close('access')
          ticket=randomUUID();return send({type:'ticket',ticket})
        }
        if(m.type==='offer'&&!offer&&ticket&&ticket===m.ticket&&validOffer(m.sdp)&&view(m.view)){
          offer=true;ticket=null
          start(m.sdp,view(m.view)).catch(()=>{close('connection');finish(false)})
          return
        }
        if(started){
          if(m.type==='observe'&&view(m.view))return brain.observe(view(m.view))
          if(m.type==='receipt')return brain.receipt(m)
          if(m.type==='cancel')return brain.cancel()
        }
        close('protocol')
      }catch{close('protocol')}
    })
  }
  return {accept,stop(){disabled=true;shutdown?.()}}
}
