import {angularSpeed,indicator} from './dial.js'
import {wheelGeometry,reelStock} from './drum.js'
import {grounds} from './practical.js'
import {interval} from './interval.js'
import {reader} from './reading.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {photograph} from './finish.js'
import {still} from './merge.js'
const tau=2*Math.PI

function inscription(parent,content,width,height,at,ink='#f1dcad',substrate='#1b1916'){
  const paper=document.createElement('canvas')
  paper.width=1024;paper.height=Math.round(1024*height/width)
  const pen=paper.getContext('2d')
  pen.fillStyle=substrate;pen.fillRect(0,0,paper.width,paper.height)
  const step=paper.height/(content.length+.55)
  pen.textBaseline='middle';pen.textAlign='center'
  pen.fillStyle=ink;pen.font='600 '+step*.74+'px Menlo, monospace'
  content.forEach((text,i)=>pen.fillText(text,512,(i+.775)*step,957))
  const label=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:photograph(paper)}))
  label.position.set(...at);parent.add(label);return label
}

export function furnish(scene,media,actions){
  const choices=[],panel=new T.Group()
  scene.add(panel)
  function finish(color,metalness=.55,roughness=.32){
    return new T.MeshStandardMaterial({color,roughness,metalness})
  }
  const ivory=finish(0xe1d1ad,.24),black=finish(0x1b1c1b,.21),metal=finish(0xaea896,.77)
  const enamel=finish(0x67786e,.36,.37),rubber=finish(0x111112,0,.8)
  const brass=finish(0xe9b66b,.71),tape=finish(0x493427,.18,.54)
  for(const material of [enamel,brass,metal,ivory]){
    const scan=media.surfaces.metal
    material.normalMap=scan.nor_gl
    material.normalScale.set(.25,.25)
    material.roughnessMap=scan.arm
    material.roughness=.62
  }
  function mount(parent,shape,mat,x,y,z){
    const obj=new T.Mesh(shape,mat)
    obj.position.set(x,y,z);parent.add(obj);return obj
  }
  function cube(root,mat,x,y,z,w,h,d,b=.003){
    return mount(root,new RoundedBoxGeometry(w,h,d,1,Math.min(b,w*.42,h*.42,d*.42)),mat,x,y,z)
  }
  function ring(root,mat,x,y,z,r,d,segments=48){
    const circle=mount(root,new T.CylinderGeometry(r,r,d,segments),mat,x,y,z)
    circle.rotation.x=Math.PI/2;return circle
  }
  function band(root,mat,x,y,z,r,thickness){
    return mount(root,new T.TorusGeometry(r,thickness,8,64),mat,x,y,z)
  }
  function flat(root,map,x,y,z,w,h){
    const mat=new T.MeshBasicMaterial({map})
    return mount(root,new T.PlaneGeometry(w,h),mat,x,y,z)
  }
  function active(id,obj){
    obj.userData.contact=id;choices.push(obj);return obj
  }
  // A physical reel transport. The two tape packs exchange material at
  // different angular velocities. No historic audio comes from the dial.
  const cabinet=new T.Group()
  cabinet.position.set(2.36,1.175,1.48)
  cabinet.rotation.x=-.28
  scene.add(cabinet)
  const casing=active('tape',cube(cabinet,enamel,0,0,0,1.03,.474,.218,.027))
  cube(cabinet,metal,0,.004,.105,1.014,.458,.023,.011)
  cube(cabinet,black,0,.004,.122,.974,.412,.023,.009)
  cube(cabinet,rubber,0,-.222,-.035,.914,.064,.255,.011)
  // The transport sits on two insulated feet, with a field-printed
  // alignment note on the table lip clear of the tilted transport.
  const footing=[]
  for(const sign of [-1,1]){
    footing.push(cube(panel,rubber,2.36+sign*.371,.945,1.469,.108,.046,.234,.007))
    cube(cabinet,brass,sign*.488,-.013,.093,.016,.374,.022)
  }
  const stock=reelStock(T,media.surfaces.metal,grounds)
  const spools=[]
  for(const sign of [-1,1]){
    const x=sign*.277,y=.038
    const wheel=new T.Group()
    wheel.position.set(x,y,.145)
    cabinet.add(wheel)
    const pack=sign<0?.126:.089
    const flange=new T.Mesh(wheelGeometry(T,pack),stock)
    wheel.name=sign<0?'Supply reel':'Take-up reel'
    wheel.userData.rate=angularSpeed(pack)
    wheel.add(flange)
    spools.push(wheel)
    for(const corner of [-1,1]){
      ring(cabinet,metal,sign*.489,corner*.211,.144,.010,.011,20)
      const slot=cube(cabinet,rubber,sign*.489,corner*.211,.15,.015,.002,.001)
      slot.rotation.z=sign*corner*.7
    }
    for(const pos of [-1,1])ring(cabinet,brass,sign*.485,.004+pos*.206,.126,.009,.006,16)
    // Each lid has a separate latch, pin and broad wear surface.
    cube(cabinet,brass,sign*.505,.012,-.012,.047,.122,.085,.005)
    cube(cabinet,metal,sign*.513,.012,-.012,.045,.063,.052,.003)
  }
  // Turned guides, radii and axial positions in mm. Recess around the spindle.
  const profile=[[25,133],[25,136],[24,137],[14,137],[14,145],[22,145],[23,146],[23,149],
    [22,150],[18,150],[18,176],[22,176],[23,177],[23,179],[22,180],[16,180],
    [15,179],[12,179],[12,181],[11,182],[6,182],[5,181],[5,178],[2,178],[2,132]]
  const roll=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r/1000,z/1000)),36)
  roll.rotateX(Math.PI/2)
  const finishRoll=metal.clone(),shades=[]
  finishRoll.vertexColors=true
  for(let i=0;i<roll.attributes.position.count;i++){
    const [r,z]=profile[i%profile.length]
    const k=r<=5||z===179&&r<20?.17:z===137?.45:1
    shades.push(k,k,k)
  }
  roll.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  const guides=new T.InstancedMesh(roll,finishRoll,4)
  ;[-.436,-.145,.145,.436].forEach((x,i)=>guides.setMatrixAt(i,new T.Matrix4().makeTranslation(x,-.115,0)))
  cabinet.add(guides)
  // One strip between external tangents. Its inner edge seats on all four guides.
  // Thickness is exaggerated to 0.6 mm for visibility.
  const path=new T.Shape(),pi=Math.PI
  const tangent=r=>Math.atan2(-.153,.159)+Math.acos((r-.018)/Math.hypot(.159,.153))
  const a=tangent(.126),b=tangent(.089),d=.0006
  const left=t=>[-.277-(.126+t)*Math.cos(a),.038+(.126+t)*Math.sin(a)]
  const right=t=>[.277+(.089+t)*Math.cos(b),.038+(.089+t)*Math.sin(b)]
  path.moveTo(...left(d))
  path.absarc(-.436,-.115,.018+d,pi-a,1.5*pi,false)
  path.absarc(.436,-.115,.018+d,-.5*pi,b,false)
  path.lineTo(...right(d));path.lineTo(...right(0))
  path.absarc(.436,-.115,.018,b,-.5*pi,true)
  path.absarc(-.436,-.115,.018,1.5*pi,pi-a,true)
  path.lineTo(...left(0));path.closePath()
  mount(cabinet,new T.ExtrudeGeometry(path,{depth:.023,curveSegments:18,bevelEnabled:false}),tape,0,0,.1515)
  // Two standoffs clear the tape. A pierced enamel face sits on a dark channel.
  for(const y of [-.108,-.163])cube(cabinet,metal,0,y,.157,.208,.026,.052,.004)
  cube(cabinet,black,0,-.136,.1945,.226,.078,.028,.006)
  const guard=new T.Shape()
  for(const [x,y,a] of [[.105,.0315,1],[.105,-.0315,0],[-.105,-.0315,-1],[-.105,.0315,-2]])
    guard.absarc(x,y,.012,a*pi/2,(a-1)*pi/2,true)
  guard.closePath()
  for(let n=-7;n<=7;n++){
    const slot=new T.Path()
    slot.absarc(n*.012,-.029,.002,pi,2*pi,false)
    slot.absarc(n*.012,-.007,.002,0,pi,false)
    slot.closePath()
    guard.holes.push(slot)
  }
  mount(cabinet,new T.ExtrudeGeometry(guard,{depth:.003,curveSegments:2,bevelThickness:.0005,
    bevelSize:.0005,bevelSegments:1}),enamel,0,-.136,.209)
  cube(cabinet,brass,0,-.13,.214,.204,.008,.004)
  const pilot=new T.MeshBasicMaterial({color:0xff8228})
  ring(cabinet,pilot,0,.146,.141,.013,.017)
  inscription(cabinet,['HR1.15','CAPCOM'],.188,.069,[0,.084,.139])
  const sourceMeter=indicator(T,cabinet,{cube,ring,flat,brass,black,metal})
  const note=new T.Group()
  note.position.set(2.36,.964,1.813)
  note.rotation.x=-.913;panel.add(note)
  const leaf=new T.Group()
  note.add(leaf)
  for(const sign of [-1,1]){
    cube(note,brass,sign*.503,0,-.009,.023,.09,.059)
    cube(note,metal,sign*.49,0,0,.032,.016,.016)
  }
  cube(leaf,brass,0,0,0,.978,.121,.018)
  const title='102:44:04   /   PRINT    “WATCH YOUR SHADOW OUT THERE”'
  const chart=strip(T,leaf,{cube,flat,active})
  const reverse=inscription(leaf,[title,'OPENING INDISTINCT    •    NEXT TAPE   +77 S   /   “FAINT SHADOW”'],.958,.105,[0,0,-.01])
  reverse.rotation.x=Math.PI
  active('tape',reverse)
  leaf.name='Listening note'
  let flip=0
  footing.push(cube(panel,brass,2.36,.897,1.93,1.13,.008,.012))
  // Slide two contact sheets onto the lit centre. Keep the entire original
  // frames visible and fixed to the plate as they travel.
  const prints=[]
  for(const [i,texture] of [media.portrait,media.shadow].entries()){
    const side=i?1:-1
    const mount=new T.Group()
    mount.position.set(4.97+side*.79,1.21,-1.72)
    mount.rotation.x=-.82
    panel.add(mount)
    cube(mount,black,0,0,0,.851,.906,.053,.017)
    cube(mount,ivory,0,0,.026,.801,.856,.012)
    const image=active('compare',flat(mount,texture,0,0,.034,.764,.8))
    inscription(mount,[i?'AS11–40–5906   /   SHADOW':'AS11–40–5903   /   VISOR'],.72,.052,[0,-.401,.042])
    prints.push(mount)
  }
  cube(panel,brass,4.97,.88,-1.24,1.58,.087,.018)
  inscription(panel,['CONTACT PRINTS    /    VISOR AND SHADOW'],1.55,.068,[4.97,.882,-1.229])
  // Two papers, one desk. Hinge the selected page toward the eye.
  const stand=reader(),papers=[],sheets=[]
  const marker=cube(panel,brass,-4.37,.928,-3.158,.196,.026,.045,.004)
  marker.name='Page traveller'
  for(const [i,texture] of media.pages.entries()){
    const page=new T.Group()
    page.position.set(-4.37+(i?.501:-.501),1.188,-3.575)
    page.rotation.x=-.98
    panel.add(page)
    cube(page,black,0,0,0,.922,1.105,.048)
    const aspect=texture.image.width/texture.image.height
    const leaf=active('paper'+i,flat(page,texture,0,0,.026,aspect*1.065,1.065))
    leaf.material.color.setHex(0xe4d5b7)
    const [,a,,b]=actions.recordings[i].rect
    const y=(.5-(a+b)/(2*texture.image.height))*1.065
    for(const edge of [-1,1]){
      cube(page,brass,edge*.444,0,.031,.019,1.107,.024)
      cube(page,enamel,edge*.349,.524,.040,.091,.043,.024)
      ring(page,metal,edge*.349,.524,.06,.009,.008,16)
      cube(page,brass,edge*.426,y,.041,.068,.026,.012)
      cube(page,black,edge*.426,y,.048,.068,.005,.002)
    }
    cube(page,brass,0,-.52,.026,.653,.083,.005)
    cube(page,black,0,-.518,.034,.63,.066,.005)
    const tag=inscription(page,[i?'102:45:21  •  +77 s':'102:44:04  •  EAGLE'],.59,.042,[0,-.518,.038])
    papers.push(page);sheets.push(leaf)
  }
  inscription(panel,['AIR-TO-GROUND TRANSCRIPT   /   SCANS 317 + 318   /   PRINT 315 + 316'],1.97,.073,[-4.37,.873,-3.155])
  const large=active('portrait',flat(panel,media.portrait,4.38,2.858,-6.36,4.69,4.904))
  // The magnifier leaves when this photograph opens: 0 in use, 1 gone.
  let away=0
  inscription(panel,['AS11–40–5903   /   LATER ON THE SURFACE'],3.82,.118,[4.38,.336,-6.303])
  const credit=inscription(panel,media.filmCredit,2.72,.205,[-3.003,.72,-6.29])
  const slate=inscription(panel,[],5.34,.174,[-4.35,3.59,-6.275])
  function filmTitle(subject){
    const map=slate.material.map
    const c=map.image.getContext('2d')
    c.fillStyle='#151619';c.fillRect(0,0,1024,map.image.height)
    c.font='bold 26px Menlo,monospace'
    c.textAlign='left';c.fillStyle='#ffdf9e'
    c.fillText(subject,19,17,430)
    c.textAlign='right';c.fillStyle='#e7dbc9'
    c.fillText('FILM AND RADIO RUN SEPARATELY',1006,17,528)
    map.needsUpdate=true
  }
  filmTitle('SURFACE   /   LATER')
  function identify(content,subject){
    filmTitle(subject)
    const map=credit.material.map
    const paper=map.image
    const pen=paper.getContext('2d')
    const h=paper.height/(content.length+.45)
    pen.fillStyle='#1b1916';pen.fillRect(0,0,paper.width,paper.height)
    pen.font='600 '+h*.76+'px Menlo,monospace'
    pen.fillStyle='#f1dcad'
    content.forEach((text,i)=>pen.fillText(text,512,(i+.73)*h,980))
    map.needsUpdate=true
  }
  const glass=new T.Group()
  glass.position.set(4.38+( .491-.5)*4.69,2.858+(.5-.145)*4.904,-6.28)
  panel.add(glass)
  const lensTex=media.portrait.clone()
  const visorAt=[.491,.855],resting=[.25,.16],part=.101
  lensTex.repeat.set(part,part)
  lensTex.offset.set(resting[0]-part/2,resting[1]-part/2)
  lensTex.needsUpdate=true
  const lens=active('portrait',mount(glass,new T.CircleGeometry(.523,80),
    new T.MeshBasicMaterial({map:lensTex}),0,0,.019))
  band(glass,black,0,0,0,.553,.048)
  band(glass,brass,0,0,.033,.542,.019)
  band(glass,metal,0,0,.035,.511,.008)
  const cables=[]

  const strike=interval(panel,actions.recordings,{cube,brass,metal,enamel,black}),rail=panel.children.at(-1)
  const hub=glass.position.x
  for(const sign of [-1,1]){
    const wire=cube(panel,metal,0,0,0,.012,1,.012,.001)
    const guide=cube(panel,brass,0,5.536,-6.237,.064,.12,.078)
    const pulley=ring(panel,metal,0,5.528,-6.193,.062,.046)
    cube(glass,brass,.42*sign,.356,-.022,.084,.127,.069,.009)
    ring(glass,metal,.42*sign,.373,.026,.024,.038,24)
    cables.push({wire,guide,pulley,sign})
  }
  cube(panel,metal,hub+.719,5.576,-6.23,3.08,.092,.115,.012)
  cube(glass,black,0,-.614,.012,1.06,.121,.047,.007)
  const tab=inscription(glass,['LOOK CLOSER'],1.03,.101,[0,-.61,.039])
  const target={tape:0,portrait:0,compare:0,paper0:0,paper1:0}
  const movement={compare:0,portrait:0}
  let last='',spin=0
  // The magnifier goes where the visitor looks. Whoever finds the visor finds
  // the person taking the picture, so the room never points at it first.
  const gaze=new T.Vector3(),look={on:0,x:0,y:0,u:resting[0],v:resting[1],still:0,found:false,near:false}
  function aim(dt,camera,reduced){
    look.near=movement.portrait>.72
    camera.getWorldDirection(gaze)
    const c=camera.position,hit=(-6.36-c.z)/gaze.z
    const u=(c.x+gaze.x*hit-4.38)/4.69+.5,v=(c.y+gaze.y*hit-2.858)/4.904+.5
    const inside=look.near&&hit>0&&u>.05&&u<.95&&v>.05&&v<.96
    const close=inside&&Math.abs(u-visorAt[0])<.075&&Math.abs(v-visorAt[1])<.07
    look.still=close?look.still+dt:Math.max(0,look.still-dt*2)
    if(look.still>.8)look.found=true
    const held=close&&look.still>.35
    const k=reduced?1:1-Math.exp(-dt*(held?6:9))
    look.on+=((inside?1:0)-look.on)*(reduced?1:1-Math.exp(-dt*5))
    if(inside){
      const at=(-6.075-c.z)/gaze.z
      const goal=held?visorAt:[u,v]
      look.u+=(goal[0]-look.u)*k;look.v+=(goal[1]-look.v)*k
      look.x+=((held?4.38+(visorAt[0]-.5)*4.69:c.x+gaze.x*at)-look.x)*k
      look.y+=((held?2.858+(visorAt[1]-.5)*4.904:c.y+gaze.y*at)-look.y)*k
    }
    lensTex.offset.set(resting[0]+(look.u-resting[0])*look.on-part/2,resting[1]+(look.v-resting[1])*look.on-part/2)
  }
  function focus(hit){
    last=hit?.id??''
  }
  function pick(ray){
    const h=ray.intersectObjects(choices,false)[0]
    return h?{id:h.object.userData.contact,distance:h.distance}:null
  }
  function update(dt,now,camera){
    const live=actions.state()
    const ease=live.reduced?1:1-Math.exp(-dt*8)
    const reading=stand.step(camera.position,target,dt,live.reduced)
    movement.compare+=(target.compare-movement.compare)*ease
    movement.portrait=reading.lens*(1-away)
    glass.visible=away<.98
    for(const c of cables)c.wire.visible=glass.visible
    marker.visible=reading.tab!==0||target.paper0+target.paper1>0
    marker.position.x=-4.37+.501*reading.tab
    const end=live.revealed?1:0
    if(flip!==end){
      flip=live.reduced?end:Math.max(0,Math.min(1,flip+(end?dt:-dt)/.36))
      leaf.rotation.x=Math.PI*flip*flip*(3-2*flip)
    }
    const running=live.playing&&live.deck
    if(running&&!live.reduced)spin+=dt
    for(const roll of spools)roll.rotation.z=spin*roll.userData.rate
    sourceMeter(dt,running?live.signal:null,live.reduced)
    chart(running,live.signal,live.reduced,flip>0)
    pilot.color.setHex(running?0xffbe45:last==='tape'?0xe89348:0x9e4427)
    strike(live.turn,live.playing,live.rail)
    glass.position.x=hub+reading.offset
    glass.scale.setScalar(1.36)
    glass.position.y=4.43-2.381*movement.portrait
    glass.position.z=-6.245+.17*movement.portrait
    aim(dt,camera,live.reduced)
    if(look.on>.001){
      glass.position.x+=(look.x-glass.position.x)*look.on
      glass.position.y+=(Math.min(4.74,look.y)-glass.position.y)*look.on
    }
    for(const {wire,guide,pulley,sign} of cables){
      const dx=glass.position.x+sign*.42*glass.scale.x
      const y=glass.position.y+.372*glass.scale.y
      const dy=5.528-y,dz=-6.193-glass.position.z
      wire.position.set(dx,y+dy*.5,glass.position.z+dz*.5)
      guide.position.x=pulley.position.x=dx
      wire.scale.y=Math.hypot(dy,dz)
      wire.rotation.x=Math.atan2(dz,dy)
    }
    for(let i=0;i<2;i++){
      papers[i].rotation.x=i?reading.right:reading.left
      papers[i].position.y=.952+.552*Math.cos(papers[i].rotation.x)
      sheets[i].material.color.setHex(0xe4d5b7).multiplyScalar(1-reading.drop)
      papers[i].position.z=-3.217+.552*Math.sin(papers[i].rotation.x)
      prints[i].position.x=4.97+(i?1:-1)*(.79-.355*movement.compare)
      prints[i].rotation.x=-.82+.62*movement.compare
      prints[i].position.y=.945+.453*Math.cos(prints[i].rotation.x)
      prints[i].position.z=-1.365+.453*Math.sin(prints[i].rotation.x)
    }
    return reading.drop
  }
  function withdraw(){
    target.compare=target.portrait=target.paper0=target.paper1=target.tape=0
  }
  function use(id,silent=false){
    if(!Object.hasOwn(target,id))return false
    withdraw()
    target[id]=1
    if(silent)return true
    if(id==='paper0'||id==='paper1')actions.play(id==='paper0'?0:1,'paper')
    if(id==='tape')actions.play(0,'tape')
    return true
  }
  // The transport never leaves the table, so its footing is part of it.
  for(const part of footing)cabinet.attach(part)
  still(cabinet,[...spools,cabinet.getObjectByName('Source peak')])
  still(note,[leaf]);still(glass)
  for(const page of papers)still(page)
  // The two cursors on the interval slide, and are the only parts with parts.
  still(rail,rail.children.filter(o=>o.children.length))
  return {pick,focus,use,withdraw,update,choices,target,identify,look,portrait:{mesh:large,withdraw(k){away=k}}}
}

// The archive remains untouched. The scale is time inside one decoded excerpt.
export function contour(samples,n){
  if(!Number.isInteger(n)||n<1||samples.length<n)throw Error('Short excerpt')
  const values=new Float32Array(n)
  let peak=0
  for(let i=0;i<n;i++){
    const end=Math.floor((i+1)*samples.length/n)
    for(let j=Math.floor(i*samples.length/n);j<end;j++)
      values[i]=Math.max(values[i],Math.abs(samples[j]))
    peak=Math.max(peak,values[i])
  }
  if(!Number.isFinite(peak))throw Error('Invalid tape')
  if(peak>0)for(let i=0;i<n;i++)values[i]/=peak
  return values
}

export function playPosition(signal){
  return Math.min(1,Math.max(0,(signal.clock.currentTime-signal.start)*signal.rate/signal.pcm.length))
}

export function strip(T,leaf,{cube,flat,active}){
  const paper=document.createElement('canvas')
  paper.width=2048;paper.height=224
  const map=new T.CanvasTexture(paper)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const chart=active('tape',flat(leaf,map,0,0,.0105,.958,.105))
  chart.name='Listening trace'
  const pointer=cube(leaf,new T.MeshBasicMaterial({color:0xe75228}),0,0,.0118,.0038,.096,.0018)
  pointer.name='Tape position'
  const c=paper.getContext('2d')
  function ink(signal){
    c.fillStyle='#191915';c.fillRect(0,0,2048,224)
    c.font='bold 72px Menlo, monospace'
    c.fillStyle='#efddb2'
    c.fillText('RADIO',45,98)
    c.font='54px Menlo, monospace'
    c.fillStyle='#c6b18d';c.fillText('HR1.15',45,175)
    c.fillStyle='#594937';c.fillRect(305,112,1696,2)
    if(!signal)return
    const values=contour(signal.pcm,848)
    const duration=signal.pcm.length/signal.rate
    for(let i=0;i<values.length;i++){
      const y=Math.round(values[i]*94)
      c.fillStyle='#ebc58c'
      c.fillRect(305+i*2,112-y,2,2*y+1)
    }
    c.fillStyle='#d5b183';c.font='35px Menlo, monospace'
    for(let i=0;i<=duration*10;i++){
      const x=305+1696*i/(duration*10)
      c.fillRect(x,0,i%10===0?4:2,i%10===0?29:12)
      if(i%10===0&&x<1920)c.fillText(i/10+' s',x+6,212)
    }
  }
  ink(null)
  let last=null
  return (running,signal,reduced,flipped)=>{
    if(signal&&signal.pcm!==last){
      last=signal.pcm
      ink(signal)
      map.needsUpdate=true
    }
    pointer.visible=!!(running&&signal&&!reduced&&!flipped)
    if(pointer.visible)pointer.position.x=((305+1696*playPosition(signal))/2048-.5)*.958
  }
}
