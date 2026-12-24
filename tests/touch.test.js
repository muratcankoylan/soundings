// People who only have their fingers. Many of them touch what they want to see, and believe
// that they have broken something when nothing answers.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {body} from '../walk/body.js'
import {touches} from '../walk/touch.js'
import {createRoute} from '../walk/guide-route.js'
import {landmarks} from '../walk/guide-map.js'
import {createFocus} from '../walk/guide-focus.js'
import {converse} from '../walk/friend-talk.js'
import {greenish} from '../walk/teal.js'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
function visitor({w=960,h=600,zoom=1,...more}={}){
  const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget(),camera=new T.PerspectiveCamera(60,w/h,.035,105),taps=[],pauses=[]
  win.matchMedia=()=>({matches:false,addEventListener(){}});win.navigator={getGamepads:()=>[]};win.innerWidth=w
  Object.assign(doc,{defaultView:win,hasFocus:()=>true})
  Object.assign(canvas,{ownerDocument:doc,style:{},focus(){},setPointerCapture(){},hasPointerCapture:()=>false,getBoundingClientRect:()=>({left:0,top:0,width:w,height:h})})
  camera.position.set(1.25,1.64,4.11);camera.zoom=zoom;camera.updateProjectionMatrix()
  const walker=body(T,camera,canvas,{reduced:false,onPause:()=>pauses.push(1),onTap:(x,y,finger)=>taps.push([x,y,finger]),...more})
  let now=0
  const send=(type,x,y,data={})=>(type==='pointerup'?win:canvas).dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerId:1,isPrimary:true,button:0,pointerType:'touch',clientX:x,clientY:y},data))
  const run=(seconds=1,dt=1/60)=>{for(let t=0;t<seconds-1e-9;t+=dt){walker.update(dt);now+=dt}}
  return {walker,camera,taps,pauses,send,run,doc,
    stroke(x,y,dx,dy,data){send('pointerdown',x,y,data);for(let i=1;i<=10;i++){send('pointermove',x+dx*i/10,y+dy*i/10,data);run(1/60)}send('pointerup',x+dx,y+dy,data);run(1)},
    tap(x,y,data){send('pointerdown',x,y,data);run(.1);send('pointerup',x,y,data);run(.05)}}
}
// The angle that so many pixels cover in the middle of the picture.
const covers=(px,{w,h,zoom=1})=>px*2*Math.tan(Math.PI/6)/(h*zoom)

test('the picture stays under the finger that turns it, in every window and through a raised camera',()=>{
  for(const view of [{w:960,h:600},{w:390,h:844},{w:844,h:390},{w:768,h:1024},{w:960,h:600,zoom:1.9}]){
    const v=visitor(view),x=view.w*.6,y=view.h/2,far=view.w*.25
    v.stroke(x,y,far,0);const yaw=v.camera.rotation.y,times=yaw/covers(far,view)
    assert.ok(times>1.2&&times<1.3,`${view.w} x ${view.h}: ${times.toFixed(2)} times as far as the finger`)
    v.stroke(x,y,-far,0);assert.ok(Math.abs(v.camera.rotation.y)<.01,'and back to where it was')
    v.stroke(x,y,0,60);const up=v.camera.rotation.x/covers(60,view);assert.ok(up>.7&&up<.8,`${up.toFixed(2)} up and down`)
  }
  // A mouse turns the head as before.
  const v=visitor();v.stroke(500,300,100,0,{pointerType:'mouse'});assert.ok(v.camera.rotation.y<-.1,'and the other way round')
})
test('only a still touch of one finger asks for something, and it ends a walk that somebody else leads',()=>{
  const v=visitor();v.tap(500,300);assert.deepEqual(v.taps,[[500,300,true]])
  v.stroke(600,300,80,0);assert.equal(v.taps.length,1,'a drag asks for nothing')
  // A finger that rests looks closer.
  v.send('pointerdown',500,300);v.run(.6);assert.ok(v.walker.inspecting);v.send('pointerup',500,300);assert.equal(v.taps.length,1)
  v.send('pointerdown',200,300);v.send('pointerdown',700,300,{pointerId:2,isPrimary:false});v.send('pointerup',700,300,{pointerId:2,isPrimary:false});v.send('pointerup',200,300);assert.equal(v.taps.length,1,'nor do two thumbs')
  let gone=0;const led=()=>v.walker.assist({heading:0,yaw:0,pitch:0,pace:1,cancel:()=>{++gone;v.walker.assist(null)}}),from=v.camera.position.z
  for(let i=0;i<20;i++){led();v.run(1/60)}assert.ok(from-v.camera.position.z>.3);led();v.send('pointerdown',500,300);v.send('pointerup',500,300)
  assert.equal(gone,1);assert.equal(v.taps.length,1,'the touch that stops is no new wish')
  v.tap(500,300,{pointerType:'mouse'});assert.deepEqual(v.taps.at(-1),[500,300,false],'and a click of the mouse asks as well')
  // The click that takes the keys back from the line of the guide leads nobody away.
  const asked=v.taps.length;for(const pointerType of ['mouse','touch']){v.doc.activeElement={matches:s=>s.includes('input')};v.tap(500,300,{pointerType});assert.equal(v.taps.length,asked,pointerType)}
  v.doc.activeElement={matches:()=>false};v.tap(500,300,{pointerType:'mouse'});assert.equal(v.taps.length,asked+1)
})

const page=()=>{const word={textContent:''},on=new Set();return {word,on,hidden:false,querySelector:()=>word,classList:{toggle:(name,v)=>on[v?'add':'delete'](name)}}}
test('on glass the line about walking stays until somebody has walked and looked round, and comes back after a touch on nothing',()=>{
  const line=page(),hand={walked:0,looked:0};let to=null,led=false
  const t=touches({line,hand,glass:true,take:()=>to,leading:()=>led}),run=s=>{for(let i=0;i<s*10;i++)t.update(.1)}
  run(1);assert.ok(line.hidden,'not before they have come in');t.begin()
  run(300);assert.ok(!line.hidden,'nobody has done it yet');hand.walked=5;run(60);assert.ok(!line.hidden,'and this was only half of it');hand.looked=1;run(.2);assert.ok(line.hidden)
  t.tap(1,1,true);run(1);assert.ok(!line.hidden);assert.equal(line.word.textContent,'You can’t break anything in here.');run(9);assert.ok(line.hidden)
  t.tap(1,1,true);run(1);assert.ok(!line.hidden);assert.equal(line.word.textContent,'','this is said once')
  run(9);to='the film screen';led=true;t.tap(1,1,true);run(30);assert.equal(line.word.textContent,'Taking you to the film screen. Touch again to stop.');assert.ok(!line.hidden&&line.on.has('leads'))
  led=false;run(.1);assert.ok(line.hidden);assert.equal(line.word.textContent,'')
  // Somebody who is there already, or whom the shutter sets down there.
  t.tap(1,1,true);run(1);assert.equal(line.word.textContent,'This is the film screen.');run(3);assert.ok(line.hidden)
  // What answers by itself needs no words, and outside there is no such line.
  to=true;t.tap(1,1,true);run(.1);assert.ok(line.hidden);to=null;t.tap(1,1,true);t.update(.1,true);assert.ok(line.hidden)
})
test('before the open photograph the line says that a touch goes through it, until somebody is outside',()=>{
  const open='It is open. Touch it to go through.',line=page(),hand={walked:3,looked:2};let here='',to=null
  const t=touches({line,hand,glass:true,take:()=>to,leading:()=>false,open:()=>here}),run=s=>{for(let i=0;i<s*10;i++)t.update(.1)}
  t.begin();run(1);assert.ok(line.hidden);here=open;run(1);assert.equal(line.word.textContent,open);assert.ok(!line.hidden&&line.on.has('leads'))
  // What they have just asked for goes first.
  t.tap(1,1,true);run(1);assert.match(line.word.textContent,/break anything/);assert.ok(!line.on.has('leads'));run(9);assert.equal(line.word.textContent,open)
  t.update(.1,true);assert.ok(line.hidden);here='';run(.1);assert.ok(line.hidden);assert.equal(line.word.textContent,'')
  // Nobody with a mouse needs it, and nobody who has been outside.
  assert.match(read('walk/walk.js'),/open:\(\)=>fingers\.matches&&!outside\.trips&&outside\.open>\.9\?/)
  // Every other line is away while the photograph opens. This one was, too.
  assert.match(read('walk/dark.css'),/\.opening :is\(#friend,#walkhelp:not\(\.leads\)\)\{opacity:0!important/)
})
test('with a mouse the line goes by itself, and a click on nothing stays without an answer',()=>{
  const line=page();let metres=0;const t=touches({line,hand:{walked:0,looked:0},take:()=>null,leading:()=>false,metres:()=>metres}),run=s=>{for(let i=0;i<s*10;i++)t.update(.1)}
  t.begin();run(5);assert.ok(!line.hidden);metres=2;run(.1);assert.ok(line.hidden);t.tap(1,1,false);run(.1);assert.ok(line.hidden)
})

// Where nothing answers the ray of the guide, a doorway is still what somebody points at.
test('a touch on a doorway or on the wall of a study finds it, and one on the floor or the ceiling does not',()=>{
  const camera=new T.PerspectiveCamera(60,1.6,.035,105),empty={root:new T.Group(),mounts:new Map(),pick:()=>null},annex={active:false}
  const find=createFocus({camera,annex,shadow:{},wings:{vault:{asked:{rows:[]}},bank:empty,clock:empty}})
  const look=(x,z,yaw)=>{camera.position.set(x,1.64,z);camera.rotation.set(0,yaw,0,'YXZ')}
  look(0,2,0);assert.equal(find.toward('Shadow',0,0),'doorDescent');for(const y of [-.9,.9])assert.equal(find.toward('Shadow',0,y),null)
  look(2,3.6,-Math.PI/2);assert.equal(find.toward('Shadow',0,0),'doorPhotos');look(-2,3.6,Math.PI/2);assert.equal(find.toward('Shadow',0,0),'doorStep');assert.equal(find.toward('Shadow',.9,0),null)
  look(0,0,Math.PI);assert.equal(find.toward('Shadow',0,0),'doorLab')
  const {room}=landmarks.timeline;look(0,17,Math.PI);assert.equal(find.toward(room,0,.3),null);annex.active=true;assert.equal(find.toward(room,0,.3),'timeline')
})
// Half a turn towards the direction of the stop itself kept the way from ending.
test('whoever stands a few centimetres beside a stop has arrived there',()=>{
  for(const [dx,dz] of [[-.07,.02],[0,.06],[-.05,-.04],[-.06,.02]]){
    const v=visitor(),target=landmarks.prints,route=createRoute({body:v.walker});v.camera.rotation.set(0,.4,0,'YXZ');v.walker.reset()
    assert.ok(route.lead('shadow','walk',target));const goal=route.snapshot().waypoints.at(-1);route.cancel()
    v.camera.position.x=goal[0]+dx;v.camera.position.z=goal[1]+dz;assert.ok(route.near('shadow',target))
    route.lead('shadow','walk',target);for(let i=0;i<60*8&&route.snapshot().state==='moving';i++){route.update(1/60);v.walker.update(1/60)}
    assert.equal(route.snapshot().state,'arrived',`${dx}, ${dz}`)
    v.camera.position.x=goal[0]+2;assert.ok(!route.near('shadow',target))
  }
})

test('whoever has only fingers reads what a finger does',()=>{
  const said=(text,touch)=>converse(text,{room:'Shadow',touch})?.text??''
  assert.match(said('How do I walk?',true),/^Drag on the left side to walk, on the right side to look round\./);assert.match(said('How do I walk?'),/^W, A, S and D walk/)
  assert.equal(said('how do I pause',true),'Touch “Pause” at the top left. Everything waits for you.')
  for(const ask of ['How do I walk?','how do I pause','Can I touch things?','make the text bigger','I need a break','turn off the music','Can I take a picture?','reduce motion','Can I download this photo?']){
    assert.ok(said(ask),ask);assert.doesNotMatch(said(ask,true),/Escape|Space|\b(?:hold|press) [A-Z]\b|Ctrl|keyboard|W, A|corner/,ask)
  }
})
// The sheet of rules has a block for fingers without a keyboard. What stands before it is for everybody.
test('on glass there is a way out that one can see, and nothing on the pause page names a key',()=>{
  const css=read('walk/dark.css'),html=read('walk/index.html'),glass=css.slice(css.lastIndexOf('@media(any-pointer:coarse) and (hover:none){'))
  const box=/#halt:not\(:focus\)\{([^}]*)\}/.exec(glass)?.[1]??'',px=name=>+(new RegExp(`(?:^|;)min-${name}:(\\d+)px`).exec(box)?.[1]??0)
  assert.ok(px('width')>=44&&px('height')>=44,'the Pause button is as large as a fingertip: '+box);assert.match(html,/<button type="button" id="halt"[^>]*>Pause<\/button>/)
  assert.match(html,/<span class="touch">Drag on the left side to walk, on the right side to look round\.<\/span>/);assert.match(glass,/#walkhelp\{[^}]*font-size:19px/)
  const pause=html.slice(html.indexOf('<dialog id="pause"'),html.indexOf('</dialog>',html.indexOf('<dialog id="pause"'))).replace(/<div id="keys" class="desk">[^]*?<\/div>/,'').replace(/<span class="desk">(?:<span[^>]*>[^<]*<\/span>|[^<])*<\/span>/g,'')
  assert.ok(pause.length>2000);assert.doesNotMatch(pause.replace(/<[^>]+>/g,' '),/Escape|Space|\b(?:Hold|Press|press|hold) (?:[A-Z]|\/)\b|shortcut/)
  // Outside a touch leads nowhere, it jumps. The page that stands there on the Moon says so.
  const [,rooms,moon]=/<p class="touch">Drag on the left[^<]*<span class="in">([^<]*)<\/span><span class="out">([^<]*)<\/span><\/p>/.exec(html)
  assert.match(rooms,/^Touch a thing to go there\./);assert.match(moon,/^A short tap jumps\./);assert.match(css,/body:not\(\.outside\) p\.touch \.out,\.outside p\.touch \.in\{display:none\}/)
  // The line that says how sure they are is no smaller than what they are sure of.
  const size=/#source\{font:(\d+)px/.exec(css)?.[1];assert.ok(+size>=13,size);assert.match(css,/#source\{[^}]*font-size:14px/)
})
test('the first page says where the voices of 1969 are',()=>{
  const page=read('site/index.html'),words=page.replace(/<a [^>]*>|<\/a>/g,'')
  assert.match(words,/<p id="listen">Three prints and generated notes\. For the voices of 1969, open the map at the first step and press Hear this minute\.<\/p>/);assert.match(read('site/plan.js'),/'Hear this minute'/)
  // The map opens at a minute without a tape, and there its key is grey. So the link names a second: see tests/plan.test.js.
  assert.match(page,/<a href="\.\/tranquility\/#at=\d{3}:\d\d:\d\d">map at the first step<\/a>/)
})
// The scans of the colour films are teal where the film is black. Somebody who knows the
// photograph by heart believed that their tablet was broken.
test('a large print that keeps the green of its scan says where the green is from, and no other print does',()=>{
  const before=globalThis.document,at=(top,rest)=>{
    globalThis.document={createElement:()=>({getContext:()=>({getImageData:(x,y,w,h)=>({data:Uint8ClampedArray.from({length:4*w*h},(_,i)=>[...(i<4*w*h*.4?top:rest),255][i%4])})})})}
    return id=>greenish(()=>{},id)
  }
  try{
    assert.equal(at([24,63,63],[150,148,140])('as11-40-5874'),'The green is in the scan. On the film the sky is black.')
    assert.equal(at([24,63,63],[150,148,140])('as11-36-5393'),'The green is in the scan. On the film it is black.','a cabin has no sky')
    assert.equal(at([150,148,140],[24,63,63])('as11-40-5877'),'The green is in the scan. On the film it is black.')
    for(const none of [[20,20,20],[3,3,4],[170,174,173]])assert.equal(at(none,[150,148,140])('as11-40-5874'),'',none+' is no green')
  }finally{if(before)globalThis.document=before;else delete globalThis.document}
  assert.match(read('walk/photographs.js'),/const green=greenish\(/)
})
