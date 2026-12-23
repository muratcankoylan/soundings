// Where the visitor put Eagle down themselves. The ring that they saw through the
// window stays on the ground, closed if the legs held and broken if they did not. A
// rod in its middle can be seen from afar. All of it belongs to the museum, so it
// throws no shadow.
import {clamp,ours} from './frame.js'
import {FEET} from './landing.js'

const STORE='soundings.landing',RADIUS=4.9,HIGH=1.1
// Short enough for a link: centimetres from the place of the real Eagle, centimetres
// a second down and across, seconds to spare, and whether it stood.
const SHAPE=/^(-?\d{1,6})_(-?\d{1,6})_(\d{1,5})_(\d{1,5})_(\d{1,3})_([01])$/
export const pack=r=>[r.x*100,r.z*100,r.down*100,r.over*100,r.left,r.good?1:0].map(v=>Math.round(v)).join('_')
// What the ride can do at its worst, in metres a second and seconds, and what the legs
// can bear: see LIMITS in pilot.js, which is loaded only with the ride. A link that
// claims more was not flown.
const WORST={down:10,over:120,left:160},LEGS={down:10*FEET+.01,over:4*FEET+.01}
export function unpack(text){
  const m=SHAPE.exec(String(text??''));if(!m)return null
  const [x,z,down,over,left,good]=m.slice(1).map(Number),r={x:x/100,z:z/100,down:down/100,over:over/100,left,good:!!good}
  const {down:sink,over:drift}=good?LEGS:WORST
  return r.down<=sink&&r.over<=drift&&left<=WORST.left?r:null
}
const some=(n,one)=>n+' '+one+(n===1?'':'s')
// The same words for the visitor's own and for that of somebody who sent a link.
export function line(r,mine=true){
  const far=Math.round(Math.hypot(r.x,r.z)),speed=v=>(v/FEET).toFixed(1)
  const from=far<9?'right where Eagle stood':some(far,'metre')+' from where Eagle stood'
  return `${mine?'You':'Somebody who sent you here'} ${r.good?'put Eagle down':'came down too hard, or on bad ground,'} ${from}: ${speed(r.down)} feet a second down and ${speed(r.over)} across, with ${some(r.left,'second')} to spare.`
}

export function createLandfall({T,parent,ground,matter,storage=null,guest=''}){
  const paint=new T.MeshBasicMaterial({color:new T.Color(.105,.054,.016),side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
  const bronze=matter({color:new T.Color(.46,.29,.13),metalness:1,roughness:.36})
  const rod=new T.CylinderGeometry(.006,.006,HIGH+.12,6).translate(0,HIGH/2-.06,0),knob=new T.SphereGeometry(.034,12,8).translate(0,HIGH+.02,0)
  const marks=[]
  // A flat line that follows the ground, in twenty-four strokes or in twelve.
  function ring(r){
    const N=192,position=new Float32Array((N+1)*6),order=[],WIDE=.05
    for(let i=0;i<=N;i++){
      const a=i/N*2*Math.PI
      for(let k=0;k<2;k++){
        const d=RADIUS+(k?WIDE:-WIDE),x=r.x+Math.cos(a)*d,z=r.z+Math.sin(a)*d
        position.set([x,ground.height(x,z)+.022,z],(i*2+k)*3)
      }
      if(i<N&&(r.good||i%16<10))order.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)
    }
    const shape=new T.BufferGeometry()
    shape.setAttribute('position',new T.BufferAttribute(position,3));shape.setIndex(order);shape.computeBoundingSphere()
    return new T.Mesh(shape,paint)
  }
  function put(r,mine){
    const y=ground.height(r.x,r.z),group=new T.Group(),pole=[new T.Mesh(rod,bronze),new T.Mesh(knob,paint)]
    for(const o of pole)o.position.set(r.x,y,r.z)
    group.name=mine?'Where the visitor landed':'Where somebody else landed';group.add(ring(r),...pole);parent.add(ours(group))
    marks.push({r,mine,group,spot:{id:mine?'landed':'guest-landed',x:r.x,y:y+.4,z:r.z,r:1.4,name:mine?'Where you landed':'Where somebody landed',line:line(r,mine),
      source:'Calculated by the museum from the flight with the stick',kind:'reconstructed'}})
  }
  function drop(mine){
    const i=marks.findIndex(m=>m.mine===mine);if(i<0)return
    const [{group}]=marks.splice(i,1);parent.remove(group);group.children[0].geometry.dispose()
  }
  let own=null
  try{own=unpack(storage?.getItem(STORE))}catch{}
  if(own)put(own,true)
  const other=unpack(guest);if(other)put(other,false)
  return {
    // For the labels: see spots in world.js.
    part:{name:'landfall',get spots(){return marks.map(m=>m.spot)}},
    get own(){return own},
    // The newest that stood. One that broke is only shown until one has stood.
    note(r){
      if(!r||own?.good&&!r.good)return false
      own={x:r.x,z:r.z,down:r.down,over:r.over,left:clamp(Math.round(r.left),0,999),good:!!r.good}
      drop(true);put(own,true)
      try{storage?.setItem(STORE,pack(own))}catch{}
      return true
    },
    link:()=>own?pack(own):'',
    forget(){own=null;drop(true);try{storage?.removeItem(STORE)}catch{}},
    dispose(){drop(true);drop(false);rod.dispose();knob.dispose();paint.dispose();bronze.dispose()}
  }
}
