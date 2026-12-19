import * as T from 'three'
import {pilotAvailable,liveVisit} from './guide-live.js'
import {rooms} from './guide-intent.js'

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

// Three brass inlays sit on the actual floor, aligned to the next walkable
// segment. The depth test keeps the marks behind exhibits and walls.
function bearing(scene,camera){
  const group=new T.Group(),material=new T.MeshBasicMaterial({color:0xffd28e})
  const dash=new T.BoxGeometry(.035,.008,.19)
  for(const d of [1.1,1.65,2.2]){
    const tick=new T.Mesh(dash,material)
    tick.position.z=d
    group.add(tick)
  }
  group.visible=false
  scene.add(group)
  return r=>{
    group.visible=!!r?.waypoint
    if(!group.visible)return
    const [x,z]=r.waypoint
    const dx=x-camera.position.x,dz=z-camera.position.z
    group.position.set(camera.position.x,.018,camera.position.z)
    group.rotation.y=Math.atan2(dx,dz)
    for(const tick of group.children)tick.visible=tick.position.z<Math.hypot(dx,dz)
  }
}

export function panel({tour,floor,route,annex,running,enter,reduced,scene,camera,room,wish}){
  const open=el('guide-open'),bar=el('companion'),query=el('guide-query'),mic=el('guide-mic')
  const clock=el('voice-time')
  const consent=el('consent'),access=el('access-code'),line=el('voice-line'),switcher=el('guide-mode')
  const say=text=>write(el('guide-answer'),text)
  const focus=()=>el('room').focus({preventScroll:true})
  const draw=bearing(scene,camera)
  const showPoint=pointer(camera,bar)
  let mode=null,live=null,timer
  open.hidden=false;mic.hidden=!pilotAvailable()
  function caption(text){
    clearTimeout(timer);line.hidden=!text;write(line,text)
    if(text)timer=setTimeout(()=>caption(''),5000)
  }
  function updateMode(){
    if(reduced())mode='point'
    switcher.disabled=reduced()
    switcher.title='Change how the guide moves'
    write(switcher,mode==='point'?'Directions only':'Walk with me')
    tour.mode(mode)
  }
  function begin(){
    if(annex.replay||annex.snapshot().recording){annex.hint('Finish your recorded route before starting the guide.',5);return}
    if(document.pointerLockElement)document.exitPointerLock()
    wish.pause()
    if(!running())enter()
    mode??=reduced()?'point':'walk'
    updateMode()
    tour.enter(mode);annex.guide(true)
    open.hidden=true;open.setAttribute('aria-expanded','true');bar.hidden=false
    document.body.classList.add('escorted')
    say(mode==='point'?'I’ll point the way. You control the walk.':
      'We can look around from here or walk together. Move to take over.')
    query.focus({preventScroll:true})
  }
  function end(){
    if(!floor.active)return
    live?.close();live=null
    tour.leave();annex.guide(false);draw(null);showPoint(null)
    open.setAttribute('aria-expanded','false');open.hidden=false;bar.hidden=consent.hidden=true
    document.body.classList.remove('escorted')
    query.value=access.value='';caption('');focus()
  }
  function interrupt(){
    if(live&&!live.ready)live.close()
    live?.cancel();caption('');tour.execute('stop');focus()
  }
  open.onclick=el('start-guide').onclick=begin
  switcher.onclick=()=>{mode=mode==='point'?'walk':'point';updateMode();focus()}
  el('guide-end').onclick=end
  el('interrupt').onclick=interrupt
  el('guide-ask').onsubmit=e=>{
    e.preventDefault()
    const text=query.value.trim()
    if(!text)return
    live?.cancel();floor.hush();caption('')
    tour.ask(text);query.value='';focus()
  }
  mic.onclick=()=>{
    if(live?.ready){floor.mute(!floor.snapshot().muted);focus();return}
    if(live){live.close();return}
    consent.hidden=!consent.hidden
    if(!consent.hidden)access.focus()
  }
  consent.onsubmit=e=>{
    e.preventDefault()
    if(live||!floor.active)return
    const code=access.value.trim()
    access.value='';consent.hidden=true;focus()
    say('Checking access…')
    live=liveVisit({code,floor,view:tour.view,action:tour.execute,status:say,caption,ended(reason){
      live=null
      tour.stop();floor.leave()
      if(!bar.hidden)floor.enter()
      say(({device:'Microphone unavailable.',access:'Check your private access code.',limit:'The voice allowance is used up.',
        expired:'The five-minute session has ended.',provider:'Voice service unavailable.',visitor:'Voice ended.',busy:'Voice is unavailable right now.'})[reason]||
        'Voice disconnected. You can still type here.')
    }})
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
    }else if(floor.active&&['KeyX','KeyV','KeyR','KeyI'].includes(e.code)){
      if(e.code==='KeyX'){e.preventDefault();interrupt()}
      else if(e.code==='KeyI'){end();return}
      else say('End the guide to use the original room controls.')
      e.stopImmediatePropagation()
    }
  },true)
  function update(){
    const r=route.snapshot(),s=floor.snapshot()
    const point=tour.marker()
    showPoint(point)
    const prompt=point?'Tell me more · Take me there':r.waypoint?'Ask about something as we pass':
      room()===rooms.photographs?'Try “Where else is this?” or “Compare 5930”':
      room()===rooms.descent?'Try “Can I hear what they heard?”':
      room()===rooms.alarm?'Tell me the story of the alarm':'What’s on our right?'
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
  return {end,update,say,live:()=>!!live?.ready}
}
