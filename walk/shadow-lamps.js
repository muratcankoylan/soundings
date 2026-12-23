// The lamps of Shadow as things that somebody hung up: tubes in holders, a lip
// that hides them from whoever does not stand below, and a pipe for the cable.
// Metres. The parts in room.json say where a lamp is and what it lights.
import * as T from 'three'
import {LAMP,PAINTED} from './develop.js'

const AXES={x:[1,0,0],y:[0,1,0],z:[0,0,1]}
// row: tubes in a line. down: how far below the lamp's own place they hang.
const kinds={
  'Reading light':{row:2,length:1.4,r:.019,down:.031,level:.7},
  'Side threshold':{row:2,length:1.42,r:.019,down:.004,level:.8},
  'Door head':{row:2,length:1.36,r:.012,down:0,level:.7},
  'Door edge':{row:3,length:1.01,r:.011,down:0,level:.58},
  'Tape inspection':{row:1,length:.77,r:.013,down:0,level:1},
  'Light table inspection':{row:2,length:.69,r:.013,down:0,level:1}
}
const lengthwise=d=>d[0]>=d[1]&&d[0]>=d[2]?'x':d[1]>d[2]?'y':'z'

// White where it is hot, and the colour of its light where the glass goes dark.
const hot=rgb=>rgb.map(v=>v**.25)
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function burn(t){
  const s=Math.sin(Math.PI*Math.min(1,Math.max(0,t)))
  return Math.min(1,(1.9*s)**.8)*(.8+.2*s)
}

// Frosted glass shines by itself, also where it meets the floor. develop.js puts no
// shade on whatever has this alpha.
const CLEAN=1000
// Without blending, so that the alpha arrives there.
export const shining=()=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,blending:T.NoBlending})

// Points and colours of everything that gives light or is painted white beside it.
export function brush(){
  const at=[],ink=[]
  const corner=(p,c,mark)=>{at.push(...p);ink.push(...c,mark)}
  // Four corners in a round, each with its own light. Its shade is in there already.
  function leaf(points,light,mark=PAINTED){
    for(const i of [0,1,2,0,2,3])corner(points[i],light[i],mark)
  }
  function tube(centre,axis,length,r,rgb,level=1){
    const u=AXES[axis],v=axis==='y'?AXES.x:AXES.y,w=axis==='z'?AXES.x:axis==='x'?AXES.z:AXES.z
    const steps=[0,.015,.05,.12,.27,.5,.73,.88,.95,.985,1],sides=6
    const point=(t,k)=>{
      const a=k*Math.PI*2/sides,c=Math.cos(a)*r,s=Math.sin(a)*r,h=(t-.5)*length
      return centre.map((q,i)=>q+u[i]*h+v[i]*c+w[i]*s)
    }
    const light=t=>mix(rgb.map(q=>q*.32),hot(rgb).map(q=>q*LAMP),burn(t)).map(q=>q*level)
    for(let i=1;i<steps.length;i++){
      const a=steps[i-1],b=steps[i],A=light(a),B=light(b)
      for(let k=0;k<sides;k++)leaf([point(a,k),point(b,k),point(b,k+1),point(a,k+1)],[A,B,B,A],1)
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(at,3))
    g.setAttribute('color',new T.Float32BufferAttribute(ink,4))
    return g
  }
  return {leaf,tube,finish}
}

// Where the tubes of one lamp are: their middles, along the lamp's own axis.
export function row(lamp){
  const kind=kinds[lamp.name]
  if(!kind)return null
  const axis=lengthwise(lamp.d),step=lamp.d[axis==='x'?0:axis==='y'?1:2]/kind.row
  const seats=Array.from({length:kind.row},(_,i)=>{
    const p=lamp.p.map((v,k)=>v+AXES[axis][k]*(i-(kind.row-1)/2)*step)
    p[1]-=kind.down
    return p
  })
  return {...kind,axis,step,seats}
}

export function glow(lamps){
  const {leaf,tube,finish}=brush()
  for(const lamp of lamps){
    const kind=row(lamp),[x,y,z]=lamp.p,[w,h,d]=lamp.d,rgb=lamp.rgb
    // White enamel in the light of its own lamp stays below paper white.
    const lit=k=>hot(rgb).map((v,i)=>v*(.6+.4*rgb[i])*k)
    if(kind)for(const seat of kind.seats)tube(seat,kind.axis,kind.length,kind.r,rgb,kind.level)
    if(lamp.name==='Reading light'){
      // Brighter over the middle of a tube than over the holders.
      const stops=[-1,-.86,-.5,-.14,0,.14,.5,.86,1],shine=[.2,.42,.52,.42,.26,.42,.52,.42,.2]
      const top=y+.0075,low=y-.112,side=.1375
      for(let i=1;i<stops.length;i++){
        const a=x+stops[i-1]*1.525,b=x+stops[i]*1.525,p=shine[i-1],q=shine[i]
        for(const s of [-1,1]){
          leaf([[a,top,z],[b,top,z],[b,top,z+s*side],[a,top,z+s*side]],[lit(p),lit(q),lit(q*.62),lit(p*.62)])
          leaf([[a,top,z+s*side],[b,top,z+s*side],[b,low,z+s*side],[a,low,z+s*side]],[lit(p*.78),lit(q*.78),lit(q*.34),lit(p*.34)])
        }
      }
      for(const s of [-1,1])leaf([[x+s*1.527,top,z-side],[x+s*1.527,top,z+side],[x+s*1.527,low,z+side],[x+s*1.527,low,z-side]],[lit(.4),lit(.4),lit(.2),lit(.2)])
      // Blades across the slot, so that nobody looks along a bare tube.
      for(let i=-3;i<=3;i++){
        const at=x+i*.4
        leaf([[at,y-.052,z-side],[at,y-.052,z+side],[at,low+.004,z+side],[at,low+.004,z-side]],[lit(.45),lit(.45),lit(.22),lit(.22)])
      }
    }
    if(lamp.name==='Side threshold'){
      const s=Math.sign(x)
      leaf([[x-.054,y+.0245,z-d/2],[x+.054,y+.0245,z-d/2],[x+.054,y+.0245,z+d/2],[x-.054,y+.0245,z+d/2]],[lit(.3),lit(.3),lit(.3),lit(.3)])
      // The back of the trough, as it is seen from the room.
      for(const [a,b] of [[-1,0],[0,1]])for(const [t,u,p,q] of [[0,.5,.24,.66],[.5,1,.66,.24]]){
        const from=z+(a+t*(b-a))*d/2,to=z+(a+u*(b-a))*d/2,at=x+s*.054
        leaf([[at,y+.0245,from],[at,y+.0245,to],[at,y-.05,to],[at,y-.05,from]],[lit(p),lit(q),lit(q*.6),lit(p*.6)])
      }
    }
    if(lamp.name==='Door edge'){
      const at=x+Math.sign(x)*.0115
      for(const [,b] of kind.seats)for(const s of [-1,1])
        leaf([[at,b,z-.029],[at,b,z+.029],[at,b+s*kind.step/2,z+.029],[at,b+s*kind.step/2,z-.029]],[lit(.42),lit(.42),lit(.14),lit(.14)])
    }
    if(lamp.name==='Door head')leaf([[x-w/2,y+.0085,z-d/2],[x+w/2,y+.0085,z-d/2],[x+w/2,y+.0085,z+d/2],[x-w/2,y+.0085,z+d/2]],[lit(.4),lit(.4),lit(.4),lit(.4)])
    if(lamp.name.endsWith(' inspection')){
      const top=y+.0145,low=y-.021
      leaf([[x-w/2,top,z-.071],[x+w/2,top,z-.071],[x+w/2,top,z+.071],[x-w/2,top,z+.071]],[lit(.5),lit(.5),lit(.5),lit(.5)])
      leaf([[x-w/2,top,z-.0715],[x+w/2,top,z-.0715],[x+w/2,low,z-.0715],[x-w/2,low,z-.0715]],[lit(.62),lit(.62),lit(.36),lit(.36)])
    }
    if(lamp.name==='Floor wash'){
      // Five tubes lie behind the lip. Frosted glass closes the gap below it, and has
      // the colour that it throws on the boards.
      const at=-5.9155,n=5,deep=k=>rgb.map(v=>k*v**.8)
      for(let i=0;i<n;i++)for(const [t,u,p,q] of [[0,.5,.6,1],[.5,1,1,.6]]){
        const a=x-w/2+(i+t)*w/n,b=x-w/2+(i+u)*w/n
        leaf([[a,.002,at],[b,.002,at],[b,.0885,at],[a,.0885,at]],[deep(p*.09),deep(q*.09),deep(q*.36),deep(p*.36)],CLEAN)
      }
    }
  }
  return finish()
}

// Sheet metal, holders and pipes, for the iron, steel and bronze of the room.
export function fixtures(layout,{place,shim,stud,iron,steel,bronze}){
  // A straight piece of pipe along one axis, at the two other places a and b.
  const pipe=(mat,axis,from,to,a,b,r=.011)=>{
    const g=new T.CylinderGeometry(r,r,Math.abs(to-from),8,1,true),m=(from+to)/2
    if(axis==='x')place(mat,g.rotateZ(Math.PI/2),m,a,b)
    if(axis==='y')place(mat,g,a,m,b)
    if(axis==='z')place(mat,g.rotateX(Math.PI/2),a,b,m)
  }
  const named=name=>layout.parts.filter(b=>b.name===name)
  for(const lamp of layout.emitters){
    const kind=row(lamp),[x,y,z]=lamp.p,[w,h,d]=lamp.d,s=Math.sign(x)
    if(kind){
      const {axis,r,seats,length,step}=kind
      const block=axis==='x'?[.022,r*2.9,r*2.3]:axis==='y'?[r*2.3,.022,r*2.3]:[r*2.3,r*2.9,.022]
      const u=AXES[axis],end=seat=>[-1,1].map(e=>seat.map((v,i)=>v+u[i]*e*length/2))
      for(const seat of seats)for(const p of end(seat)){
        const out=p.map((v,i)=>v+u[i]*Math.sign(p[i]-seat[i])*.011)
        shim(steel,...out,...block)
        stud(steel,...p,r*1.06,.018,axis)
      }
      // One holder carries two tubes.
      for(let i=1;i<seats.length;i++)shim(iron,...seats[i].map((v,k)=>v-u[k]*step/2),...block.map((v,k)=>u[k]?Math.max(.012,step-length-.04):v*.7))
    }
    if(lamp.name==='Reading light'){
      for(const e of [-1,1]){
        shim(iron,x,y-.049,z+e*.1425,3.07,.13,.007)
        shim(steel,x,y-.114,z+e*.1425,3.07,.01,.015)
        shim(iron,x+e*1.532,y-.049,z,.007,.13,.285)
        shim(steel,x+e*1.532,y-.114,z,.015,.01,.292)
      }
      // The cable leaves by the nearer end and drops into the tray beside it.
      const outer=Math.abs(x)>5,tray=(outer?7.24:1.88)*s,cap=x+(outer?1:-1)*s*1.56
      pipe(iron,'x',cap,tray,y+.129,z+.09)
      pipe(iron,'y',y+.129,y+.09,tray,z+.09)
      stud(bronze,cap-(cap-tray)*.03,y+.129,z+.09,.018,.022,'x')
      stud(bronze,tray,y+.129,z+.09,.017,.03,'x')
    }
    if(lamp.name==='Side threshold'){
      shim(iron,x-s*.068,y-.013,z,.006,.086,d+.05)
      for(const e of [-1,1])shim(iron,x,y-.01,z+e*(d/2+.02),.14,.08,.006)
    }
    if(lamp.name==='Door head')shim(iron,x,y-.012,z+d/2+.006,w,.05,.006)
    if(lamp.name.endsWith(' inspection')){
      const hood=named(lamp.name.replace('inspection','hood'))[0]
      if(!hood)continue
      const low=hood.p[1]-hood.d[1]/2
      for(const e of [-1,1]){
        // The far lip is shorter, so that nobody in front of it sees its dark inside.
        const tall=e>0?.080:.067
        shim(iron,x,low+.020-tall/2,z+e*.0745,hood.d[0],tall,.005)
        shim(iron,x+e*(hood.d[0]/2-.0025),low-.020,z,.006,.080,.144)
      }
    }
    if(lamp.name==='Floor wash'){
      shim(iron,x,.126,-5.9145,w,.078,.005)
      // Shoes meet a flat iron on the boards and not the glass.
      shim(iron,x,.004,-5.8735,w,.008,.083)
      for(let i=-3;i<=3;i++)stud(steel,x+i*w/6.5,.0085,-5.86,.008,.004,'y')
    }
    if(lamp.name.endsWith(' service')){
      // The strip shines on the boards and never into an eye.
      for(const e of [-1,1])shim(iron,x,.117,z+e*.0645,w+.2,.066,.005)
      // From the channel into a brass plate in the floor.
      const at=x-w/2+.02
      shim(bronze,at,.003,z+.15,.104,.006,.104)
      for(const e of [-1,1])stud(steel,at+e*.038,.0068,z+.15+e*.038,.007,.003,'y')
      pipe(iron,'y',0,.17,at,z+.15,.009)
      pipe(iron,'z',z+.05,z+.158,at,.17,.009)
      stud(bronze,at,.014,z+.15,.017,.018,'y')
    }
  }
  // The cable of a table lamp runs down behind its bracket.
  for(const name of ['Tape','Light table'])for(const b of named(name+' bracket').slice(0,1)){
    const low=.924,top=b.p[1]+b.d[1]/2
    pipe(iron,'y',low,top,b.p[0],b.p[2]-.022,.0045)
    stud(bronze,b.p[0],low+.004,b.p[2]-.022,.013,.009,'y')
    for(const k of [.25,.75])shim(bronze,b.p[0],low+(top-low)*k,b.p[2]-.012,.03,.014,.032)
  }
  // Each wall lamp hangs on a pipe from the next column, in front of the fins.
  const columns=named('Column')
  for(const b of named('Wall shade')){
    const [x,,z]=b.p,s=Math.sign(x)
    const near=columns.filter(c=>c.p[0]*x>0).reduce((a,c)=>Math.abs(c.p[2]-z)<Math.abs(a.p[2]-z)?c:a)
    const to=near.p[2]-Math.sign(near.p[2]-z)*.16,at=1.7
    pipe(iron,'z',z,to,s*7.8,at)
    stud(bronze,s*7.8,at,to-Math.sign(to-z)*.012,.02,.024,'z')
    pipe(iron,'y',at,1.62,s*7.8,z)
    stud(bronze,s*7.8,at,z,.018,.034,'y')
    for(const fin of named('Acoustic fin'))
      if(fin.p[0]*x>0&&(fin.p[2]-z)*(fin.p[2]-to)<0)shim(bronze,s*7.806,at,fin.p[2],.034,.044,.026)
  }
}
