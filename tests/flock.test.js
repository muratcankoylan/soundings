import assert from 'node:assert/strict'
import test from 'node:test'
import {flock} from '../walk/flock.js'

const N=1360,STEP=1/60,eye=[0,1.64,-20],ahead=[0,0,-1]
// A plain corridor. Eight rows of prints on each side and the large one at the end.
function corridor(){
  const places=[],rows=[]
  for(const s of [-1,1])for(let i=0;i<N/2;i++){
    places.push({p:{x:s*3,y:.62+i%8*.43,z:-1.4-Math.floor(i/8)*.52},n:{x:-s,y:0,z:0},width:.383})
    rows.push({w:1280,h:i%9?1280:960})
  }
  places.push({p:{x:0,y:3,z:-46},n:{x:0,y:0,z:1},width:7.89});rows.push({w:1280,h:1280})
  return {places,rows,edge:s=>s*3}
}
const near=new Uint16Array((N+1)*8),weight=new Uint8Array((N+1)*8).fill(90)
for(let i=0;i<=N;i++)for(let k=0;k<8;k++)near[i*8+k]=(i+k+1)%N
const book={near,weight,
  choose:p=>Array.from({length:N},(_,i)=>i).filter(i=>p[i]>=.25).sort((a,b)=>p[b]-p[a]).slice(0,14),
  closest:p=>p.indexOf(Math.max(...p.subarray(0,N)))}
function opinion(beliefs,feeling=false){
  const p=new Float32Array(N+1),told=new Map()
  for(const [i,v] of Object.entries(beliefs))p[i]=v
  return {p,told,feeling,settled:true,consult:()=>false,answer(row,yes){
    p[row]=yes?.98:.02;told.set(row,yes?[1,0]:[0,1])
    const hops=new Uint8Array(N+1).fill(255);hops[row]=0
    return hops
  }}
}
const room=options=>flock({...corridor(),book,...options})
const reach=(air,i,from=eye)=>Math.hypot(air.at[i*3]-from[0],air.at[i*3+1]-from[1],air.at[i*3+2]-from[2])
function run(air,seconds,{from=eye,gaze=ahead,step=STEP,each=()=>{}}={}){
  for(let t=0;t<seconds;t+=step){air.update(step,from,gaze);each(t)}
}
function wander(air,i,seconds=5){
  const path=[]
  run(air,seconds,{each:()=>path.push([...air.at.subarray(i*3,i*3+3)])})
  const middle=[0,1,2].map(k=>path.reduce((s,a)=>s+a[k],0)/path.length)
  return Math.sqrt(path.reduce((s,a)=>s+a.reduce((v,x,k)=>v+(x-middle[k])**2,0),0)/path.length)
}

test('agreement is near and still, doubt is far and restless',()=>{
  const air=room()
  air.ask(opinion({300:.97,900:.93,320:.7,1000:.5,340:.3}),eye,ahead)
  run(air,7)
  const order=[300,900,320,1000,340],distance=order.map(i=>reach(air,i)),motion=order.map(i=>wander(air,i))
  for(let k=1;k<order.length;k++)assert.ok(distance[k]>distance[k-1],distance.join(' '))
  assert.ok(distance[0]<1.2&&distance.at(-1)>2)
  assert.ok(motion[0]<.0005&&motion[1]<.0005,'a sure print holds still '+motion)
  assert.ok(motion[2]>.01&&motion[3]>motion[2]&&motion[4]>motion[3],motion.join(' '))
  for(let i=0;i<N;i++)if(!order.includes(i))assert.ok(reach(air,i)>3,'the others leave the visitor room')
})

test('a feeling never holds still until a visitor agrees',()=>{
  const air=room()
  air.ask(opinion({300:.65},true),eye,ahead)
  run(air,6)
  assert.ok(wander(air,300)>.01)
  assert.equal(air.held,300)
  air.answer(true);run(air,4)
  assert.ok(wander(air,300)<.0005)
})

test('every print returns to exactly the slide it left, and then costs nothing',()=>{
  const air=room(),before=new Float32Array((N+1)*12),after=before.slice(),tone=before.slice()
  air.write(before,tone)
  assert.equal(air.update(STEP,eye,ahead),false)
  for(const pause of [.4,1.7,6]){
    air.ask(opinion({300:.97,1000:.5}),eye,ahead)
    run(air,pause)
    assert.equal(air.idle,false)
    air.rest();run(air,14)
    assert.equal(air.idle,true)
    assert.equal(air.update(STEP,eye,ahead),false)
    air.write(after,tone)
    assert.deepEqual(after,before)
    assert.ok(tone.subarray(0,N*12).every(v=>v===1))
  }
})

test('when nothing fits, one print comes halfway, gives up and all go home',()=>{
  const air=room()
  air.ask(opinion({700:.12}),eye,ahead)
  let closest=Infinity
  run(air,5,{each:()=>{closest=Math.min(closest,reach(air,700))}})
  assert.equal(air.lone,700)
  assert.deepEqual(air.seated,[700])
  // No print that is unsure may stand nearer than one that is.
  assert.ok(reach(air,700)>2.1&&reach(air,700)<2.6,'about halfway '+reach(air,700))
  assert.ok(closest>1)
  run(air,18)
  assert.equal(air.out,false)
  assert.equal(air.idle,true)
})

test('a visitor can keep the one that tried, or send a print away',()=>{
  const air=room()
  air.ask(opinion({700:.12}),eye,ahead);run(air,5)
  assert.equal(air.held,700)
  assert.equal(air.answer(true).row,700)
  run(air,12)
  assert.equal(air.lone,-1)
  assert.ok(reach(air,700)<1.25)
  // Nobody is left once it is refused, so the room settles.
  air.answer(false);run(air,.5)
  assert.ok(!air.seated.includes(700))
  run(air,14)
  assert.equal(air.out,false)
  assert.equal(air.idle,true)
})

test('leaving ends it, pausing at the boundary does not restart it',()=>{
  const air=room(),steps=[0,2,4,4.5,4.5,4.7,4.5,2,0]
  air.ask(opinion({300:.97}),eye,ahead);run(air,3)
  const seen=steps.map(d=>{run(air,.5,{from:[0,1.64,-20+d]});return air.out})
  assert.deepEqual(seen,[true,true,true,true,true,false,false,false,false])
})

test('nothing comes within reach of a face, even when the visitor walks into the prints',()=>{
  for(const step of [1/120,1/60,1/12,.25]){
    const air=room();let least=Infinity,spot=[0,1.64,-20]
    air.ask(opinion({300:.97,310:.96,900:.95,905:.6,1000:.5,20:.94,1340:.92}),eye,ahead)
    run(air,9,{step,from:spot,each:t=>{
      for(const i of air.seated)least=Math.min(least,reach(air,i,spot))
      spot[2]=-20-Math.max(0,Math.min(2,(t-5)*1.3))
    }})
    assert.ok(air.at.every(Number.isFinite))
    assert.ok(least>.739,step+' '+least)
  }
})

test('prints stay between the walls, above the floor and clear of the end photograph',()=>{
  for(const z of [-1.5,-20,-44]){
    const air=room(),from=[2.2,1.64,z]
    air.ask(opinion({300:.97,310:.96,900:.95,905:.6,1000:.5,20:.94,1340:.3}),from,[0,0,-1])
    run(air,6,{from})
    for(let i=0;i<N;i++){
      const [x,y,depth]=air.at.subarray(i*3,i*3+3)
      assert.ok(Math.abs(x)<=3.02&&y>.2&&y<4&&depth<-.6&&depth>-47.4,[z,i,x,y,depth].join(' '))
    }
  }
})

test('with reduced motion the chosen prints appear and the rest stay on the wall',()=>{
  const air=room({reduced:true}),{places}=corridor()
  air.ask(opinion({300:.97,1000:.5}),eye,ahead);run(air,4)
  assert.ok(reach(air,300)<1.3&&reach(air,1000)<2.2)
  for(const i of [0,700,1359])assert.ok(Math.abs(air.at[i*3]-places[i].p.x)<1e-6)
  air.rest();run(air,3)
  assert.equal(air.idle,true)
})

// A guide receipt depends on every enlarged print being in view. Check
// all four corners, a little stricter than the inset probes in the gallery.
const seats=[15,654,1300]
const direction=(yaw,pitch)=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)]
function framed(air,from,yaw,pitch,portrait){
  const gaze=direction(yaw,pitch),right=[Math.cos(yaw),0,Math.sin(yaw)],up=direction(yaw,pitch+Math.PI/2)
  const xyz=new Float32Array(N*12)
  air.write(xyz,xyz.slice())
  const tan=Math.tan((portrait?74:60)*Math.PI/360)
  for(const i of seats){
    assert.ok(air.arrived(i),'print '+i+' is still in flight')
    for(let corner=0;corner<4;corner++){
      const p=from.map((v,k)=>xyz[i*12+corner*3+k]-v)
      const dot=v=>p[0]*v[0]+p[1]*v[1]+p[2]*v[2]
      assert.ok(Math.abs(dot(right))<tan*(portrait ? .46 : 1.6)*dot(gaze),'outside horizontal frame')
      assert.ok(Math.abs(dot(up))<tan*dot(gaze),'outside vertical frame')
    }
  }
}

test('a step during the guided lift repositions all three prints without losing the walk-away origin',()=>{
  for(const portrait of [false,true]){
    const air=room()
    air.ask({seats,settled:true},eye,ahead,portrait)
    const from=eye.slice()
    run(air,1.5,{from,each:t=>{from[0]=.8*t;from[2]=eye[2]-.6*t}})
    run(air,5,{from})
    framed(air,from,0,0,portrait)
    run(air,3,{from:eye})
    framed(air,eye,0,0,portrait)
    air.update(STEP,[0,eye[1],eye[2]-4.7],ahead)
    assert.equal(air.out,false)
  }
})

test('the guide delivers into a tilted view by the wall and leaves room to inspect a companion',()=>{
  for(const reduced of [false,true])for(const portrait of [false,true]){
    const air=room({reduced})
    const from=[1.93,1.64,-19],yaw=Math.PI/2,pitch=.52,gaze=direction(yaw,pitch)
    air.ask({seats,settled:true},from,ahead,portrait)
    run(air,6,{from,gaze})
    framed(air,from,yaw,pitch,portrait)
    const before=air.at.slice()
    run(air,1,{from,gaze:portrait?direction(yaw,pitch-.18):direction(yaw+.42,pitch)})
    assert.equal(air.held,portrait?seats[2]:seats[1])
    for(const i of seats){
      assert.ok(air.at[3*i]<2.85,'clear of the glass')
      assert.ok([...air.at.subarray(3*i,3*i+3)].every((x,k)=>Math.abs(x-before[3*i+k])<.01),'remains in place')
    }
  }
})

test('a guided delivery can catch a walker before the walk-away rule takes effect',()=>{
  const air=room(),from=eye.slice()
  air.ask({seats,settled:true},from,ahead)
  run(air,4,{from,each:t=>{from[2]=eye[2]-t*1.68}})
  run(air,1,{from})
  framed(air,from,0,0,false)
  run(air,3,{from,each:t=>{from[2]=eye[2]-(t+4)*1.68}})
  assert.equal(air.out,false)
})

test('requesting a print again after turning around brings it back into view',()=>{
  const air=room({reduced:true})
  air.ask({seats,settled:true},eye,ahead)
  run(air,.5)
  const gaze=direction(Math.PI,0)
  run(air,.5,{gaze})
  air.ask({seats,settled:true},eye,gaze)
  run(air,.5,{gaze})
  framed(air,eye,Math.PI,0,false)
})

test('crossing the gallery threshold always dismisses an incoming selection',()=>{
  const air=room(),door=[0,1.64,-1.7]
  air.ask({seats,settled:true},door,ahead)
  run(air,.6,{from:door})
  air.update(STEP,[0,1.64,.2],ahead)
  assert.equal(air.out,false)
  assert.deepEqual(air.seated,[])
})

test('for a name no title has, every print stands aside and the way down the room stays clear',()=>{
  const air=room(),spot=[0,1.64,-10]
  air.part(spot)
  assert.ok(air.out&&air.parted)
  assert.deepEqual([air.first,air.held,air.lone,air.seated.length],[-1,-1,-1,0])
  // The frame comes up the aisle and stops in front of the visitor.
  run(air,3,{from:spot,each:t=>air.gate(-27+t*5)})
  air.gate(null)
  run(air,6,{from:spot})
  const inTheWay=()=>{
    let n=0
    for(let i=0;i<N;i++){const [x,y,z]=air.at.subarray(i*3,i*3+3);if(Math.abs(x)<1&&y>.7&&y<2.6&&z<spot[2]&&z>-40)n++}
    return n
  }
  assert.ok(inTheWay()<4,inTheWay()+' prints hang in the aisle')
  // It has to outlast a walk of forty metres.
  run(air,20,{from:spot,each:()=>{spot[2]=Math.max(-44,spot[2]-.03)}})
  assert.ok(air.out)
  air.rest();run(air,14,{from:spot})
  assert.equal(air.idle,true)
  assert.equal(air.parted,false)
})

test('a chosen print stays, its lookalikes come round it and the rest go home',()=>{
  const air=room()
  air.ask(opinion({300:.65,900:.6,320:.5},true),eye,ahead);run(air,5)
  assert.equal(air.first,300)
  // The visitor may name one that the room did not put first.
  assert.equal(air.answer(true,900).row,900)
  const kin=air.gather(900)
  assert.deepEqual(kin,[901,902,903,904,905,906])
  run(air,9)
  assert.equal(air.kept,900)
  assert.deepEqual(air.seated,[900,...kin])
  assert.ok(reach(air,900)<1.2,'the chosen one is nearest '+reach(air,900))
  for(const i of kin)assert.ok(reach(air,i)>reach(air,900)&&reach(air,i)<1.8,i+' '+reach(air,i))
  for(const i of [300,320,40])assert.ok(reach(air,i)>2.5)
  assert.equal(air.answer(false,300),null,'the choice is made')
  air.rest();run(air,14)
  assert.equal(air.idle,true)
})

test('no print hangs between the visitor and the frame, even close to a wall',()=>{
  for(const [side,speed] of [[1.6,0],[-1.6,0],[1.6,1.2],[-1.6,1.2]]){
    const air=room(),spot=[side,1.64,-12]
    air.part(spot);run(air,1,{from:spot,each:t=>air.gate(-30+t*16)});air.gate(null)
    const pane=()=>air.pane([spot[0],spot[2]-1.72,.6])
    run(air,8,{from:spot,each:pane})
    const look=()=>{
      pane()
      let n=0
      for(let i=0;i<N;i++){
        const [x,y,z]=air.at.subarray(i*3,i*3+3),on=spot[2]-z
        // Half the frame at that depth, and half a print.
        if(on>.05&&on<1.72&&y>.9&&y<2.5&&Math.abs(x-spot[0])<.62*on/1.72+.2)n++
      }
      return n
    }
    let most=0
    run(air,6,{from:spot,each:()=>{spot[2]-=speed/60;most=Math.max(most,look())}})
    assert.equal(most,0,side+' '+speed)
  }
})
