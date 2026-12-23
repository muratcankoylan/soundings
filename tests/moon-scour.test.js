import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swept,grain,border,blown,firm,bright,edge,marks,pieces,room,kinds,before,left,weight,HALO,sweptCode,grainCode,markCode,haloCode} from '../walk/moon/scour.js'
import {bearing,parse} from '../walk/moon/frame.js'
import {whereabouts} from '../walk/moon/tracks.js'
import {PEOPLE} from '../walk/moon/company.js'
import {pieces as made} from '../walk/moon/make.js'
import {lens,mapped,SMALLEST,SPAN,CELLS} from '../walk/moon/ground.js'
import {baseCode} from '../walk/moon/field.js'
import {packPrints,unpackPrints} from '../walk/moon/prints.js'
import {heightCode} from '../walk/moon/regolith.js'

const ring=(r,step=5)=>Array.from({length:360/step},(_,i)=>{const a=i*step*Math.PI/180;return [Math.sin(a)*r,-Math.cos(a)*r,i*step]})

test('the jet swept the north, the east and the south-east, and nothing in the west',()=>{
  // Inside and outside of the outlines that the survey drew.
  for(const [x,z] of [[1,.5],[3,0],[3.8,1],[3.5,2.5],[2,2.5],[1.2,1.6],[1.4,-2],[.5,-4],[2,-5],[1,-6]])assert.ok(swept(x,z)>.8,`${x} ${z} should be swept: ${swept(x,z)}`)
  for(const [x,z] of [[-.4,.6],[.2,1.5],[.5,2.6],[-1,3],[-1.8,1.4],[0,4],[-2.5,-3],[4.6,-2],[1,-13],[-6,0],[0,12]])assert.ok(swept(x,z)<.1,`${x} ${z} should be as it was: ${swept(x,z)}`)
  for(const r of [1.5,2.5,3.5,4.5])for(const [x,z,az] of ring(r))if(az>=170&&az<=300)assert.ok(swept(x,z)<.2,`azimuth ${az} at ${r} m: ${swept(x,z)}`)
  for(const r of [2,3])for(const [x,z,az] of ring(r))if(az<=90||az>=350)assert.ok(swept(x,z)>.6,`azimuth ${az} at ${r} m: ${swept(x,z)}`)
  for(let i=0;i<4000;i++){const x=(i*.6180339%1-.5)*60,z=(i*.7548776%1-.5)*60,s=swept(x,z);assert.ok(s>=0&&s<=1);if(Math.hypot(x,z)>12.5)assert.equal(s,0)}
})
test('the line between the two is sharp where the photographs show it',()=>{
  // From the survey: where it begins, the middle of the broken step, where it ends. Good to .2 m.
  for(const [x,z] of [[0,.2],[.3,.8],[1,3]]){
    let near=9;for(let q=0;q<4;q+=.02)near=Math.min(near,Math.hypot(border(q)-x,q-z))
    assert.ok(near<.2,`${x} ${z} is ${near} m from the line`)
  }
  for(let z=.3;z<3.3;z+=.1)assert.ok(swept(border(z)-.06,z)===0&&swept(border(z)+.06,z)>.95,'not sharp at z '+z)
  assert.ok(edge.every((e,i)=>!i||e[0]>edge[i-1][0])&&edge.every(e=>e[2]>0&&e[3]>=0&&e[3]<=.06))
})
test('the grooves point away from the nozzle',()=>{
  // The four that the survey could follow: middle and azimuth, good to some ten degrees.
  for(const [x,z,az] of [[.835,2.245,166],[1.455,2.415,142],[.93,2.565,164],[-.73,-4.775,355]]){
    const off=Math.abs((bearing(...grain(x,z))-az+540)%360-180)
    assert.ok(off<10,`${x} ${z}: ${off} degrees off`)
  }
  for(const [x,z,az] of ring(3))assert.ok(Math.abs((bearing(...grain(x,z))-az+540)%360-180)<1e-6)
  // The engine stood 2.4 m farther north when the first probe touched the ground. The flight says the same: .67 m/s
  // sideways and .55 down with a probe of 1.73 m under the foot make 2.1.
  assert.ok(Math.abs(Math.hypot(...before)-2.4)<.3&&before[1]<-2)
})
test('the marks lie where the survey found them',()=>{
  const some=(kind,x,z,r)=>marks.some(m=>m.kind===kinds[kind]&&m.line.some(p=>Math.hypot(p[0]-x,p[1]-z)<r))
  assert.ok(some('trench',-1.5,-5.1,.2));assert.ok(some('crack',.15,-1.6,.2));assert.ok(some('plate',-1.75,-4.7,.2));assert.ok(some('wall',4.3,-1.9,.2));assert.ok(some('pit',.4,-1.2,.2))
  for(const m of marks){
    assert.ok(Object.values(kinds).includes(m.kind)&&m.wide>=.008&&m.wide<.4&&m.deep>.002&&m.deep<.06)
    for(const [x,z] of m.line)assert.ok(x>room[0][0]&&x<room[0][1]&&z>room[1][0]&&z<room[1][1])
  }
  assert.ok(pieces.length>=marks.length&&pieces.length<200)
})
test('the furrow of the north probe lies where five photographs show it, until Aldrin treads it under',()=>{
  // East rim, and foot of the bank in the west, for five places from south to north: 5858, 5866, 5870, 5872 and 5873, good to 5 cm.
  const ditch=marks.filter(m=>m.kind===kinds.ditch)
  for(const [z,west,east] of [[-5.7,-1.95,-1.62],[-6,-1.93,-1.62],[-6.4,-1.9,-1.65],[-6.65,-1.9,-1.72]]){
    let w=9,e=-9
    for(const m of ditch)for(let i=1;i<m.line.length;i++){
      const [a,b]=[m.line[i-1],m.line[i]],t=(z-a[1])/(b[1]-a[1]);if(t<0||t>1)continue
      const x=a[0]+t*(b[0]-a[0]);w=Math.min(w,x-m.wide/2);e=Math.max(e,x+m.wide/2)
    }
    assert.ok(Math.abs(w-west)<.08&&Math.abs(e-east)<.05,`${z}: from ${w} to ${e}`)
  }
  const ends=ditch.flatMap(m=>m.line.map(p=>p[1]));assert.ok(Math.abs(Math.min(...ends)+6.9)<.1&&Math.abs(Math.max(...ends)+5.6)<.1)
  // So deep that the Sun, 13 to 15 degrees high, never sees the floor under the east rim.
  assert.ok(ditch.every(m=>m.deep>.04&&m.deep/Math.tan(14*Math.PI/180)>m.wide*.8))
  // 5886 shows it open, 5902 trodden under. Of the two only Aldrin crosses it in between, by the photographs and the tapes.
  const open=parse('110:32:50'),gone=parse('110:42:21'),near=who=>{const l=[];for(let t=open;t<=gone;t+=.5){const p=whereabouts(PEOPLE.find(p=>p.id===who).stops,t);if(p&&Math.hypot(p.x+1.77,p.z+6.2)<.8)l.push(t)}return l}
  assert.equal(left(open),1);assert.equal(left(gone),0)
  const steps=near('aldrin');assert.ok(steps.length&&!near('armstrong').length,'who crosses it')
  let half=open;while(left(half)>.5)half+=.5
  assert.ok(half>=steps[0]-1&&half<=steps.at(-1)+6,`trodden under at ${half}, crossed from ${steps[0]} to ${steps.at(-1)}`)
})
test('small stones went with the dust, most of them close to the engine, and large ones stayed',()=>{
  const share=(x0,z0,d)=>{let n=0;for(let i=0;i<2000;i++)n+=blown(x0+.6*(i*.6180339%1),z0+.6*(i*.7548776%1),d);return n/2000}
  const near=share(.7,-.6,.03),far=share(3,1.5,.03)
  assert.ok(near>.75&&near<.95,near);assert.ok(far>.2&&far<.45,far)
  assert.equal(share(.7,-.6,.2)+share(3,1.5,.2),0);assert.equal(share(-2,1.5,.03),0)
  // The engine moved from one place to the other. All along that way little was left.
  assert.ok(firm(0,0)<1e-9&&firm(...before)<1e-9&&firm(before[0]/2,before[1]/2)<1e-9&&firm(1.3,2.6)>.8)
})
test('the soil is a little brighter round the lander, and darker under the engine',()=>{
  assert.ok(Math.abs(bright(0,0)-.9)<.01);assert.ok(bright(5,0)>1.07&&bright(5,0)<=1.08);assert.ok(bright(40,0)<1.03&&bright(120,0)<1.0001)
  assert.ok(HALO[0]<.12)
})
test('it costs little',()=>{
  assert.ok(weight<3000,weight+' characters of data')
  const text=readFileSync(new URL('../walk/moon/scour.js',import.meta.url),'utf8')
  assert.ok(text.length<14000,text.length+' characters in all')
  // All sixteen samplers of the ground are taken, the last one by the photographs of the key P. This takes none.
  assert.doesNotMatch(sweptCode+grainCode+haloCode,/uniform/)
  const field=readFileSync(new URL('../walk/moon/regolith.js',import.meta.url),'utf8')
  assert.match(field,/#ifndef FLIGHT\s+tone\*=moonHalo\(p\)/)
})
test('no gap opens between the rings of the ground',()=>{
  // Each ring blends into the coarser one round it, and neither may start too early nor end too late.
  const code=readFileSync(new URL('../walk/moon/regolith.js',import.meta.url),'utf8')
  const [,from,to]=code.match(/smoothstep\((\.\d+),(\.\d+),max\(off\.x,off\.y\)\)/).map(Number)
  assert.match(code,/const cx=Math\.round\(x\/side\/2\)\*side\*2/)
  let hole=0,rim=9
  for(let x=0;x<16;x+=.01){
    // Blocks of 1 m, and of 2 m round them. Four on each side of the middle, which moves by two.
    const fine=Math.round(x/2)*2,coarse=Math.round(x/4)*4
    rim=Math.min(rim,(4-Math.abs(x-fine))/4,(8-Math.abs(x-coarse))/8)
    hole=Math.max(hole,(4+Math.abs(x-fine))/8)
  }
  assert.ok(hole<=from+1e-9&&to<=rim+1e-9&&from<to,`${from} to ${to}, but the hole ends at ${hole} and the rim is at ${rim}`)
})
test('ground that stands higher than the eye is not black',()=>{
  // The west of the site does, by three degrees. The shader divides by 'low'.
  const code=readFileSync(new URL('../walk/moon/regolith.js',import.meta.url),'utf8'),[,line]=code.match(/float low=(.+?),foot=/)
  const low=new Function('toEye','flatEye','big','way','max','dot','return '+line),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
  for(const up of [-.1,-.03,-.001,0,.02,.3])for(const slope of [-.12,-.04,0,.1]){
    // The eye is due east. The ground rises by 'slope' toward it.
    const seen=low({y:up},1,{zw:[slope,.05]},[1,0],Math.max,dot)
    assert.ok(seen>0,`${seen} for an eye at ${up} over a slope of ${slope}`)
    if(up-slope>.02)assert.ok(Math.abs(seen-(up-slope))<1e-9)
  }
})
test('the Sun sees the ground that is drawn',()=>{
  // The near grid is drawn through a soft lens (moonBase in field.js). Worked out from the bare
  // samples, the shadow of a small crater was a black square round the deepest of them.
  let ground,near
  for(const [name,value] of made()){if(name==='ground')ground=value;if(name==='near'){near=value;break}}
  const seen=lens(ground.near,CELLS),step=SPAN/CELLS,at=v=>Math.round(v/step+CELLS/2-.5),small=mapped.filter(c=>c.d>=SMALLEST&&c.d<3)
  const number=h=>(h>>15?-1:1)*(h>>10&31?2**((h>>10&31)-15)*(1+(h&1023)/1024):(h&1023)*2**-24)
  assert.ok(small.length>5)
  for(const c of small){
    const i=at(c.x),k=at(c.z)*CELLS+i;let up=0
    for(let n=1;n<CELLS-i;n++)up=Math.max(up,(seen[k+n]-seen[k])/(n*step))
    assert.ok(Math.abs(number(near[k*4+1])-up)<.002,`the crater at ${c.x} ${c.z}: ${number(near[k*4+1])}, not ${up}`)
  }
})
test('far from Eagle a visitor stands on the ground that is drawn',()=>{
  // The window round the visitor and the land behind it go over from grid to grid at the same places.
  // While the window knew only the nearest grid, it hung up to metres beside the land past 125 m.
  const seams=code=>code.match(/smoothstep\([\d.]+,[\d.]+,d\)/g),spans=code=>code.match(/p\/[\d.]+/g)
  assert.equal(seams(heightCode).length,2);assert.deepEqual(seams(baseCode),seams(heightCode))
  assert.equal(spans(heightCode).length,3);assert.deepEqual(spans(baseCode),spans(heightCode))
  for(const map of ['moonNear','moonWide','moonFar'])assert.match(baseCode,new RegExp(`moonSpline\\(${map},`))
})
test('a visitor leaves prints out there too',()=>{
  const list=[0,1,2,3].map(i=>({x:-290+i*.7,z:298.5,yaw:4,side:i%2?1:-1,deep:.5,kind:0})),back=unpackPrints(packPrints(list))
  assert.equal(back.length,4);back.forEach((p,i)=>assert.ok(Math.hypot(p.x-list[i].x,p.z-list[i].z)<.0072))
})
test('the grain is laid by the shader of the ground, and by no window',()=>{
  // No window round the visitor is fine enough to hold it. While it lay there, the soil beside 5917, 5918 and
  // 5921 had four fifths of its contrast at medium and half at low, and changed where the window ended.
  const read=f=>readFileSync(new URL('../walk/moon/'+f,import.meta.url),'utf8'),[small]=read('field.js').match(/vec4 small\([^]+?return/),ground=read('regolith.js')
  assert.match(small,/shapeA/);assert.doesNotMatch(small,/shapeB|grain\(|quality/)
  assert.equal(ground.split('lay(shapeB,shadeB,').length,2)
  // Five tiles go round the engine, or the grooves would have a seam in the west.
  const [,turns]=ground.match(/textureGrad\(shapeB,vec2\(t\*([\d.]+),/)
  assert.ok(Math.abs(turns*2*Math.PI-5)<1e-4)
})
test('a stone does not darken the ground on its sunny side',()=>{
  // Its own height stands over that ground, at no distance. One sample to the west it throws a shadow.
  const code=readFileSync(new URL('../walk/moon/field.js',import.meta.url),'utf8'),[,sum]=code.match(/hidden\+=(.+?);/)
  const step=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)},dark=new Function('s','over','texel','wide','i','min','smoothstep','return '+sum)
  const hidden=(far,over)=>[-1,0,1].reduce((a,i)=>a+dark({y:far},over,.008,.0097,i,Math.min,step),0)
  assert.equal(hidden(0,.05),0);assert.equal(hidden(.008,.05),1);assert.equal(hidden(.4,0),0)
})
test('no shader holds a number that it cannot read',()=>{
  // Reserved words are looked for in tests/shader-words.test.js.
  for(const code of [sweptCode,grainCode,haloCode,markCode.vertex,markCode.fragment]){
    assert.doesNotMatch(code,/NaN|undefined|Infinity|--|\d[eE]-?\d/)
    let depth=0;for(const c of code){if('({'.includes(c))depth++;if(')}'.includes(c))depth--;assert.ok(depth>=0)}
    assert.equal(depth,0)
  }
})
