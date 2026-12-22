import test from 'node:test'
import assert from 'node:assert/strict'
import {createGround,groundFrom,horizon,SPAN,CELLS} from '../walk/moon/ground.js'
import {pieces,collect} from '../walk/moon/make.js'
import {portrait,azimuth,hung} from '../walk/moon/poses.js'

const list=[...pieces()],site=collect(list),ground=groundFrom(site.ground)

test('the relief is the same for everybody and has no holes',()=>{
  assert.deepEqual(list.map(p=>p[0]),['ground','near','wide','far','coarse','fine','earth'])
  const again=createGround()
  let worst=0
  for(let i=0;i<4000;i++){
    const a=i*2.399963,r=Math.sqrt(i/4000)*170,x=Math.cos(a)*r,z=Math.sin(a)*r,h=ground.height(x,z)
    assert.ok(Number.isFinite(h));assert.equal(h,again.height(x,z))
    worst=Math.max(worst,Math.abs(ground.height(x+.02,z)-h))
    const n=ground.normal(x,z);assert.ok(Math.abs(Math.hypot(...n)-1)<1e-9&&n[1]>.6)
  }
  assert.ok(worst<.03,'largest step in two centimetres '+worst)
  for(const map of [site.maps.near,site.maps.wide,site.maps.far,...site.maps.tiles.flatMap(t=>[t.shape,t.shade])])assert.ok(map.length>1000&&map.every(v=>(v&0x7c00)!==0x7c00),'a number that is not one')
})
test('a doorway can stand where the photograph was taken',()=>{
  const [x,,z]=portrait.position,here=ground.height(x,z)
  let worst=0
  for(let i=0;i<400;i++){const a=i*2.399963,r=Math.sqrt(i/400)*2;worst=Math.max(worst,Math.abs(ground.height(x+Math.cos(a)*r,z+Math.sin(a)*r)-here))}
  assert.ok(worst<.12,'uneven by '+worst)
  assert.ok(Math.abs(Math.hypot(...portrait.quaternion)-1)<1e-6);assert.ok(azimuth(portrait)>=0&&azimuth(portrait)<360)
  assert.ok(Math.abs(hung(portrait,4.69).distance-4.85)<.1)
})
test('the Sun’s horizon is exact',()=>{
  const n=128,cell=.25,grid=Float32Array.from({length:n*n},(_,k)=>Math.sin(k*12.9898)*.1+Math.sin((k%n)*.21+(k/n|0)*.13)*.5)
  const up=horizon(grid,n,cell)
  for(let k=0;k<n*n;k+=37){
    const j=k/n|0,i=k%n;let most=0
    for(let q=i+1;q<n;q++)most=Math.max(most,(grid[j*n+q]-grid[k])/((q-i)*cell))
    assert.ok(Math.abs(up[k]-most)<1e-5,k+' '+up[k]+' '+most)
  }
  assert.equal(SPAN/CELLS,.25)
})
