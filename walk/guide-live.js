import {edition,isIntent,observations,visitMilliseconds} from './guide-intent.js'

// The private server injects a capability into the otherwise identical page.
// A public Pages visit never imports the SDK or tries a localhost connection.
export function pilotAvailable(){
  return window.isSecureContext&&location.protocol==='http:'&&!!document.querySelector('meta[name="voice-pilot"][content="loopback"]')
}

export function liveVisit({code,floor,view,action,status,caption,ended},
  {socket=()=>new WebSocket('ws://'+location.host+'/visit'),
   capture=()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,autoGainControl:true,noiseSuppression:true},video:false}),
   sdk=()=>import('/sdk/live/webrtc.mjs')}={}){
  let closed=false,ready=false,joining=false,stream,link,peer,remote,resolveAnswer,rejectAnswer,latest=0
  let line='',last=0,expires=0
  const timeout=setTimeout(()=>close('timeout'),30000)
  const send=value=>{if(link?.readyState===1)link.send(JSON.stringify(value))}
  function close(reason='visitor'){
    if(closed)return
    closed=true;ready=false;clearTimeout(timeout)
    send({type:'end'})
    rejectAnswer?.(Error('Ended'))
    stream?.getTracks().forEach(t=>t.stop())
    remote?.stop()
    peer?.close();link?.close()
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
        if(e.start_ms-last>800||line.length>145)line=''
        line+=e.delta;last=e.end_ms;caption(line.trim())
      })
      peer.on('error',()=>close('connection'))
      peer.on('session.closed',()=>close('closed'))
      peer.onConnectionEvent(()=>{if(peer.state==='closed'||peer.state==='failed')close('connection')})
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
    link.onopen=()=>{send({type:'join',edition,code});code=''}
    link.onmessage=({data})=>{
      if(closed)return
      try{
        const m=JSON.parse(data)
        if(m.type==='end')return close(m.reason)
        if(m.type==='ticket'&&!joining){joining=true;void start(m.ticket);return}
        if(m.type==='answer')return resolveAnswer(m.sdp)
        if(!ready||m.type!=='action'||!isIntent(m.action)||!Number.isSafeInteger(m.seq)||m.seq<=latest)return
        latest=m.seq
        if(m.action!=='stop'&&!observations.includes(m.action)&&m.expected!==view().revision){
          send({type:'receipt',seq:m.seq,state:'cancelled',message:'The exhibit changed.'});return
        }
        action(m.action,m.seq)
      }catch{close('connection')}
    }
    link.onerror=link.onclose=()=>close('connection')
  }catch{queueMicrotask(()=>close('connection'))}
  return {close,get ready(){return ready},
    get remaining(){return Math.max(0,Math.ceil((expires-performance.now())/1000))},
    observe(){if(ready)send({type:'observe',view:view()})},
    receipt(seq,state,message){if(ready&&seq===latest)send({type:'receipt',seq,state,message})},
    cancel(){if(ready)send({type:'cancel'})}}
}
