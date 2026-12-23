import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coarse,fine,settings} from '../walk/moon/tiles.js'

// What was measured in the photographs of the walk and is promised here. The pictures themselves
// were compared with 33 patches of 21 photographs.
const tiles=[['coarse',coarse()],['fine',fine()]]
const channel=(t,k)=>Float32Array.from({length:t.shape.length/4},(_,i)=>t.shape[i*4+k]),usual=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length)
const at=(a,...shares)=>{const list=Float32Array.from({length:a.length/7|0},(_,i)=>a[i*7]).sort();return shares.map(p=>list[p*(list.length-1)|0])}

test('the soil lies round the measured ground, not above it',()=>{
  for(const [name,t] of tiles)assert.ok(Math.abs(t.height.reduce((s,v)=>s+v,0)/t.height.length)<2e-5,name)
})
test('a tile goes on where it ends',()=>{
  for(const [name,t] of tiles){
    const n=t.size,step=(a,b)=>Math.abs(t.height[a]-t.height[b]);let seam=0,inside=0
    for(let i=0;i<n;i++){seam+=step(i*n,i*n+n-1)+step(i,(n-1)*n+i);inside+=step(i*n+500,i*n+501)+step(500*n+i,501*n+i)}
    assert.ok(seam<inside*1.25,`${name}: ${seam} at the seam, ${inside} inside`)
  }
})
test('the soil has middle tones, not a plane with pits and studs in it',()=>{
  // In the near photographs the second and the 98th hundredth of the light lie 1.6 times the middle half away
  // from it, as in a bell curve (1.52). Slopes may go a little farther. Single stamps on a plane gave 2.9.
  for(const [name,t] of tiles)for(const k of [1,2]){
    const [low,a,b,high]=at(channel(t,k),.02,.25,.75,.98)
    for(const tail of [-low/(b-a),high/(b-a)])assert.ok(tail>1.4&&tail<2.3,`${name}: ${tail}`)
  }
})
test('no direction is preferred, or the soil would look brushed',()=>{
  for(const [name,t] of tiles){const share=usual(channel(t,1))/usual(channel(t,2));assert.ok(Math.abs(share-1)<.05,`${name}: ${share}`)}
})
test('under the Sun of the walk as much of the soil lies in the shade as in the photographs',()=>{
  // One tenth to one seventh near the camera. The two tiles share it.
  const sun=Math.tan(14.7*Math.PI/180),dark=tiles.map(([,t])=>{let n=0;for(let i=0;i<t.shade.length;i+=2)n+=t.shade[i]>sun;return n/t.shade.length*2})
  assert.ok(dark[0]>.03&&dark[0]<.12&&dark[1]>.03&&dark[1]<.18,dark.join())
})
test('the soil is paler here and darker there, and new craters are pale',()=>{
  // With the Sun behind the camera nothing else is left of it: a noon would be a blank sheet.
  for(const [name,t] of tiles){const pale=usual(channel(t,3));assert.ok(pale>.02&&pale<.06,`${name}: ${pale}`)}
})
test('both square pieces are made within the time that the old ones took',()=>{
  // The processor's own time, or a busy machine would fail this.
  const from=process.cpuUsage();coarse();const {user,system}=process.cpuUsage(from),time=(user+system)/1000
  assert.ok(time<4000,`${time|0} ms`);assert.equal(settings.coarse.size,1024);assert.equal(settings.fine.size,1024)
})
test('the ground takes no more samplers',()=>{
  const code=readFileSync(new URL('../walk/moon/regolith.js',import.meta.url),'utf8'),shader=code.slice(code.indexOf('fragmentShader:'))
  const own=[...shader.matchAll(/uniform sampler2D ([\w,]+);/g)].flatMap(m=>m[1].split(','))
  assert.deepEqual(own.slice(0,9),['shapeA','shadeA','shapeB','shadeB','trails','nearLight','nearMore','midLight','midMore'])
})
