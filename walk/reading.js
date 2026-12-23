// Counterweighted reading stand. Metres, radians, seconds.
// Entry and release use the same floor position as the visitor.
import {brush,shining} from './shadow-lamps.js'
const DESK=-4.37
const REST=-.98
const FLAT=-1.22
const DROP=.34
const TAPE_DROP=.51
const ROD=1.032

// The hysteresis band separates a grazing pass from a return to a desk.
function station(x,z,near,leave){
  let away=true
  return {step(p){
    away=Math.hypot(p.x-x,p.z-z)>(away?near:leave)
    return away
  }}
}

// Exact, critically damped step. The two stages never leave the mechanical
// end stops, even if a visitor reverses a partially completed stroke.
function spring(x,rate){
  let u=x
  return (goal,dt,reduced)=>{
    if(reduced||Math.max(Math.abs(x-goal),Math.abs(u-goal))<1e-6)return u=x=goal
    const h=rate*dt,k=Math.exp(-h)
    x=goal+k*(x-goal+h*(u-goal))
    u=goal+k*(u-goal)
    return x
  }
}

export function reader(){
  const rack=station(DESK,-3.72,1.76,1.92)
  const visor=station(4.38,-6.36,3.68,4.19)
  const left=spring(FLAT,15),right=spring(FLAT,15)
  const slide=spring(0,5.2),flag=spring(0,12)
  const state={left:FLAT,right:FLAT,drop:DROP,lens:0,offset:1.564,tab:0}
  return {
    step(position,selection,dt,reduced){
      const folded=rack.step(position),stowed=visor.step(position)
      state.left=left(folded?FLAT:REST+.70*selection.paper0,dt,reduced)
      state.right=right(folded?FLAT:REST+.70*selection.paper1,dt,reduced)
      const highest=Math.max(state.left,state.right)
      state.drop=DROP*Math.max(0,(REST-highest)/(REST-FLAT))
      state.tab=flag(selection.paper1-selection.paper0,dt,reduced)
      // Park the previously selected lens one stop lower on the right.
      state.lens=slide(selection.portrait*(stowed?.21:1),dt,reduced)
      const travel=Math.max(0,(state.lens-.21)/.79)
      state.offset=1.564*(1-travel*travel*(3-2*travel))
      return state
    }
  }
}

function tape(b){
  const [x,y,z]=b.p
  if(b.name==='Tape inspection'||b.name==='Tape hood')
    return {...b,p:[x,y-TAPE_DROP,z]}
  if(b.name==='Tape bracket'){
    // Brackets meet the underside of the cover outside its luminous face.
    const h=1.799-TAPE_DROP-.924
    return {...b,p:[x,.924+h/2,.935],d:[.026,h,.029]}
  }
  return b
}

export function worktops(layout){
  const parts=layout.parts.filter(b=>!['Paper inspection','Paper hood','Paper bracket'].includes(b.name)).map(tape)
  const emitters=layout.emitters.filter(b=>b.name!=='Paper inspection').map(tape)
  const support=(p,d,mat)=>parts.push({name:'Stand bearing',mat,p,d,edge:.003})
  support([2.36,1.796-TAPE_DROP,1.003],[.837,.012,.057],'iron')
  support([DESK,.920,-3.169],[1.907,.012,.014],'steel')
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const x=DESK+side*.501+end*.478
      support([x,.937,-3.217],[.022,.031,.065],'bronze')
      support([x,.952,-3.217],[.022,.034,.036],'iron')
      support([x-end*.009,.952,-3.217],[.034,.014,.014],'steel')
    }
    // Two hinged lids rest on resilient stops. Height matches the
    // underside at the front of a 34 mm pad, allowing 1 mm compression.
    const stopZ=-3.95
    const y=.952+(.024+(stopZ+.017+3.217)*Math.cos(FLAT))/Math.sin(FLAT)+.001
    for(const end of [-1,1]){
      const x=DESK+side*.501+end*.36
      support([x,.933,stopZ],[.078,.018,.067],'bronze')
      support([x,(.942+y-.026)/2,stopZ],[.031,y-.026-.942,.031],'steel')
      support([x,y-.019,stopZ],[.055,.014,.044],'bronze')
      support([x,y-.006,stopZ],[.048,.012,.034],'soot')
    }
    const foot=DESK+ROD*side
    const seat=(y,d,mat)=>support([foot,y,-4.032],d,mat)
    seat(.642,[.046,.634,.046],'iron')
    seat(.939,[.087,.030,.078],'bronze')
    seat(.963,[.055,.012,.055],'steel')
    for(const s of [-1,1])seat(.348+s*.011,[.054,.007,.054],'bronze')
  }
  return {...layout,parts,emitters}
}

// The moving shafts retract inside fixed floor-side sleeves. Merge the
// cap, channels and moving rods once. Keep the tube on its own dimmer.
export function light(T,Box,merge,scene,point){
  const fixed=scene.children.find(o=>o.name==='iron').material
  const parts=[]
  const block=(x,y,z,w,h,d,r=.003)=>parts.push(new Box(w,h,d,1,r).translate(x,y,z))
  block(0,0,0,1.3664,.078,.153,.012)
  block(0,-.042,0,1.31,.012,.057)
  // Lips in front and behind. Whoever reads sees the light and not the tubes.
  block(0,-.058,.0735,1.36,.076,.005,.001);block(0,-.0515,-.0735,1.36,.063,.005,.001)
  for(const s of [-1,1])block(s*.33-.33,-.060,0,.012,.034,.03)
  for(const s of [-1,1]){
    const x=s*ROD
    block(x,-.456,.045,.026,.906,.026)
    block(s*.851,-.012,.045,.373,.034,.032)
    block(x,-.027,.045,.054,.075,.051)
    block(s*.675,-.031,0,.024,.140,.147)
    block(s*.6525,-.062,0,.022,.04,.032)
  }
  const hood=new T.Mesh(merge(parts),fixed)
  hood.name='Reading hood'
  const {tube,leaf,finish}=brush(),warm=[1,.825,.546]
  for(const s of [-1,1])tube([s*.33,-.066,0],'x',.63,.013,warm)
  // The inside of the hood is white.
  const white=k=>warm.map(v=>v*k)
  leaf([[-.66,-.049,-.07],[.66,-.049,-.07],[.66,-.049,.07],[-.66,-.049,.07]],[.5,.5,.5,.5].map(white))
  leaf([[-.66,-.049,-.0705],[.66,-.049,-.0705],[.66,-.082,-.0705],[-.66,-.082,-.0705]],[.62,.62,.34,.34].map(white))
  const lamp=new T.Mesh(finish(),shining())
  hood.add(lamp)
  scene.add(hood)
  let current
  return drop=>{
    if(drop===current)return
    current=drop
    const k=drop/DROP
    hood.position.set(DESK,1.838-drop,-4.077)
    lamp.material.color.setScalar(1-.71*k)
    point.position.y=1.66-drop
    point.intensity=1.27*(1-.77*k)
  }
}
