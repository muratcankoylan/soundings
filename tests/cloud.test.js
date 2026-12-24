import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {PerspectiveCamera,Matrix4,Vector3} from 'three'
import {unpack,order,progress,flight,rhythm,source,DOOR,FIRST} from '../walk/cloud.js'
import {table} from '../site/projection.js'

const file=name=>readFileSync(new URL('../'+name,import.meta.url)),bin=file('site/cloud.bin')
const bytes=()=>bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length),all=unpack(bytes())
const points=JSON.parse(file('site/projection.json')),n=1361
const camera=(at,look,aspect)=>{const c=new PerspectiveCamera(60,aspect,.035,105);c.position.set(...at);c.lookAt(...look);c.updateMatrixWorld();return c}
const seen=c=>[new Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).elements,c.projectionMatrix.elements[0]]

test('each photograph of the opening is the one that hangs in the gallery',()=>{
  const sums=Object.fromEntries(file('site/SHA256SUMS').toString().trim().split('\n').map(l=>l.split('  ').reverse()))
  for(const name of ['cloud.bin','cloud.avif'])assert.equal(createHash('sha256').update(file('site/'+name)).digest('hex'),sums[name],name)
  assert.equal(all.length,n)
  const names=points.map(p=>p[0]),sorted=names.toSorted()
  for(const [i,o] of all.entries()){
    const [frame,x,y,z,u,v,w,a,b]=points[i],near=(p,q,e)=>assert.ok(Math.abs(p-q)<=e,`${frame} ${p} ${q}`)
    ;[x,y,z].forEach((k,j)=>near(o.like[j],k,2e-5));[u,v,w].forEach((k,j)=>near(o.hangs[j],k,2e-3))
    assert.deepEqual(o.near,[a,b]);assert.equal(sorted[o.turn],frame)
    assert.ok(Math.max(o.w,o.h)===48&&Math.min(o.w,o.h)>=16,frame)
  }
  assert.equal(names[FIRST],'AS11-40-5903');assert.equal(new Set(all.map(o=>o.turn)).size,n)
  // The home page reads the same two files.
  assert.deepEqual(table(bytes()).map(r=>r.slice(0,8)),all.map(o=>[...o.like,...o.hangs,...o.near]))
  assert.deepEqual(table(bytes()).at(-1).slice(8),[48*(1360%37),48*36,all.at(-1).w,all.at(-1).h])
})
test('5903 leads the way to the place where walk/objects.js hangs it',()=>{
  const [,x,y,z,w,h]=/flat\(panel,media\.portrait,([\d.]+),([\d.]+),(-[\d.]+),([\d.]+),([\d.]+)\)/.exec(file('walk/objects.js')).map(Number)
  assert.deepEqual(DOOR,[x,y,z,w,h])
})
test('the cloud grows from one place, and everybody leaves once',()=>{
  const went=order(all,FIRST),line=[];went.forEach((k,i)=>{line[k]=i})
  assert.equal(went[FIRST],0);assert.equal(new Set(went).size,n);assert.equal(line.filter(i=>i>=0).length,n)
  // Whoever leaves goes to somebody who is there already, and nobody else was nearer.
  const far=(i,j)=>Math.hypot(...all[i].like.map((v,k)=>v-all[j].like[k]))
  for(const k of [1,2,3,60,700,1300]){
    const there=line.slice(0,k),reach=i=>Math.min(...there.map(j=>far(i,j))),mine=reach(line[k])
    for(const i of line.slice(k,k+80))assert.ok(reach(i)>=mine-1e-6)
  }
})
test('the cloud never waits and never goes back, and the last few wait for the room',()=>{
  const slow=progress();let last=0
  for(let s=0;s<60;s++){const before=last;for(let i=0;i<20;i++){const p=slow.step(.05);assert.ok(p>=last&&p<=.97);last=p}if(s<25)assert.ok(Math.round(last*n)>Math.round(before*n),'second '+s)}
  // A share that is told twice, or told smaller, changes nothing.
  slow.share(.9);for(let i=0;i<40;i++)last=slow.step(.05);assert.ok(Math.abs(last-.9)<1e-9);slow.share(.3);assert.equal(slow.step(.05),last)
  slow.share(1);for(let i=0;i<40;i++)last=slow.step(.05);assert.equal(last,.97)
  slow.ready();for(let i=0;i<10;i++)last=slow.step(.05);assert.equal(last,1)
  // On a fast line it takes about two and a half seconds, and begins with one alone.
  const fast=progress(),at=[];fast.share(1);for(let t=0;t<4;t+=.02)at.push(fast.step(.02))
  assert.ok(at[5]*n<3,'one alone');assert.ok(at[50]<.3);assert.ok(at[75]>.35);assert.ok(at[130]>=.969,String(at[130]))
})
test('nobody jumps, on any screen, whenever the room is ready',()=>{
  for(const [w,h] of [[1326,829],[620,1340],[900,900]])for(const ready of [.05,.9,3.5]){
    const crowd=flight(all,{first:FIRST}),pace=progress(),c=camera([1.25,1.64,4.11],[-1.62,1.998,-6.88],w/h);crowd.resize(w,h);pace.share(1)
    let before=null,t=0,most=0;const dt=1/60
    const look=()=>{if(before)for(let i=0;i<n;i++)if(Math.max(before[i*5+3],crowd.at[i*5+3])>.02)most=Math.max(most,Math.hypot(crowd.at[i*5]-before[i*5],crowd.at[i*5+1]-before[i*5+1]));before=crowd.at.slice()}
    for(;t<ready;t+=dt){crowd.step(t,pace.step(dt));look();for(const v of crowd.at)assert.ok(Number.isFinite(v))}
    assert.ok(most<Math.hypot(w,h)*.05,`${w} ${ready} ${most}`)
    crowd.leave(t,...seen(c));crowd.step(t,1)
    for(let i=0;i<n*5;i++)if(i%5<4)assert.ok(Math.abs(crowd.at[i]-before[i])<Math.max(w,h)/200,`${ready} ${i%5} ${crowd.at[i]} ${before[i]}`)
    for(let k=0;k<70;k++)crowd.step(t+=dt,1)
    for(let i=0;i<n;i++)assert.ok(crowd.at[i*5+3]<.01)
  }
})
test('at the end 5903 covers its place on the wall, and only if all of it is in the picture',()=>{
  const w=1326,h=829,crowd=flight(all,{first:FIRST});crowd.resize(w,h);crowd.step(0,0)
  const c=camera([1.25,1.64,4.11],[-1.62,1.998,-6.88],w/h);crowd.leave(0,...seen(c))
  const [x,y,z,wide,high]=DOOR
  for(const [i,s] of [-1,1].entries())for(const [j,u] of [1,-1].entries()){
    const p=new Vector3(x+s*wide/2,y+u*high/2,z).project(c),[a,b]=crowd.door[i][j]
    assert.ok(Math.hypot(a-(p.x+1)*w/2,b-(1-p.y)*h/2)<.01)
  }
  // The others go to where they hang. Whoever stands in that gallery sees them arrive.
  const inside=flight(all,{first:FIRST});inside.resize(w,h);inside.step(0,0);const there=camera([12,1.64,3.6],[40,1.6,3.6],w/h);inside.leave(0,...seen(there));assert.equal(inside.door,null)
  inside.step(inside.AWAY+.2,1);let count=0
  for(const [i,o] of all.entries()){const p=new Vector3(...o.hangs).applyMatrix4(there.matrixWorldInverse);if(p.z>-2)continue;p.applyMatrix4(there.projectionMatrix);count++;assert.ok(Math.hypot(inside.at[i*5]-(p.x+1)*w/2,inside.at[i*5+1]-(1-p.y)*h/2)<.5)}
  assert.ok(count>1000)
})
test('whoever wants no motion sees none: light only',()=>{
  const crowd=flight(all,{first:FIRST,still:true}),pace=progress();crowd.resize(1200,800);pace.share(1);crowd.step(0,pace.step(0))
  const at=crowd.at.slice();let light=0
  for(let t=0;t<4;t+=.05){crowd.step(t,pace.step(.05));for(let i=0;i<n;i++){for(const k of [0,1,2,4])assert.equal(crowd.at[i*5+k],at[i*5+k]);assert.ok(crowd.at[i*5+3]>=at[i*5+3]-1e-6)}}
  for(let i=0;i<n;i++)light+=crowd.at[i*5+3]-at[i*5+3];assert.ok(light>300)
  crowd.leave(4,...seen(camera([1.25,1.64,4.11],[-1.62,1.998,-6.88],1.5)))
  for(let t=4;t<4.4;t+=.05){crowd.step(t,1);for(let i=0;i<n;i++)assert.equal(crowd.at[i*5],at[i*5])}
  for(let i=0;i<n;i++)assert.ok(crowd.at[i*5+3]<1e-6)
})

// The worker, with a sheet of paper that only counts.
function room({still=false,cost=0,first=cost,size=[1200,800]}={}){
  let clock=0,next=null;const said=[],ink={drawn:0,first},pen=new Proxy({},{get:(o,k)=>k==='drawImage'?()=>{ink.drawn++}:k==='getImageData'?()=>{clock+=ink.first??cost;delete ink.first}:k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})
  const stage={width:0,height:0,getContext:(kind,how)=>{assert.equal(kind,'2d');assert.ok(how.willReadFrequently);return pen}},self={requestAnimationFrame:f=>{next=f}}
  new Function('self','postMessage','close','performance','createImageBitmap',source())(self,m=>said.push(m),()=>said.push('closed'),{now:()=>clock},async()=>({height:37*48+192}))
  const tell=(...a)=>self.onmessage({data:a})
  return {said,ink,stage,tell,start:()=>tell('start',{stage,size,still,numbers:bytes(),sheet:new ArrayBuffer(8)}),
    run(ms,step=16){const end=clock+ms;let frames=0;while(clock<end&&!said.includes('closed')){clock+=step;const was=ink.drawn;next(clock);if(ink.drawn>was)frames++}return frames}}
}
test('the worker says when it is there and when it is done, and draws no more pixels than it can',async()=>{
  const page=room();await page.start();page.run(20);assert.ok(page.stage.width*page.stage.height<=1.11e6);assert.deepEqual(page.said,['on'])
  await page.tell('share',1);page.run(3000);await page.tell('ready');page.run(300)
  const c=camera([1.25,1.64,4.11],[-1.62,1.998,-6.88],1.5);await page.tell('leave',seen(c));page.run(1500);assert.deepEqual(page.said,['on','gone','closed'])
  const big=room({size:[3840,2160]});await big.start();big.run(20);const {width,height}=big.stage;assert.ok(width*height<1.11e6&&Math.abs(width/height-16/9)<.01)
})
test('it takes half of one processor at most, and fewer pixels where a picture takes long',async()=>{
  const quick=room({cost:4}),slow=room({cost:40});for(const r of [quick,slow]){await r.start();await r.tell('share',.5)}
  assert.ok(quick.run(3000)>140);slow.run(60);const wide=slow.stage.width;assert.ok(slow.run(3000)<=3000/75);assert.ok(slow.stage.width<wide*.65)
  // Where even the clock comes late, all hands are full.
  const busy=room({cost:14});await busy.start();await busy.tell('share',.5);assert.ok(busy.run(6000,55)<65)
  const drowned=room({cost:90});await drowned.start();await drowned.tell('share',.5);drowned.run(4000,150);assert.ok(drowned.run(20000,150)<=24)
  // But a telephone that saves its battery comes every 33 ms, and is in no hurry at all.
  const saving=room({cost:5});await saving.start();await saving.tell('share',.5);saving.run(1000,33.3);assert.ok(saving.run(3000,33.3)>70)
  // The first picture unpacks the sheet as well. The others do not wait for that.
  const heavy=room({cost:5,first:900});await heavy.start();await heavy.tell('share',.5);heavy.run(20);assert.ok(heavy.run(1000)>40)
})
test('one early picture does not make a slow screen a late one',()=>{
  const says=(...gaps)=>{const late=rhythm();return gaps.flat().map(gap=>late(gap,5)).slice(-60).filter(Boolean).length},steady=(n,ms)=>Array(n).fill(ms)
  for(const ms of [16.7,20,33.3])assert.equal(says(steady(200,ms)),0,ms+' ms');assert.equal(says(8,steady(200,33.3)),0);assert.equal(says(16.7,16.7,16.7,steady(200,33.3)),0)
  // A quick screen that shows every third picture only is late, and so is a slow one that misses every second.
  assert.equal(says(steady(30,16.7),steady(200,50)),60);assert.equal(says(steady(30,33.3),steady(200,66.7)),60)
})
test('where a picture takes long the room is still seen soon',async()=>{
  const page=room({cost:60}),c=camera([1.25,1.64,4.11],[-1.62,1.998,-6.88],1.5);await page.start();await page.tell('share',1);page.run(3000);await page.tell('ready');await page.tell('leave',seen(c))
  page.run(1500);assert.ok(page.said.includes('gone'))
})
test('behind a sentence that has to be read the photographs grow dark and rest',async()=>{
  const page=room();await page.start();page.run(500);await page.tell('quiet');page.run(1500);const {drawn}=page.ink;page.run(1500);assert.equal(page.ink.drawn,drawn)
})
test('a sheet that is not ours is refused, and the page stays as it was',async()=>{
  const page=room();await page.tell('start',{stage:page.stage,size:[9,9],numbers:new ArrayBuffer(40),sheet:new ArrayBuffer(1)});assert.deepEqual(page.said,['no','closed'])
  const css=file('walk/dark.css').toString();assert.match(css,/#cloud\.on\+#status>span\{[^}]*background:linear/);assert.match(css,/#sorted\{display:none/)
  // Under a sentence that says what went wrong nobody reads about photographs. Both lines weigh the same.
  assert.ok(css.indexOf('#status:has(#recovery:not([hidden])) :is(#arriving,#meanwhile,#sorted){display:none}')>css.indexOf('#cloud.on+#status #sorted{display:block}'))
  // The words are below the photographs in the page, and so above them on the screen.
  const html=file('walk/index.html').toString();assert.match(html,/<canvas id="cloud" aria-hidden="true"><\/canvas>\n<div id="status">/)
  assert.match(css,/#cloud\{[^}]*pointer-events:none/)
})
