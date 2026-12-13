import * as T from '../node_modules/three/build/three.module.js'
import {body} from '../walk/body.js'
import {tracks,phrases,synth,score,duration,rate,liveLine,holdLine} from './score.js'
import {boards,plate,sheet} from './plates.js'

const canvas=document.getElementById('room')
const walk=document.getElementById('walk')
const exit=document.getElementById('exit')
// The local preview redirects its parent URL straight back into the room.
if(new URL('../',location.href).pathname!=='/'||location.hostname.endsWith('.github.io')){
  document.getElementById('title').hidden=true
  exit.hidden=false
}

function showPrints(reason){
  canvas.hidden=walk.hidden=true
  document.getElementById('edition').hidden=false
  if(reason)document.getElementById('help').textContent=reason
  const prints=document.getElementById('prints')
  tracks.forEach(({id,hz},i)=>{
    const frame=document.createElement('figure'),caption=document.createElement('figcaption')
    caption.textContent=id+' · '+hz+' Hz'
    const image=plate(i,id)
    image.setAttribute('role','img')
    image.setAttribute('aria-label',[
      'Blue and silver orbits around an orange centre',
      'A cratered world with one half in shadow',
      'Tilted copper ellipses on a dark red field'
    ][i])
    frame.append(image,caption)
    prints.append(frame)
  })
}

const context=canvas.getContext('webgl2',{antialias:true})
document.getElementById('opening').hidden=true
if(context){
  canvas.hidden=walk.hidden=false
  start(context)
}else showPrints()

function start(context){
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.025,45)
  scene.background=new T.Color(0x130f0d)
  camera.position.set(0,1.64,2.9)
  function resize(){
    camera.aspect=innerWidth/innerHeight
    camera.fov=T.MathUtils.clamp(2*Math.atan(.47/camera.aspect)*180/Math.PI,58,87)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
    renderer.setSize(innerWidth,innerHeight,false)
  }
  window.addEventListener('resize',resize)
  resize()

  function map(image){
    const tex=new T.CanvasTexture(image)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4
    return tex
  }

  // Repeated framing, slats and brass rules share unit geometry and materials.
  const timber=new T.BoxGeometry(),batches=new Map(),pose=new T.Object3D()
  function block(x,y,z,w,h,d,material){
    const instances=batches.get(material)??[]
    instances.push([x,y,z,w,h,d])
    batches.set(material,instances)
  }
  function build(){
    for(const [mat,parts] of batches){
      const material=mat.isMaterial?mat:new T.MeshStandardMaterial({color:mat})
      const mesh=new T.InstancedMesh(timber,material,parts.length)
      parts.forEach(([x,y,z,w,h,d],i)=>{
        pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix()
        mesh.setMatrixAt(i,pose.matrix)
      })
      scene.add(mesh)
    }
    batches.clear()
  }
  function face(x,y,z,w,h,material){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
    mesh.position.set(x,y,z);scene.add(mesh)
    return mesh
  }

  const oak=map(boards())
  oak.wrapS=oak.wrapT=T.RepeatWrapping;oak.repeat.set(2,2)
  block(0,-.06,0,10,.12,10,new T.MeshStandardMaterial({map:oak,roughness:.66}))
  const brass=new T.MeshStandardMaterial({color:0xd7ab71,metalness:.46,roughness:.43})
  const glowing=new T.MeshBasicMaterial({color:0xffdc99}),ink=0x171a19
  block(0,4.3,0,10,.25,10,ink)
  for(const side of [-1,1]){
    block(0,2,side*4.85,10,4.35,.2,0x333832)
    block(side*4.9,2,0,.2,4.35,10,0x282d29)
    for(let k=0;k<34;k++){
      block(side*4.73,2,-4.62+k*.28,.18,4.35,.083,0x543b29)
      block(-4.62+k*.28,2,side*4.7,.084,4.35,.078,0x46382d)
    }
    block(0,.12,side*4.49,10,.24,.25,ink)
    block(0,.25,side*4.49,10,.016,.26,brass)
    block(0,3.91,side*4.49,10,.11,.32,ink)
    block(side*4.59,.26,0,.035,.022,9.2,glowing)
    for(let k=0;k<4;k++){
      const z=k*2.24-3.34
      block(side*4.6,2,z,.14,4.18,.185,brass)
      block(side*4.51,2,z,.05,3.5,.029,glowing)
    }
  }
  for(let j=0;j<16;j++)block(0,4.12,j*.6-4.5,9.5,.15,.088,0x493427)
  for(const z of [liveLine,holdLine]){
    block(0,.002,z,8.85,.005,.046,brass)
    for(let j=-30;j<=30;j++){
      const major=j%5===0
      block(j*.144,.006,z+.075,major?.021:.013,.005,major?.14:.069,major?glowing:brass)
    }
  }
  scene.add(new T.HemisphereLight(0xfff3df,0xb99c80,1.16))
  const gold=new T.MeshBasicMaterial({color:0xffc766})
  const fronts=tracks.map(({x,id},i)=>{
    block(x,1.94,-4.52,2.67,3.81,.24,0x27312c)
    for(const side of [-1,1]){
      block(x+side*1.293,1.94,-4.38,.05,3.8,.097,brass)
      block(x,1.94+side*1.86,-4.38,2.54,.041,.097,brass)
    }
    block(x,2.24,-4.33,2.09,2.50,.12,ink)
    block(x,2.24,-4.262,2.017,2.423,.045,brass)
    block(x,2.24,-4.226,1.984,2.39,.031,ink)
    face(x,2.24,-4.201,1.86,2.286,new T.MeshBasicMaterial({map:map(plate(i,id))}))
    block(x,3.65,-4.21,1.95,.091,.4,brass)
    block(x,3.594,-4.19,1.84,.022,.33,glowing)
    const wash=new T.PointLight(0xffcd8f,5,4)
    wash.position.set(x,3.42,-3.85);scene.add(wash)
    const pool=new T.SpotLight(0xffdba2,22,8,.65,.94)
    pool.position.set(x,3.4,-2.6)
    pool.target.position.set(x,0,-1.79);scene.add(pool,pool.target)
    block(x,.779,-4.3,2.09,.461,.12,brass)
    const chart=map(sheet(1280,240,()=>{}))
    face(x,.779,-4.226,2.04,.408,new T.MeshBasicMaterial({map:chart}))
    const cursor=face(x,.779,-4.216,.012,.41,gold)
    const band=face(x,.779,-4.22,2.04/duration,.41,
      new T.MeshBasicMaterial({color:0xffc766,transparent:true,opacity:.20,depthWrite:false}))
    const lamp=face(x,.474,-4.291,1.45,.018,gold)
    return {chart,cursor,lamp,band}
  })
  const legend=map(sheet(2048,706,()=>{}))
  block(0,1.86,4.51,5.22,1.9,.14,ink)
  block(0,1.86,4.41,5.10,1.79,.08,brass)
  face(0,1.86,4.35,5.01,1.73,new T.MeshBasicMaterial({map:legend})).rotation.y=Math.PI
  function drawScore(take){
    const c=legend.image.getContext('2d')
    c.fillStyle='#13201e';c.fillRect(0,0,2048,706)
    c.fillStyle='#f2d6aa';c.font='82px Georgia'
    c.fillText('Three variations on six notes',82,111)
    c.font='34px monospace'
    c.fillText('FREQUENCY RATIO     /     MULTIPLY BY THE PITCH UNDER EACH PRINT',85,187)
    phrases.forEach((phrase,j)=>{
      const y=301+j*122
      c.fillStyle=j===take?'#ffce8d':'#a0bcab'
      c.fillText('0'+(j+1)+(j===take?'   NOW':''),87,y+12)
      phrase.forEach((ratio,i)=>{
        const x=330+i*270
        c.fillRect(x,y+35-ratio*30,94,ratio*30)
        c.fillText(ratio.toString(),x+118,y+12)
      })
    })
  }
  build()
  const walker=body(T,camera,canvas,{constrain(p){
    p.x=T.MathUtils.clamp(p.x,-4.2,4.2)
    p.z=T.MathUtils.clamp(p.z,-1.56,4.13)
  }})

  function draw(chart,samples,channel){
    const c=chart.image.getContext('2d')
    c.fillStyle='#101c1c';c.fillRect(0,0,1280,240)
    c.fillStyle='#f5ca8f';c.font='30px monospace'
    c.fillText('0'+(channel+1)+'   /   '+tracks[channel].hz+' Hz',30,42)
    for(let j=0;j<=duration*10;j++){
      const x=j*1280/(duration*10)
      if(j%10===0){
        c.fillStyle='#4b6055';c.fillRect(x,52,2,154)
        c.fillStyle='#b6cec0';c.fillText(j/10+' s',x+8,228)
      }
      c.fillStyle='#c2a478';c.fillRect(x,0,2,10)
    }
    const bin=samples.length/640
    c.fillStyle='#8ad5bd'
    for(let j=0;j<640;j++){
      let peak=0
      for(let k=j*bin;k<(j+1)*bin;k++)peak=Math.max(peak,Math.abs(samples[k]))
      const h=Math.max(1,peak*36)
      c.fillRect(j*2,118-h,1.55,h*2)
    }
    chart.needsUpdate=true
  }
  const note=document.getElementById('note'),signal=document.getElementById('signal')
  let ctx,voice,take=-1,sounds
  function prepare(next){
    take=next
    drawScore(take);legend.needsUpdate=true
    sounds=tracks.map((_,i)=>{
      const clip=synth(i,next)
      draw(fronts[i].chart,clip.samples,i)
      return clip
    })
  }
  function unlock(){
    if(canvas.hidden||!window.AudioContext)return
    try{ctx??=new AudioContext()}
    catch{note.textContent='Sound unavailable. Compare the three waveforms.';return}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{note.textContent='Touch the room to resume sound.'})
  }
  window.addEventListener('keydown',event=>{
    if(event.target.closest?.('a')||event.key==='Tab'||event.ctrlKey||event.metaKey||event.altKey)return
    unlock()
  })
  canvas.addEventListener('pointerdown',()=>{
    canvas.focus({preventScroll:true})
    unlock()
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden||canvas.hidden)ctx?.suspend()
    else if(ctx)unlock()
  })
  function listen({mode,t,channel}){
    const now=ctx.currentTime
    if(voice){
      const level=voice.amp.gain.value
      voice.amp.gain.cancelScheduledValues(now)
      voice.amp.gain.setValueAtTime(level,now)
      voice.amp.gain.setTargetAtTime(0,now,.012)
      voice.node.stop(now+.064)
      voice=null
    }
    if(mode==='idle'||t>=duration)return
    const clip=sounds[channel]
    if(!clip.buffer){
      clip.buffer=ctx.createBuffer(1,clip.samples.length,rate)
      clip.buffer.copyToChannel(clip.samples,0)
    }
    const length=mode==='held'?1:duration-t
    const node=ctx.createBufferSource(),amp=ctx.createGain(),pan=ctx.createStereoPanner()
    node.buffer=clip.buffer
    const fade=Math.min(.014,length/3)
    amp.gain.setValueAtTime(0,now)
    amp.gain.linearRampToValueAtTime(clip.gain,now+fade)
    amp.gain.setValueAtTime(clip.gain,now+length-fade)
    amp.gain.linearRampToValueAtTime(0,now+length)
    node.connect(amp);amp.connect(pan);pan.connect(ctx.destination)
    voice={node,amp,pan}
    node.onended=()=>{
      if(voice?.node===node)voice=null
      node.disconnect();amp.disconnect();pan.disconnect()
    }
    node.start(now,t,length)
  }
  const tick=score()
  let previous=performance.now()
  function render(now){
    const dt=Math.max(0,(now-previous)/1000)
    previous=now
    walker.update(dt)
    const s=tick(camera.position,dt,ctx?.currentTime??now/1000)
    if(s.take!==take)prepare(s.take)
    if(s.changed){
      if(ctx)listen(s)
      const held=s.mode==='held',track=tracks[s.channel]
      signal.textContent=track?track.id+'  /  Variation 0'+(take+1)+'  /  '+(held?'Held '+s.t.toFixed(2)+' s':'Live'):
        'Listening room  /  01–03'
      note.textContent=!track?'Return to a print to hear the next variation.':
        held?'Walk sideways to compare this second. Step back to resume.':
        'Move closer to hold one second of sound.'
      if(!ctx)note.textContent='Sound unavailable. Compare the three waveforms.'
    }
    if(voice){
      const dir=Math.atan2(tracks[s.channel].x-camera.position.x,camera.position.z+4.2)
      voice.pan.pan.setTargetAtTime(Math.sin(dir+camera.rotation.y),ctx.currentTime,.045)
    }
    fronts.forEach(({cursor,lamp,band},i)=>{
      cursor.visible=s.channel!==null
      cursor.position.x=tracks[i].x+2.04*(s.t/duration-.5)
      lamp.visible=s.channel===i
      band.visible=s.mode==='held'
      band.position.x=cursor.position.x+1.02/duration
    })
    renderer.render(scene,camera)
    frame=requestAnimationFrame(render)
  }
  let frame
  render(previous)
  canvas.addEventListener('webglcontextlost',()=>{
    cancelAnimationFrame(frame)
    walker.dispose()
    ctx?.close()
    showPrints('The graphics connection was interrupted. Reload the walk to reconnect.')
  },{once:true})
}
