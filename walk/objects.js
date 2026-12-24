import {angularSpeed,indicator} from './dial.js'
import {wheelGeometry,reelStock} from './drum.js'
import {grounds} from './practical.js'
import {interval} from './interval.js'
import {reader} from './reading.js'
import * as T from 'three'
import {photograph} from './finish.js'
import {merge} from './merge.js'
import {box,ware} from './shadow-ware.js'
import {cleared} from './teal.js'
const tau=2*Math.PI

// From across the room the film leads, and the big photograph calls. Its lamp comes up
// as somebody walks towards it, and is full before the photograph opens.
export function lamp(metres){
  const t=Math.min(1,Math.max(0,(metres-3.4)/5.1))
  return 1-.22*t*t*(3-2*t)
}

// How far the magnifier has to be out of the way: 0 from 2.4 m on, 1 from 2 m on. These are the
// metres at which the photograph opens (walk/moon/index.js).
export function beside({x,z}){
  const metres=Math.hypot(z+6.36,Math.max(0,Math.abs(x-4.38)-1.3)*1.4),t=Math.min(1,Math.max(0,(2.4-metres)/.4))
  return t*t*(3-2*t)
}

function write(pen,content,top,tall,wide){
  pen.fillStyle='#1b1916';pen.fillRect(0,top,wide,tall)
  const step=tall/(content.length+.55)
  pen.textBaseline='middle';pen.textAlign='center'
  pen.fillStyle='#f1dcad';pen.font='600 '+step*.74+'px Menlo, monospace'
  content.forEach((text,i)=>pen.fillText(text,wide/2,top+(i+.775)*step,wide*.935))
}
// Pixels to the metre. A sign on a wall is read from two and a half metres, one on a table from
// little more than one, and a large screen shows as many of each metre there.
const WALL=640,TABLE=1100
// The words, how wide and how high, where they hang, and how fine.
export const SIGNS=credit=>[
  [['CONTACT PRINTS  /  VISOR AND SHADOW  /  TEAL CAST OF THE SCANS TAKEN OUT'],1.55,.068,[4.97,.882,-1.229],TABLE],
  [['AIR-TO-GROUND TRANSCRIPT   /   SCANS 317 + 318   /   PRINT 315 + 316'],1.97,.073,[-4.37,.873,-3.155],TABLE],
  [['AS11–40–5903   /   LATER ON THE SURFACE   /   TEAL CAST OF THE SCAN TAKEN OUT'],3.82,.118,[4.38,.336,-6.303],WALL],
  [credit,2.72,.205,[-3.003,.72,-6.29],WALL],
  [[],5.34,.174,[-4.35,3.59,-6.275],WALL]]
export function lay(list,gap=16){
  let high=0
  const slots=list.map(([,w,h,,fine])=>{const slot={top:high,wide:Math.round(w*fine),tall:Math.round(h*fine)};high+=slot.tall+gap;return slot})
  return {slots,wide:Math.max(...slots.map(s=>s.wide)),high}
}
// Signs that never move are on one sheet and in one drawing.
function signs(parent,list){
  const paper=document.createElement('canvas'),faces=[],{slots,wide:W,high:H}=lay(list)
  paper.width=W;paper.height=H
  const pen=paper.getContext('2d')
  pen.fillStyle='#1b1916';pen.fillRect(0,0,W,H)
  list.forEach(([content,width,height,at],i)=>{
    const {top,tall,wide}=slots[i],face=new T.PlaneGeometry(width,height).translate(...at),{uv}=face.attributes
    write(pen,content,top,tall,wide)
    for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*wide/W,1-(top+(1-uv.getY(k))*tall)/H)
    faces.push(face)
  })
  const map=photograph(paper)
  parent.add(new T.Mesh(merge(faces),new T.MeshBasicMaterial({map})))
  return {map,pen,slots}
}

function inscription(parent,content,width,height,at){
  const paper=document.createElement('canvas')
  paper.width=1024;paper.height=Math.round(1024*height/width)
  write(paper.getContext('2d'),content,0,paper.height,1024)
  const label=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:photograph(paper)}))
  label.position.set(...at);parent.add(label);return label
}

export function furnish(scene,media,actions){
  const choices=[],panel=new T.Group()
  scene.add(panel)
  const {finish,gather}=ware(media.surfaces.metal)
  // Colour, metal, roughness, how much of the scanned plate shows, worn edges.
  const black=finish(0x1b1c1b,.21,.32,0,.8),metal=finish(0xaea896,.77,.62,1)
  const enamel=finish(0x67786e,.36,.62,1,1),rubber=finish(0x111112,0,.8)
  const brass=finish(0xe9b66b,.71,.62,1),tape=finish(0x493427,.18,.54)
  const card=finish(0xb9ae97,0,.94),paper=finish(0xd9cfb6,0,.9),pane=finish(0x5f877b,.1,.16)
  const pine=finish(0x7d5b3a,0,.82)
  function mount(parent,shape,mat,x,y,z){
    const obj=new T.Mesh(shape,mat)
    obj.position.set(x,y,z);parent.add(obj);return obj
  }
  function cube(root,mat,x,y,z,w,h,d,b=.003){
    return mount(root,box(w,h,d,Math.min(b,w*.42,h*.42,d*.42)),mat,x,y,z)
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
  // What leans back over a table is held by a stay with a wheel, which runs along the
  // table while it rises. parent: hinged along its lower edge, 'half' below its middle.
  const stays=[],WHEEL=.935
  function prop(parent,edge,half,y,z,long){
    cube(parent,metal,0,y+.026,z+.008,.09,.062,.005,.001)
    for(const s of [-1,1])ring(parent,black,s*.03,y+.04,z+.005,.0045,.003,12)
    const stay=new T.Group()
    stay.position.set(0,y,z);parent.add(stay);stays.push(stay)
    cube(stay,metal,0,.013-long/2,0,.026,long-.03,.006,.002)
    for(const s of [-1,1])cube(stay,metal,s*.0165,.008-long,0,.004,.034,.016,.001)
    for(const [mat,at,r,wide] of [[metal,0,.0075,.074],[rubber,-long,.011,.028]])
      ring(stay,mat,0,at,0,r,wide,16).rotation.set(0,0,Math.PI/2)
    return ()=>{
      const lean=parent.rotation.x
      stay.rotation.x=Math.acos((edge-WHEEL+(half+y)*Math.cos(lean)-z*Math.sin(lean))/long)-lean
    }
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
  // Its back comes off with six screws. The cable goes down through the table.
  cube(cabinet,black,0,.012,-.1105,.86,.35,.005,.0012)
  for(const x of [-.41,0,.41])for(const y of [-.145,.169])ring(cabinet,metal,x,y,-.1135,.0065,.004,12)
  for(let n=0;n<9;n++)cube(cabinet,enamel,-.17,-.075+n*.022,-.1155,.36,.011,.008,.002).rotation.x=.5
  cube(cabinet,metal,.26,-.08,-.1145,.17,.1,.005,.0012)
  for(const x of [.215,.305])ring(cabinet,brass,x,-.08,-.121,.016,.012,20)
  ring(cabinet,rubber,.215,-.08,-.129,.0105,.006,16);ring(cabinet,rubber,.305,-.08,-.134,.0125,.032,16)
  const drop=[[.305,-.08,-.145],[.305,-.078,-.2],[.303,-.09,-.29],[.3,-.1235,-.327],[.3,-.165,-.339]]
  mount(cabinet,new T.TubeGeometry(new T.CatmullRomCurve3(drop.map(p=>new T.Vector3(...p))),14,.0045,6),rubber,0,0,0)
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
  const shades=[]
  for(let i=0;i<roll.attributes.position.count;i++){
    const [r,z]=profile[i%profile.length]
    const k=r<=5||z===179&&r<20?.17:z===137?.45:1
    shades.push(k,k,k)
  }
  roll.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  const guides=new T.InstancedMesh(roll,metal,4)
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
  footing.push(cube(panel,brass,2.36,.897,1.93,1.13,.008,.012),ring(panel,brass,2.66,.926,1.2,.015,.005,20))
  footing.at(-1).rotation.x=0
  // Slide two contact sheets onto the lit centre. Keep the entire original
  // frames visible and fixed to the plate as they travel.
  const prints=[],swing=[]
  for(const [i,texture] of [media.portrait,media.shadow].entries()){
    const side=i?1:-1
    const mount=new T.Group()
    mount.position.set(4.97+side*.79,1.21,-1.72)
    mount.rotation.x=-.82
    panel.add(mount)
    cube(mount,black,0,0,0,.851,.906,.053,.017)
    // A paper print on a card, under a sheet of glass that six clips hold.
    cube(mount,card,0,0,.026,.801,.856,.012)
    cube(mount,paper,0,0,.0327,.780,.816,.0014,.0003)
    for(const s of [-1,1]){
      cube(mount,pane,s*.4015,0,.0355,.0035,.859,.006,.001)
      cube(mount,pane,0,s*.4275,.0355,.8,.0035,.006,.001)
      for(const [x,y,w,h] of [[s*.409,.24,.026,.052],[s*.409,-.24,.026,.052],[s*.24,.437,.052,.026]]){
        cube(mount,metal,x,y,.0355,w,h,.014,.003)
        ring(mount,black,x+(h>w?s*.005:0),y+(h>w?0:.005),.0435,.0045,.003,12)
      }
    }
    const image=active('compare',flat(mount,texture,0,0,.034,.764,.8))
    cleared(image.material)
    inscription(mount,[i?'AS11–40–5906   /   SHADOW':'AS11–40–5903   /   VISOR'],.72,.052,[0,-.401,.042])
    for(const y of [-.3,.3]){
      cube(mount,pine,0,y,-.031,.77,.055,.011)
      for(const s of [-1,1])ring(mount,brass,s*.35,y,-.037,.0065,.003,12)
    }
    swing.push(prop(mount,.945,.453,.08,-.0365,.56))
    prints.push(mount)
  }
  // Both stand in one channel, and slide in it.
  cube(panel,metal,4.97,.92475,-1.3635,2.5,.0015,.072,.0002)
  cube(panel,metal,4.97,.942,-1.3295,2.5,.036,.003,.0008)
  cube(panel,metal,4.97,.931,-1.3985,2.5,.014,.003,.0008)
  for(const s of [-1,1])cube(panel,metal,4.97+s*1.2485,.942,-1.364,.003,.036,.068,.0008)
  cube(panel,brass,4.97,.88,-1.24,1.58,.087,.018)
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
    // Two sheets, and the lower one lies a little askew.
    cube(page,paper,0,0,.0249,aspect*1.065+.003,1.068,.0017,.0004)
    cube(page,paper,.004,-.003,.0243,aspect*1.065+.004,1.068,.0011,.0004).rotation.z=.006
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
    swing.push(prop(page,.952,.552,-.12,-.034,.45))
    papers.push(page);sheets.push(leaf)
  }
  const large=active('portrait',flat(panel,media.portrait,4.38,2.858,-6.36,4.69,4.904))
  cleared(large.material)
  // The paper of the big photograph is thicker than a line.
  for(const s of [-1,1])cube(panel,paper,4.38+s*2.349,2.858,-6.3597,.008,4.9,.0036,.001)
  // The magnifier leaves when this photograph opens: 0 in use, 1 gone. So close it would fill
  // the whole view, so it leaves as well while the Moon is still on its way.
  let away=0,aside=0
  const {map:lettering,pen,slots:[,,,credit,slate]}=signs(panel,SIGNS(media.filmCredit))
  const pt=slate.wide/1024
  function filmTitle(subject){
    pen.fillStyle='#151619';pen.fillRect(0,slate.top,slate.wide,slate.tall)
    pen.font='bold '+26*pt+'px Menlo,monospace';pen.textBaseline='middle'
    pen.textAlign='left';pen.fillStyle='#ffdf9e'
    pen.fillText(subject,19*pt,slate.top+17*pt,430*pt)
    pen.textAlign='right';pen.fillStyle='#e7dbc9'
    pen.fillText('FILM AND RADIO RUN SEPARATELY',1006*pt,slate.top+17*pt,528*pt)
    lettering.needsUpdate=true
  }
  filmTitle('SURFACE   /   LATER')
  function identify(content,subject){
    filmTitle(subject)
    const h=credit.tall/(content.length+.45)
    pen.fillStyle='#1b1916';pen.fillRect(0,credit.top,credit.wide,credit.tall)
    pen.font='600 '+h*.76+'px Menlo,monospace';pen.textAlign='center'
    pen.fillStyle='#f1dcad'
    content.forEach((text,i)=>pen.fillText(text,credit.wide/2,credit.top+(i+.73)*h,credit.wide*.957))
    lettering.needsUpdate=true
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
    cleared(new T.MeshBasicMaterial({map:lensTex})),0,0,.019))
  band(glass,black,0,0,0,.553,.048)
  band(glass,brass,0,0,.033,.542,.019)
  band(glass,metal,0,0,.035,.511,.008)
  const strike=interval(panel,actions.recordings,{cube,brass,metal,enamel,black}),rail=panel.children.at(-1)
  const hub=glass.position.x,SIZE=1.36
  // The two pulleys run along the rail together, and so do the two wires.
  const carriage=new T.Group(),wires=new T.Group()
  panel.add(carriage,wires)
  for(const sign of [-1,1]){
    const x=.42*SIZE*sign
    cube(wires,metal,x,0,0,.012,1,.012,.001)
    cube(carriage,brass,x,5.536,-6.237,.064,.12,.078)
    ring(carriage,metal,x,5.528,-6.193,.062,.046)
    cube(glass,brass,.42*sign,.356,-.022,.084,.127,.069,.009)
    ring(glass,metal,.42*sign,.373,.026,.024,.038,24)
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
    aside+=(beside(camera.position)-aside)*(live.reduced?1:1-Math.exp(-dt*9))
    const gone=Math.max(away,aside)
    movement.portrait=reading.lens*(1-gone)
    glass.visible=gone<.98
    wires.visible=glass.visible
    marker.visible=reading.tab!==0||target.paper0+target.paper1>0
    marker.position.x=-4.37+.501*reading.tab
    const end=live.revealed?1:0
    if(flip!==end){
      flip=live.reduced?end:Math.max(0,Math.min(1,flip+(end?dt:-dt)/.36))
      leaf.rotation.x=Math.PI*flip*flip*(3-2*flip)
      reverse.visible=flip>0
    }
    const running=live.playing&&live.deck
    if(running&&!live.reduced)spin+=dt
    for(const roll of spools)roll.rotation.z=spin*roll.userData.rate
    sourceMeter(dt,running?live.signal:null,live.reduced)
    chart(running,live.signal,live.reduced,flip>0)
    pilot.color.setHex(running?0xffbe45:last==='tape'?0xe89348:0x9e4427)
    strike(live.turn,live.playing,live.rail)
    glass.position.x=hub+reading.offset
    glass.scale.setScalar(SIZE)
    glass.position.y=4.43-2.381*movement.portrait
    glass.position.z=-6.245+.17*movement.portrait
    aim(dt,camera,live.reduced)
    if(look.on>.001){
      glass.position.x+=(look.x-glass.position.x)*look.on
      glass.position.y+=(Math.min(4.74,look.y)-glass.position.y)*look.on
    }
    const top=glass.position.y+.372*SIZE,dy=5.528-top,dz=-6.193-glass.position.z
    carriage.position.x=glass.position.x
    wires.position.set(glass.position.x,top+dy*.5,glass.position.z+dz*.5)
    wires.scale.y=Math.hypot(dy,dz);wires.rotation.x=Math.atan2(dz,dy)
    large.material.color.setScalar(lamp(Math.hypot(camera.position.x-4.38,camera.position.z+6.36)))
    lens.material.color.copy(large.material.color)
    for(let i=0;i<2;i++){
      papers[i].rotation.x=i?reading.right:reading.left
      papers[i].position.y=.952+.552*Math.cos(papers[i].rotation.x)
      sheets[i].material.color.setHex(0xe4d5b7).multiplyScalar(1-1.7*reading.drop)
      papers[i].position.z=-3.217+.552*Math.sin(papers[i].rotation.x)
      prints[i].position.x=4.97+(i?1:-1)*(.79-.355*movement.compare)
      prints[i].rotation.x=-.82+.62*movement.compare
      prints[i].position.y=.945+.453*Math.cos(prints[i].rotation.x)
      prints[i].position.z=-1.365+.453*Math.sin(prints[i].rotation.x)
    }
    for(const hold of swing)hold()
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
  reverse.visible=false
  // The two cursors on the interval slide, and are the only parts with parts.
  const needle=cabinet.getObjectByName('Source peak'),cursors=rail.children.filter(o=>o.children.length)
  gather(cabinet,[...spools,needle])
  const slides=[leaf,glass,marker,carriage,wires,...prints,...stays,...papers,...cursors]
  gather(panel,slides)
  for(const part of [needle,...slides])gather(part,stays)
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
