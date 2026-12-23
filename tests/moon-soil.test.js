import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {createSun} from '../walk/moon/sun.js'
import {createRegolith} from '../walk/moon/regolith.js'
import {CELLS,WIDECELLS,FARCELLS} from '../walk/moon/ground.js'
import {coarse,fine,settings} from '../walk/moon/tiles.js'
import {REACH,roughMap} from '../walk/moon/rough.js'
import {treadCode} from '../walk/moon/prints.js'
import {LEAP,windowCode} from '../walk/moon/field.js'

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
  // The light of a photograph goes 2.2 to 2.3 times its middle half to the dark side and 1.2 to 1.4 times to the light one
  // (20 patches). The picture is drawn from single clods on calm soil, so the slopes of one tile alone go farther than its
  // light does: seen at the size of a point of the picture some 2 to 4 times. A plane with studs in it has no middle.
  for(const [name,t,most] of [[...tiles[0],4],[...tiles[1],4.4]])for(const k of [1,2]){
    const n=t.size,a=channel(t,k),two=Float32Array.from({length:n*n/4},(_,i)=>{const o=(i/(n/2)|0)*2*n+i%(n/2)*2;return (a[o]+a[o+1]+a[o+n]+a[o+n+1])/4})
    const [low,p,q,high]=at(two,.02,.25,.75,.98)
    for(const tail of [-low/(q-p),high/(q-p)])assert.ok(tail>1.4&&tail<most,`${name}: ${tail}`)
  }
})
test('no direction is preferred, or the soil would look brushed',()=>{
  for(const [name,t] of tiles){const share=usual(channel(t,1))/usual(channel(t,2));assert.ok(Math.abs(share-1)<.05,`${name}: ${share}`)}
})
test('under the Sun of the walk as much of the soil lies in the shade as in the photographs',()=>{
  // One tenth to one seventh near the camera. The lumps of the larger tile are black there, and the crumbs of the
  // smaller one half as dark (regolith.js): a point of the picture is wider than the shadow of a crumb. The eye sees the
  // sides that stand up and not the ground behind them, so a tile that has less of it in the shade when seen from above
  // still gives more dark points than the photographs have (20 patches: 7 of 100 against 5).
  const sun=Math.tan(14.7*Math.PI/180),dark=tiles.map(([,t])=>{let n=0;for(let i=0;i<t.shade.length;i+=2)n+=t.shade[i]>sun;return n/t.shade.length*2})
  assert.ok(dark[0]>.02&&dark[0]<.12&&dark[1]>.06&&dark[1]<.22,dark.join());assert.ok(dark[0]+dark[1]/2>.06&&dark[0]+dark[1]/2<.16,dark.join())
})
test('the soil is hardly paler in one place than in another',()=>{
  // With the Sun behind the camera nothing else is left of it. There the photographs (5930, 5941) are almost
  // even: with three hundredths ours was blotchy, half as uneven again as they are.
  for(const [name,t] of tiles){const pale=usual(channel(t,3));assert.ok(pale>.008&&pale<.025,`${name}: ${pale}`)}
})
test('the measured roughness knows no edges, and is the usual one where no photograph looks',()=>{
  const map=roughMap(),gain=v=>2**(2*v/255-1),n=REACH;assert.equal(map.length,n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const v=gain(map[j*n+i]);assert.ok(v>=.5&&v<=2.001)
    for(const [a,b] of [[i+1,j],[i,j+1]])if(a<n&&b<n){const step=gain(map[b*n+a])/v;assert.ok(step>.62&&step<1.6,`${i-n/2} ${j-n/2}: ${step}`)}
    if(!i||!j||i===n-1||j===n-1)assert.ok(Math.abs(v-1)<.02,`edge at ${i} ${j}`)
  }
})
test('the bars under a boot are three centimetres apart, wherever the window is read',()=>{
  // The window keeps the place along the sole in eight bits, and the picture counts the bars from that.
  const body=name=>new Function('x','return '+treadCode.match(new RegExp(`float ${name}\\(float \\w+\\)\\{return (.*?);\\}`))[1].replace(/\b(y|kept)\b/g,'x'))
  const keep=body('treadKept'),bars=body('treadBars')
  for(let y=-.17;y<.17;y+=.003){const kept=Math.round(keep(y)*255)/255;assert.ok(kept>.1&&kept<=1);assert.ok(Math.abs(bars(kept)*.0315-(y+.17))<.0012,String(y))}
})
test('both square pieces are made within the time that the old ones took',()=>{
  // The processor's own time, or a busy machine would fail this.
  const from=process.cpuUsage();coarse();const {user,system}=process.cpuUsage(from),time=(user+system)/1000
  assert.ok(time<4000,`${time|0} ms`);assert.equal(settings.coarse.size,1024);assert.equal(settings.fine.size,1024)
})
test('no uniform of the soil has a name that three gives to its own materials',()=>{
  // What stands on the soil is given all of them (floor in flag.js). Three writes its number into a uniform of the
  // same name: a map called "roughness" became .55 there, and the whole picture stayed away.
  const flat=(n,k)=>new Uint16Array(n*n*k),tiles=[0,1].map(()=>({size:16,span:1.6,shape:flat(16,4),shade:flat(16,2)}))
  const {uniforms}=createRegolith({T,maps:{near:flat(CELLS,4),wide:flat(WIDECELLS,4),far:flat(FARCELLS,4),tiles},sun:createSun({T,quality:'low'}),quality:'low'})
  assert.ok(uniforms.moonRough.value.isTexture)
  for(const name in uniforms)assert.ok(!(name in T.ShaderLib.physical.uniforms),name)
})
test('the soil that Eagle pushed aside lies in the same shade as the ground beside it',()=>{
  // The foot pads stand in it. When only the ground got a brighter shade, black patches lay round them.
  const shade=file=>/float bounce=[^;]+;bounce\*=[^;]+;/.exec(readFileSync(new URL('../walk/moon/'+file,import.meta.url),'utf8'))?.[0]
  assert.ok(shade('regolith.js'));assert.equal(shade('lander-lower.js'),shade('regolith.js'))
})
test('the ground takes no more samplers',()=>{
  const code=readFileSync(new URL('../walk/moon/regolith.js',import.meta.url),'utf8'),shader=code.slice(code.indexOf('fragmentShader:'))
  const own=[...shader.matchAll(/uniform sampler2D ([\w,]+);/g)].flatMap(m=>m[1].split(','))
  assert.deepEqual(own.slice(0,9),['shapeA','shadeA','shapeB','shadeB','trails','nearLight','nearMore','midLight','midMore'])
})
test('the soil does not change when its windows follow a visitor',()=>{
  // Ten metres in steps of five centimetres. What counts of a window at one place of the ground hangs on how far that is
  // from the eye and on nothing else, although the window leaps under it. Before, a twentieth of the picture jumped.
  const numbers=[...windowCode.matchAll(/smoothstep\((?:vec2\(([^)]*)\)),vec2\(([^)]*)\),(\w+)\)/g)].map(m=>({from:m[1].split(',').map(Number),to:m[2].split(',').map(Number),of:m[3]}))
  const [edge,far]=['edge','far'].map(of=>numbers.find(n=>n.of===of)),up=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
  assert.ok(edge&&far)
  for(const [i,[span,size]] of [[0,[38.4,768]],[1,[8.192,1024]]]){
    const snap=span/size*32,walk=[],turn=.7;let middle=null,leaps=0
    for(let s=0;s<=10;s+=.05){
      const x=3+s*Math.cos(turn),z=-2+s*Math.sin(turn)
      if(!middle||Math.max(Math.abs(x-middle[0]),Math.abs(z-middle[1]))>span*LEAP[i]){middle=[x,z].map(v=>Math.round(v/snap)*snap);leaps++}
      walk.push([x,z,...middle])
    }
    assert.ok(leaps>1,'it leaps on the way')
    const [a,b]=[far.from[i],far.to[i]],steepest=1.5/(b-a)/span*.05
    for(let u=-18;u<=24;u+=.37)for(let v=-18;v<=24;v+=.41){
      let before=null
      for(const [x,z,mx,mz] of walk){
        const away=Math.hypot(u-x,v-z)/span,free=1-up(a,b,away),share=free*(1-up(edge.from[0],edge.to[0],Math.max(Math.abs(u-mx),Math.abs(v-mz))/span))
        assert.equal(share,free,`its own edge is seen at ${u} ${v}`)
        if(before!==null)assert.ok(Math.abs(share-before)<=steepest*1.0001,`${share-before} at ${u} ${v}`)
        before=share
      }
    }
  }
})
test('stones, flag and soil ask one formula where a window ends',()=>{
  for(const name of ['regolith','rocks','flag']){const code=readFileSync(new URL(`../walk/moon/${name}.js`,import.meta.url),'utf8');assert.match(code,/\$\{windowCode\}/);assert.doesNotMatch(code,/smoothstep\(\.3[68],\.4[36]/,name)}
})
