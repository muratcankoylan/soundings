import {edition,isIntent,acceptsViewChange,routeKey,visitMilliseconds} from './guide-intent.js'

// A build can name one service. Location parameters and storage have no say.
// Never send a shared invitation to the private loopback launcher.
export function endpoint(origin,location,secure,topLevel){
  if(!secure||!topLevel||typeof origin!=='string')return null
  if(origin==='loopback'&&location.protocol==='http:'&&location.hostname===['127',0,0,1].join('.'))
    return {url:'ws://'+location.host+'/visit',shared:false}
  if(location.protocol!=='https:'||origin.length>261||
     !/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(origin)||origin.endsWith('.localhost'))return null
  return {url:'wss://'+origin.slice(8)+'/visit',shared:true}
}

export function pilotAvailable(){
  return endpoint(document.querySelector('meta[name="voice-pilot"]')?.content,location,window.isSecureContext,window.top===window)
}

export function liveVisit({code,voice,floor,view,action,status,caption,ended},
  {socket=()=>new WebSocket(pilotAvailable().url),
   capture=()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,autoGainControl:true,noiseSuppression:true},video:false}),
   sdk=()=>pilotAvailable().shared?import('./sdk/live/webrtc.mjs'):import('/sdk/live/webrtc.mjs')}={}){
  let closed=false,ready=false,joining=false,stream,link,peer,remote,resolveAnswer,rejectAnswer,latest=0
  let testing=false,line='',last=0,expires=0,pendingCancels=0
  const timeout=setTimeout(()=>close('timeout'),30000)
  const send=value=>{if(link?.readyState===1)link.send(JSON.stringify(value))}
  let drain
  function release(){
    clearTimeout(drain)
    const p=peer;peer=null
    p?.close()
    if(link?.readyState<2)link.close()
  }
  function close(reason='visitor',wait=true){
    if(closed)return
    const settle=wait&&ready&&link?.readyState===1
    closed=true;ready=false;clearTimeout(timeout)
    send({type:'end'})
    rejectAnswer?.(Error('Ended'))
    stream?.getTracks().forEach(t=>t.stop())
    remote?.stop()
    // Stop all media immediately. Leave transport up briefly for the
    // provider's terminal usage event, even when the panel has gone away.
    if(settle){drain=setTimeout(release,4000);drain.unref?.()}
    else release()
    caption('');ended(reason)
  }
  async function start(ticket){
    try{
      const {OpenAILiveWebRTC}=await sdk()
      if(closed)return
      status('Allow the microphone to start voice.')
      stream=await capture()
      if(closed){stream.getTracks().forEach(t=>t.stop());return}
      const [mic]=stream.getAudioTracks()
      mic.enabled=false
      mic.addEventListener('ended',()=>close('device'))
      status('Connecting to the guide…')
      peer=new OpenAILiveWebRTC()
      peer.peerConnection.addTrack(mic,stream)
      peer.peerConnection.addEventListener('track',e=>{
        if(closed||e.track.kind!=='audio'||remote){e.track.stop();return}
        remote=e.track
        remote.addEventListener('ended',()=>close('connection'))
        if(ready)floor.connect(mic,remote)
      })
      peer.on('session.output_transcript.delta',e=>{
        if(!ready||floor.snapshot().owner==='archive')return
        if(e.start_ms-last>800)line=''
        if(/[.!?]$/.test(line)&&/^[A-Z]/.test(e.delta))line+=' '
        line+=e.delta
        // Roll at a word boundary so the caption stays below the prints.
        if(line.length>96)line=line.slice(Math.max(line.length-96,line.indexOf(' ',line.length-80)+1))
        last=e.end_ms;caption(line.trim())
      })
      peer.on('error',()=>close('connection'))
      peer.on('session.closed',()=>closed?release():close('closed',false))
      peer.onConnectionEvent(()=>{if(peer?.state==='closed'||peer?.state==='failed')close('connection')})
      await peer.connect({exchangeSdp:offer=>new Promise((resolve,reject)=>{
        resolveAnswer=resolve;rejectAnswer=reject
        expires=performance.now()+visitMilliseconds
        send({type:'offer',ticket,sdp:offer,view:view()})
      })})
      if(closed)return
      clearTimeout(timeout)
      ready=true
      floor.connect(mic,remote)
      send({type:'observe',view:view()})
      status('I’m listening. Ask about something you see, or where to go next.')
    }catch(e){close(['NotAllowedError','NotFoundError','NotReadableError'].includes(e.name)?'device':'connection')}
  }
  try{
    link=socket()
    link.onopen=()=>{send({type:'join',edition,code,voice});code=''}
    link.onmessage=({data})=>{
      if(closed)return
      try{
        const m=JSON.parse(data)
        if(m.type==='end')return close(m.reason)
        if(m.type==='ticket'&&!joining){testing=m.debug===true&&!!document.querySelector('meta[name="soundings-test-trace"]');joining=true;void start(m.ticket);return}
        if(m.type==='answer')return resolveAnswer(m.sdp)
        // A turn of the head may leave a destination valid. Stop and
        // typed takeover invalidate even absolute requests already in transit.
        if(m.type==='cancelled'){if(pendingCancels)pendingCancels--;return}
        if(pendingCancels)return
        if(!ready||m.type!=='action'||!isIntent(m.action)||!Number.isSafeInteger(m.seq)||m.seq<=latest)return
        latest=m.seq
        const now=view()
        if(m.routeKey?m.routeKey!==routeKey(m.action,now):
            (m.preview||!acceptsViewChange(m.action))&&m.expected!==now.revision){
          send({type:'receipt',seq:m.seq,state:'cancelled',message:'The exhibit changed.'});return
        }
        action(m.action,m.seq,!!m.preview)
      }catch{close('connection')}
    }
    link.onerror=link.onclose=()=>{if(!closed)close('connection',false);else if(peer)release()}
  }catch{queueMicrotask(()=>close('connection'))}
  return {close,get ready(){return ready},
    get remaining(){return Math.max(0,Math.ceil((expires-performance.now())/1000))},
    get testing(){return testing&&ready},
    diagnostic(state){if(testing&&ready)send({type:'diagnostic',...state})},
    observe(){if(ready)send({type:'observe',view:view()})},
    receipt(seq,state,message){if(ready&&!pendingCancels&&seq>0&&seq<=latest){
      // A receipt can beat the next animation-frame pose update.
      send({type:'observe',view:view()})
      send({type:'receipt',seq,state,message})
    }},
    cancel(){if(ready){pendingCancels++;send({type:'cancel'})}}}
}
