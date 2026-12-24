// The easel with a photograph that came as a link, or that somebody chose on the plan.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {createLetter} from '../walk/letter.js'
import {read,write} from '../walk/moon/tour.js'

const written=[]
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='fillText'?t=>written.push(t):o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
// A long sentence stands on two lines.
const spoken=()=>written.join(' ')
const rest=()=>new Promise(setImmediate)
const make=(letter,more={})=>{written.length=0;const outside={letter};return {outside,easel:createLetter({T,outside,...more})}}

test('a photograph of the crew is there at once, in its own shape and with its own name',async()=>{
  const asked=[],image=new T.Texture()
  const {easel}=make({id:'as11-40-5874',scan:true,from:'plan',state:'ready'},{photo:async id=>{asked.push(id);return image},title:()=>({w:1224,h:1280,label:'The flag'})})
  easel.update(.1);await rest();for(let i=0;i<12;i++)easel.update(.1)
  assert.deepEqual(asked,['as11-40-5874']);assert.ok(easel.ready);assert.deepEqual(written,['THE PHOTOGRAPH YOU CHOSE','AS11-40-5874 · The flag'])
  const {uniforms}=easel.group.children.find(o=>o.material.uniforms).material;assert.equal(uniforms.image.value,image);assert.equal(uniforms.wide.value,1224/1280)
})
test('the same photograph in a link that somebody passed on is not called one that the visitor chose',()=>{
  const {easel}=make({id:'as11-40-5874',scan:true,from:'',state:'ready'},{photo:()=>new Promise(()=>{}),title:()=>({w:1224,h:1280,label:'The flag'})})
  easel.update(.1);assert.deepEqual(written,['A PHOTOGRAPH FOR YOU','AS11-40-5874 · The flag'])
})
test('the sign says that the green is in the scan, once both have come, and only of this picture',async()=>{
  const line='The green is in the scan. On the film the sky is black.';let come
  const {easel,outside}=make({id:'as11-40-5874',scan:true,from:'plan',state:'ready'},{photo:async()=>new T.Texture(),title:()=>({w:1224,h:1280,label:'The flag'}),
    cast:id=>id.endsWith('5874')?new Promise(done=>come=()=>done(line)):''})
  for(let i=0;i<12;i++){easel.update(.1);await rest()}
  assert.ok(easel.ready,'nobody waits for a line');assert.ok(!spoken().includes(line))
  come();await rest();easel.update(.1);assert.ok(spoken().endsWith(line));assert.ok(easel.ready)
  written.length=0;outside.letter={id:'as11-40-5950',scan:true,from:'plan',state:'ready'};for(let i=0;i<12;i++){easel.update(.1);await rest()}
  assert.ok(easel.ready);assert.ok(!spoken().includes(line))
  // A measurement that fails takes no picture away.
  const w=make({id:'as11-40-5874',scan:true,from:'plan',state:'ready'},{photo:async()=>new T.Texture(),title:()=>({w:1224,h:1280}),cast:async()=>{throw Error('no sheet')}})
  for(let i=0;i<20;i++){w.easel.update(.1);await rest()}
  assert.ok(w.easel.ready);assert.doesNotMatch(written.join(' '),/could not/)
})
test('a scan that does not come is said to be missing',async()=>{
  const {easel}=make({id:'as11-40-5874',scan:true,from:'plan',state:'ready'},{photo:async()=>{throw Error('offline')}})
  for(let i=0;i<30;i++){easel.update(.1);await rest()}
  assert.equal(easel.ready,false);assert.match(spoken(),/could not be shown/)
})
test('what somebody sent comes up once this computer has made it, and says whose it is',()=>{
  const {easel,outside}=make({id:'for-you',from:'',state:'waiting'})
  easel.update(1);assert.match(written.join(' '),/SOMEBODY SENT YOU A PHOTOGRAPH/);assert.equal(easel.ready,false)
  outside.letter={id:'for-you',from:'',state:'ready',canvas:{},t:398580};for(let i=0;i<20;i++)easel.update(.1);assert.equal(easel.ready,false,'it takes five seconds')
  for(let i=0;i<40;i++)easel.update(.1);assert.ok(easel.ready);assert.match(spoken(),/Taken by a visitor at 110:43:00/)
  const chosen=make({id:'for-you',from:'plan',state:'ready',canvas:{},t:398580});chosen.easel.update(.1);assert.equal(spoken(),'THE VIEW YOU CHOSE 110:43:00 mission time, in this museum’s reconstruction.')
})
test('nobody walks through the easel, and nobody is caught on it',()=>{
  let seed=7;const roll=()=>(seed=seed*16807%2147483647)/2147483647
  for(const narrow of [false,true]){
    const {easel}=make({id:'for-you',from:'',state:'waiting'},{narrow}),{x:X,z:Z}=easel.group.position,turn=easel.group.rotation.y
    const deep=p=>{const x=p.x-X,z=p.z-Z,u=x*Math.cos(turn)-z*Math.sin(turn),v=x*Math.sin(turn)+z*Math.cos(turn);return Math.abs(u)<.79&&v<.61&&v>-.71}
    for(let n=0;n<300;n++){
      const a=roll()*6.28;let p={x:X+2.4*Math.cos(a),z:Z+2.4*Math.sin(a)},way=Math.atan2(Z-p.z,X-p.x)+(roll()-.5)*1.2
      for(let i=0;i<160;i++){const q={x:p.x+.05*Math.cos(way),z:p.z+.05*Math.sin(way)};easel.block(q,p);assert.ok(!deep(q),'inside');p=q}
      // Whoever turns round is free at once.
      const before=Math.hypot(p.x-X,p.z-Z),out=Math.atan2(p.z-Z,p.x-X)
      for(let i=0;i<20;i++){const q={x:p.x+.05*Math.cos(out),z:p.z+.05*Math.sin(out)};easel.block(q,p);p=q}
      assert.ok(Math.hypot(p.x-X,p.z-Z)>before+.9)
    }
  }
})
test('a number that the archive does not have is no fault of the visitor’s line',async()=>{
  const {easel}=make({id:'as11-40-5899',scan:true,from:'',state:'ready'},{photo:async()=>{throw Error('no such record')},title:()=>({})})
  for(let i=0;i<30;i++){easel.update(.1);await rest()}
  assert.equal(easel.ready,false);assert.match(written.join(' '),/The archive here has no photograph with this number\./);assert.doesNotMatch(written.join(' '),/connection|could not/)
})
test('a picture of our own time comes as more than twenty letters',()=>{
  const {easel}=make({id:'for-you',from:'',state:'waiting'});easel.update(1);assert.match(written.join(' '),/It came as a few letters/);assert.doesNotMatch(written.join(' '),/twenty/)
})
// A walk that somebody laid out for somebody else: see walk/moon/tour.js.
const walk=(more={},words=['Look.','And here?'])=>read(write({title:'For Ben',by:'Anna',stops:words.map(w=>({at:'as11-40-5874',words:w})),...more}))
const first=(tour,more)=>({tour,from:'',id:'as11-40-5874',scan:true,state:'ready',...more})
const sign=(letter,more)=>{const {easel,outside}=make(letter,{photo:async()=>new T.Texture(),...more});easel.update(.1);return {easel,outside,text:written.map(t=>t.replace(/[\u2068\u2069]/g,''))}}
test('the sign of a walk says that somebody made it, its title, how many places it has, and who speaks',()=>{
  assert.deepEqual(sign(first(walk())).text,['SOMEBODY MADE A WALK FOR YOU','“For Ben”','2 places on the Moon, each with a few words.','Written by a visitor, signed “Anna”'])
  assert.deepEqual(sign(first(walk({title:'',by:''},['Look.','']))).text,['SOMEBODY MADE A WALK FOR YOU','2 places on the Moon.','Written by a visitor'])
  assert.deepEqual(sign(first(walk({title:'',by:''},['']))).text,['SOMEBODY MADE A WALK FOR YOU','One place on the Moon.','Chosen by a visitor'])
  assert.equal(sign(first(walk(),{from:'plan'})).text[0],'THE WALK FROM THE MAP')
  assert.deepEqual(sign({tour:false,from:'',id:'',state:'broken'}).text,['THIS LINK IS NOT COMPLETE','Some of its letters are missing.','Ask for the link once more.'])
  // Before anybody has read the letters it says only what is known.
  assert.deepEqual(sign({tour:null,from:'',id:'',state:'waiting'}).text,['SOMEBODY MADE A WALK FOR YOU','This computer is making the picture.'])
})
test('whoever comes back from a walk finds the picture of the place where they go on',async()=>{
  const gone=[],pictures=[],photo=async id=>{const t=new T.Texture();t.dispose=()=>gone.push(id);pictures.push(id);return t}
  const {easel,outside}=sign(first(walk()),{photo}),{uniforms}=easel.group.children.find(o=>o.material.uniforms).material
  await rest();for(let i=0;i<12;i++)easel.update(.1);assert.ok(easel.ready)
  written.length=0;outside.letter=first(walk(),{id:'as11-40-5903',n:2,of:2,begun:true});easel.update(.1)
  assert.equal(easel.ready,false);assert.deepEqual(gone,['as11-40-5874']);assert.equal(uniforms.image.value,null);assert.equal(written[0],'YOUR WALK GOES ON HERE');assert.equal(written[2],'Place 2 of 2.')
  await rest();for(let i=0;i<12;i++)easel.update(.1);assert.ok(easel.ready);assert.deepEqual(pictures,['as11-40-5874','as11-40-5903'])
  // A place that nobody photographed: the picture is made here, and comes up like a letter's.
  outside.letter=first(walk(),{id:'stop-1',scan:undefined,state:'waiting',n:1,of:2,begun:true});easel.update(.1);assert.equal(easel.ready,false);assert.ok(written.includes('This computer is making the picture.'))
  outside.letter={...outside.letter,state:'ready',canvas:{}};for(let i=0;i<60;i++)easel.update(.1);assert.ok(easel.ready)
})
test('a photograph that arrives when another one stands there already is thrown away',async()=>{
  let come;const gone=[],{easel,outside}=sign(first(walk()),{photo:id=>new Promise(done=>{const t=new T.Texture();t.dispose=()=>gone.push(id);if(id==='as11-40-5874')come=()=>done(t);else done(t)})})
  outside.letter=first(walk(),{id:'as11-40-5903',n:2,of:2,begun:true});easel.update(.1);await rest();come();await rest()
  for(let i=0;i<12;i++)easel.update(.1);assert.ok(easel.ready);assert.deepEqual(gone,['as11-40-5874'])
})
// W is the key that everybody presses first. The real body walks, and stepin.js takes it through.
test('whoever comes with a link looks at the middle of the easel, and the first key leads into its picture',async()=>{
  const {PLACES}=await import('../walk/opening.js'),{body}=await import('../walk/body.js'),{stepIn}=await import('../walk/stepin.js')
  for(const [narrow,aspect,fov] of [[false,1.6,60],[false,2.1,60],[true,.46,74],[true,.75,74]]){
    const {outside,easel}=make({id:'as11-40-5874',scan:true,from:'plan',state:'ready'},{narrow,photo:async()=>new T.Texture(),title:()=>({w:1224,h:1280})}),went=[]
    Object.assign(outside,{leads:()=>true,into:async id=>went.push(id)>0,ready:true})
    const {at,easel:middle}=PLACES[narrow?'narrow':'wide'],camera=new T.PerspectiveCamera(fov,aspect,.035,105);camera.position.set(...at);camera.lookAt(...middle);camera.updateMatrixWorld()
    // The middle of the sheet stands in the middle of the view, and all of it is seen.
    const sheet=easel.group.children.find(o=>o.material.uniforms),on=(x,y)=>new T.Vector3(x,y,0).applyMatrix4(sheet.matrixWorld).project(camera)
    assert.ok(Math.hypot(on(0,1.5).x,on(0,1.5).y)<.02);for(const x of [-.5,.5])for(const y of [1,2])assert.ok(Math.abs(on(x,y).x)<1&&Math.abs(on(x,y).y)<1)
    const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget();win.matchMedia=()=>({matches:false,addEventListener(){}});win.navigator={getGamepads:()=>[]}
    Object.assign(doc,{defaultView:win,hasFocus:()=>true});Object.assign(canvas,{ownerDocument:doc,style:{},focus(){},hasPointerCapture:()=>false})
    const walker=body(T,camera,canvas,{reduced:false,constrain:(p,last)=>easel.block(p,last)}),inward=stepIn({T,vault:{easel:new T.Object3D(),lifting:false,stats:{}},outside,camera})
    inward.offer(easel);easel.update(1);await rest();easel.update(1);easel.update(1);assert.ok(easel.ready)
    const go=seconds=>{for(let t=0;t<seconds;t+=1/60){walker.update(1/60);camera.updateMatrixWorld();inward.update(1/60,walker.pressing)}}
    go(1);assert.deepEqual(went,[],'nobody is taken along who stands still')
    win.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:'KeyW'}));go(5);await rest()
    assert.deepEqual(went,['as11-40-5874'],`${narrow?'narrow':'wide'} ${aspect}`)
  }
})
// A thumb on glass walks where it can, and hardly ever straight on. Two of three visitors slid
// along the front and past their present.
test('whoever walks on against a finished picture gets in from every side, and is free as soon as they turn or go back',async()=>{
  const {body}=await import('../walk/body.js'),{stepIn}=await import('../walk/stepin.js'),dt=1/60
  const visit=async(off,deg,{finished=true}={})=>{
    const {outside,easel}=make({id:'as11-40-5874',scan:true,from:'',state:'ready'},{photo:async()=>new T.Texture(),title:()=>({w:1224,h:1280})}),went=[]
    Object.assign(outside,{leads:()=>true,into:async id=>went.push(id)>0,ready:true})
    if(finished){easel.update(1);await rest();easel.update(1);easel.update(1)}
    // Two metres before the front, on a line that meets it 'off' metres beside the middle.
    const camera=new T.PerspectiveCamera(60,1.6,.035,105),turn=easel.group.rotation.y,a=deg*Math.PI/180
    easel.group.localToWorld(camera.position.set(off-Math.tan(a)*1.4,1.64,2.02));camera.rotation.set(0,turn-a,0,'YXZ');camera.updateMatrixWorld()
    const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget();win.matchMedia=()=>({matches:false,addEventListener(){}});win.navigator={getGamepads:()=>[]}
    Object.assign(doc,{defaultView:win,hasFocus:()=>true});Object.assign(canvas,{ownerDocument:doc,style:{},focus(){},hasPointerCapture:()=>false})
    const inward=stepIn({T,vault:{easel:new T.Object3D(),lifting:false,stats:{}},outside,camera});inward.offer(easel)
    const walker=body(T,camera,canvas,{reduced:false,constrain(p,last){const {x,z}=p;easel.block(p,last);inward.hold(p,last,x,z)}})
    const key=(type,code)=>win.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}))
    const go=async(seconds,until=()=>false)=>{for(let t=0;t<seconds&&!until();t+=dt){walker.update(dt);camera.updateMatrixWorld();inward.update(dt,walker.pressing);if(!(Math.round(t*60)%20))await rest()}}
    const at=()=>easel.group.worldToLocal(camera.position.clone())
    return {went,key,go,at,camera,turn,inward}
  }
  for(const off of [-.5,-.25,0,.25,.5])for(const deg of [-40,-30,-20,-10,0,10,20,30,40]){
    const v=await visit(off,deg);v.key('keydown','KeyW');await v.go(6,()=>v.went.length)
    assert.deepEqual(v.went,['as11-40-5874'],`${deg}° from straight on, ${off} m beside the middle`)
  }
  for(const deg of [-40,0,40]){
    const v=await visit(0,deg);v.key('keydown','KeyW');await v.go(3,()=>v.inward.stats.push>0);const stood=v.at()
    await v.go(.2);assert.ok(v.at().distanceTo(stood)<.02,'held');v.key('keyup','KeyW')
    v.key('keydown','KeyS');await v.go(.7);assert.ok(v.at().distanceTo(stood)>.4,'back');v.key('keyup','KeyS')
    const w=await visit(0,deg);w.key('keydown','KeyW');await w.go(3,()=>w.inward.stats.push>0);const there=w.at()
    w.key('keyup','KeyW');w.key('keydown','KeyD');await w.go(.7);assert.ok(w.at().distanceTo(there)>.4,'aside');assert.deepEqual([v.went,w.went],[[],[]])
  }
  // Nobody waits at an empty sheet that leads nowhere yet.
  const v=await visit(0,25,{finished:false});v.key('keydown','KeyW');await v.go(5);assert.deepEqual(v.went,[]);assert.ok(Math.abs(v.at().x)>.8)
})
test('everybody else begins where neither lamp nor loupe hides the door, and looks the same way as before',async()=>{
  const {PLACES:{wide:{at,look}}}=await import('../walk/opening.js'),far=(a,b)=>Math.atan2(a,b)
  assert.ok(Math.abs(far(at[0]-look[0],at[2]-look[2])-far(2.87,10.99))<1e-9);assert.ok(Math.abs(look[1]-at[1]-.358)<1e-9)
  // The nearer edge of the lamp's bar and of the loupe, and the door's own edges: see museum/room/room.json.
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8');assert.match(code,/camera\.lookAt\(\.\.\.\(came\.tour\|\|came\.photo\|\|came\.frame\?easel:look\)\)/)
})
