import * as T from 'three'
import {bank,plane,screen,fade,ink,label,paper,amber,mint} from './lab/stage.js'
import {doors} from './guide-doors.js'
import {doorPrint,fan} from './room-print.js'

// World coordinates. The ruler is a scale of printed mission time. Its
// spacing has no bearing on the rate at which a visitor crosses the hall.
const entry=7.8,exit=13.37,mid=(entry+exit)/2,span=exit-entry
const second=.182
export const zOf=i=>mid+(i-11.5)*second
export const reply=23
// Air-to-ground transcript, printed page 312 (scan 314). The reading request is condensed.
const events=[
  [0,'1202','CDR'],
  [2,'1202','LMP'],
  [18,'Reading requested','CDR'],
  [reply,'GO','CC']
]

function inscription(group,key,iron,brass){
  const {x,y,z,yaw,width,height}=doors[key]
  const dx=Math.round(Math.sin(yaw)),dz=Math.round(Math.cos(yaw))
  // Reuse the existing metal batches, including on the two east-west lintels.
  function mount(batch,w,h,d,depth){
    batch.push([dx?d:w,h,dx?w:d,x-dx*depth,y,z-dz*depth])
  }
  mount(brass,width+.074,height+.068,.096,.064)
  mount(iron,width+.02,height+.024,.027,.015)
  const scale=width<4?.6:1
  const face=screen(group,width,height,x,y,z,2020*scale,315*scale,c=>{
    c.scale(scale,scale)
    doorPrint(c,doors[key])
  })
  face.mesh.name=key
  face.mesh.rotation.y=yaw
}

function ruler(group,side){
  const width=4.96,px=3000
  const x=i=>px*(.5+side*(zOf(i)-mid)/width)
  // The answer stays off the wall until somebody has heard it, or asked.
  let sealed=false
  const draw=(c,w,h)=>{
    c.fillStyle='#111c1d';c.fillRect(0,0,w,h)
    label(c,'APOLLO 11     /     AIR TO GROUND     /     PRINTED TIME     /     102:38',w/2,65,53,mint,'center',w-140)
    c.fillStyle='#a78653';c.fillRect(30,119,w-60,2)
    for(let i=0;i<=23;i++){
      const key=events.find(e=>e[0]===i)
      if(key&&!(sealed&&i===reply)){
        const align=i===18?'center':x(i)<w/2?'left':'right'
        const [,text,role]=key
        label(c,text,x(i),207,64,paper,align,i===18?535:460,'Georgia,serif')
        label(c,role,x(i),272,31,mint,align)
      }
      label(c,':'+(30+i),x(i),356,key?54:36,key?amber:'#9daea5','center')
    }
  }
  const face=screen(group,width,.67,side*1.527,1.465,mid,px,405,draw)
  face.mesh.rotation.y=-side*Math.PI/2
  return value=>{
    if(sealed===value)return
    sealed=value
    face.paint(draw)
  }
}

// One bar of light across the floor for each printed second. A bar flares
// under a foot. Five of them can also count an answer down.
function rungs(group){
  const cv=document.createElement('canvas');cv.width=256;cv.height=64
  const c=cv.getContext('2d')
  const soft=c.createLinearGradient(0,0,0,64)
  for(const [at,v] of [[0,'#000'],[.3,'#1c1c1c'],[.44,'#777'],[.5,'#fff'],[.56,'#777'],[.7,'#1c1c1c'],[1,'#000']])soft.addColorStop(at,v)
  c.fillStyle=soft;c.fillRect(0,0,256,64)
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(2.86,.34).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,toneMapped:false,
      blending:T.AdditiveBlending}),24)
  mesh.name='Seconds underfoot';mesh.renderOrder=3;mesh.frustumCulled=false
  const m=new T.Matrix4(),tint=new T.Color(0xffc06a),shade=new T.Color()
  const now=new Float32Array(24),want=new Float32Array(24)
  for(let i=0;i<24;i++){mesh.setMatrixAt(i,m.makeTranslation(0,.021,zOf(i)));mesh.setColorAt(i,shade.setScalar(0))}
  mesh.visible=false
  group.add(mesh)
  return {
    hold(i,value){want[i]=value},
    flare(i){now[i]=Math.max(now[i],1)},
    clear(){want.fill(0)},
    levels:()=>Array.from(now),
    update(dt){
      let lit=false
      for(let i=0;i<24;i++){
        const to=want[i],before=now[i]
        // A light comes on at once and leaves slowly, like a filament.
        now[i]=to+(before-to)*Math.exp(-dt/(to>before?.05:.26))
        if(Math.abs(now[i]-to)<.004)now[i]=to
        if(now[i]!==before)mesh.setColorAt(i,shade.copy(tint).multiplyScalar(now[i]))
        lit||=now[i]>0
      }
      mesh.visible=lit
      if(lit)mesh.instanceColor.needsUpdate=true
    }
  }
}

export function passage(scene,kit,print){
  const group=new T.Group()
  group.name='Air to ground · 102:38:30–53'
  scene.add(group)
  const stone=[],brass=[],iron=[],light=[],dim=[],answer=[],faces=[]
  // Carry the gallery boards through both thresholds with the same grain
  // scale. A shallow sill covers the two underlying floor seams.
  const floor=plane(group,3.12,span,0,.005,mid,kit.oak)
  floor.rotation.x=-Math.PI/2
  const uv=floor.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3.12/41,uv.getY(i)*span/14)
  iron.push([3.32,.17,span,0,4.035,mid])
  for(const z of [entry+.055,exit-.055]){
    brass.push([3.12,.013,.108,0,.004,z])
    iron.push([3.12,.006,.009,0,.009,z])
  }
  for(const side of [-1,1]){
    // Keep the clear opening at ±1.56 m. The first receiver starts at
    // ±1.647 m and its housing projects into the first 20 cm of the reveal.
    stone.push([.078,3.95,span,side*1.599,1.975,mid])
    iron.push([.058,.39,span,side*1.535,.20,mid],
              [.047,.83,5.06,side*1.552,1.465,mid],
              [.062,.34,span,side*1.531,3.73,mid])
    for(const y of [.39,1.098,1.832,3.555]){
      brass.push([.052,.029,span,side*1.523,y,mid])
    }
    light.push([.017,.023,span-.12,side*1.501,.129,mid],
               [.032,.025,span-.18,side*1.49,3.61,mid])
    faces.push(ruler(group,side))
    for(let i=0;i<=23;i++){
      const z=zOf(i),marked=events.some(e=>e[0]===i)
      const length=marked ? .39 : i%5===0 ? .21 : .103
      const mark=i===reply?answer:marked?light:dim
      mark.push([length,.006,marked ? .019 : .011,side*(1.444-length/2),.007,z],
                [.055,marked ? .528 : .137,.013,side*1.5365,marked ? .820 : .996,z])
      if(marked){
        // The crossbeams stand over the code, repeat, request and reply.
        brass.push([.051,1.67,.046,side*1.538,2.696,z])
        ;(i===reply?answer:light).push([.021,1.66,.012,side*1.506,2.696,z])
      }
    }
    for(let i=0;i<31;i++){
      const z=mid+(i-15)*.164
      iron.push([.022,1.692,.029,side*1.551,2.697,z])
    }
  }
  for(let i=0;i<17;i++){
    iron.push([.06,.041,span-.02,(i-8)*.16,3.932,mid])
  }
  const glows=[]
  for(const [i] of events){
    const z=zOf(i)
    iron.push([3.107,.129,.195,0,3.85,z])
    brass.push([3.086,.028,.14,0,3.774,z])
    ;(i===reply?answer:light).push([2.91,.019,.063,0,3.752,z])
    const pool=fade(group,3.5,2.74,0,.016,z,0xffc271,.27)
    pool.rotation.x=-Math.PI/2
    if(i===reply)glows.push(pool)
    for(const sign of [-1,1]){
      const glow=fade(group,3.6,.65,0,3.736,z+sign*.09,0xffbf67,.19)
      if(sign<0)glow.rotation.y=Math.PI
      if(i===reply)glows.push(glow)
    }
  }
  for(const key of Object.keys(doors))inscription(group,key,iron,brass)
  for(const {x,y,z,yaw,width,height,stop} of [doors.doorStep,doors.doorPhotos]){
    const centre=y+height/2+.04+width/4
    const panel=screen(group,width,width/2,x,centre,z,1200,600,c=>fan(c,stop,print))
    panel.mesh.rotation.y=yaw
    panel.mesh.name=stop+' · transom'
    // The prints may still be on their way when the sign goes up. They fill the
    // fan bay by bay once they are here.
    const fill=n=>{
      panel.paint(c=>fan(c,stop,(c,i,...at)=>{if(i<n)print(c,i,...at)}))
      if(n<=1360)setTimeout(fill,50,n+80)
    }
    if(stop==='photographs')print.ready?.then(()=>fill(80),()=>{})
    const side=Math.sign(x)
    // Join the enamel to the masonry. The transoms are visible edge-on.
    iron.push([.106,width/2+.03,width+.034,x+side*.058,centre,z])
    brass.push([.036,.022,width+.034,x,centre+width/4,z])
    for(const s of [-1,1]){
      brass.push([.05,width/2,.014,x+side*.018,centre,z+s*(width/2+.009)])
    }
  }
  for(const {z,y,yaw,width} of [doors.doorLab,doors.fromLab]){
    const sign=Math.cos(yaw)
    const shoulder=Math.min(1.714,width/2-.04)
    // Shallow bronze shoulders carry the projecting sign back to the wall.
    for(const s of [-1,1]){
      iron.push([.08,3.96,.265,s*1.599,1.98,z-sign*.176])
      brass.push([.036,3.92,.052,s*1.59,1.96,z-sign*.041],
                 [.105,.263,.45,s*shoulder,y,z-sign*.3])
      light.push([.009,3.80,.026,s*1.567,1.99,z-sign*.03])
    }
  }
  // Clear the transcript above The Descent and the light ring in The First Step.
  for(const s of [-1,1]){
    brass.push([.072,.17,.23,s*1.155,3.58,-6.55],
               [.24,.15,.073,-9.45,3.3,3.6+s*1.21])
  }
  bank(group,kit.stone,stone)
  bank(group,kit.black,iron)
  bank(group,kit.brass,brass)
  bank(group,kit.strip,light)
  bank(group,ink('#aa9162'),dim)
  // The mark of the reply has its own lamp, so it can wait in the dark.
  const lamp=ink('#ffffff'),on=new T.Color(0xffda97),off=new T.Color(0x2b2519)
  lamp.color.copy(on)
  bank(group,lamp,answer)
  const levels=glows.map(g=>g.material.opacity),floorLights=rungs(group)
  let shown=1,sealed=false
  group.userData.marks={...floorLights,
    seal(value){
      if(sealed===value)return
      sealed=value
      for(const face of faces)face(value)
    },
    get sealed(){return sealed},
    update(dt){
      floorLights.update(dt)
      const to=sealed?0:1
      if(shown===to)return
      shown+=(to-shown)*(1-Math.exp(-dt/.22))
      if(Math.abs(shown-to)<.004)shown=to
      lamp.color.copy(off).lerp(on,shown)
      glows.forEach((g,i)=>{g.material.opacity=levels[i]*shown})
    }}
  return group
}
