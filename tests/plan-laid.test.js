// One photograph laid flat on the chart: whether each point of it lies where the camera saw
// it, and whether the page still stands on the ground of the museum.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {css,enough,fall,nearest,onGround,part,reach} from '../site/plan-laid.js'
import {cameras,ground,met,plane} from '../survey/planes.mjs'

const laid=JSON.parse(readFileSync(new URL('../site/laid.json',import.meta.url))),photos=cameras().filter(c=>laid[c.id]),RAD=Math.PI/180
// The way of the light once more, told differently: turn the camera's axis step by step, then go down the line.
function seen(photo,[high,toEast,toSouth],u,v){
  let d=[(u-photo.centre[0])/photo.focal,-(v-photo.centre[1])/photo.focal,-1]
  const turn=(i,j,deg)=>{const c=Math.cos(deg*RAD),s=Math.sin(deg*RAD),a=d[i],b=d[j];d[i]=a*c-b*s;d[j]=a*s+b*c}
  turn(0,1,photo.roll);turn(1,2,photo.tilt);turn(2,0,-photo.heading)
  const s=high/(toEast*d[0]+toSouth*d[2]-d[1]);return s>0?[photo.east+d[0]*s,photo.south+d[2]*s]:null
}
test('each point of a photograph lies where its line of sight meets the ground',()=>{
  let n=0
  for(const c of photos){
    const p=laid[c.id],m=onGround(c,p)
    for(const [u,v] of part(c,p)){const a=fall(m,u,v),b=seen(c,p,u,v);assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6,c.id);n++}
  }
  assert.ok(n>2000,n);assert.equal(fall(onGround({...photos[0],tilt:20,roll:0},[1.4,0,0]),587,643),null,'the sky lies nowhere')
})
test('no more is laid than the picture shows well, and it begins at its lower edge',()=>{
  for(const c of photos){
    const p=laid[c.id],m=onGround(c,p),far=reach(c,p),edge=part(c,p);assert.ok(enough(c,p),c.id);assert.ok(far<=16)
    for(const [u,v] of edge){const [x,z]=fall(m,u,v);assert.ok(Math.hypot(x-c.east,z-c.south)<far+.01,c.id);assert.ok(u>=47&&u<=1121&&v>=101&&v<=1185)}
    // While it unrolls it only grows.
    const start=nearest(c,p);let last=1185;for(const f of [.1,.4,.7,1]){const top=Math.min(...(part(c,p,start+(far-start)*f)??[[0,1185]]).map(q=>q[1]));assert.ok(top<=last+.01,c.id);last=top}
  }
  assert.equal(part({...photos[0],tilt:80},[1.4,0,0]),null)
})
test('the style puts each point where the chart has that metre',()=>{
  const c=photos.find(c=>c.id==='as11-40-5903'),m=onGround(c,laid[c.id]),view={k:97.3,x:-4.2,z:-9.1},n=css(m,view).match(/-?[\d.]+(?:e-?\d+)?/g).slice(1).map(Number)
  assert.equal(n.length,16)
  for(const [u,v] of part(c,laid[c.id])){
    const w=n[3]*u+n[7]*v+n[15],[x,z]=fall(m,u,v);assert.ok(w>0)
    assert.ok(Math.abs((n[0]*u+n[4]*v+n[12])/w-(x-view.x)*view.k)<.05);assert.ok(Math.abs((n[1]*u+n[5]*v+n[13])/w-(z-view.z)*view.k)<.05)
  }
})
test('the even ground under each photograph is still that of the museum',()=>{
  const height=ground()
  for(const c of photos.filter((c,i)=>i%5===2||['5872','5874','5903'].includes(c.id.slice(-4)))){
    const now=plane(c,height),was=laid[c.id],off=met(c,height).map(([x,z,e])=>{const s=Math.hypot(x,z);return Math.abs(e+was[0]-was[1]*x-was[2]*z)*s/-e}).sort((a,b)=>a-b)
    assert.ok(now.every((n,i)=>Math.abs(n-was[i])<[.02,.01,.01][i]),`${c.id}: run node survey/planes.mjs again. ${was} is now ${now}`)
    assert.ok(off[off.length>>1]<.35,`${c.id}: half of what it shows lies more than ${off[off.length>>1].toFixed(2)} m beside its place`)
  }
  assert.ok(photos.length>100);for(const id of ['as11-40-5872','as11-40-5874','as11-40-5903'])assert.ok(laid[id],id)
})
test('the photographs that were joined to one picture from above still lie on the ground of the museum',()=>{
  // Visitors walk on them as well (walk/moon/underfoot.js). Where the ground is five centimetres higher than it was when they
  // were laid, a spot that a man photographed three metres before him lies ten centimetres beside its place.
  const {ground:{west,north,step,millimetres}}=JSON.parse(readFileSync(new URL('../site/above.json',import.meta.url))),height=ground(),off=[]
  millimetres.forEach((row,j)=>row.forEach((was,i)=>{if(was!==null)off.push([Math.abs(height(west+i*step,north+j*step)*1000-was),west+i*step,north+j*step])}))
  off.sort((a,b)=>b[0]-a[0]);assert.ok(off.length>300,off.length+'')
  assert.ok(off[0][0]<50,`${off[0][0].toFixed(0)} millimetres at ${off[0].slice(1)}: run python3 survey/from_above.py again and look at the new picture`)
})
