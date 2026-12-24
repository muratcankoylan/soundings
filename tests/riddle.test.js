// The game with the piece of a photograph: whether the light really leads there, and
// whether the game gives way to everything else that a visitor may begin.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import test from 'node:test'
import {lexicon,wordTableHeader} from '../walk/words.js'
import {riddles,riddle} from '../walk/riddles.js'
import {alike,aside,finds,hunt,level,links,onto,wanted,warmth} from '../walk/riddle.js'
import {lines} from '../walk/friend-lines.js'
import {createFriend} from '../walk/friend.js'
import {carried,address} from '../walk/outside.js'
import {scene as photographs} from '../walk/scene-photographs.js'
import {scene as inShadow} from '../walk/scene-shadow.js'
import * as T from 'three'

const raw=readFileSync(new URL('../site/words.bin',import.meta.url)),buffer=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)
const book=lexicon(buffer),people=new Set(wordTableHeader(buffer).people)
// [frame, three axes, x, y, z, two neighbours], as the prints hang in the room.
const mounts=JSON.parse(readFileSync(new URL('../site/projection.json',import.meta.url))),frames=mounts.map(m=>m[0])
const along=mounts.slice(0,1360).map(m=>m[4]),row=r=>frames.indexOf(r.frame)

test('24 pieces, each on one print, with a line and a source, and none of a person',()=>{
  assert.equal(riddles.length,24)
  assert.deepEqual(riddles.map(r=>r.id),Array.from({length:24},(_,i)=>i+1))
  assert.equal(new Set(riddles.map(r=>r.frame)).size,24)
  for(const r of riddles){
    const [x,y,w,h]=r.box
    assert.ok(x>=0&&y>=0&&x+w<=1&&y+h<=1&&w*h>.03&&w*h<.3,r.frame+' '+w*h)
    for(const frame of [r.frame,...r.also]){
      assert.ok(row({frame})>=0&&row({frame})<1360,frame)
      assert.ok(!people.has(row({frame})),frame+' shows somebody')
      assert.doesNotMatch(frame,/40-59(?:03|31)$/)
    }
    // A neighbour that counts as found has to look like it to the models as well, and hang in the same part of the room.
    for(const frame of r.also)assert.ok(Math.abs(along[row({frame})]-along[row(r)])<5,frame)
    assert.ok(lines[r.line]?.source.includes(r.frame),r.line+' names its print')
  }
  // Half of them hang on either wall, and they lie from one end of the room to the other.
  const left=riddles.filter(r=>row(r)<680).length
  assert.ok(left>=9&&left<=15,left+' on the left')
  assert.ok(Math.min(...riddles.map(r=>along[row(r)]))<15&&Math.max(...riddles.map(r=>along[row(r)]))>48)
})

test('lookalikes are counted in both directions',()=>{
  const near=new Uint16Array(32),weight=new Uint8Array(32)
  // 1 points at 0, 1 points at 2, and nothing points at 3.
  near[8]=0;weight[8]=200;near[9]=2;weight[9]=100
  assert.deepEqual([...links({near,weight},0)],[0,1,2,9])
  assert.deepEqual([...links({near,weight},2)],[2,1,0,9])
  assert.equal(alike({near,weight},0,1),200/255);assert.equal(alike({near,weight},0,3),0)
})

test('the warmest place of every piece is before its print',()=>{
  for(const r of riddles){
    const heat=warmth(book,row(r),along)
    let best=0,at=0
    for(let x=9;x<54;x+=.1)if(heat(x)>best){best=heat(x);at=x}
    assert.ok(Math.abs(at-along[row(r)])<3,`${r.frame} is warmest ${Math.abs(at-along[row(r)]).toFixed(1)} m away`)
    assert.ok(heat(along[row(r)])>.9,r.frame+' '+heat(along[row(r)]))
  }
})

// Somebody who only follows the light: on while it grows warmer, back when it has clearly grown
// colder, and for good where every way out is colder.
function follow(heat,from){
  let x=from,way=1,best=heat(x),at=x,turns=0,metres=0
  while(metres<200&&turns<3){
    const next=Math.min(53.6,Math.max(9,x+way*.25))
    metres+=Math.abs(next-x)
    const v=heat(next)
    if(v>best){best=v;at=next}
    if(next===x||v<best-.12){way*=-1;turns++;if(turns===2&&Math.abs(next-at)<9)break}
    x=next
  }
  return {at,metres:metres+Math.abs(x-at)}
}
test('on the way to the print it never gets colder',()=>{
  for(const r of riddles){
    const heat=warmth(book,row(r),along),end=along[row(r)]
    for(const from of [9,54])for(let x=from,v=heat(x),d=Math.sign(end-from)*.5;(end-x)*d>0;x+=d){const w=heat(x);assert.ok(w>=v-1e-6,r.frame+' at '+x);v=w}
  }
})

test('whoever follows the light arrives, and with a light that knows nothing they do not',()=>{
  let there=0,lost=0,sum=0
  const starts=[10,22,34,46]
  for(const r of riddles)for(const from of starts){
    const end=follow(warmth(book,row(r),along),from)
    if(Math.abs(end.at-along[row(r)])<3&&end.metres<=90)there++
    else console.log('# missed',r.id,'from',from)
    sum+=end.metres
    // The same visitor and the light of another piece.
    const other=follow(warmth(book,row(riddles[(r.id+8)%24]),along),from)
    if(Math.abs(other.at-along[row(r)])<3&&other.metres<=90)lost++
  }
  const all=riddles.length*starts.length
  console.log(`# arrived ${there} of ${all}, ${Math.round(sum/all)} m on average; with another light ${lost}`)
  assert.ok(there>=all*22/24,there+' of '+all)
  assert.ok(lost<all/3,lost+' of '+all)
})

test('a number in a link brings one piece, and nothing else',()=>{
  assert.deepEqual(carried('#find=7'),{find:'7'})
  for(const r of riddles)assert.equal(riddle(carried('#find='+r.id).find),r)
  assert.deepEqual(carried('#find=7.'),{find:'7'})
  for(const bad of ['0','25','007','7b','-1','','99','constructor','<b>'])assert.equal(riddle(carried('#find='+bad).find),null,bad)
  globalThis.location={href:'https://example.org/soundings/museum/?moon=low#find=3'}
  assert.equal(address({find:12}),'https://example.org/soundings/museum/#find=12')
  delete globalThis.location
})

test('the words that begin a riddle, and those that ask the guide for something else',()=>{
  for(const text of ['a riddle','Riddle!','Give me a riddle, please','another riddle','let’s play a game','a puzzle','Find a photograph','find the photograph','play a game','I’d like a riddle'])
    assert.ok(wanted(text),text)
  for(const text of ['show me the photograph','find the flag','peace','the photograph of the riddle','stop','what is a riddle to you and me','find the photograph of the flag',''])assert.ok(!wanted(text),text)
})

test('what was found is kept as numbers, and the next one is always new',()=>{
  const kept={},storage={getItem:k=>kept[k]??null,setItem(k,v){kept[k]=v}}
  const a=finds(storage)
  assert.equal(a.next(),1);a.add(1);a.add(1);a.add(3);assert.equal(a.next(),2);assert.equal(a.next([2]),4)
  assert.equal(kept['soundings.riddles'],'{"found":[1,3],"no":0}')
  a.refuse();a.refuse();const b=finds(storage)
  assert.equal(b.count,2);assert.equal(b.noes,2)
  for(const r of riddles)b.add(r.id)
  assert.equal(b.next(),1,'after the last one it begins again')
  b.forget();assert.equal(finds(storage).count,0)
  for(const bad of ['{','[]','null','{"found":[99,"x",null,2],"no":-3}'])assert.ok(finds({getItem:()=>bad,setItem(){throw Error('full')}}).count<=1)
  assert.equal(finds(null).next(),1)
})

// The game with a room that has places and no pictures.
function play({pick=()=>null,scan=async()=>({}),noes=0,had=[],reduced=false,display=()=>({hung:{}})}={}){
  const kept={'soundings.riddles':JSON.stringify({found:had,no:noes})},log=[],me={x:20,z:3.6,yaw:0,pitch:0}
  const point=i=>({point:{x:mounts[i][4],y:mounts[i][5],z:mounts[i][6]},normal:{x:0,y:0,z:mounts[i][6]<3.6?1:-1}})
  const asked={rows:frames.map(frame=>({frame})),frames,book,mark(){},display,at:i=>point(i).point,async load(){return book}}
  const wish={current:null,hand:v=>log.push(['hand',v]),dismiss(){wish.current=null;log.push(['dismiss'])},present(heard,seats){wish.current={heard,seats};log.push(['present',...seats]);return true}}
  const walker={pose:()=>me,passable:()=>true}
  let game
  const friend=createFriend({walker,where:()=>'The Photographs',running:()=>true})
  const slip=Object.fromEntries(['wait','show','meter','shake','found','land','say','lead','close'].map(k=>[k,(...a)=>log.push([k,...a])]))
  game=hunt({friend,wish,vault:{asked,point},walker,store:finds({getItem:k=>kept[k],setItem(k,v){kept[k]=v}}),slip:()=>slip,look:()=>pick(me),scan,focus:h=>log.push(['focus',h?.index??-1]),reduced:()=>reduced})
  friend.add({rooms:['The Photographs'],leave(){game.stop()},doubt:()=>game.doubt(),touch:h=>game.touch(h),busy:()=>game.on,update(dt,at){if(game.on)game.update(dt,at)}})
  return {game,friend,wish,log,me,kept,said:id=>friend.walk.said.has('photographs.riddle'+id),last:k=>log.filter(e=>e[0]===k).at(-1),
    async run(seconds){for(let t=0;t<seconds;t+=1/30){friend.update(1/30,me);if(Math.round(t*30)%6===0)await null}}}
}
const first=row(riddles[0]),bag=mounts[first]

test('a piece is found by looking at its print, and the next one follows',async()=>{
  let seen=-1
  const v=play({pick:()=>seen<0?null:{index:seen,distance:2}})
  await v.run(1);await v.game.begin()
  assert.equal(v.game.phase,'hunt');assert.ok(v.friend.claim.exhibits&&v.friend.claim.radio)
  await v.run(8)
  assert.ok(v.said('.light'));assert.ok(v.game.doubt()>.1,'far away the light is restless')
  const cold=v.game.doubt()
  Object.assign(v.me,{x:bag[4],z:1.6,yaw:0});await v.run(4)
  assert.ok(v.game.doubt()<.15&&v.game.doubt()<cold,'and calm before the print '+v.game.doubt())
  assert.equal(v.last('meter')[1].level,5,'the last dot is for the right wall')
  v.me.yaw=Math.PI;await v.run(2);assert.equal(v.last('meter')[1].level,4)
  v.me.yaw=0
  // A look at another print decides nothing. A short one at the right print does not either.
  seen=first+1;await v.run(3);assert.equal(v.game.phase,'hunt');assert.deepEqual(v.last('focus'),['focus',first+1])
  seen=first;await v.run(.6);assert.equal(v.game.phase,'hunt')
  await v.run(1.2);assert.notEqual(v.game.phase,'hunt')
  assert.deepEqual(v.last('present'),['present',first]);assert.equal(v.game.doubt(),0)
  assert.equal(JSON.parse(v.kept['soundings.riddles']).found[0],1)
  await v.run(3);assert.ok(v.last('land')[1]);assert.deepEqual(v.last('land')[2],riddles[0].box)
  assert.ok(v.said('.1'))
  await v.run(7);assert.equal(v.friend.asking.id,'photographs.riddle.again')
  v.friend.answer(true);await v.run(1)
  assert.equal(v.game.snapshot().id,2);assert.equal(v.wish.current,null,'the first print has gone home')
  v.game.stop();assert.equal(v.friend.claim.exhibits,undefined)
})

test('a touch answers for the print under it, and never says wrong',async()=>{
  const v=play()
  await v.run(1);await v.game.begin();await v.run(9)
  assert.equal(v.friend.touch(null),true,'a touch beside every print leads nowhere now')
  v.friend.touch({index:1300,distance:3});await v.run(1);assert.ok(v.said('.not'))
  let near=-1;for(let i=0;i<1360&&near<0;i++)if(alike(book,first,i)>.3&&i!==first)near=i
  v.friend.touch({index:near,distance:3});await v.run(1);assert.ok(v.said('.alike'))
  assert.equal(v.game.phase,'hunt')
  v.friend.touch({index:first,distance:3});assert.equal(v.game.phase,'rising')
  for(const [id,line] of Object.entries(lines))if(/^photographs\.riddle/.test(id))assert.doesNotMatch(line.text,/\b(?:wrong|failed|lost|too slow)\b/i,id)
})

test('the last dot means that the print is before them, and before the right wall nobody is sent on',async()=>{
  for(const r of riddles.slice(0,3)){
    const m=mounts[row(r)],wall=m[6]<3.6?0:Math.PI,v=play();await v.run(1);await v.game.begin(r.id);await v.run(4)
    for(const dx of [-3.2,-2.4,-1.2,0,1.2,2.4,3.2])for(const turn of [-2.6,-1.3,-.45,0,.45,1.3,2.6]){
      Object.assign(v.me,{x:m[4]+dx,yaw:wall+turn});await v.run(1.5)
      const off=aside(v.me,m[4],m[6]),{level,word}=v.last('meter')[1],at=`${r.id} ${dx} ${turn} ${word}`
      assert.equal(level===5,Math.abs(dx)<=2.5&&Math.abs(off)<.5,at)
      if(Math.abs(dx)<=2.5)assert.match(word,level===5?/^It hangs on this wall\. Touch it/:Math.abs(off)>2.2?/Turn round\.$/:off<0?/Look right\.$/:/Look left\.$/,at)
    }
  }
  // It lights up as soon as the print comes into view.
  const u=play();await u.run(1);await u.game.begin(1);await u.run(4);Object.assign(u.me,{x:bag[4],yaw:Math.PI});await u.run(2);assert.ok(u.last('meter')[1].level<5)
  u.me.yaw=0;await u.run(.25);assert.equal(u.last('meter')[1].level,5)
  // They look at the other wall and touch something there. Then nothing comes to their mind.
  const w=play();await w.run(1);await w.game.begin(1);await w.run(9);Object.assign(w.me,{x:bag[4]+1.5,z:3.6,yaw:Math.PI});await w.run(1)
  w.friend.touch({index:1300,distance:3});await w.run(.3);assert.ok(w.said('.near')&&!w.said('.not'))
  await w.run(50);assert.ok(w.said('.turn'));for(const k of ['.low','.level','.high'])assert.ok(!w.said(k),k)
})

test('a neighbour on the film counts, and the print of the piece comes all the same',async()=>{
  const v=play()
  await v.run(1);await v.game.begin(3);await v.run(8)
  v.friend.touch({index:row({frame:'S69-39959'}),distance:3});await v.run(.5)
  assert.ok(v.said('.twin'));assert.deepEqual(v.last('present'),['present',row(riddles[2])])
})

test('help comes after 45 seconds and an offer to lead after 90, and the light then goes ahead',async()=>{
  const v=play()
  await v.run(1);await v.game.begin(3);await v.run(40);assert.ok(!v.said('.in'))
  await v.run(12);assert.ok(v.said('.in'),'the print hangs farther in')
  await v.run(48);assert.equal(v.friend.asking?.id,'photographs.riddle.lead')
  v.friend.answer(true);await v.run(5)
  assert.ok(v.friend.at.x>v.me.x+2,'the light goes that way')
  Object.assign(v.me,{x:along[row(riddles[2])],yaw:Math.PI});await v.run(4)
  assert.ok(v.last('focus')[1]===row(riddles[2]),'and in front of the print a frame shows it')
})

test('it ends cleanly, whatever ends it',async()=>{
  for(const end of [v=>v.game.stop(),v=>v.game.drop(),v=>v.friend.hush()]){
    const v=play()
    await v.run(1);await v.game.begin();await v.run(3);end(v);await v.run(.5)
    assert.equal(v.game.on,false);assert.equal(v.game.doubt(),0);assert.ok(v.last('close'));assert.deepEqual(v.last('focus'),['focus',-1])
    assert.equal(v.friend.claim.exhibits,undefined)
  }
  // Put away while its photograph is still on the way, it does not come back.
  let done;const v=play({scan:()=>new Promise(go=>{done=go})})
  await v.run(1);const began=v.game.begin();await v.run(.5);v.game.stop();done({});assert.equal(await began,false);assert.equal(v.game.on,false)
})

test('a photograph that does not come gives way to another piece, and without any the companion says so',async()=>{
  let asked=0
  const v=play({scan:async()=>{if(++asked<2)throw Error('HTTP 503');return {}}})
  await v.run(1);await v.game.begin();assert.equal(v.game.snapshot().id,2)
  const w=play({scan:async()=>{throw Error('offline')}})
  await w.run(1);await w.game.begin();await w.run(.2);assert.equal(w.game.on,false);assert.ok(w.said('.slow'))
})

test('whoever asks for another piece gets another one, and after all 24 they come round one by one',async()=>{
  const v=play()
  await v.run(1);await v.game.begin();assert.equal(v.game.snapshot().id,1)
  for(const id of [2,3,4]){await v.game.begin();assert.equal(v.game.snapshot().id,id)}
  const w=play({had:riddles.slice(1).map(r=>r.id)}),seen=[],asks=[]
  await w.run(1);await w.game.begin()
  for(let n=0;n<4;n++){
    const {id,row}=w.game.snapshot();seen.push(id)
    w.friend.touch({index:row,distance:3});for(let k=0;k<30&&w.game.phase!=='asked';k++)await w.run(1)
    asks.push(w.friend.asking.id);w.friend.answer(true);await w.run(.2)
  }
  assert.deepEqual(seen,[1,2,3,4])
  assert.deepEqual(asks,['photographs.riddle.all',...Array(3).fill('photographs.riddle.again')],'all 24 are found once')
})

test('whoever wants no motion is sent to the dots, because their lamp never trembles',async()=>{
  const v=play({reduced:true})
  await v.run(1);await v.game.begin();await v.run(3)
  assert.ok(v.said('.dots'));assert.ok(!v.said('.light'));assert.doesNotMatch(lines['photographs.riddle.dots'].text,/light|calm/)
})

test('the offer to lead comes again when the light has waited in vain',async()=>{
  const v=play()
  await v.run(1);await v.game.begin(3);await v.run(100);v.friend.answer(true);assert.ok(v.game.snapshot().led)
  await v.run(151);assert.ok(!v.game.snapshot().led);await v.run(95)
  assert.equal(v.friend.asking?.id,'photographs.riddle.lead')
})

// The scene of the room itself, on a page that has every element and shows none.
function gallery({alone=false,hash='',scan}={}){
  const pen=new Proxy({},{get:()=>()=>{},set:()=>true}),nodes=new Map()
  const marks=()=>{const on=new Set();return {add:(...k)=>k.forEach(c=>on.add(c)),remove:(...k)=>k.forEach(c=>on.delete(c)),contains:k=>on.has(k),toggle(k,v=!on.has(k)){on[v?'add':'delete'](k)}}}
  const node=()=>({hidden:true,checked:false,textContent:'',children:[],style:{setProperty(){}},classList:marks(),
    setAttribute(){},focus(){},getContext:()=>pen,querySelector:()=>node(),getBoundingClientRect:()=>({left:0,top:0,width:9,height:9})})
  const el=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)}
  globalThis.document??={body:node()};globalThis.createImageBitmap??=async()=>({width:900,height:900});globalThis.cancelAnimationFrame??=()=>{};globalThis.requestAnimationFrame??=()=>1;globalThis.matchMedia??=()=>({matches:false})
  const me={x:20,z:3.6,yaw:0,pitch:0},walker={pose:()=>me,passable:()=>true},said=[],escort={active:false,moving:false,halts:0,halt(){escort.halts++;escort.moving=false}}
  const asked={rows:frames.map(frame=>({frame,src:frame,sha:'x'})),frames,book,out:false,parted:false,at:()=>null,mark(){},display:()=>({hung:{}}),async load(){return book}}
  const wish={current:null,typing:false,out:false,hand(){},greet(){},dismiss(){wish.current=null},present(heard){wish.current={heard};return true},say:text=>said.push(text),async take({text}){said.push('prints for '+text);return true}}
  const vault={asked,focus(){},pick:()=>null,point:i=>({point:{x:mounts[i][4],y:mounts[i][5],z:mounts[i][6]},normal:{x:0,y:0,z:1}})}
  const with_={alone},lit=[],friend=createFriend({walker,where:()=>'The Photographs',running:()=>true,enabled:()=>!with_.alone,record:(k,id)=>{if(k==='friend')lit.push(id)}})
  const kit={T,friend,wish,walker,camera:new T.PerspectiveCamera(),wings:{vault,name:()=>'The Photographs'},annex:{active:false},record(){},read:scan??(async()=>new ArrayBuffer(8)),
    sounding:()=>false,reduced:()=>false,storage:null,links:{stats:{},stop(){}},escort,el}
  globalThis.location={hash,href:'http://x/'};friend.add(photographs(kit))
  return {friend,wish,kit,with:with_,lines:lit,me,escort,said,el,game:()=>friend.snapshot().scene.riddle,async run(s){for(let t=0;t<s;t+=1/30){friend.update(1/30,me);if(Math.round(t*30)%6===0)await new Promise(setImmediate)}}}
}
test('“stop” ends the game and sends no prints, wherever it is typed',async()=>{
  const v=gallery()
  for(const end of [()=>v.friend.hear('stop'),()=>v.wish.seek('I give up'),()=>v.friend.putAway()]){
    await v.run(1);assert.equal(v.friend.hear('a riddle'),lines['photographs.riddle.get'].text);await v.run(2);assert.equal(v.game().phase,'hunt')
    end();assert.equal(v.game().phase,'idle');assert.ok(v.el('slip').hidden)
  }
  // Without a piece in the hand it stays what it was.
  assert.equal(v.wish.seek('stop'),false);assert.notEqual(v.friend.hear('stop'),lines['photographs.riddle.done'].text)
})

test('after a find the words on the buttons mean what they say, on the wall and in the panel',async()=>{
  for(const [words,next] of [['another one',2],['next',2],['Another one, please',2],['one more',2],['yes',2],['enough',null],['no more',null],['no thanks',null],['stop the game',null]])
    for(const wall of [true,false]){
      const v=gallery()
      await v.run(1);v.friend.hear('a riddle');await v.run(2);assert.equal(v.game().id,1)
      v.kit.hunt.touch({index:row(riddles[0]),distance:3});for(let i=0;i<40&&!v.friend.asking;i++)await v.run(.5)
      assert.equal(v.friend.asking.id,'photographs.riddle.again')
      if(wall)assert.ok(v.wish.seek(words));else v.friend.hear(words)
      await v.run(1)
      assert.equal(v.game().id,next,words+(wall?' on the wall':' in the panel'));assert.equal(v.game().phase,next?'hunt':'idle')
      assert.ok(!v.said.some(t=>/^prints for/.test(t)))
    }
})

test('“another one” is heard as well between the find and the question',async()=>{
  for(const words of ['another one','next'])for(const wall of [true,false])for(const phase of ['rising','landing']){
    const v=gallery();await v.run(1);v.friend.hear('a riddle');await v.run(2)
    v.kit.hunt.touch({index:row(riddles[0]),distance:3});for(let i=0;i<40&&v.game().phase!==phase;i++)await v.run(.1)
    assert.equal(v.game().phase,phase)
    if(wall)assert.ok(v.wish.seek(words));else v.friend.hear(words)
    await v.run(2);assert.equal(v.game().id,2,words+' '+phase);assert.equal(v.game().phase,'hunt');assert.ok(!v.said.some(t=>/^prints for/.test(t)))
  }
})

test('whoever asks for another piece while the light leads is not led to the old one',async()=>{
  for(const [first,x] of [[7,47],[1,20],[3,44]]){
    const v=play();await v.run(1);await v.game.begin(first);await v.run(2);Object.assign(v.me,{x,z:3.6});await v.run(1)
    v.game.about('lead me');await v.run(3);assert.ok(v.game.snapshot().led);assert.ok(Math.abs(v.friend.at.x-x)>2.6,`${first} ${v.friend.at.x-x}`)
    await v.game.begin();await v.run(6);assert.ok(Math.abs(v.friend.at.x-x)<2.6,`${first} ${v.friend.at.x-x}`)
  }
})

test('“another one” brings another piece in the middle of a search, and any other word goes to the photographs',async()=>{
  for(const text of ['another one','next','The next one, please','one more','Skip it','skip this one please','a different one','a new piece','another'])assert.ok(onto(text),text)
  for(const text of ['new','different','one','the next room','skip to the Moon','another photograph of the flag','what is next',''])assert.ok(!onto(text),text)
  for(const wall of [true,false]){
    const v=gallery();await v.run(1);v.friend.hear('a riddle');await v.run(2);assert.equal(v.game().id,1)
    if(wall)assert.ok(v.wish.seek('another one'));else v.friend.hear('skip it')
    await v.run(2);assert.equal(v.game().id,2);assert.equal(v.game().phase,'hunt');assert.ok(!v.said.some(t=>/^prints for/.test(t)))
  }
})

test('“a hint”, “lead me” and “is it this one?” are about the game, and it goes on',async()=>{
  for(const wall of [true,false]){
    const v=gallery(),type=words=>{const at=v.lines.length,said=wall?v.wish.seek(words):v.friend.hear(words);assert.ok(said,words);return v.lines.slice(at).at(-1)}
    await v.run(1);v.friend.hear('a riddle');await v.run(2)
    for(const words of ['give me a hint','a clue please','am I close?','warmer?','where is it?','I can’t find it','how far is it?','is it this one?'])
      assert.match(type(words),/^photographs\.riddle\.(?:in|out|low|level|high)$/,words)
    assert.equal(v.game().phase,'hunt')
    // At the right wall it says how high.
    v.me.x=along[row(riddles[0])];assert.match(type('hint'),/\.(?:low|level|high)$/)
    // They look at another print and ask about that one.
    v.me.x=20;v.kit.wings.vault.pick=()=>({index:1300,distance:2});await v.run(.5);assert.equal(type('is it this one?'),'photographs.riddle.not')
    v.kit.wings.vault.pick=()=>null;await v.run(1)
    assert.equal(type('lead me there'),'photographs.way');assert.ok(v.game().led)
    // The offer to lead is open: “show me” takes it.
    const w=gallery();await w.run(1);w.friend.hear('a riddle');for(let i=0;i<300&&!w.friend.asking;i++)await w.run(.5)
    assert.equal(w.friend.asking.id,'photographs.riddle.lead');if(wall)w.wish.seek('show me');else w.friend.hear('show me')
    assert.ok(w.game().led);assert.equal(w.friend.asking,null)
    // A hint is not said over that offer, but in its place.
    const u=gallery();await u.run(1);u.friend.hear('a riddle');for(let i=0;i<300&&!u.friend.asking;i++)await u.run(.5)
    assert.ok(wall?u.wish.seek('a hint'):u.friend.hear('a hint'));assert.equal(u.friend.asking,null);assert.equal(u.game().phase,'hunt')
  }
  // Without a game the prints get the word, as always.
  const v=gallery();await v.run(1);assert.equal(v.wish.seek('hint'),false);assert.equal(v.wish.seek('stop'),false)
})

test('a piece from a link is not lost on somebody who walked alone or asked for quiet',async()=>{
  const v=gallery({alone:true,hash:'#find=7'})
  await v.run(3);assert.equal(v.game().phase,'idle')
  v.with.alone=false;await v.run(2);assert.equal(v.game().id,7);assert.equal(v.game().phase,'hunt')
  // Once it has been in their hand it does not come again by itself.
  v.kit.hunt.stop();v.with.alone=true;await v.run(1);v.with.alone=false;await v.run(2);assert.equal(v.game().phase,'idle')
  // Asked to be quiet in Shadow, the companion still has it when somebody asks for a riddle.
  const w=gallery();await w.kit.hunt.bring(12);w.friend.hush();await w.run(1);w.kit.hunt.stop()
  assert.equal(w.friend.hear('a riddle'),lines['photographs.riddle.get'].text);await w.run(2);assert.equal(w.game().id,12)
  // Its picture comes late, when they have left Shadow: it waits there, and is no paper in another room.
  let come;const u=play({scan:()=>new Promise(go=>{come=go})})
  await u.run(1);const brought=u.game.bring(9);await u.run(.2);u.game.fold();come({});await brought
  assert.equal(u.last('show'),undefined);u.game.unfold();assert.equal(u.last('show')[2].id,9)
  // And if it does not come at all, nobody gets another one without a word.
  let asked=0;const t=play({scan:async()=>{if(++asked<3)throw Error('HTTP 503');return {}}})
  await t.run(1);await t.game.bring(9);await t.game.begin(t.game.sent);assert.equal(t.game.snapshot().id,1);assert.ok(t.said('.other'))
  await t.run(3);assert.ok(!t.said('.light'));await t.run(4);assert.ok(t.said('.light'),'the light comes after that')
  const s=play({scan:async()=>{if(++asked%2)throw Error('HTTP 503');return {}}});await s.run(1);await s.game.begin();assert.ok(!s.said('.other'),'nobody sent this one')
})

test('before the large piece the cross makes it small, and only then it ends the game',async()=>{
  const v=gallery()
  await v.run(1);v.friend.hear('a riddle');await v.run(2)
  v.el('slip-picture').onclick();assert.ok(v.el('slip').classList.contains('large'))
  v.el('slip-shut').onclick();assert.ok(!v.el('slip').classList.contains('large'));assert.equal(v.game().phase,'hunt')
  v.el('slip-shut').onclick();assert.equal(v.game().phase,'idle')
})

test('a riddle is promised only where one comes',async()=>{
  const v=gallery()
  await v.run(1);v.escort.active=v.escort.moving=true
  assert.equal(v.friend.hear('a riddle'),lines['photographs.riddle.get'].text);await v.run(2)
  assert.equal(v.escort.halts,1,'the walk with the guide ends');assert.equal(v.game().phase,'hunt')
  const w=gallery({alone:true});await w.run(1)
  assert.match(w.friend.hear('a riddle'),/you walk alone now/);assert.equal(w.game().phase,'idle')
})

test('in Shadow the light goes ahead with the piece, and after anything in between once more',()=>{
  const pen=new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:20}):()=>({addColorStop(){}}),set:()=>true})
  globalThis.document??={};document.createElement??=()=>({getContext:()=>pen});globalThis.location={hash:'#find=9',href:'http://x/'}
  try{
    const me={x:1.2,z:4.1,yaw:0,pitch:0},leads=[],said=[];let sent=0
    const friend=createFriend({walker:{pose:()=>me,passable:()=>true},where:()=>'Shadow',running:()=>true,record:(k,id)=>{if(k==='friend')said.push(id)}})
    const hunt={get sent(){return sent},async bring(id){sent=id},lead(){leads.push(friend.clock);friend.go({x:4,z:3.6},{seconds:150})},fold(){},unfold(){}}
    const outside={ready:true,open:0,trips:0,airing:false,story:{trips:0,prints:0,matched:[],hours:[],labels:[],calls:0,pictures:0,done:[],best:{}},snapshot:()=>({state:'ready'})}
    friend.add(inShadow({T,scene:new T.Group(),friend,audio:{},ctx:{},read:async()=>new ArrayBuffer(0),record(){},outside,hunt,escort:{moving:false},room:{objects:{look:{near:false,found:false}}},wings:{},camera:new T.PerspectiveCamera(),running:()=>true}))
    const run=s=>{for(let t=0;t<s;t+=.05)friend.update(.05,me)}
    run(140);assert.equal(leads.length,1);assert.deepEqual(said,['photographs.riddle.sent'],'and says nothing of another door meanwhile')
    run(30);assert.equal(leads.length,2,'whoever stood still for long is led again')
    // Home from the Moon they are not left standing until that time is over.
    outside.trips=1;run(9);assert.equal(leads.length,3)
    sent=0;run(400);assert.equal(leads.length,3)
  }finally{delete globalThis.location}
})

test('a piece from a link is in the hand before the room is',async()=>{
  const v=play()
  await v.run(1);await v.game.bring(9);assert.equal(v.game.on,false);assert.equal(v.last('show')[2].id,9);assert.ok(v.last('show')[3].away)
  await v.game.begin(v.game.sent);assert.equal(v.game.snapshot().id,9);assert.equal(v.game.sent,null)
  // It says where the door is, for somebody who turns round on the spot where everybody arrives.
  const s=play(),way=yaw=>{s.game.door({x:1.25,z:4.11,yaw},8,3.6);return s.last('lead')?.[1]}
  await s.run(1);assert.equal(way(.26),undefined);await s.game.bring(9)
  assert.deepEqual([.26,-1.4,Math.PI,Math.PI/2].map(way),['on your right','straight ahead','on your left','behind you'])
  const w=play();assert.equal(await w.game.bring(77),false);assert.equal(w.game.sent,null)
  // Put away, it needs no light on the way any more.
  const u=play();await u.run(1);await u.game.bring(9);u.friend.go({x:40,z:3.6},{seconds:150});u.game.drop();await u.run(4);assert.ok(u.friend.at.x<23,'the light is back '+u.friend.at.x)
})

test('the lamp never blinks more than three times a second, and stands still for whoever wants that',async()=>{
  const code=readFileSync(new URL('../walk/friend-presence.js',import.meta.url),'utf8')
  const rate=Number(/nerves\*\(\.5\+\.5\*Math\.sin\(seed\*(\d+)\)\)/.exec(code)[1])
  assert.ok(rate/(2*Math.PI)<3,rate/(2*Math.PI)+' a second')
  assert.match(code,/nerves=doubt\*\(reduced\?0:1\)/)
})

test('five dots: the first is always lit, the last only before the right wall',()=>{
  assert.equal(level(0,false),1);assert.equal(level(1,false),4);assert.equal(level(.6,true),5)
  // Each number of dots stands for a good piece of the room, for every photograph.
  for(const r of riddles){
    const heat=warmth(book,row(r),along),metres=[0,0,0,0,0];for(let x=9;x<53.5;x+=.1)metres[level(heat(x),false)]+=.1
    assert.ok(metres[1]>4&&metres[2]>4&&metres[3]>2.5&&metres[4]>2&&metres[4]<12,r.frame+' '+metres.map(m=>m.toFixed(1)))
  }
})

const built='_site/museum/plates.json'
test('the prints of the installed museum hang where this test believes',{skip:!existsSync(built)&&'not built'},()=>{
  const {rows}=JSON.parse(readFileSync(built))
  assert.deepEqual(rows.map(r=>r.frame),frames)
  // The room cuts the piece from this scan, so it has to be large enough for a small paper.
  for(const r of riddles){const {w,h}=rows[row(r)];assert.ok(Math.min(r.box[2]*w,r.box[3]*h)>110,r.frame)}
})
