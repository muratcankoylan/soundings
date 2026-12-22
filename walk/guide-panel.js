import {createPath} from './guide-path.js'
import {createVision} from './guide-vision.js'
import * as T from 'three'
import {pilotAvailable,liveVisit} from './guide-live.js'
import {rooms,intent} from './guide-intent.js'
import {pressed} from './asking.js'

const el=id=>document.getElementById(id)
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}

// A side of the room can be off-screen. Keep the label at that edge
// until the landmark enters the frame. Reproject while the visitor turns.
function pointer(camera,bar){
  const pin=el('guide-pin'),p=new T.Vector3()
  return target=>{
    if(!target){pin.hidden=true;return}
    p.set(target.x,target.y,target.z).applyMatrix4(camera.matrixWorldInverse)
    const back=p.z>=0,side=p.x<0?'left':'right'
    const behind=back&&Math.abs(p.x)<p.z*.8
    if(!back)p.applyMatrix4(camera.projectionMatrix)
    const edge=behind?'behind':back||Math.abs(p.x)>1?side:''
    if(edge){if(pin.dataset.edge!==edge)pin.dataset.edge=edge}
    else if(pin.hasAttribute('data-edge'))pin.removeAttribute('data-edge')
    write(pin.lastElementChild,target.name)
    pin.hidden=false
    const w=pin.offsetWidth/2+16,h=pin.offsetHeight/2+12
    const x=innerWidth*(edge?edge==='behind'?.5:edge==='left'?0:1:(p.x+1)*.5)
    const bottom=bar.getBoundingClientRect().top-h
    const y=edge?innerHeight*.43:innerHeight*(1-p.y)*.5-42
    pin.style.left=Math.round(Math.max(w,Math.min(innerWidth-w,x)))+'px'
    pin.style.top=Math.round(Math.max(h,Math.min(bottom,y)))+'px'
  }
}

export function panel({tour,floor,route,annex,running,enter,reduced,scene,camera,room,wish,read,vault,friend,voiceTransport}){
  const open=el('guide-open'),bar=el('companion'),query=el('guide-query'),mic=el('guide-mic')
  const clock=el('voice-time')
  const consent=el('consent'),access=el('access-code'),line=el('voice-line'),switcher=el('guide-mode')
  const say=text=>write(el('guide-answer'),text)
  const focus=()=>el('room').focus({preventScroll:true})
  const draw=createPath(scene,camera,reduced)
  const vision=createVision({camera,room,read,vault,bar})
  const showPoint=pointer(camera,bar)
  const radio=el('guide-radio'),radioButton=el('radio-menu'),roomSound=el('room-sound')
  const tapes=[...radio.querySelectorAll('[data-tape]')]
  function menu(show){
    radio.hidden=!show
    radioButton.setAttribute('aria-expanded',String(show))
    if(show){consent.hidden=true;access.value=''}
  }
  function execute(action,seq,preview=false){
    live?.diagnostic({origin:seq?'live':'panel',action})
    if(preview)return tour.execute(action,seq,true)
    if(action==='end_visit'){
      // close() ends the control stream, so acknowledge while it is still live.
      if(seq)live?.receipt(seq,'answer','Closing the guide. You can stay in the museum.')
      return end()
    }
    if(action==='walk_on'||action==='walk_off'){
      if(action==='walk_off'||!reduced())preferred=action==='walk_on'?'walk':'point'
      updateMode()
      const message=reduced()?'Reduced motion is on. I’ll point the way.':
        mode==='point'?'Auto-walk is off. You control the walk.':'Auto-walk is on. Move to take over.'
      say(message)
      if(seq)live?.receipt(seq,'answer',message)
      else live?.observe()
      return
    }
    if(action==='recordings')menu(true)
    else if(action.startsWith('go_'))menu(false)
    tour.execute(action,seq)
  }
  const currentView=()=>({...tour.view(),reduced:!!reduced()})
  let mode=null,preferred='walk',live=null,timer,lastDebug=''
  el('trace-notice').hidden=!document.querySelector('meta[name="soundings-test-trace"]')
  const service=pilotAvailable()
  open.hidden=false;mic.hidden=!service
  if(service?.shared){
    write(el('voice-invite'),'Your code covers one AI voice visit of up to five minutes.')
    access.placeholder='Invitation code'
    access.setAttribute('aria-label','Invitation code')
  }
  function caption(text){
    clearTimeout(timer);line.hidden=!text;write(line,text)
    if(text)timer=setTimeout(()=>caption(''),5000)
  }
  function updateMode(){
    mode=reduced()?'point':preferred
    switcher.disabled=!!reduced()
    switcher.title=reduced()?'Reduced motion is on':mode==='walk'?'Switch to directions only':'Let the guide walk for you'
    switcher.setAttribute('aria-pressed',String(mode==='walk'))
    write(switcher,mode==='point'?'Auto-walk off':'Auto-walk on')
    tour.mode(mode)
  }
  function begin(){
    if(annex.replay||annex.snapshot().recording){annex.hint('Finish your recorded route before starting the guide.',5);return}
    if(document.pointerLockElement)document.exitPointerLock()
    wish.pause()
    if(!running())enter()
    updateMode()
    tour.enter(mode)
    open.hidden=true;open.setAttribute('aria-expanded','true');bar.hidden=false
    document.body.classList.add('escorted')
    say(mode==='point'?'I’ll point the way. You control the walk.':
      'We can look around from here or walk together. Move to take over.')
    query.focus({preventScroll:true})
  }
  function end(){
    if(!floor.active)return
    menu(false)
    // The panel carried the words of an open question. The companion takes them over.
    const job=friend?.asking
    if(job&&!job.text&&!friend.say(job.id,{hold:24}))friend.dismiss()
    live?.close();live=null
    tour.leave();draw(null);showPoint(null);vision.draw(null)
    open.setAttribute('aria-expanded','false');open.hidden=false;bar.hidden=consent.hidden=true
    document.body.classList.remove('escorted')
    query.value=access.value='';caption('');focus()
  }
  function interrupt(){
    if(live&&!live.ready)live.close()
    live?.cancel();caption('');friend?.dismiss()
    if(wish.out)wish.dismiss()
    tour.execute('stop');focus()
  }
  open.onclick=el('start-guide').onclick=begin
  switcher.onclick=()=>{execute(mode==='point'?'walk_on':'walk_off');focus()}
  radioButton.onclick=()=>{menu(radio.hidden);focus()}
  roomSound.onclick=()=>{execute(floor.snapshot().background?'radio_off':'radio_on');live?.observe();focus()}
  for(const button of tapes)button.onclick=()=>{
    execute('hear_'+button.dataset.tape);focus()
  }
  el('guide-end').onclick=end
  el('interrupt').onclick=interrupt
  el('guide-ask').onsubmit=e=>{
    e.preventDefault()
    const text=query.value.trim()
    if(!text)return
    live?.cancel();floor.hush();caption('')
    query.value='';focus()
    // Two people talking come first, then the commands of the museum.
    const said=friend?.hear(text)
    // A line the companion already shows is not printed twice.
    if(said!=null){say(friend.saying===said?'':said);live?.observe();return}
    execute(intent(text,tour.view())||'clarify')
  }
  mic.onclick=()=>{
    if(live?.ready){floor.mute(!floor.snapshot().muted);focus();return}
    if(live){live.close();return}
    menu(false)
    consent.hidden=!consent.hidden
    if(!consent.hidden)access.focus()
    else access.value=''
  }
  consent.onsubmit=e=>{
    e.preventDefault()
    if(live||!floor.active)return
    const code=access.value.trim()
    if(!code){access.focus();return}
    access.value='';consent.hidden=true;focus()
    say('Checking access…')
    lastDebug=''
    live=liveVisit({code,voice:el('guide-speaker').value,floor,view:currentView,action:execute,status:say,caption,ended(reason){
      live=null
      // The walk, the prints and the subject belong to the visitor.
      floor.disconnect()
      say(({device:'Microphone unavailable.',access:service.shared?'Check the invitation code. It may have expired or already been used.':'Check your private access code.',
        limit:'All voice visits have been used. You can still type here.',version:'Reload the museum to update the guide.',
        expired:'My voice has run out for today. I’m still here, and you can type.',provider:'Voice service unavailable.',visitor:'Voice ended.',busy:'Voice is busy. Please try again in a few minutes.'})[reason]||
        'Voice disconnected. You can still type here.')
    }},voiceTransport)
  }
  tour.link(()=>live?.observe(),(...args)=>live?.receipt(...args))
  window.addEventListener('pagehide',end)
  window.addEventListener('keydown',e=>{
    if(!running()||e.ctrlKey||e.metaKey||e.altKey)return
    if(bar.contains(e.target)){
      e.stopPropagation()
      if(e.code==='Escape'){e.preventDefault();end()}
      if(e.code==='KeyX'&&e.target!==access&&!e.target.value){e.preventDefault();interrupt()}
      return
    }
    if(wish.typing||e.target.closest?.('input,textarea,dialog'))return
    if(e.code==='KeyG'||(floor.active&&(e.code==='Slash'||e.key==='/'))){
      e.preventDefault();e.stopImmediatePropagation()
      if(!e.repeat){if(floor.active)query.focus();else begin()}
    }else if(friend?.asking&&!e.repeat&&(pressed(e,'y')||pressed(e,'n'))){
      e.preventDefault();e.stopImmediatePropagation()
      friend.answer(pressed(e,'y'))
    }else if(floor.active&&['KeyX','KeyV','KeyR','KeyI'].includes(e.code)){
      if(e.code==='KeyX'){e.preventDefault();interrupt()}
      else if(e.code==='KeyI'){end();return}
      else say('End the guide to use the original room controls.')
      e.stopImmediatePropagation()
    }
  },true)
  function update(){
    const r=route.snapshot(),s=floor.snapshot()
    if(s.active&&switcher.disabled!==!!reduced())updateMode()
    if(!radio.hidden){
      write(roomSound,s.background?'Room radio on':'Room radio off')
      roomSound.setAttribute('aria-pressed',String(!!s.background))
      for(const b of tapes)b.toggleAttribute('data-active',s.owner==='archive'&&b.dataset.tape===s.cue)
    }
    if(live?.testing){
      const state={mode,route:r.state,room:room(),paused:tour.paused,
        remaining:r.waypoint?Math.ceil(r.distance):null,owner:s.owner,state:s.state,channel:s.channel,cut:s.cut,
        mic:s.mic,muted:s.muted,speaking:s.speaking,background:s.background,radioLevel:s.radioLevel,broadcast:s.broadcast}
      const stamp=JSON.stringify(state)
      if(stamp!==lastDebug){live.diagnostic(state);lastDebug=stamp}
    }
    const point=tour.marker()
    const view=tour.visual()
    vision.draw(view)
    showPoint(point)
    const prompt=tour.paused?'Continue the walk':point?'Tell me more · Take me there':r.waypoint?'How far to go?':
      view.links&&view.ranks?'Back to the starting print':
      view.links&&view.relation?'Why that one?':
      view.links?'Take me to the title match':
      view.scanning&&!view.selected?'Read the labels · Hide labels':
      view.selected?'Show me the connections':
      room()===rooms.photographs?'Try “loneliness” or “Who is missing?”':
      room()===rooms.descent?'Try “Can I hear what they heard?”':
      room()===rooms.alarm?'Tell me the story of the alarm':'Show me what you see'
    if(query.placeholder!==prompt)query.placeholder=prompt
    draw(r)
    write(el('where'),r.waypoint?rooms[r.destination]??rooms.descent:room())
    el('bearing').hidden=!r.waypoint
    if(r.waypoint)el('bearing').style.transform='rotate('+r.bearing+'rad)'
    write(el('distance'),r.waypoint?Math.ceil(r.distance)+' m':'')
    if(!mic.hidden){
      clock.hidden=!live?.ready
      if(!clock.hidden){
        const t=live.remaining
        write(clock,Math.floor(t/60)+':'+String(t%60).padStart(2,'0'))
      }
      const tape=s.owner==='archive'
      write(mic,!live?'Voice':!live.ready?'Cancel':tape?'On tape':s.muted?'Mic off':'Mic on')
      mic.disabled=tape
      mic.setAttribute('aria-pressed',String(s.mic))
      if(tape&&!line.hidden)caption('')
    }
  }
  return {end,update,say,visible:vision.visible,live:()=>!!live?.ready,
    // Reviewed companion lines travel by id. Their words never leave this page.
    speak:id=>!!live?.ready&&!!live.moment?.(id)}
}
