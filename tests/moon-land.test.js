// The ground of Tranquility Base against the survey of the crew's photographs.
// land/make-land.py writes moon-land.json next to walk/moon/land.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeGround,groundFrom,lens,mapped,relief,sight,watched,west,SMALLEST,SPAN,CELLS,WIDE} from '../walk/moon/ground.js'
import {stonesOn,surveyed,shown,stoneShape} from '../walk/moon/stones.js'
import {sky} from '../walk/moon/ephemeris.js'

const survey=JSON.parse(readFileSync(new URL('./moon-land.json',import.meta.url))),site=makeGround(),ground=groundFrom(site)
const {height}=ground,rad=Math.PI/180,mean=list=>list.reduce((a,b)=>a+b,0)/list.length
const share=(list,q)=>[...list].sort((a,b)=>a-b)[Math.min(list.length-1,Math.floor(list.length*q))]
// The surface as it is drawn, sunk by the curve of the Moon.
const drawn=(x,z)=>height(x,z)-(x*x+z*z)/3474800
function skyline([x,y,z],bearing){
  const s=Math.sin(bearing*rad),c=-Math.cos(bearing*rad);let top=-9
  for(let d=3;d<2600;d+=Math.max(.5,d*.006))top=Math.max(top,(drawn(x+s*d,z+c*d)-y)/d)
  return Math.atan(top)/rad
}

test('the ground is as high as the photographs say',()=>{
  const off=survey.heights.map(([x,z,y])=>Math.abs(height(x,z)-y))
  assert.ok(off.length>150);
  // Eagle hides the soil under it from most cameras, so its own metres are asked again.
  const under=survey.heights.filter(([x,z])=>Math.hypot(x,z)<7).map(([x,z,y])=>height(x,z)-y)
  assert.ok(under.length>4&&Math.abs(mean(under))<.025,`round Eagle the ground is ${mean(under)} m off on average`)
  assert.ok(share(off,.5)<.03,'half of them are off by '+share(off,.5));assert.ok(share(off,.9)<.10,'one in ten by '+share(off,.9));assert.ok(share(off,1)<.3,'the worst by '+share(off,1))
  const fall=Math.atan((height(-6,0)-height(6,0))/12)/rad
  assert.ok(fall>3.5&&fall<5.5,`under the lander it falls to the east by ${fall} degrees`)
})

test('feet and stones stand on the ground that is drawn',()=>{
  // Near the visitor it is seen through a soft lens. The Sun gets the same ground.
  const seen=lens(site.near,CELLS),at=k=>(k+.5)*SPAN/CELLS-SPAN/2
  let worst=0
  for(let j=300;j<724;j+=3)for(let i=300;i<740;i+=3)worst=Math.max(worst,Math.abs(height(at(i),at(j))-seen[j*CELLS+i]))
  assert.ok(worst<1e-4,'they stand '+worst+' m beside it')
})

test('land and sky meet where the photographs show it',()=>{
  for(const {from,eye,rows} of survey.skylines){
    const off=rows.map(([bearing,up])=>skyline(eye,bearing)-up),raw=mean(off.map(Math.abs))
    assert.ok(rows.length>20&&raw<.15,`from ${from} the line is off by ${raw} degrees`)
    // The panoramas differ among themselves by up to .4 degrees in level and tilt, so
    // the worst place is judged without those. The line from the lander stands as it is.
    let [a,b,c]=[0,0,0]
    if(from!=='lander')for(let turn=0;turn<200;turn++){
      const rest=rows.map(([w],i)=>off[i]-a-b*Math.sin(w*rad)-c*Math.cos(w*rad))
      a+=mean(rest)*.5;b+=mean(rows.map(([w],i)=>rest[i]*Math.sin(w*rad)));c+=mean(rows.map(([w],i)=>rest[i]*Math.cos(w*rad)))
    }
    assert.ok(Math.hypot(a,b,c)<.4,`${from} would have to lean by ${Math.hypot(a,b,c)} degrees`)
    const worst=Math.max(...rows.map(([w],i)=>Math.abs(off[i]-a-b*Math.sin(w*rad)-c*Math.cos(w*rad))))
    assert.ok(worst<.35,`from ${from} it is off by ${worst} degrees somewhere`)
  }
})

test('the measured craters are as deep as they were',()=>{
  for(const [name,x,z,d,drop] of survey.craters){
    const ring=q=>mean(Array.from({length:16},(_,i)=>height(x+q*d/2*Math.cos(i*Math.PI/8),z+q*d/2*Math.sin(i*Math.PI/8))))
    const found=Math.max(...[1,1.1,1.2,1.3].map(ring))-mean([[0,0],[.1,0],[0,.1],[-.1,0],[0,-.1]].map(([a,b])=>height(x+a*d/2,z+b*d/2)))
    assert.ok(Math.abs(found-drop)<Math.max(.1,drop*.2),`${name}: ${found} m deep, measured ${drop}`)
  }
  assert.equal(mapped[0].name,'Little West');assert.ok(mapped.length>140)
  assert.ok(height(west.x,west.z)<-25)
})

test('the double crater throws its shadows where the photographs have them',()=>{
  // Half a metre each, wholly black or wholly lit in every photograph of it. How far
  // the Sun clears the ground to its east, as a slope: rough soil is black below .04.
  const {azimuth,elevation}=sky(398000).sun,s=Math.sin(azimuth*rad),c=-Math.cos(azimuth*rad)
  const clears=([x,z])=>{let top=-9;for(let d=.3;d<40;d*=1.1)top=Math.max(top,(height(x+s*d,z+c*d)-height(x,z))/d);return Math.tan(elevation*rad)-top}
  const black=survey.black.map(clears),lit=survey.lit.map(clears)
  assert.ok(share(black,.5)<.04&&share(black,.8)<.08,`the Sun clears the black places by ${share(black,.5)} and ${share(black,.8)}`)
  assert.ok(share(lit,.1)>.08,`the lit ones by ${share(lit,.1)}`)
})

test('nothing is made up that a photograph would have shown',()=>{
  const real=new Set(mapped.map(c=>`${c.x},${c.z}`))
  for(const c of site.craters)if(!real.has(`${c.x},${c.z}`)){
    assert.ok(Math.hypot(c.x,c.z)>30+c.d/2,`a crater ${Math.hypot(c.x,c.z)} m from the lander`)
    assert.ok(c.d<=watched(c.x,c.z)**2/680,`a crater ${c.d} m wide, ${watched(c.x,c.z)} m from a camera`)
  }
  const stones=stonesOn(ground),near=stones.within(0,0,()=>60),is=s=>s.id.startsWith('photographed')
  const made=near.filter(s=>!is(s)&&Math.hypot(s.x,s.z)<40)
  assert.ok(made.length>200);for(const s of made)assert.ok(s.d<=shown(s.x,s.z),`a made-up stone of ${s.d} m at ${s.x}, ${s.z}`)
  // Those that were measured are all there, as high as they were.
  const found=new Map(near.filter(is).map(s=>[s.id,s]))
  assert.ok(surveyed.length>150)
  for(const s of surveyed)if(Math.hypot(s.x,s.z)<60){
    assert.ok(found.has(s.id),s.id+' is missing');const high=stones.top(s)-height(s.x,s.z);assert.ok(high>.015&&high<1.4&&high<s.d*1.6+.03,`${s.id} stands ${high} m high`)
  }
  // Far away nothing that was made up breaks the line between ground and sky.
  for(const s of stones.within(0,0,()=>700,.9))if(!is(s))assert.ok(stones.top(s)<sight(s.x,s.z)+.35,`a stone of ${s.d} m stands above the line at ${s.x}, ${s.z}`)
  assert.deepEqual(stonesOn(ground).within(0,0,()=>60),near)
})

test('no stone stands inside another',()=>{
  const list=stonesOn(ground).within(30,0,()=>60)
  // Half as wide as it is along a line between two of them.
  const half=(s,x,z)=>s.d/2*Math.hypot(x*Math.cos(s.yaw)-z*Math.sin(s.yaw),s.wide*(x*Math.sin(s.yaw)+z*Math.cos(s.yaw)))
  const sorted=[...list].sort((a,b)=>a.x-b.x)
  for(let i=0;i<sorted.length;i++)for(let j=i+1;j<sorted.length&&sorted[j].x-sorted[i].x<2;j++){
    const a=sorted[i],b=sorted[j],x=b.x-a.x,z=b.z-a.z,l=Math.hypot(x,z),deep=half(a,x/l,z/l)+half(b,x/l,z/l)-l
    assert.ok(deep<.02,`${a.id} and ${b.id} share ${deep} m`)
  }
})

test('no stone hangs in the air',()=>{
  // Craters too narrow for the grid of heights are pressed into the soil that is drawn.
  const pits=mapped.filter(c=>c.d<SMALLEST),shapes=[0,1,2,3].map(k=>stoneShape(k).position)
  const soil=(x,z)=>pits.reduce((q,c)=>{const r=Math.hypot(x-c.x,z-c.z)*2/c.d;return r<2.6?q+relief(r,c.depth,c.fresh):q},height(x,z))
  const list=stonesOn(ground).within(0,0,()=>34,.06);assert.ok(list.length>900)
  for(const s of list){
    const p=shapes[s.shape%4],tall=s.d*s.tall,y=height(s.x,s.z)+tall*(.5-s.sunk),c=Math.cos(s.yaw),n=Math.sin(s.yaw),ring=Array(6).fill(9)
    for(let i=0;i<p.length;i+=3){
      const a=p[i]*s.d,b=p[i+2]*s.d*s.wide,x=a*c+b*n,z=b*c-a*n,k=Math.floor((Math.atan2(z,x)/Math.PI/2+1)*6)%6
      ring[k]=Math.min(ring[k],y+p[i+1]*tall-soil(s.x+x,s.z+z))
    }
    assert.ok(ring.filter(gap=>gap>.005).length<2,`${s.id}, ${s.d} m, at ${s.x}, ${s.z} hangs ${Math.max(...ring)} m over the ground`)
  }
})

test('a lump of stone fills its box and looks outward everywhere',()=>{
  for(const [seed,fine] of [0,1,2,3].flatMap(k=>[[k,2],[10+k,1]])){
    const {position:p,normal:n}=stoneShape(seed,fine)
    for(const a of [0,1,2]){const v=p.filter((_,i)=>i%3===a);assert.ok(Math.abs(Math.min(...v)+.5)<1e-6&&Math.abs(Math.max(...v)-.5)<1e-6)}
    for(let i=0;i<p.length;i+=3){
      assert.ok(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-1)<1e-5)
      assert.ok(p[i]*n[i]+p[i+1]*n[i+1]+p[i+2]*n[i+2]>.05,`lump ${seed} looks inward at ${p.slice(i,i+3)}`)
    }
  }
})

test('no step and no crease where one grid hands over to the next',()=>{
  // How much it slopes and bends right on each line, against the same to both sides of it.
  const bend=(way,s,step)=>{
    const out=[]
    for(let t=-.95;t<.95;t+=.004){
      const p=q=>way?height(t*Math.abs(s),q):height(q,t*Math.abs(s)),[a,b,c]=[p(s-step),p(s),p(s+step)]
      out.push([Math.abs(c-a)/2/step,Math.abs(a-2*b+c)/step])
    }
    return [0,1].map(k=>share(out.map(v=>v[k]),.5))
  }
  for(const [line,step] of [[-36,.5],[40,.5],[102.4,.5],[-102.4,.5],[120,1],[-120,1],[125.44,1],[-125.44,1],[860.16,8],[-860.16,8],[1003.52,16],[-1003.52,16]])for(const way of [0,1]){
    const here=bend(way,line,step),beside=[-20,-14,-9,-5,5,9,14,20].map(k=>bend(way,line+k*step,step))
    for(const [k,name] of ['slope','crease'].entries()){
      const usual=Math.max(...beside.map(v=>v[k]))
      assert.ok(here[k]<usual*1.25+.002,`${name} ${here[k]} at ${'xz'[way]} = ${line}, beside it ${usual}`)
    }
  }
  // Where the near grid gives way to the wide one, both have the same land.
  const read=(grid,span)=>(x,z)=>{
    const n=Math.sqrt(grid.length),u=(x/span+.5)*n-.5,v=(z/span+.5)*n-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    return (grid[j*n+i]*(1-a)+grid[j*n+i+1]*a)*(1-b)+(grid[j*n+n+i]*(1-a)+grid[j*n+n+i+1]*a)*b
  }
  const near=read(site.near,SPAN),wide=read(site.wide,WIDE),off=[]
  for(let i=0;i<4000;i++){const s=(104+20*(i*.618034%1))*(i&1?1:-1),t=(i*.754877%1*2-1)*s;off.push(Math.abs(i&2?near(s,t)-wide(s,t):near(t,s)-wide(t,s)))}
  assert.ok(share(off,.5)<.01&&share(off,.9)<.08,`the two grids differ by ${share(off,.5)} and ${share(off,.9)} m`)
})

test('the small craters find the pits of stones to stand in for',()=>{
  // dishCode in ground.js renames this function, so it has to be there under this name.
  const prints=readFileSync(new URL('../walk/moon/prints.js',import.meta.url),'utf8'),field=readFileSync(new URL('../walk/moon/field.js',import.meta.url),'utf8')
  assert.equal(prints.split('vec3 pit(vec2 at,float deep,float wide,float seed,float texel){').length,2)
  assert.ok(/\bpit\(at,how\.x,how\.w,how\.z,texel\)/.test(field))
})
