// The game with the corner of a photograph: whether the light really leads there, and
// whether the game gives way to everything else that a visitor may begin.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import test from 'node:test'
import {lexicon,wordTableHeader} from '../walk/words.js'
import {riddles,riddle} from '../walk/riddles.js'
import {alike,finds,hunt,level,links,wanted,warmth} from '../walk/riddle.js'
import {lines} from '../walk/friend-lines.js'
import {createFriend} from '../walk/friend.js'
import {carried,address} from '../walk/outside.js'

const raw=readFileSync(new URL('../site/words.bin',import.meta.url)),buffer=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)
const book=lexicon(buffer),people=new Set(wordTableHeader(buffer).people)
// [frame, three axes, x, y, z, two neighbours], as the prints hang in the room.
const mounts=JSON.parse(readFileSync(new URL('../site/projection.json',import.meta.url))),frames=mounts.map(m=>m[0])
const along=mounts.slice(0,1360).map(m=>m[4]),row=r=>frames.indexOf(r.frame)

test('24 corners, each on one print, with a line and a source, and none of a person',()=>{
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

test('the warmest place of every corner is before its print',()=>{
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
    // The same visitor and the light of another corner.
    const other=follow(warmth(book,row(riddles[(r.id+8)%24]),along),from)
    if(Math.abs(other.at-along[row(r)])<3&&other.metres<=90)lost++
  }
  const all=riddles.length*starts.length
  console.log(`# arrived ${there} of ${all}, ${Math.round(sum/all)} m on average; with another light ${lost}`)
  assert.ok(there>=all*22/24,there+' of '+all)
  assert.ok(lost<all/3,lost+' of '+all)
})

test('a number in a link brings one corner, and nothing else',()=>{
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
function play({pick=()=>null,scan=async()=>({}),noes=0,display=()=>({hung:{}})}={}){
  const kept={'soundings.riddles':JSON.stringify({found:[],no:noes})},log=[],me={x:20,z:3.6,yaw:0,pitch:0}
  const point=i=>({point:{x:mounts[i][4],y:mounts[i][5],z:mounts[i][6]},normal:{x:0,y:0,z:mounts[i][6]<3.6?1:-1}})
  const asked={rows:frames.map(frame=>({frame})),frames,book,mark(){},display,at:i=>point(i).point,async load(){return book}}
  const wish={current:null,hand:v=>log.push(['hand',v]),dismiss(){wish.current=null;log.push(['dismiss'])},present(heard,seats){wish.current={heard,seats};log.push(['present',...seats]);return true}}
  const walker={pose:()=>me,passable:()=>true}
  let game
  const friend=createFriend({walker,where:()=>'The Photographs',running:()=>true})
  const slip=Object.fromEntries(['wait','show','meter','shake','found','land','say','close'].map(k=>[k,(...a)=>log.push([k,...a])]))
  game=hunt({friend,wish,vault:{asked,point},walker,store:finds({getItem:k=>kept[k],setItem(k,v){kept[k]=v}}),slip:()=>slip,look:()=>pick(me),scan,focus:h=>log.push(['focus',h?.index??-1])})
  friend.add({rooms:['The Photographs'],leave(){game.stop()},doubt:()=>game.doubt(),touch:h=>game.touch(h),busy:()=>game.on,update(dt,at){if(game.on)game.update(dt,at)}})
  return {game,friend,wish,log,me,kept,said:id=>friend.walk.said.has('photographs.riddle'+id),last:k=>log.filter(e=>e[0]===k).at(-1),
    async run(seconds){for(let t=0;t<seconds;t+=1/30){friend.update(1/30,me);if(Math.round(t*30)%6===0)await null}}}
}
const first=row(riddles[0]),bag=mounts[first]

test('a corner is found by looking at its print, and the next one follows',async()=>{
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

test('a neighbour on the film counts, and the print of the corner comes all the same',async()=>{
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

test('a photograph that does not come gives way to another corner, and without any the companion says so',async()=>{
  let asked=0
  const v=play({scan:async()=>{if(++asked<2)throw Error('HTTP 503');return {}}})
  await v.run(1);await v.game.begin();assert.equal(v.game.snapshot().id,2)
  const w=play({scan:async()=>{throw Error('offline')}})
  await w.run(1);await w.game.begin();await w.run(.2);assert.equal(w.game.on,false);assert.ok(w.said('.slow'))
})

test('a corner from a link is in the hand before the room is',async()=>{
  const v=play()
  await v.run(1);await v.game.bring(9);assert.equal(v.game.on,false);assert.equal(v.last('show')[2].id,9);assert.ok(v.last('show')[3].away)
  await v.game.begin(v.game.sent);assert.equal(v.game.snapshot().id,9);assert.equal(v.game.sent,null)
  const w=play();assert.equal(await w.game.bring(77),false);assert.equal(w.game.sent,null)
})

test('the lamp never blinks more than three times a second, and stands still for whoever wants that',async()=>{
  const code=readFileSync(new URL('../walk/friend-presence.js',import.meta.url),'utf8')
  const rate=Number(/nerves\*\(\.5\+\.5\*Math\.sin\(seed\*(\d+)\)\)/.exec(code)[1])
  assert.ok(rate/(2*Math.PI)<3,rate/(2*Math.PI)+' a second')
  assert.match(code,/nerves=doubt\*\(reduced\?0:1\)/)
})

test('five dots: the first is always lit, the last only before the right wall',()=>{
  assert.equal(level(0,false),1);assert.equal(level(1,false),4);assert.equal(level(.6,true),5)
})

const built='_site/museum/plates.json'
test('the prints of the installed museum hang where this test believes',{skip:!existsSync(built)&&'not built'},()=>{
  const {rows}=JSON.parse(readFileSync(built))
  assert.deepEqual(rows.map(r=>r.frame),frames)
  // The room cuts the corner from this scan, so it has to be large enough for a small paper.
  for(const r of riddles){const {w,h}=rows[row(r)];assert.ok(Math.min(r.box[2]*w,r.box[3]*h)>110,r.frame)}
})
