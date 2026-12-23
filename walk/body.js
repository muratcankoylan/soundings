// Metres, seconds, radians. Camera must be unparented (or under an identity root).
// Input changes aim or intent. Only update() writes the pose during a walk.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const limit = Math.PI / 2 - .016
const steeringRate = Math.PI / 4
const keys = new Set(['KeyW','KeyA','KeyS','KeyD','KeyV','KeyL','KeyC','Space',
  'KeyF','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Escape'])

// The brackets lie behind a second key on most keyboards of Europe, and M has another place on a
// French one. The sign counts there.
const signs={'[':'BracketLeft',']':'BracketRight',m:'KeyM',M:'KeyM'}

function stick(x, y, dead) {
  const length = Math.hypot(x, y)
  if (!Number.isFinite(length) || length <= dead) return [0, 0]
  const scale = ((Math.min(length, 1) - dead) / (1 - dead)) ** 1.35 / length
  return [x * scale,y * scale]
}

export function body(T, camera, canvas, options = {}) {
  const {
    eye=1.64, speed=1.68, sensitivity=.0026, magnify=2.05,
    constrain, onAddress, onPause, onStep, onTap
  } = options
  if (![eye,speed,sensitivity,magnify].every(v => Number.isFinite(v) && v>0) ||
      magnify < 1 || magnify > 8 || !camera.isPerspectiveCamera) throw Error('Invalid walking camera')
  const doc=canvas.ownerDocument, win=doc.defaultView
  const motion=win.matchMedia('(prefers-reduced-motion: reduce)')
  const oldTouch=canvas.style.touchAction
  canvas.style.touchAction='none'
  const cleanup=[], held=new Set(), grips=new Map()
  const velocity=new T.Vector3(), proposed=new T.Vector3()
  const baseZoom=camera.zoom
  let destroyed=false, enabled=true, reduced=options.reduced ?? motion.matches
  let yaw, pitch, rotationY, rotationX, lens=0, inspecting=false
  let steering=null,fresh=false
  let speaking=false, padVoice=false, padZoom=false, padMenu=false, armPad=true
  let elapsed=0, stride=0, travel=0, pressing=0, low=0, side=-1, right=false
  let lookX=0, lookY=0, touchX=0, touchY=0, pace=false
  // How far a thumb has walked, and how far a finger has turned the view.
  const hand={walked:0,looked:0}
  // The eye that is being moved, and the ground under it when that is not the
  // museum's floor. 'world' then moves the feet. Hands and eyes stay here.
  let view=camera, world=null, tapped=0, leapt=false, padJump=false, padTap=false, drop=0, calm=false
  const down = key => Number(held.has(key))
  const locked = () => doc.pointerLockElement===canvas
  const active = () => enabled && !destroyed && !doc.hidden
  function listen(target,name,handler,how) {
    target.addEventListener(name,handler,how)
    cleanup.push(()=>target.removeEventListener(name,handler))
  }
  function address(next) {
    if (speaking!==next) {
      speaking=next
      onAddress?.(next)
    }
  }
  function applyZoom(value) {
    // Ease log magnification so perceived scale changes symmetrically.
    const next=baseZoom*(world?.magnify??magnify)**(value*value*(3-2*value))
    if (next===view.zoom) return
    view.zoom=next
    view.updateProjectionMatrix()
  }
  // A route may suggest a direction. The walker still owns speed, clearance,
  // turning and stride. Stop only the momentum that belonged to the route.
  function assist(intent) {
    if(!intent&&steering) {
      velocity.set(0,0,0)
      yaw=rotationY
      pitch=rotationX
    }
    steering=intent
    fresh=!!intent
  }
  function takeOver() {
    if(!steering)return
    const {cancel}=steering
    assist(null)
    cancel()
  }
  // Probe the exact floor function with scratch vectors. Testing an endpoint
  // alone would let an otherwise valid route cut through a case or a door jamb.
  function passable([x,z],[toX,toZ]) {
    const n=Math.ceil(Math.hypot(toX-x,toZ-z)*90/speed)
    const last=new T.Vector3(x,eye,z),next=new T.Vector3()
    for(let i=1;i<=n;i++) {
      const u=x+(toX-x)*i/n,v=z+(toZ-z)*i/n
      next.set(u,eye,v)
      constrain?.(next,last)
      if(!(Math.abs(next.x-u)<1e-7&&Math.abs(next.z-v)<1e-7))return false
      last.copy(next)
    }
    return true
  }
  function clear() {
    takeOver()
    held.clear()
    for(const id of grips.keys()) {
      if(canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    }
    grips.clear()
    right=padVoice=padZoom=padMenu=false
    armPad=true
    touchX=touchY=lookX=lookY=stride=low=tapped=drop=0;leapt=false
    padJump=padTap=false
    if(!world)camera.position.y=eye
    view.rotation.z=0
    pace=inspecting=false
    velocity.set(0,0,0)
    yaw=rotationY
    pitch=rotationX
    lens=0
    applyZoom(0)
    address(false)
  }
  function reset() {
    camera.rotation.reorder('YXZ')
    rotationY=camera.rotation.y
    rotationX=clamp(camera.rotation.x,-limit,limit)
    camera.rotation.set(rotationX,rotationY,0,'YXZ')
    camera.position.y=eye
    clear()
  }
  reset()
  function unlock() {
    if (locked()) doc.exitPointerLock()
  }
  function lock() {
    if (locked()) return unlock()
    try {
      const task=canvas.requestPointerLock?.()
      task?.catch(()=>{}) // pointerlockerror retains drag control
    } catch {clear()}
  }
  function turn(dx,dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
    if(dx||dy)takeOver()
    const gain=sensitivity*baseZoom/view.zoom
    yaw-=dx*gain
    pitch=clamp(pitch-dy*gain,-limit,limit)
  }
  // On glass the picture stays under the finger: a stroke turns the view by the angle that
  // it covers in the middle of the picture, and by a quarter more, so that nobody has to
  // stroke for ever. Up and down by less, or one stroke ends at the floorboards.
  function draw(dx,dy,width) {
    const angle=1.25*2*Math.tan(view.fov*Math.PI/360)*view.aspect/(width*view.zoom)
    if (!Number.isFinite(angle)) return
    yaw+=dx*angle
    pitch=clamp(pitch+dy*angle*.6,-limit,limit)
    hand.looked+=Math.abs(dx*angle)
  }
  listen(win,'keydown',e=>{
    const code=signs[e.key]??e.code,composed=code!==e.code
    if (!active() || !keys.has(code)&&!world?.keys?.has(code) || e.metaKey || !composed&&(e.ctrlKey || e.altKey) ||
        e.defaultPrevented || e.target?.isContentEditable ||
        // A button that has the focus keeps only the key that presses it. Whoever goes round with
        // Tab can walk on from there, and Escape pauses.
        e.target?.closest?.('input,textarea,select,[role=dialog],dialog'+(e.code==='Space'?',button':''))) return
    e.preventDefault()
    // Nobody knows which of two keys is let go first, so a composed sign is not held.
    if (composed) return void(e.repeat||world.key(code))
    if (e.repeat || held.has(e.code)) return
    if(e.code!=='KeyV')takeOver()
    held.add(e.code)
    // A press shorter than one picture still counts.
    if (e.code==='Space') leapt=!!world
    if (e.code==='KeyV') address(true)
    if (e.code==='KeyL') lock()
    if (world?.keys?.has(e.code)) world.key(e.code)
    if (e.code==='Escape') {
      clear()
      unlock()
      onPause?.()
    }
  })
  listen(win,'keyup',e=>{
    // A Mac keeps quiet about every key that is let go while Command is down.
    for(const code of e.key==='Meta'?[...held]:[e.code]) {
      if (!held.delete(code)) continue
      if (code==='KeyV') address(padVoice)
      if (world?.keys?.has(code)) world.up?.(code)
    }
  })
  listen(win,'blur',clear)
  listen(doc,'visibilitychange',clear)
  listen(doc,'pointerlockchange',clear)
  listen(doc,'pointerlockerror',clear)
  // Now and then a browser reports one jump of half a window that no hand has made.
  let slide=0
  listen(doc,'mousemove',e=>{
    if(!active()||!locked())return
    const far=Math.hypot(e.movementX,e.movementY),jump=far>win.innerWidth/4&&far>6*slide
    slide=far
    if(!jump)turn(e.movementX,e.movementY)
  })
  listen(canvas,'contextmenu',e=>{if(active())e.preventDefault()})
  // Safari takes two fingers across a touchpad, and a finger that comes in from the edge of
  // an iPhone, as the way back to the page before, unless somebody else wants them. Two
  // fingers that enlarge the page arrive with ctrlKey, and may.
  listen(canvas,'wheel',e=>{if(active()&&!e.ctrlKey)e.preventDefault()},{passive:false})
  listen(canvas,'touchstart',e=>{if(active()&&e.cancelable&&e.touches[0]?.clientX<24)e.preventDefault()},{passive:false})
  // Looking around must not select the words of a panel it passes over.
  // A second button of the same mouse sends no pointerdown while the first is held.
  listen(canvas,'mousedown',e=>{if(active()&&e.button===0){e.preventDefault();canvas.focus({preventScroll:true});if(right)world?.tap?.('mouse')}})
  listen(canvas,'pointerdown',e=>{
    if (!active()) return
    const touch=e.pointerType==='touch'
    if (e.button===2) {takeOver();right=true;return}
    if (e.button!==0) return
    const r=canvas.getBoundingClientRect()
    if (locked()) {
      if (world) world.tap?.('mouse')
      else if (steering) takeOver()
      else onTap?.(r.left+r.width/2,r.top+r.height/2,false)
      return
    }
    // A corner hold is single-contact only. A second thumb, even one
    // rejected below because its side is occupied, permanently disarms it.
    for (const g of grips.values()) g.solo=false
    const corner=touch && !!onPause && e.clientX-r.left<88 && e.clientY-r.top<88
    // Suppress a compatibility mousedown on the newly opened dialog.
    if (corner && e.isPrimary) e.preventDefault()
    const move=touch && e.clientX < r.left + r.width*.44
    if ([...grips.values()].some(g=>g.move===move)) return
    // Outside, a hand that points at the page on the arm wants to read it. It still turns the
    // head when it moves, but it neither jumps nor raises the camera.
    const reads=!!world?.read?.((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
    // Whoever has just typed to the guide takes the keys back with a click. It asks for nothing else.
    const typed=!!doc.activeElement?.matches?.('input,textarea')
    grips.set(e.pointerId,{x:e.clientX,y:e.clientY,dx:0,dy:0,reads,typed,
      corner,solo:e.isPrimary && !grips.size,start:e.timeStamp,
      touch,move,drag:false,age:elapsed,inspect:false,width:r.width})
    canvas.setPointerCapture(e.pointerId)
  })
  listen(canvas,'pointermove',e=>{
    const g=grips.get(e.pointerId)
    if (!g || g.spent || !active() || locked()) return
    const dx=e.clientX-g.x, dy=e.clientY-g.y
    if (!g.drag && Math.hypot(dx,dy)<(g.touch?9:4)) return
    takeOver()
    g.drag=true
    if (g.move && !g.inspect) {
      ;[touchX,touchY]=stick(dx/62,dy/62,.12)
    } else if (g.touch) draw(dx-g.dx,dy-g.dy,g.width)
    else turn(dx-g.dx,dy-g.dy)
    g.dx=dx;g.dy=dy
  })
  function release(e) {
    const g=grips.get(e.pointerId)
    if (!g) return
    grips.delete(e.pointerId)
    if (g.move) touchX=touchY=0
    // Not before the hand lets go: what opens under a finger would be pressed by the same finger.
    if (g.reads && !g.drag && !g.spent && e.type==='pointerup' && active()) {const r=canvas.getBoundingClientRect();world?.read?.((g.x-r.left)/r.width*2-1,1-(g.y-r.top)/r.height*2,true)}
    if (g.reads || g.typed || g.drag || g.inspect || g.spent || e.type!=='pointerup' || !active()) return
    if (g.corner) {
      const ms=e.timeStamp-g.start
      if (!g.solo || Math.hypot(e.clientX-g.x,e.clientY-g.y)>=9) return
      if (ms>=500) {
        clear()
        onPause()
        return
      }
    }
    // Outside, a finger that comes and goes without moving is a jump.
    if (world && e.timeStamp-g.start<260) {
      if (g.touch) tapped=.09
      else world.tap?.('mouse')
    }
    // In the rooms it asks for what lies under it, or ends a walk that somebody else leads.
    if (!world && g.solo) {
      if (steering) takeOver()
      else onTap?.(e.clientX,e.clientY,g.touch)
    }
  }
  listen(win,'pointerup',e=>{
    if(e.button===2) right=false
    else release(e)
  })
  listen(canvas,'pointercancel',e=>{right=false;release(e)})
  listen(canvas,'lostpointercapture',release)
  listen(win,'mouseup',e=>{if(e.button===2)right=false})
  if (options.reduced===undefined) listen(motion,'change',e=>setReduced(e.matches))

  let poll=options.gamepad===false ? null : ()=>win.navigator.getGamepads?.()
  function gamepad() {
    let pad
    if (poll && doc.hasFocus()) {
      try {pad=Array.from(poll()||[]).find(p=>p?.connected && p.mapping==='standard')}
      catch {poll=null} // embedding policy may deny gamepad access
    }
    const pressed = i=>!!pad?.buttons[i]?.pressed
    const voice=pressed(5), menu=pressed(9), inspect=pressed(6), jump=pressed(0), use=pressed(2)
    if (armPad) {
      if (pad && !voice && !menu && !inspect && !(world && (jump || use))) armPad=false
      else pad=null
    }
    lookX=lookY=0
    pace=!!pad && pressed(10)
    padZoom=!!pad && inspect
    padVoice=!!pad && voice
    padJump=!!pad && jump
    if (world && pad && use && !padTap) world.tap?.('pad')
    padTap=!!pad && use
    address(padVoice || held.has('KeyV'))
    if (!pad) {
      padMenu=false
      armPad=true
      return [0,0]
    }
    ;[lookX,lookY]=stick(pad.axes[2],pad.axes[3],.16)
    const pause=menu&&!padMenu
    padMenu=menu
    if (pause) {clear();onPause?.();return [0,0]}
    const lean=stick(pad.axes[0],pad.axes[1],.16)
    if(calm&&!lean[0]&&!lean[1])calm=false
    return calm?[0,0]:lean
  }
  function move(dx,dz,dt) {
    // Exact integral of exponential velocity response over each free substep.
    const tau=(dx || dz) ? .112 : .065
    const decay=reduced?0:Math.exp(-dt/tau)
    const integral=reduced?0:tau*(1-decay)
    const actual=camera.position
    proposed.copy(actual)
    proposed.x+=dx*dt+(velocity.x-dx)*integral
    proposed.z+=dz*dt+(velocity.z-dz)*integral
    velocity.x=dx+(velocity.x-dx)*decay
    velocity.z=dz+(velocity.z-dz)*decay
    const x=proposed.x,z=proposed.z
    constrain?.(proposed,actual)
    if (![proposed.x,proposed.y,proposed.z].every(Number.isFinite)) throw Error('Invalid floor position')
    // A wall takes only the speed that goes into it. A round one, or a slanted
    // one, pushes along both axes.
    const px=proposed.x-x,pz=proposed.z-z,push=px*px+pz*pz
    if (push>1e-16) {
      const into=Math.min(0,velocity.x*px+velocity.z*pz)/push
      velocity.x-=into*px
      velocity.z-=into*pz
    }
    const delta=Math.hypot(proposed.x-actual.x,proposed.z-actual.z)
    actual.copy(proposed)
    // Count only collision-resolved movement. Extend the step at a run.
    travel+=delta
    stride+=delta*(.73/clamp(.73+.216*(delta/dt-1.68),.73,1.05))
    if (stride>=.73) {
      stride%=.73
      onStep?.(actual,delta/dt,side)
      side=-side
    }
  }
  function update(seconds) {
    if (!active()) return
    if (!Number.isFinite(seconds) || seconds<0) throw Error('Expected elapsed seconds')
    const dt=Math.min(1/15,seconds)
    elapsed+=dt
    const [padX,padY]=gamepad()
    if(!active())return
    inspecting=right || held.has('KeyF') || padZoom || !world && held.has('Space')
    for(const grip of grips.values()) {
      // A thumb that rests on the stick of Eagle is about to steer.
      if(grip.touch&&!grip.reads&&!grip.corner&&!grip.drag&&!grip.spent&&elapsed-grip.age>.36&&!(grip.move&&world?.flying))grip.inspect=true
      if(grip.inspect)inspecting=true
    }
    // Each frame needs a fresh intent. Losing the guide cannot leave the
    // visitor walking indefinitely with the last requested heading.
    if(steering&&(!fresh||inspecting||padX||padY||lookX||lookY||touchX||touchY||pace||
      held.size>Number(held.has('KeyV'))))takeOver()
    fresh=false
    const target=inspecting?1:0
    // Reverse the same path immediately on release, including short taps.
    lens=reduced?target:clamp(lens+(inspecting?dt:-dt)/.32,0,1)
    applyZoom(lens)
    const amount=dt*baseZoom/view.zoom
    // At Eagle's window the arrows fly, as A and D do. The mouse looks round.
    const beside=down('ArrowRight')-down('ArrowLeft'),flying=!!world?.flying
    yaw+=((flying?0:-beside)-lookX)*amount*1.85
    pitch=clamp(pitch+(down('PageUp')-down('PageDown')-lookY)*amount*1.55,-limit,limit)
    if(steering) {
      const delta=steering.yaw-rotationY
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
      const step=steeringRate*dt
      const ease=1-Math.exp(-dt/.12)
      yaw=rotationY+clamp(turn*ease,-step,step)
      pitch=rotationX+clamp((steering.pitch-rotationX)*ease,-step/2,step/2)
    }
    const lag=reduced||steering?0:Math.exp(-dt/.013)
    rotationX=pitch+(rotationX-pitch)*lag
    rotationY=yaw+(rotationY-yaw)*lag
    view.rotation.set(rotationX,rotationY,0,'YXZ')
    const across=down('KeyD')-down('KeyA')+(flying?beside:0)+padX+touchX
    const forward=down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown')-padY-touchY
    const hurry=pace || held.has('ShiftLeft') || held.has('ShiftRight')
    const crouch=down('KeyC')
    low=reduced?crouch:clamp(low+(crouch?dt:-dt)/.46,0,1)
    const bend=low*low*(3-2*low)
    if(world) {
      const s=world.update(dt,{yaw:rotationY,pitch:rotationX,across,forward,hurry,crouch:!!crouch,slow:inspecting,
        jump:held.has('Space')||leapt||padJump||tapped>0,reduced})
      leapt=false
      tapped=Math.max(0,tapped-dt)
      velocity.set(s.vx,0,s.vz)
      view.position.set(s.x,s.y+s.eye,s.z)
      view.rotation.z=s.roll
      return
    }
    const rate=speed*(inspecting ? .29 : crouch ? .54 : hurry ? 1.72 : 1)/Math.max(1,Math.hypot(across,forward))
    const c=Math.cos(rotationY), s=Math.sin(rotationY)
    let dx=(across*c-forward*s)*rate, dz=(-across*s-forward*c)*rate
    if(steering) {
      const pace=speed*clamp(steering.pace,0,1)
      dx=-Math.sin(steering.heading)*pace
      dz=-Math.cos(steering.heading)*pace
    }
    travel=0
    if(drop)drop=Math.abs(drop)<.002?0:drop*Math.exp(-dt/.12)
    camera.position.y=eye+drop
    if(dx || dz || velocity.lengthSq()>1e-9) {
      const n=Math.ceil(dt*90)
      for(let i=0;i<n;i++)move(dx,dz,dt/n)
    }
    if(touchX||touchY)hand.walked+=travel
    // For how long the visitor has been walking ahead against something.
    pressing=forward>0&&forward>=Math.abs(across)&&!steering&&travel<.25*Math.hypot(dx,dz)*dt?pressing+dt:0
    // One heel phase for height and alternating weight. Leave navigation untouched.
    const phase=Math.PI*stride/.73
    const gain=reduced||inspecting||!dt?0:Math.min(1.2,travel/dt/speed)*(1-lens)*(1-.5*bend)
    camera.position.y=eye+drop-Math.min(.46,eye*.3)*bend-.006*gain*Math.cos(2*phase)
    if(gain)camera.rotation.z=.0027*gain*side*Math.cos(phase)
  }
  // Step from one place into another with whatever is held still held. 'turn' is
  // the angle between the two, and the way back is the same call without a ground.
  // 'tilt' lifts or lowers the eyes on the way, in radians. 'still' is for whoever
  // finds themselves elsewhere all at once: the keys that brought them there no
  // longer walk them on. They have to be pressed again, and a finger put down again.
  function cross({camera:next=camera,ground=null,x,y,z,turn=0,tilt=null,still=false}) {
    takeOver()
    if(still) {
      for(const key of ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','Space'])held.delete(key)
      for(const grip of grips.values())if(grip.move)grip.spent=true
      velocity.set(0,0,0)
      touchX=touchY=stride=pressing=0
      calm=true
    }
    next.zoom=view.zoom
    next.updateProjectionMatrix()
    const c=Math.cos(turn), s=Math.sin(turn), vx=velocity.x*c+velocity.z*s, vz=velocity.z*c-velocity.x*s
    velocity.set(vx,0,vz)
    yaw+=turn
    rotationY+=turn
    if(tilt!==null)pitch=rotationX=clamp(tilt,-limit,limit)
    view=next
    world=ground
    view.rotation.set(rotationX,rotationY,0,'YXZ')
    if(world) {
      const s=world.place(x,z,{y,vx,vz})
      view.position.set(x,s.y+s.eye,z)
    } else {
      drop=y-eye
      view.position.set(x,y,z)
    }
  }
  function setEnabled(value) {
    enabled=!!value
    clear()
    if(!enabled)unlock()
  }
  function setReduced(value) { reduced=!!value }
  function dispose() {
    if(destroyed)return
    destroyed=true
    setEnabled(false)
    cleanup.forEach(remove=>remove())
    canvas.style.touchAction=oldTouch
  }
  return {update,reset,setEnabled,setReduced,dispose,assist,passable,cross,
    pose:()=>({x:view.position.x,y:view.position.y,z:view.position.z,yaw:rotationY,pitch:rotationX,reduced,outside:!!world}),
    get camera(){return view},get pressing(){return world?0:pressing},
    get inspecting(){return inspecting},hand}
}
