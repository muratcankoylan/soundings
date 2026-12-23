import {edition,isIntent,isSearch,acceptsViewChange,routeKey,visitMilliseconds} from './guide-intent.js'
import {reviewed,voiced} from './friend-voice.js'

// The last fifty seconds belong to the goodbye. See pilot.js.
const closing=50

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

// Safari opens no microphone while a page only plays: see context() in walk.js.
const purpose=type=>{if(globalThis.navigator?.audioSession)navigator.audioSession.type=type}

export function liveVisit({code,voice,floor,view,action,status,caption,ended,
    hear=()=>null,unsaid=()=>{},shared=()=>null,farewell=()=>{}},
  {socket=()=>new WebSocket(pilotAvailable().url),
   capture=()=>{purpose('play-and-record');return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,autoGainControl:true,noiseSuppression:true},video:false})},
   sdk=()=>pilotAvailable().shared?import('./sdk/live/webrtc.mjs'):import('/sdk/live/webrtc.mjs')}={}){
  let closed=false,ready=false,joining=false,stream,link,peer,remote,resolveAnswer,rejectAnswer,latest=0
  let testing=false,line='',last=0,expires=0,pendingCancels=0
  let theirs='',theirsEnd=0,heardAt=-1e9,spokeAt=-1e9,settled=0,parted=false
  let credit=3,creditAt=0,given=null,givenAt=0,uttered='',refused=false,handed=null,watch,told='',toldAt=-1e9,kept='',keptAt=-1e9
  const timeout=setTimeout(()=>close('timeout'),30000)
  const send=value=>{if(link?.readyState===1)link.send(JSON.stringify(value))}
  const remaining=()=>Math.max(0,Math.ceil((expires-performance.now())/1000))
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
    closed=true;ready=false;clearTimeout(timeout);clearTimeout(watch)
    send({type:'end'})
    rejectAnswer?.(Error('Ended'))
    stream?.getTracks().forEach(t=>t.stop())
    purpose('playback')
    remote?.stop()
    // Stop all media immediately. Leave transport up briefly for the
    // provider's terminal usage event, even when the panel has gone away.
    if(settle){drain=setTimeout(release,4000);drain.unref?.()}
    else release()
    caption('');caption('','you');ended(reason)
  }
  // The voice may let a line go, or answer the visitor instead. Then the page
  // writes it once the voice has paused, so nothing is lost.
  function expect(id){
    given=handed=id;givenAt=performance.now();uttered='';refused=false
    wait(2800)
  }
  function wait(ms){
    clearTimeout(watch)
    watch=setTimeout(missed,ms)
    watch.unref?.()
  }
  function missed(){
    const id=given
    clearTimeout(watch);given=handed=null
    if(id&&!closed)unsaid(id)
  }
  // The service had something else to finish. Its answer may have come first
  // and passed for a line in the voice's own words.
  function letGo(id){
    if(!ready||!id||id!==handed)return
    given=id;refused=true
    if(performance.now()-spokeAt<900)wait(1500)
    else missed()
  }
  // One reviewed line, by id, for this second only. Anything that already has
  // the floor wins, and a line that has to wait is written instead.
  function moment(id){
    const text=reviewed(id)?.text,now=performance.now()
    if(!ready||!text)return false
    if(told===text&&now-toldAt<1500){
      // The reply to an answer is already on its way with these words.
      told='';expect(id);return true
    }
    const s=floor.snapshot()
    if(parted||remaining()<=closing||pendingCancels||given||s.owner==='archive'||s.speaking||floor.sounding||
       now<settled||now-spokeAt<700||now-heardAt<900)return false
    credit=Math.min(3,credit+(now-creditAt)/6000);creditAt=now
    if(credit<1)return false
    credit--
    send({type:'observe',view:view()})
    send({type:'moment',id})
    expect(id)
    return true
  }
  function receipt(seq,state,message){
    // A receipt can beat the next animation-frame pose update.
    send({type:'observe',view:view()})
    send({type:'receipt',seq,state,message})
    told=message;toldAt=performance.now()
  }
  // While the companion waits for an answer, the visitor's own words come back
  // to this page and are resolved here, exactly like typed ones.
  function words({seq,text,asking}){
    if(typeof text!=='string'||!text||text.length>320||typeof asking!=='string')return
    latest=seq
    let said=null
    try{said=hear(text,asking)}catch{}
    if(said!=null)heardAt=-1e9
    receipt(seq,said==null?'unheard':'heard',String(said??'').slice(0,420))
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
      status('Finding my voice…')
      peer=new OpenAILiveWebRTC()
      peer.peerConnection.addTrack(mic,stream)
      peer.peerConnection.addEventListener('track',e=>{
        if(closed||e.track.kind!=='audio'||remote){e.track.stop();return}
        remote=e.track
        remote.addEventListener('ended',()=>close('connection'))
        if(ready)floor.connect(mic,remote)
      })
      peer.on('session.output_transcript.delta',e=>{
        // At home a tape takes the voice away. To the Moon its words are under
        // way, and guide-line.js keeps them until the tape has ended.
        if(!ready||floor.snapshot().owner==='archive'&&!floor.away)return
        if(e.start_ms-last>800)line=''
        if(/[.!?]$/.test(line)&&/^[A-Z]/.test(e.delta))line+=' '
        line+=e.delta
        // Roll at a word boundary so the caption stays below the prints.
        if(line.length>96)line=line.slice(Math.max(line.length-96,line.indexOf(' ',line.length-80)+1))
        last=e.end_ms;spokeAt=performance.now()
        if(given){
          uttered=(uttered+(/[.!?]$/.test(uttered)&&/^[A-Z]/.test(e.delta)?' ':'')+e.delta).slice(-320)
          if(!refused&&voiced(given,uttered,heardAt>givenAt)){clearTimeout(watch);given=null}
          else wait(refused?1500:Math.max(1500,givenAt+2800-spokeAt))
        }
        caption(line.trim())
      })
      // Show what was understood, so a mishearing is visible. This text comes
      // straight from the call and stays on this page.
      peer.on('session.input_transcript.delta',e=>{
        if(!ready||typeof e.delta!=='string'||floor.snapshot().owner==='archive')return
        if(e.start_ms-theirsEnd>1500)theirs=''
        theirs=(theirs+e.delta).slice(-320);theirsEnd=e.end_ms
        const now=performance.now()
        heardAt=now
        const short=theirs.length>96?'…'+theirs.slice(theirs.indexOf(' ',theirs.length-90)+1):theirs
        if(now-spokeAt>500)caption(short.trim(),'you')
      })
      peer.on('error',()=>close('connection'))
      peer.on('session.closed',()=>closed?release():close('closed',false))
      peer.onConnectionEvent(()=>{if(peer?.state==='closed'||peer?.state==='failed')close('connection')})
      await peer.connect({exchangeSdp:offer=>new Promise((resolve,reject)=>{
        resolveAnswer=resolve;rejectAnswer=reject
        expires=performance.now()+visitMilliseconds
        const walk=shared()
        kept=JSON.stringify(walk)
        send({type:'offer',ticket,sdp:offer,view:view(),...(walk?{walk}:{})})
      })})
      if(closed)return
      clearTimeout(timeout)
      ready=true
      floor.connect(mic,remote)
      // Leave room for the hello.
      settled=creditAt=keptAt=performance.now();settled+=5000
      send({type:'observe',view:view()})
      status('You can hear me now. Talk to me, or just walk.')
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
        if(m.type==='goodbye'){if(ready){parted=true;farewell()};return}
        if(m.type==='unsaid')return letGo(m.id)
        if(pendingCancels)return
        if(ready&&m.type==='words'&&Number.isSafeInteger(m.seq)&&m.seq>latest)return words(m)
        // What can be asked for outside is another list. guide-abroad.js checks it.
        const known=isIntent(m.action)||m.routeKey==='outside'&&typeof m.action==='string'
        if(!ready||m.type!=='action'||!known||!Number.isSafeInteger(m.seq)||m.seq<=latest)return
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
  return {close,moment,get ready(){return ready},
    // It still has a line to say, or to give back.
    get owes(){return ready&&given!=null},
    get remaining(){return remaining()},
    get testing(){return testing&&ready},
    diagnostic(state){if(testing&&ready)send({type:'diagnostic',...state})},
    observe(){if(ready)send({type:'observe',view:view()})},
    // What the two of you have seen, as ids, when it has changed.
    remember(){
      const now=performance.now()
      if(!ready||now-keptAt<15000)return
      keptAt=now
      const walk=shared(),next=JSON.stringify(walk)
      if(walk&&next!==kept){kept=next;send({type:'walk',walk})}
    },
    // A typed request stays here. The voice learns which action it became. The
    // name of a search would carry the typed word, so only its prints are reported.
    did(action){if(ready&&!isSearch(action)&&(action==='show_related'||!action.startsWith('show_')))send({type:'did',action})},
    receipt(seq,state,message){if(ready&&!pendingCancels&&seq>0&&seq<=latest)receipt(seq,state,message)},
    cancel(){if(ready){pendingCancels++;send({type:'cancel'})}}}
}
