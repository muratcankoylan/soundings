import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {body} from '../walk/body.js'
import {createGait,EYE} from '../walk/moon/gait.js'
import {GRAVITY} from '../walk/moon/frame.js'
import {blocker,setDown,GIRTH} from '../walk/moon/solid.js'

function visitor(make=body,constrain=(p,q)=>{p.x=Math.max(-3,Math.min(3,p.x))}){
  const camera=new T.PerspectiveCamera(60,1.6,.05,100)
  camera.position.set(0,1.64,0)
  const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget(),steps=[],paused=[]
  win.matchMedia=()=>({matches:false,addEventListener(){}})
  win.navigator={getGamepads:()=>[]}
  Object.assign(doc,{defaultView:win,hasFocus:()=>true})
  Object.assign(canvas,{ownerDocument:doc,style:{},focus(){},setPointerCapture(){},hasPointerCapture:()=>false,
    getBoundingClientRect:()=>({left:0,top:0,width:800})})
  const walker=make(T,camera,canvas,{constrain,reduced:false,onPause:()=>paused.push(1),onStep:(p,v,side)=>steps.push([p.x,p.z,v,side])})
  const key=(type,code)=>win.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}))
  // A finger may leave the picture before it is lifted, so the window hears that.
  const pointer=(type,data)=>(type==='pointerup'?win:canvas).dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerId:1,button:0,isPrimary:true,clientX:600,clientY:300,...data}))
  return {walker,camera,canvas,steps,paused,press:e=>win.dispatchEvent(e),down:c=>key('keydown',c),up:c=>key('keyup',c),pointer,
    run(seconds,dt=1/60){for(let t=0;t<seconds-1e-9;t+=dt)walker.update(dt)}}
}
// The same half minute with the keys of the museum.
function outing(v){
  v.down('KeyW');v.run(2);v.down('ShiftLeft');v.run(1.5);v.up('ShiftLeft');v.down('ArrowLeft');v.run(.9);v.up('ArrowLeft')
  v.down('KeyD');v.run(3);v.up('KeyD');v.down('Space');v.run(1);v.up('Space');v.down('KeyC');v.run(1.3);v.up('KeyC')
  v.up('KeyW');v.down('KeyS');v.run(2.2);v.up('KeyS');v.run(1);v.down('PageUp');v.run(.4);v.up('PageUp');v.run(.5)
  return [...v.camera.position.toArray(),v.camera.rotation.x,v.camera.rotation.y,v.camera.rotation.z,v.camera.zoom,v.steps.length,...v.steps.at(-1)]
}

test('in the museum every key does what it did before there was a Moon',()=>{
  // Written down from the version that knew only the museum's floor.
  const before=[.6010006889375984,1.64,-11.991311339851801,.62,1.6649999999999991,0,1,21,.01839717525039887,-11.936265019655877,1.6799999352091686,-1]
  outing(visitor()).forEach((x,i)=>assert.ok(Math.abs(x-before[i])<1e-9,i+': '+x+' '+before[i]))
})

test('a Mac says nothing of a key that is let go while Command is down, and nobody walks on for that',()=>{
  const v=visitor(),z=()=>v.camera.position.z
  v.down('KeyW');v.run(1);assert.ok(z()<-.5)
  // Command and Tab: the browser hears Command go up, and never W.
  v.press(Object.assign(new Event('keyup'),{key:'Meta',code:'MetaLeft'}))
  v.run(1);const at=z();v.run(1);assert.ok(Math.abs(z()-at)<1e-6)
  // The key works as before afterwards.
  v.down('KeyW');v.run(1);assert.ok(z()<at-.5);v.up('KeyW');v.run(1)
  // Any other key that is let go stops only itself.
  v.down('KeyW');v.down('ShiftLeft');v.run(.5);v.up('ShiftLeft');const on=z();v.run(1);assert.ok(z()<on-.5)
})

test('one jump of the mouse that no hand has made does not turn the visitor round',()=>{
  const v=visitor();v.canvas.ownerDocument.pointerLockElement=v.canvas;v.canvas.ownerDocument.defaultView.innerWidth=1280
  const slide=(x,y=0)=>v.canvas.ownerDocument.dispatchEvent(Object.assign(new Event('mousemove'),{movementX:x,movementY:y}))
  const turned=run=>{v.run(1);const from=v.camera.rotation.y;run();v.run(1);return from-v.camera.rotation.y}
  const steady=turned(()=>{for(let i=0;i<20;i++)slide(8)})
  assert.ok(steady>.05)
  assert.ok(Math.abs(turned(()=>{for(let i=0;i<20;i++){if(i===10)slide(-900,300);slide(8)}})-steady)<1e-3)
  // A hand that throws the mouse gathers speed, and is followed all the way.
  assert.ok(Math.abs(turned(()=>{for(const x of[20,90,260,420,420,200,40])slide(x)})-steady*1450/160)<.02)
})

function moon(v,options={}){
  const height=options.height??(()=>0),events=[]
  const gait=createGait({height,block:options.block,step:e=>events.push(['step',e]),land:e=>events.push(['land',e])})
  const taps=[]
  return {gait,events,taps,ground:{keys:new Set(['KeyE']),key:c=>taps.push(c),tap:k=>taps.push(k),place:gait.place,update:gait.update}}
}

test('the key with an M on it opens the missions on a French keyboard too, where it lies beside the L',()=>{
  const v=visitor(),m=moon(v);m.ground.keys=new Set(['KeyM'])
  const press=(key,code)=>{const e=Object.assign(new Event('keydown',{cancelable:true}),{key,code});v.press(e);v.up(code);return e.defaultPrevented}
  // In the rooms it belongs to moon-button.js.
  assert.equal(press('m','Semicolon'),false)
  v.walker.cross({camera:new T.PerspectiveCamera(60,1.6,.05,9000),ground:m.ground,x:30,y:2,z:-7,turn:0})
  press('m','Semicolon');press('M','Semicolon');press('m','KeyM');press('m','KeyM');assert.deepEqual(m.taps,['KeyM','KeyM','KeyM','KeyM'])
})

test('the brackets turn the clock on a keyboard that hides them behind a second key',()=>{
  const v=visitor(),m=moon(v);m.ground.keys=new Set(['BracketLeft','BracketRight'])
  const press=(key,code,more)=>{const e=Object.assign(new Event('keydown',{cancelable:true}),{key,code,...more});v.press(e);v.up(code);return e.defaultPrevented}
  // Inside the museum nothing listens for them.
  assert.equal(press('[','Digit8',{ctrlKey:true,altKey:true}),false)
  v.walker.cross({camera:new T.PerspectiveCamera(60,1.6,.05,9000),ground:m.ground,x:30,y:2,z:-7,turn:0})
  press('[','BracketLeft');press('[','Digit8',{ctrlKey:true,altKey:true});press(']','Digit6',{altKey:true})
  assert.deepEqual(m.taps.splice(0),['BracketLeft','BracketLeft','BracketRight'])
  // They work again and again, and a key that is held down turns the clock once.
  press(']','Digit6',{altKey:true});press(']','Digit6',{altKey:true,repeat:true});press(']','Digit9',{ctrlKey:true,altKey:true})
  assert.deepEqual(m.taps.splice(0),['BracketRight','BracketRight'])
  // What belongs to the browser stays there.
  assert.equal(press('[','BracketLeft',{metaKey:true}),false);assert.equal(press('8','Digit8'),false);assert.equal(press('[','BracketLeft',{ctrlKey:true}),false)
  assert.equal(m.taps.length,0)
})

test('a button that has the focus keeps only the key that presses it, in the rooms and outside',()=>{
  const v=visitor(),m=moon(v)
  const on=(kind,code,up=true)=>{
    const e=Object.assign(new Event('keydown',{cancelable:true}),{code})
    Object.defineProperty(e,'target',{value:{closest:list=>list.split(',').includes(kind)?{}:null}})
    v.press(e);if(up)v.up(code);return e.defaultPrevented
  }
  // Somebody has gone round with Tab, and walks on: on with the arrows, round, and with W.
  for(const kind of ['button','a'])for(const code of ['ArrowUp','KeyW']){
    const {z}=v.camera.position;on(kind,code,false);v.run(1);v.up(code);v.run(.5)
    assert.ok(v.camera.position.z<z-1,`${code} walks while a ${kind} has the focus`)
  }
  const yaw=v.camera.rotation.y;on('button','ArrowRight',false);v.run(.5);v.up('ArrowRight');v.run(.2);assert.ok(v.camera.rotation.y<yaw-.5)
  on('button','ArrowLeft',false);v.run(.5);v.up('ArrowLeft');v.run(.2)
  // The key that presses it stays with it, and so does what is typed into a field or on the pause page.
  assert.equal(on('button','Space',false),false);v.run(.3);assert.equal(v.walker.inspecting,false);v.up('Space')
  for(const kind of ['input','textarea','select','dialog']){
    const {z}=v.camera.position;assert.equal(on(kind,'KeyW',false),false);v.run(1);v.up('KeyW');assert.ok(Math.abs(v.camera.position.z-z)<1e-9,kind)
  }
  assert.equal(v.paused.length,0);on('button','Escape');assert.equal(v.paused.length,1,'Escape pauses, wherever the focus is')
  on('button','KeyE');assert.deepEqual(m.taps,[],'inside, E is nobody’s key')
  v.walker.cross({camera:new T.PerspectiveCamera(60,1.6,.05,9000),ground:m.ground,x:30,y:2,z:-7,turn:0})
  on('button','KeyE');assert.deepEqual(m.taps,['KeyE'])
  on('input','KeyE');assert.deepEqual(m.taps,['KeyE'],'what is typed into a field stays there')
  on('button','Space');v.run(1);assert.equal(m.gait.state.air,false)
  on('div','Space');v.run(.3);assert.equal(m.gait.state.air,true)
})

test('a visitor who walks through a doorway goes on walking, and comes back to the same place',()=>{
  const v=visitor(),m=moon(v),turn=-4.1
  v.down('KeyW');v.run(1.5)
  const before={...v.walker.pose()},speed=1.68
  const eye=new T.PerspectiveCamera(60,1.6,.05,9000)
  v.walker.cross({camera:eye,ground:m.ground,x:30,y:2,z:-7,turn})
  const there=v.walker.pose()
  assert.equal(v.walker.camera,eye);assert.equal(there.outside,true)
  assert.ok(Math.abs(there.yaw-before.yaw-turn)<1e-12);assert.ok(Math.abs(eye.position.y-2-EYE)<1e-12)
  // The speed turned with them.
  assert.ok(Math.abs(Math.hypot(m.gait.state.vx,m.gait.state.vz)-speed)<.01)
  assert.ok(m.gait.state.vx*-Math.sin(there.yaw)+m.gait.state.vz*-Math.cos(there.yaw)>speed-.01)
  const {x,z}=m.gait.state;v.run(1)
  assert.ok(Math.hypot(m.gait.state.x-x,m.gait.state.z-z)>1,'the held key still walks')
  assert.deepEqual([v.camera.position.x,v.camera.position.z],[before.x,before.z],'the museum camera stays where it was')
  v.up('KeyW');v.run(3)
  v.walker.cross({x:before.x,y:1.7,z:before.z,turn:-turn})
  const back=v.walker.pose()
  assert.equal(back.outside,false);assert.equal(v.walker.camera,v.camera)
  assert.ok(Math.abs(back.yaw-before.yaw)<1e-12);assert.ok(Math.abs(back.x-before.x)<1e-12&&Math.abs(back.z-before.z)<1e-12)
  assert.ok(Math.abs(back.y-1.7)<1e-12);v.run(1);assert.ok(Math.abs(v.walker.pose().y-1.64)<.002,'the eye settles to its height indoors')
})

test('at Eagle’s window the arrows fly as A and D do, and everywhere else they turn the head',()=>{
  const v=visitor(),m=moon(v),asked=[];let flying=true
  const ground={...m.ground,get flying(){return flying},update(dt,input){asked.push(input);return m.ground.update(dt,input)}}
  v.walker.cross({camera:new T.PerspectiveCamera(60,1.6,.05,9000),ground,x:30,y:2,z:-7,turn:0})
  const {yaw}=v.walker.pose()
  for(const [key,across] of [['ArrowRight',1],['KeyD',1],['ArrowLeft',-1],['KeyA',-1]]){v.down(key);v.run(.5);assert.equal(asked.at(-1).across,across,key);v.up(key)}
  assert.equal(v.walker.pose().yaw,yaw,'the window stays where it was')
  v.down('ArrowDown');v.run(.2);assert.equal(asked.at(-1).forward,-1);v.up('ArrowDown')
  flying=false;v.down('ArrowRight');v.run(.5);v.up('ArrowRight');assert.equal(asked.at(-1).across,0);assert.ok(v.walker.pose().yaw<yaw-.5)
})
test('keys, taps and jumps outside reach the ground they are meant for',()=>{
  const v=visitor(),m=moon(v)
  v.down('KeyE');assert.deepEqual(m.taps,[],'inside, E is nobody’s key')
  v.up('KeyE')
  v.walker.cross({camera:new T.PerspectiveCamera(),ground:m.ground,x:0,y:0,z:0})
  v.down('KeyE');v.up('KeyE');assert.deepEqual(m.taps,['KeyE'])
  v.pointer('pointerdown',{pointerType:'mouse'});v.pointer('pointerup',{pointerType:'mouse'})
  assert.equal(m.taps.at(-1),'mouse')
  // A finger that comes and goes jumps.
  v.pointer('pointerdown',{pointerType:'touch'});v.pointer('pointerup',{pointerType:'touch'});v.run(.2)
  assert.equal(m.gait.state.leap,true)
  v.run(3);assert.equal(m.gait.state.leap,false)
  v.down('Space');v.run(.1);assert.equal(v.walker.inspecting,false,'outside, the space bar does not look closer')
  v.up('Space');v.run(4);v.down('KeyF');v.run(.4);assert.equal(v.walker.inspecting,true);assert.ok(v.walker.camera.zoom>2)
})

test('the left button releases the shutter while the right one holds the camera up',()=>{
  // Pointer Events: a second button of the same mouse sends pointermove and mousedown, and no pointerdown.
  const v=visitor(),m=moon(v),mouse=(type,data)=>v.canvas.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{button:0,...data}))
  v.walker.cross({camera:new T.PerspectiveCamera(),ground:m.ground,x:0,y:0,z:0})
  v.pointer('pointerdown',{pointerType:'mouse',button:2,buttons:2});mouse('mousedown',{button:2});v.run(.5);assert.ok(v.walker.inspecting);assert.deepEqual(m.taps,[])
  v.pointer('pointermove',{pointerType:'mouse',buttons:3});mouse('mousedown');assert.deepEqual(m.taps,['mouse'])
  v.pointer('pointerup',{pointerType:'mouse',button:2});v.run(.5);assert.equal(v.walker.inspecting,false)
  // The left button alone acts when it is lifted, and once.
  v.pointer('pointerdown',{pointerType:'mouse'});mouse('mousedown');v.pointer('pointerup',{pointerType:'mouse'});assert.deepEqual(m.taps,['mouse','mouse'])
})
test('a leap follows the gravity of the Moon',()=>{
  for(const hold of [.02,.2,.6]){
    const g=createGait({height:()=>0});let air=0,top=0
    for(let i=0;i<900;i++){
      const s=g.update(1/120,{yaw:0,across:0,forward:0,jump:i/120<hold})
      if(s.leap){air+=1/120;top=Math.max(top,s.lift)}
    }
    // Up and down again: t = 2v/g and h = v²/2g.
    const v=GRAVITY*air/2;assert.ok(Math.abs(v*v/(2*GRAVITY)-top)<.03,[hold,air,top].join(' '))
    assert.ok(top>.5&&top<2.1);assert.equal(g.state.lift,0)
  }
})

test('a pace is a short flight, and it takes a while to stop',()=>{
  const steps=[],g=createGait({height:()=>0,step:e=>steps.push(e)}),go={yaw:0,across:0,forward:1}
  for(let i=0;i<120*10;i++)g.update(1/120,go)
  const [a,b]=steps.slice(-2),pace=Math.hypot(a.x-b.x,a.z-b.z)
  assert.ok(Math.abs(g.state.speed-1.18)<.05);assert.ok(pace>.6&&pace<1,String(pace));assert.notEqual(a.side,b.side)
  const z=g.state.z;for(let i=0;i<360;i++)g.update(1/120,{yaw:0,across:0,forward:0})
  const slide=Math.abs(g.state.z-z);assert.ok(slide>.3&&slide<1,'stopped after '+slide)
  // The same with frames of any length.
  const rough=createGait({height:()=>0});for(let i=0;i<150;i++)rough.update(1/15,go)
  assert.ok(Math.abs(rough.state.z-z)<.25,[rough.state.z,z].join(' '))
})

test('boots go round what stands there, and over what is low',()=>{
  const list=[{x:0,z:-3,r:.3},{from:[-2,-6],to:[2,-6],r:.05,top:.4}],height=()=>0
  const g=createGait({height,block:blocker(()=>list,height)}),go={yaw:0,across:0,forward:1}
  g.place(.1,0);let near=9
  for(let i=0;i<120*7;i++){const s=g.update(1/120,go);near=Math.min(near,Math.hypot(s.x,s.z+3))}
  assert.ok(near>=.3+GIRTH-1e-6,'kept '+near);assert.ok(g.state.z<-3.4,'slid past, at '+g.state.z)
  for(let i=0;i<120*6;i++)g.update(1/120,go)
  assert.ok(Math.abs(g.state.z+6-.05-GIRTH)<.01,'stands before the rail')
  for(let i=0;i<54;i++)g.update(1/120,{...go,jump:true})
  for(let i=0;i<120*5;i++)g.update(1/120,go)
  assert.ok(g.state.z<-6.5,'leapt over it')
})

test('whoever arrives where something stands is set down beside it, on the nearer side',()=>{
  const block=blocker(()=>[{x:0,z:0,r:.4,top:.16},{from:[2,-1],to:[2,1],r:.1}],()=>0),far=(x,z)=>Math.hypot(...setDown(block,x,z,0))
  assert.deepEqual(setDown(block,-3,.2,0),[-3,.2],'free ground stays as it is')
  for(const [x,z] of [[.3,0],[0,-.5],[0,0]]){
    const d=far(x,z);assert.ok(d>=.4+GIRTH-.012&&d<.4+GIRTH+.02,`${x}, ${z}: ${d}`)
  }
  assert.ok(setDown(block,.3,0,0)[0]>.6,'to the side on which they were')
  const [x]=setDown(block,1.9,.3,0);assert.ok(Math.abs(2-x-.1-GIRTH)<.02,'before the rail: '+x)
})
test('nobody is set down inside two rails that push them to and fro',()=>{
  // There is a way out between these two, but whoever stands there stands in both.
  const block=blocker(()=>[{from:[-1.5,.15],to:[1.5,.15],r:.07},{from:[-1.5,-.15],to:[1.5,-.15],r:.07}],()=>0)
  assert.ok(block.depth(.2,0,0)>.15&&!block.depth(.2,.5,0),'they stand '+block.depth(.2,0,0)+' deep')
  for(const x of [0,.2,-1.1]){const [a,b]=setDown(block,x,0,0);assert.ok(block.depth(a,b,0)<.03&&Math.hypot(a-x,b)<1,`from ${x} to ${a}, ${b}`)}
})
test('nobody is set down in a corner that has no way out',()=>{
  // Like Eagle: a round body, and struts that meet at a leg. Between them somebody can stand, and no more.
  const block=blocker(()=>[{x:0,z:0,r:2.1},{from:[1.2,-2],to:[0,-4],r:.07},{from:[-1.2,-2],to:[0,-4],r:.07}],()=>0)
  const far=(a,b)=>Math.max(...Array.from({length:24},(_,i)=>{let [x,z]=[a,b];for(let k=0;k<30;k++)[x,z]=block(x+Math.sin(i*Math.PI/12)*.1,z+Math.cos(i*Math.PI/12)*.1,[x,z,0]);return Math.hypot(x-a,z-b)}))
  assert.ok(far(0,-2.9)<1.5,'the corner is shut')
  for(const [x,z] of [[0,-2.9],[0,-2.4],[.2,-3.2],[0,-1],[0,0]]){
    const [a,b]=setDown(block,x,z,0);assert.ok(far(a,b)>2.9,`from ${x}, ${z} to ${a}, ${b}`);assert.ok(Math.hypot(a-x,b-z)<2.8&&Math.hypot(a,b)>2.09+GIRTH,`${a}, ${b} is beside it, and near`)
  }
})
