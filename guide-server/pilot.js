import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID,timingSafeEqual} from 'node:crypto'
import {SidebandWS} from 'openai/resources/live/sideband/ws'
import {liveEvent,browserEvent} from './trace.js'
import {director,sessionFor,view} from './director.js'
import {guideVoices,edition,isIntent,visitMilliseconds} from '../walk/guide-intent.js'
import {recall} from '../walk/friend-voice.js'
import {isOutside} from '../walk/guide-outside.js'

// Each slot consumes a whole prepaid allowance, even after a crash. Exclusive
// creation prevents a second server or a restart from reusing an admission.
export function allowance(directory,limit,{requireSettled=false}={}){
  if(!Number.isInteger(limit)||limit<1||limit>20)throw Error('Choose 1–20 prepaid visits')
  mkdirSync(directory,{recursive:true,mode:0o700})
  // Public hosts fail closed after a crash or an unverified provider bill.
  // Never start a second shared process against an active ledger.
  function available(){
    let free=false
    for(let i=1;i<=limit;i++){
      const name=join(directory,String(i))
      if(!existsSync(name+'.reserved'))free=true
      else if(requireSettled){
        if(!existsSync(name+'.closed')||JSON.parse(readFileSync(name+'.closed','utf8')).verified!==true)return false
      }
    }
    return free
  }
  function reserve(){
    if(requireSettled&&!available())throw Error('allowance')
    for(let i=1;i<=limit;i++){
      const name=join(directory,String(i))
      try{writeFileSync(name+'.reserved',JSON.stringify({time:Date.now(),edition,usd:2}),{flag:'wx',mode:0o600,flush:true})}
      catch(e){if(e.code==='EEXIST')continue;throw e}
      return usage=>writeFileSync(name+'.closed',JSON.stringify(usage),{flag:'wx',mode:0o600,flush:true})
    }
    throw Error('allowance')
  }
  return Object.assign(reserve,{available})
}
export function validOffer(sdp){
  if(typeof sdp!=='string'||sdp.length>32768||!sdp.startsWith('v=0'))return false
  const m=[...sdp.matchAll(/^m=(\S+)/gm)].map(x=>x[1]).sort()
  return m.join(',')==='application,audio'&&/^a=fingerprint:sha-256 /im.test(sdp)&&/^a=sendrecv\s*$/m.test(sdp)
}
const attach=(api,id)=>new SidebandWS(api,{session_id:id},{handshakeTimeout:7000,reconnect:null})
const accountingGrace=5000
// The voice stops opening subjects, then says goodbye while there is time to
// finish the sentence. A recording may push the goodbye back, not past its end.
const lastMinute=50000,lastWords=35000,tooLate=9000

export function pilot({client,reserve,code,invites,traces,connect=attach,life=visitMilliseconds}){
  if(invites&&traces)throw Error('Guest visits cannot record test traces')
  if(invites?code!==undefined:typeof code!=='string'||!code.length)throw Error('Choose one form of access')
  const eligible=invites?invites.eligible:value=>typeof value==='string'&&Buffer.byteLength(value)===Buffer.byteLength(code)&&
    timingSafeEqual(Buffer.from(value),Buffer.from(code))
  let busy=false,disabled=false,shutdown
  function accept(socket){
    let log
    let side,brain,started=false,closing=false,final=false,settle,ticket,invitation,offer=false
    let seconds=0,reason='closed',watchdog,timeout,deadline,heartbeat,alive=true
    let windDown,farewell
    let accountingDeadline,accountingTimer,liveVerified=false
    const tokens=new Map()
    // Only aggregate, bounded routing categories survive settlement.
    // Never include an exhibit id, caption, transcript, or camera pose.
    const routing={}
    const trace=key=>{routing[key]=(routing[key]??0)+1;log?.('routing',{key})}
    const decisions=[]
    let dispatched=0,decisionCount=0,voice=guideVoices[0]
    const send=body=>{
      if(body.type==='action')log?.('tool.dispatch',body)
      if(socket.readyState===1)socket.send(JSON.stringify(body))
    }
    // The director stops immediately. A dispatched request can still report
    // usage after Live closes. Hold this admission until that bill is final.
    function settleUsage(expired=false){
      if(!final||!settle)return
      const incomplete=dispatched-tokens.size+decisionCount-decisions.length
      const remaining=accountingDeadline-Date.now()
      if(incomplete&&!expired&&remaining>0){
        accountingTimer??=setTimeout(()=>settleUsage(true),remaining)
        return
      }
      clearTimeout(accountingTimer)
      const write=settle
      settle=null
      const verified=liveVerified&&incomplete===0
      try{write({verified,seconds,reason,responses:[...tokens.values()],...(incomplete?{incomplete}:{}),
        ...(decisions.length?{decisions}:{}),
        ...(Object.keys(routing).length?{routing:{...routing}}:{})})}
      catch{disabled=true;console.error('Usage write failed. Further admissions disabled.')}
      log?.('visit.settled',{verified,seconds,reason,dispatched,decisionCount,incomplete,routing})
      if(!verified)disabled=true
      busy=false;shutdown=null
    }
    function finish(verified=false){
      if(final)return
      final=true;closing=true;liveVerified=verified
      accountingDeadline??=Date.now()+accountingGrace
      for(const t of [watchdog,timeout,deadline,heartbeat,windDown,farewell])clearTimeout(t)
      brain?.close()
      settleUsage()
      side?.close()
      socket.close()
    }
    function close(why){
      if(closing)return
      closing=true;reason=why
      log?.('visit.closing',{why})
      accountingDeadline??=Date.now()+accountingGrace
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
    async function start(sdp,context,walk){
      if(busy||disabled)return close('busy')
      try{
        if(invites){
          if(reserve.available&&!reserve.available())return close('limit')
          if(!invites.consume(invitation))return close('access')
          invitation=null
        }
        settle=reserve()
      }catch{return close('limit')}
      busy=true;shutdown=()=>close('shutdown')
      timeout=setTimeout(()=>close('expired'),life)
      if(life>lastMinute){
        const end=Date.now()+life-tooLate
        windDown=setTimeout(()=>{if(started)brain.windDown()},life-lastMinute)
        farewell=setTimeout(()=>{if(started)brain.farewell(end)},life-lastWords)
      }
      brain=director({client,send,trace,log,tell:body=>{
        log?.('live.context',body)
        side.send(body)
      },fail:close,planning:()=>dispatched++,
        // Decisions has no response ID. One completion per dispatch keeps
        // late and out-of-order usage independent of the foreground turn.
        decisionMeter(){
          decisionCount++
          let done=false
          return (usage,rejected=false)=>{
            if(!settle||done)return
            done=true
            const pair=[usage?.input_tokens,usage?.output_tokens]
            if(rejected)decisionCount--
            else if(pair.every(n=>Number.isSafeInteger(n)&&n>=0))decisions.push(pair)
            settleUsage()
          }
        },
        usage:r=>{
          if(!settle||typeof r?.id!=='string'||!r.id||tokens.has(r.id))return
          const {input_tokens:input,output_tokens:output}=r.usage??{}
          if(![input,output].every(n=>Number.isSafeInteger(n)&&n>=0))return
          tokens.set(r.id,[input,output])
          settleUsage()
        }})
      let result
      try{
        const session=sessionFor(context,voice,walk)
        log?.('live.open',{edition,voice,context,walk,model:session.model,instructions:session.instructions})
        result=await client.live.create({session,transport:{type:'webrtc',sdp}},{maxRetries:0,timeout:18000})
        side=connect(client,result.session.id)
      }catch(err){
        log?.('live.error',{stage:result?'attach':'create',status:err.status})
        const denied=[401,403,429].includes(err.status)
        console.warn('Live admission failed',result?'attach':'create',err.status??'network',
          err.constructor.name,String(err.code||err.cause?.code||'').replace(/[^a-z0-9_]/gi,'').slice(0,60))
        close(denied?'provider':'connection');return finish(false)
      }
      side.on('error',e=>{
        if(closing)return
        log?.('live.error',{stage:'sideband',code:e.error?.error?.code})
        console.warn('Sideband closed',String(e.error?.error?.code||'transport').replace(/[^a-z0-9_]/gi,'').slice(0,60))
        close('connection')
      })
      side.on('close',()=>{if(!final){close('connection');finish(false)}})
      side.on('event',e=>{
        if(final)return
        if(log)liveEvent(log,e)
        if(Number.isFinite(e.usage?.seconds))seconds=Math.max(seconds,e.usage.seconds)
        if(e.type==='session.closed'){
          if(!closing)send({type:'end',reason})
          return finish(e.session?.id===result.session.id&&Number.isFinite(e.usage?.seconds)&&e.usage.seconds===seconds)
        }
        if(closing)return
        if(e.type==='session.started'&&!started){
          if(e.session?.id!==result.session.id||typeof result.transport?.sdp!=='string')return close('connection')
          started=true;clearTimeout(deadline)
          send({type:'answer',sdp:result.transport.sdp})
          brain.observe(context,true)
          if(walk)brain.shared(walk,true)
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
    // A broken client cannot flood the sideband with scene observations.
    let credit=60,updated=Date.now()
    socket.on('message',(bytes,binary)=>{
      if(closing)return
      try{
        if(invites){
          const now=Date.now()
          credit=Math.min(60,credit+(now-updated)*.02)-1
          updated=now
          if(credit<0)return close('protocol')
        }
        const m=JSON.parse(bytes.toString())
        if(!m||binary||bytes.length>(m.type==='offer'?40000:2048))return close('protocol')
        if(m.type==='end')return close('visitor')
        if(m.type==='join'&&!ticket&&!offer){
          if(disabled||busy)return close('busy')
          if(m.edition!==edition)return close('version')
          if(!eligible(m.code))return close('access')
          if(m.voice!==undefined&&!guideVoices.includes(m.voice))return close('protocol')
          voice=m.voice??guideVoices[0]
          if(invites){
            if(reserve.available&&!reserve.available())return close('limit')
            invitation=m.code
          }
          if(traces)log=traces()
          ticket=randomUUID();return send({type:'ticket',ticket,...(log?{debug:true}:{})})
        }
        if(m.type==='offer'&&!offer&&ticket&&ticket===m.ticket&&validOffer(m.sdp)&&view(m.view)){
          const walk=m.walk===undefined?null:recall(m.walk)
          if(m.walk!==undefined&&!walk)return close('protocol')
          offer=true;ticket=null
          start(m.sdp,view(m.view),walk).catch(()=>{close('connection');finish(false)})
          return
        }
        if(started){
          if(m.type==='diagnostic'&&log)return browserEvent(log,m)
          if(m.type==='observe'&&view(m.view)){
            const next=view(m.view)
            log?.('browser.view',next)
            return brain.observe(next)
          }
          if(m.type==='receipt')return brain.receipt(m)
          // Three small messages for the companion. Each one is ids from a list
          // that both sides hold. An id this build does not know does nothing.
          if(m.type==='moment'&&typeof m.id==='string'&&m.id.length<=60)return brain.moment(m.id)
          if(m.type==='walk'){
            const next=recall(m.walk)
            if(next)return brain.shared(next)
          }
          if(m.type==='did'&&(isIntent(m.action)||isOutside(m.action)))return brain.did(m.action)
          if(m.type==='cancel'){
            log?.('browser.takeover')
            brain.cancel()
            return send({type:'cancelled'})
          }
        }
        close('protocol')
      }catch{close('protocol')}
    })
  }
  return {accept,testing:!!traces,stop(){disabled=true;shutdown?.()}}
}
