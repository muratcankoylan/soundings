import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Quaternion,Vector3,Group,Mesh,PlaneGeometry,MeshBasicMaterial,CanvasTexture} from 'three'
import {wait,opening,comeback,returning} from '../walk/opening.js'
import {seen,gates,roomAt} from '../walk/view.js'
import {pace} from '../walk/pace.js'

// The media module keeps one shelf for the whole page. Each case opens its own.
const shelf=name=>import('../walk/media.js?'+name)
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))
function pictures(t){
  const shown=[]
  globalThis.Image=class{
    constructor(width,height){Object.assign(this,{width,height,naturalWidth:width,naturalHeight:height,complete:true})}
    async decode(){shown.push(this)}
  }
  t.after(()=>{delete globalThis.Image})
  return shown
}
const pose=(x=0,z=0,yaw=0)=>({position:new Vector3(x,1.64,z),quaternion:new Quaternion().setFromAxisAngle(new Vector3(0,1,0),yaw)})

test('two rooms hang one picture and the card is sent its pixels once',async t=>{
  const shown=pictures(t),{print}=await shelf('share')
  let reads=0
  const read=async()=>{reads++;return new ArrayBuffer(8)}
  const [vault,lab]=await Promise.all(['The Photographs','Investigations'].map(room=>print('sheet',read,{width:40,height:40,room})))
  assert.equal(reads,1);assert.equal(shown.length,1)
  const [a,b]=[vault.hang(),lab.hang({tiles:2})]
  assert.equal(a.source,b.source)
  // Asking for the texture again must not count as new pixels.
  assert.equal(a.source.version,1)
  assert.ok(a.version>0&&b.version>0)
  assert.deepEqual([a.repeat.x,b.repeat.x],[1,2])
})

test('a frame whose picture is on its way shows a grey card, and not a black hole',async t=>{
  pictures(t);const {print,openMedia,opened,updateMedia}=await shelf('card'),own=new Map(),get=o=>{if(!own.has(o))own.set(o,{});return own.get(o)},sent=[]
  openMedia({properties:{get},initTexture(map){sent.push(map);get(map).__webglTexture='of '+(map.image.data?[...map.image.data].join():'the picture')}})
  const waits=[],hang=async name=>(await print(name,()=>new Promise(r=>waits.push(r)),{width:3,height:2,room:'The Descent'})).hang()
  const [one,two]=[await hang('one'),await hang('two')]
  // Never sent, so it has no version, and what is drawn is the card. Once for all of them.
  for(const map of [one,two]){assert.equal(map.version,0);const [r,g,b,a]=get(map).__webglTexture.match(/\d+/g).map(Number);assert.ok(Math.min(r,g,b)>30&&Math.max(r,g,b)<70&&a===255)}
  assert.equal(sent.length,1);opened({traverse(){}})
  const camera=pose(0,-12);for(let i=0;i<14&&get(one).__webglTexture!=='of the picture';i++){updateMedia(1,camera);await tick();for(const come of waits.splice(0))come(new ArrayBuffer(8));await tick();await tick()}
  assert.equal(get(one).__webglTexture,'of the picture');assert.ok(one.version>0)
})

test('a picture of the wrong size is refused, and one for a passing moment is not shared',async t=>{
  pictures(t)
  const {print}=await shelf('size')
  const read=async()=>new ArrayBuffer(8)
  globalThis.Image=class extends globalThis.Image{constructor(...size){super(...size);this.naturalWidth=9}}
  await assert.rejects(print('wrong',read,{width:40,height:40}),/Image bounds/)
  let reads=0
  const count=async()=>{reads++;return new ArrayBuffer(8)}
  const signal=new AbortController().signal
  await Promise.all([print('near',count,{signal}),print('near',count,{signal})])
  assert.equal(reads,2)
})

test('while the museum opens a mount has its size at once and its picture follows the visitor',async t=>{
  pictures(t)
  const {print,later,openMedia,firstView,opened,updateMedia,furnished,mediaStats}=await shelf('order')
  openMedia({initTexture(){}})
  const order=[]
  const read=name=>async()=>{order.push(name);return new ArrayBuffer(8)}
  // The first view is built round empty mounts as well. Only its first drawing waits.
  const portrait=(await print('portrait',read('portrait'),{width:1224,height:1280,first:true})).hang()
  assert.deepEqual([portrait.image.width,portrait.version],[1224,0])
  await firstView()
  assert.ok(portrait.version>0)
  const hang=async(name,room)=>(await print(name,read(name),{width:3,height:2,room})).hang()
  const [step,vault,end,wall]=await Promise.all([hang('step','The First Step'),hang('vault','The Photographs'),
    hang('end','The Descent'),hang('wall','Shadow')])
  later('Shadow',read('tape'))
  assert.deepEqual([step.image.width,step.image.height,step.version],[3,2,0])
  assert.deepEqual(order,['portrait'])
  const scene=new Group(),card=new Mesh(new PlaneGeometry(),new MeshBasicMaterial({map:vault,color:0x804020}))
  scene.add(card)
  opened(scene)
  const calm=furnished()
  // Standing at the east door, facing the photographs.
  for(let i=0;i<120;i++){updateMedia(.05,pose(6,3.6,-Math.PI/2));await tick()}
  await calm
  assert.deepEqual(order,['portrait','wall','tape','vault','end','step'])
  for(const map of [step,vault,end,wall])assert.ok(map.version>0)
  assert.equal(card.material.color.getHex(),0x804020)
  assert.deepEqual(mediaStats(),{fetched:5,hung:5,failed:0,waiting:0,opening:false})
})

test('a first picture that never comes keeps the museum closed',async t=>{
  pictures(t)
  const {print,openMedia,firstView}=await shelf('closed')
  openMedia({initTexture(){}})
  await print('portrait',async()=>{throw Error('offline')},{width:3,height:2,first:true})
  await assert.rejects(firstView(),/offline/)
})

// A browser that decodes off the main thread and obeys the options, and a card
// that finds pixels again by the way they were sent, as three.js does.
function modernBrowser(t,{avif=true}={}){
  const sent=[],known=new Map(),seen=new WeakMap()
  const canvas=()=>({width:0,height:0,getContext:()=>({fillRect(){},drawImage(){},getImageData:(x,y)=>({data:[y<8?0:255]})}),
    toBlob(done){done(new Blob(['card'],{type:'image/jpeg'}))}})
  globalThis.document={createElement:canvas}
  globalThis.createImageBitmap=async blob=>{
    if(blob.type==='image/avif'&&!avif)throw Error('Unknown format')
    return {close(){}}
  }
  t.after(()=>{delete globalThis.document;delete globalThis.createImageBitmap})
  globalThis.Image=class{
    constructor(width,height){Object.assign(this,{width,height})}
    set src(url){this.naturalWidth=this.width||2;this.naturalHeight=this.height||2;this.complete=true}
  }
  return {sent,card:{initTexture(map){
    if(seen.get(map)===map.version)return
    seen.set(map,map.version)
    const key=[map.wrapS,map.flipY,map.colorSpace].join(),held=known.get(map.source)??known.set(map.source,new Map()).get(map.source)
    if(held.get(key)===map.source.version)return
    held.set(key,map.source.version);sent.push([map.image instanceof Image?'element':'bitmap',map.flipY])
    map.onUpdate?.(map)
  }}}
}
test('a picture that went up as a bitmap is lent to a second wall and not sent again',async t=>{
  pictures(t)
  const {sent,card}=modernBrowser(t),{print,openMedia,firstView}=await shelf('bitmap')
  openMedia(card)
  const ask=()=>print('earth',async()=>new ArrayBuffer(8),{width:40,height:30,first:true})
  const one=(await ask()).hang(),lens=one.clone()
  lens.needsUpdate=true
  await firstView()
  assert.deepEqual(sent,[['bitmap',false]])
  assert.ok(lens.version>0&&lens.flipY&&lens.source===one.source)
  const two=(await ask()).hang(),late=one.clone()
  late.needsUpdate=true
  card.initTexture(late)
  assert.equal(sent.length,1)
  // The element stays with the picture, for labels and for a card that comes back.
  assert.ok(one.image instanceof Image&&one.flipY&&two.flipY&&two.version>0)
  // In a pattern nobody has asked for yet the element goes up, the right way round.
  const floor=(await ask()).hang({tiles:2})
  card.initTexture(floor)
  assert.deepEqual(sent.at(-1),['element',true])
})

test('what a phone has given back for the Moon does not come again by itself',async t=>{
  // Pictures that were still on their way went to the card all the same: counted, 170 to 210 MB in the first minute outside.
  pictures(t)
  const {print,openMedia,firstView,opened,updateMedia,furnished,ration}=await shelf('ration'),sent=[]
  openMedia({initTexture:map=>sent.push(map)});await firstView()
  const hang=async(name,room)=>(await print(name,async()=>new ArrayBuffer(8),{width:3,height:2,room})).hang()
  const [vault,wall]=await Promise.all([hang('vault','The Photographs'),hang('wall','Shadow')])
  opened(new Group());ration(['Shadow'])
  const calm=furnished();for(let i=0;i<60;i++){updateMedia(.05,pose());await tick()}
  await calm
  assert.deepEqual(sent,[wall]);assert.ok(vault.version>0,'it goes up when somebody looks at it')
})

test('only a really large sheet goes up in slices, also when nobody has said how large a picture is',async t=>{
  pictures(t)
  const {card}=modernBrowser(t),{print,openMedia,opened,updateMedia}=await shelf('slices'),slices=[]
  const whole=card.initTexture
  Object.assign(card,{capabilities:{maxTextureSize:8192},properties:{get:()=>({})},initTexture(map){if(map.source.dataReady)whole(map)},
    copyTextureToTexture:(strip,map)=>slices.push(map.source)})
  const size={small:[1224,1280],sheet:[4096,4096]}
  globalThis.createImageBitmap=async blob=>{const [width,height]=size[await blob.text()]??[8,16];return {width,height,close(){}}}
  openMedia(card)
  const ask=name=>print(name,async()=>new TextEncoder().encode(name),{room:'Shadow'})
  const [small,sheet]=(await Promise.all(['small','sheet'].map(ask))).map(p=>p.hang())
  opened(new Group())
  for(let i=0;i<120;i++){updateMedia(.05,pose());await tick()}
  assert.ok(small.version>0&&sheet.version>0)
  assert.equal(slices.filter(source=>source===sheet.source).length,16)
  assert.equal(slices.filter(source=>source===small.source).length,0)
})

test('a server that has too much to do is asked again until it answers',async t=>{
  pictures(t);t.mock.method(console,'warn',()=>{})
  const {print,openMedia,opened,updateMedia,mediaStats}=await shelf('busy'),told=[]
  openMedia({initTexture(){}})
  let tries=0,clock=0;const at=[]
  await print('late',async()=>{at.push(clock);if(++tries<8)throw Error('Could not load /lab/a.jpg (HTTP 429)',{cause:Error('HTTP 429')});return new ArrayBuffer(8)},{width:3,height:2})
  opened(new Group(),error=>told.push(error.message))
  for(;clock<260;clock+=.05){updateMedia(.05,pose());await tick()}
  assert.equal(tries,8);assert.equal(told.length,1);assert.equal(mediaStats().hung,1)
  // The second time after three seconds, so that nobody stands before an empty wall for long.
  assert.ok(at[1]-at[0]<3.5,String(at))
})

test('a browser takes the AVIF if it can read it, and otherwise the JPEG',async t=>{
  t.mock.method(console,'warn',()=>{})
  for(const [name,able,bad] of [['small',true,false],['old',false,false],['broken',true,true]]){
    pictures(t)
    const {card}=modernBrowser(t,{avif:able}),{print,openMedia,firstView,mediaStats}=await shelf(name)
    openMedia(card)
    const asked=[],read=kind=>async()=>{
      asked.push(kind)
      if(bad&&kind==='avif')throw Error('Checksum mismatch')
      return new ArrayBuffer(8)
    }
    const map=(await print('wood',read('jpeg'),{width:1024,height:1024,first:true,avif:read('avif')})).hang({tiles:1})
    await firstView()
    assert.deepEqual(asked,bad?['avif','jpeg']:able?['avif']:['jpeg'],name)
    assert.ok(map.version>0)
    assert.deepEqual(mediaStats(),{fetched:1,hung:1,failed:0,waiting:0,opening:true})
  }
})

test('a sheet of lettering gives its canvas back when the card has it, and in Safari at once',async t=>{
  const {openMedia}=await import('../walk/media.js'),{spent}=await import('../walk/spent.js')
  const sent=[],sheet=()=>new CanvasTexture({width:4096,height:2048}),size=map=>[map.image.width,map.image.height]
  openMedia({initTexture(map){sent.push(map);map.onUpdate?.(map)}})
  const front=spent(sheet(),true),far=spent(sheet())
  assert.deepEqual([sent.length,size(front),size(far)],[1,[0,0],[4096,2048]])
  far.onUpdate(far)
  assert.deepEqual([size(far),far.onUpdate],[[0,0],null])
  const own=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  Object.defineProperty(globalThis,'navigator',{value:{vendor:'Apple Computer, Inc.'},configurable:true})
  t.after(()=>Object.defineProperty(globalThis,'navigator',own))
  const safari=await import('../walk/spent.js?safari')
  assert.deepEqual(size(safari.spent(sheet())),[0,0])
})

test('the nearest room has the line to itself, and the line changes with the visitor',async t=>{
  const {later,openMedia,opened,updateMedia}=await shelf('line')
  openMedia({initTexture(){}})
  const asked=[],arrive={}
  const ask=(name,room)=>later(room,()=>{asked.push(name);return new Promise(resolve=>{arrive[name]=resolve})})
  for(const n of [1,2])ask('sheet '+n,'The Photographs')
  for(const n of [1,2,3])ask('page '+n,'The First Step')
  opened(new Group())
  updateMedia(.05,pose(3,3.6,-Math.PI/2));await tick()
  assert.deepEqual(asked,['sheet 1','sheet 2'])
  updateMedia(.05,pose(4,3.6,-Math.PI/2));await tick()
  assert.equal(asked.length,2)
  // The visitor turns round and walks to the other door instead.
  updateMedia(.05,pose(-5,3.6,Math.PI/2));await tick()
  assert.deepEqual(asked.slice(2),['page 1'])
  arrive['sheet 1']();await tick()
  assert.deepEqual(asked.slice(2),['page 1','page 2'])
})

test('the line is not idle while the first view is being built',async t=>{
  pictures(t)
  const {print,openMedia,beginMedia,opened,updateMedia}=await shelf('begin')
  openMedia({initTexture(){}})
  const asked=[],read=name=>async()=>{asked.push(name);return new ArrayBuffer(8)}
  const hang=async(name,room)=>(await print(name,read(name),{width:3,height:2,room})).hang()
  const wall=await hang('wall','Shadow')
  // Nothing is asked for until the first view has all it needs.
  assert.deepEqual(asked,[])
  beginMedia(pose())
  const vault=await hang('vault','The Photographs')
  await tick()
  assert.deepEqual(asked,['wall','vault'])
  // The pixels still wait for the first frame.
  assert.deepEqual([wall.version,vault.version],[0,0])
  opened(new Group())
  for(let i=0;i<30;i++){updateMedia(.05,pose());await tick()}
  assert.ok(wall.version>0&&vault.version>0)
})

test('a picture that arrives in front of the visitor comes up from the dark',async t=>{
  pictures(t)
  const {print,openMedia,opened,updateMedia}=await shelf('develop')
  openMedia({initTexture(){}})
  const map=(await print('wall',async()=>new ArrayBuffer(8),{width:3,height:2})).hang()
  const scene=new Group(),card=new Mesh(new PlaneGeometry(),new MeshBasicMaterial({map}))
  scene.add(card);opened(scene)
  const light=[]
  for(let i=0;i<80;i++){
    updateMedia(.05,pose());await tick()
    if(map.version)light.push(card.material.color.r)
  }
  assert.equal(light[0],0);assert.equal(light.at(-1),1)
  for(let i=1;i<light.length;i++)assert.ok(light[i]>=light[i-1]&&light[i]-light[i-1]<.1)
})

test('a dropped line is tried again for as long as it takes, and is reported once',async t=>{
  pictures(t)
  t.mock.method(console,'warn',()=>{})
  const {print,openMedia,opened,updateMedia,mediaStats}=await shelf('retry')
  openMedia({initTexture(){}})
  let tries=0,never=0,line=false,wrong=0
  await print('late',async()=>{if(++tries<3)throw Error('offline');return new ArrayBuffer(8)},{width:3,height:2})
  await print('lost',async()=>{never++;if(!line)throw Error('offline',{cause:TypeError('Failed to fetch')});return new ArrayBuffer(8)},{width:3,height:2})
  await print('bad',async()=>{wrong++;throw Error('Checksum mismatch')},{width:3,height:2})
  const told=[]
  opened(new Group(),error=>told.push(error.message))
  for(let i=0;i<4000;i++){updateMedia(.05,pose());await tick()}
  assert.equal(tries,3);assert.ok(never>5&&never<9,'every 48 seconds at most')
  // A wrong file will not get better.
  assert.equal(wrong,5)
  assert.deepEqual(told.toSorted(),['Checksum mismatch','offline'])
  assert.deepEqual(mediaStats(),{fetched:1,hung:1,failed:1,waiting:1,opening:false})
  line=true
  for(let i=0;i<1000;i++){updateMedia(.05,pose());await tick()}
  assert.deepEqual(mediaStats(),{fetched:2,hung:2,failed:1,waiting:0,opening:false})
})

test('the nearest door comes first, and one behind the visitor counts as further',async()=>{
  const {rank}=await shelf('rank')
  const from=(room,x,z,yaw=0)=>rank([room],{x,z},yaw)
  assert.equal(from('Shadow',1.25,4.11),-1)
  assert.equal(from('The Photographs',20,3.6),-1)
  assert.equal(from('Investigations',0,9),-1)
  assert.ok(from('The Descent',0,0,0)<from('The Descent',0,0,Math.PI))
  assert.ok(from('The Photographs',5,3.6,-Math.PI/2)<from('The First Step',5,3.6,-Math.PI/2))
  // A sheet that hangs in two rooms belongs to the closer one.
  assert.equal(rank(['Investigations','The Photographs'],{x:20,z:3.6},0),-1)
})

test('the waiting time is honest, rounded and never shown to a fast line',()=>{
  assert.equal(wait(0,9,10e6),'')
  assert.equal(wait(5e6,2,10e6),'')
  assert.equal(wait(1e6,20,10e6),'About 3 minutes to go.')
  assert.equal(wait(4e6,40,10e6),'About a minute to go.')
  assert.equal(wait(8e6,80,10e6),'Less than a minute to go.')
  assert.equal(wait(95e5,90,10e6),'Nearly there.')
  const parts={opening:{textContent:'Opening the archive…'},arriving:{}}
  let now=0
  const page=opening(id=>parts[id],()=>now)
  for(;now<3;now+=.1)page.take(320_000,'./plates.json')
  assert.equal(parts.opening.textContent,'Opening the archive…')
  assert.ok(parts.arriving.value>.9&&parts.arriving.value<=.98)
  page.ready()
  assert.equal(parts.arriving.value,1)
  const words=parts.opening.textContent
  page.take(9e9,'./late.json')
  assert.equal(parts.opening.textContent,words)
})

test('a minute in which the host refused everything is not taken for a slow line',()=>{
  const parts={opening:{textContent:'Opening the archive…'},arriving:{}},said=new Set();let now=0,busy=null
  const page=opening(id=>parts[id],()=>now,(kind,f)=>{assert.equal(kind,'busy');busy=f})
  page.take(400_000,'./plates.json');for(;now<60;now+=5)busy()
  for(;now<66;now+=.1){page.take(100_000,'./plates.json');said.add(parts.opening.textContent)}
  assert.deepEqual([...said],['Opening the archive…']);assert.ok(parts.arriving.value>.6,'the bar has not begun anew')
  // On a line that is slow by itself it says so, as before, and counts only what is still to come.
  busy();for(;now<76;now+=.1){page.take(8_000,'./room.json');said.add(parts.opening.textContent)}
  assert.equal([...said].at(-1),'Opening the archive… Less than a minute to go.')
})
test('that the archive is busy is said for as long as it is busy, and no longer',()=>{
  const parts={opening:{textContent:'Opening the archive…'},arriving:{}},said=[];let now=0,busy=null
  const page=opening(id=>parts[id],()=>now,(kind,f)=>{busy=f}),refuse=()=>{busy();parts.opening.textContent='The archive is busy.'}
  const run=(end,every)=>{for(let next=now;now<end;now+=.1){if(now>=next){refuse();next+=every}page.take(9_000,'./plates.json');if(said.at(-1)!==parts.opening.textContent)said.push(parts.opening.textContent)}}
  // Every second one file is refused, and others come. The line must not change to and fro.
  run(12,1);assert.deepEqual(said,['The archive is busy.'])
  run(13.5,Infinity);assert.equal(said.length,1)
  run(16,Infinity);assert.deepEqual(said,['The archive is busy.','Opening the archive…'])
})
test('the bar moves twenty times a second at most and knows which scans are coming',()=>{
  const run=(url,bytes)=>{
    let steps=0,at=0,now=0
    const bar={set value(v){steps++;at=v},get value(){return at}}
    const page=opening(id=>id==='arriving'?bar:{textContent:''},()=>now)
    for(;now<2;now+=.001)page.take(bytes/2000,url)
    return {steps,at}
  }
  const old=run('./wood/diff_1k.jpg',5_000_000),lean=run('./wood/diff_1k.avif',5_000_000)
  assert.ok(old.steps>30&&old.steps<=41,String(old.steps))
  // The same bytes are more of the way when there are fewer to come.
  assert.ok(lean.at>old.at*1.3&&lean.at<.98)
})

test('a graphics card that comes back opens the museum again, but not for ever',()=>{
  const run=(time,store)=>{
    const heard={},parts={opening:{},recovery:{hidden:true},status:{hidden:true}}
    let reloads=0
    comeback({addEventListener:(name,f)=>{heard[name]=f}},id=>parts[id],{store:()=>store,reload:()=>{reloads++},now:()=>time})
    heard.webglcontextlost()
    assert.deepEqual([parts.status.hidden,parts.recovery.hidden],[false,false])
    assert.match(parts.opening.textContent,/dropped out/)
    heard.webglcontextrestored()
    return [reloads,/Retry/.test(parts.opening.textContent)]
  }
  const kept=new Map(),store={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,String(v))}
  assert.deepEqual(run(1e12,store),[1,false])
  assert.deepEqual(run(1e12+30_000,store),[0,true])
  assert.deepEqual(run(1e12+3_600_000,store),[1,false])
  // Without a memory of the last time nobody can tell a loop.
  assert.deepEqual(run(1e12,null),[0,true])
  assert.deepEqual(run(1e12,{getItem:()=>null,setItem(){throw Error('Full')}}),[0,true])
})

test('after a lost graphics card a visitor stands where they stood, once',()=>{
  const heard={},parts={opening:{},recovery:{},status:{}},kept=new Map(),store={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,String(v)),removeItem:k=>kept.delete(k)}
  const start=(at,now=1e12)=>{kept.clear();comeback({addEventListener:(name,f)=>{heard[name]=f}},id=>parts[id],{store:()=>store,reload(){},place:()=>at,now:()=>now});heard.webglcontextlost();heard.webglcontextrestored()}
  const back=now=>returning({store:()=>store,now:()=>now})
  start([31.5,-3.25,1.2]);assert.deepEqual(back(1e12+9000),[31.5,-3.25,1.2]);assert.equal(back(1e12+9000),null)
  start([31.5,-3.25,1.2]);assert.equal(back(1e12+3_600_000),null)
  start(null);assert.equal(back(1e12+5),null)
  for(const bad of ['','[]','{}','[1,2,3]','["a",1,2,3]','[1e9,0,0,1e12]','[null,0,0,1e12]']){kept.set('soundings.place',bad);assert.equal(back(1e12),null)}
  assert.equal(returning({store(){throw Error('Closed')}}),null)
})
test('while the museum opens, nothing talks over a graphics card that dropped out',()=>{
  const heard={},parts={opening:{textContent:'Opening the archive…'},arriving:{},recovery:{hidden:true},status:{}}
  let now=0
  const el=id=>parts[id],page=opening(el,()=>now)
  comeback({addEventListener:(name,f)=>{heard[name]=f}},el,{lost:page.failed,store:()=>({getItem:()=>1e12,setItem(){}}),now:()=>1e12+5000})
  for(;now<9;now++)page.take(10_000,'./plates.json')
  assert.match(parts.opening.textContent,/to go/)
  heard.webglcontextlost()
  // The line is slow, and the rest of the museum still comes in.
  for(;now<20;now++)page.take(10_000,'./plates.json')
  page.ready()
  assert.match(parts.opening.textContent,/dropped out/)
  heard.webglcontextrestored()
  page.ready()
  assert.match(parts.opening.textContent,/Retry/)
})

test('only rooms with a doorway in the picture are drawn',()=>{
  const camera=new PerspectiveCamera(60,1.6,.035,105)
  const look=(x,z,yaw,zoom=1)=>{
    camera.position.set(x,1.64,z);camera.rotation.set(0,yaw,0);camera.zoom=zoom
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    return [...seen(camera)].sort()
  }
  assert.deepEqual(look(1.25,4.11,.25),['Shadow','The Descent'])
  // From the far end of The Descent the side doors are behind Shadow's walls.
  assert.deepEqual(look(0,-30,Math.PI),['Shadow','The Descent','passage'].concat('Investigations').sort())
  assert.deepEqual(look(0,-20,0),['The Descent'])
  assert.deepEqual(look(30,3.6,-Math.PI/2),['The Photographs'])
  assert.deepEqual(look(30,3.6,Math.PI/2),['Shadow','The First Step','The Photographs'])
  assert.deepEqual(look(0,20,Math.PI),['Investigations'])
  // An eye in a doorway sees both sides of it, wherever it looks.
  for(const {room,next,box} of gates)for(let yaw=0;yaw<6.2;yaw+=.7){
    const centre=box.getCenter(new Vector3())
    const both=look(centre.x,centre.z,yaw)
    assert.ok(both.includes(room)&&both.includes(next),room+' to '+next)
  }
  assert.equal(roomAt({x:0,z:7.3}),'passage')
  // The First Step is round and reaches past the line of the passage door.
  assert.equal(roomAt({x:-14,z:9}),'The First Step')
})

test('a slow graphics card gets fewer pixels, and gets them back if that does not help',()=>{
  const run=(speed,cost,seconds)=>{let steps=0;for(let t=0;t<seconds;){const ms=cost(speed.scale);t+=ms/1000;if(speed.frame(ms,.5))steps++}return steps}
  // Every pixel costs time: step down until it is quick enough, never below one to one.
  const weak=pace()
  run(weak,scale=>8+34*scale*scale,60)
  assert.ok(weak.scale<.8&&weak.scale>=.5,String(weak.scale))
  const poor=pace()
  run(poor,scale=>8+200*scale*scale,60)
  assert.equal(poor.scale,.5)
  // On a screen with 125 % scaling the first step already reaches the limit.
  const laptop=pace()
  for(let t=0;t<30;t+=.0333)laptop.frame(33.3,.8)
  assert.equal(laptop.scale,1)
  // A screen held at thirty frames a second is not a weak card.
  const held=pace()
  assert.equal(run(held,()=>33.3,60),2)
  assert.equal(held.scale,1)
  const quick=pace()
  assert.equal(run(quick,()=>16.7,60),0)
  // What can be left out goes before any pixel does, on every screen.
  const spare=pace({spare:true}),seen=[]
  assert.equal(spare.lean,false)
  for(let t=0;t<40;t+=.034)if(spare.frame(34,1))seen.push([spare.lean,spare.scale])
  // It comes back when it was not the trouble: a phone that saves its battery holds every picture for a thirtieth of a second.
  assert.deepEqual(seen,[[true,1],[false,1]])
  const saver=pace({spare:true});assert.equal(run(saver,()=>33.3,90),3);assert.deepEqual([saver.lean,saver.scale],[false,1])
  // Where it helps it stays out, whether pixels go as well or cannot.
  const old=pace({spare:true});run(old,scale=>(old.lean?6:14)+30*scale*scale,90);assert.ok(old.lean&&old.scale<1)
  const desk=pace({spare:true});for(let t=0;t<60;t+=.03)desk.frame(desk.lean?31:44,1);assert.deepEqual([desk.lean,desk.scale],[true,1])
  // A screen shows a picture for whole sixtieths of a second. Cards that need 40, 44 or 60 ms for one gave up after a step, and
  // stayed at 25 pictures a second, because most of them still took two or three sixtieths. The next step brings 50.
  const beat=full=>{
    const card=pace({spare:true}),turn=1000/60;let t=0,free=0
    while(t<90000){free=Math.max(t,free)+6+(full-6)*(card.lean?.92:1)*card.scale**2;let next=t+turn;while(next<free-turn)next+=turn;card.frame(next-t,.5);t=next}
    return card.scale
  }
  for(const full of [40,44,60])assert.ok(beat(full)<.7,full+' ms: '+beat(full))
  // Whoever has measured beforehand starts lower, and never higher.
  const known=pace({slow:21})
  known.begin(.8);known.begin(1)
  assert.equal(known.scale,.8)
  run(known,scale=>8+24*scale*scale,60)
  assert.ok(known.scale<.8,String(known.scale))
  // A hidden tab and a pause while loading are not evidence.
  const hidden=pace()
  assert.equal(run(hidden,()=>1000,60),0)
})
