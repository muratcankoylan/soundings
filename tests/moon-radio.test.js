import test from 'node:test'
import assert from 'node:assert/strict'
import {createRadio,unfold} from '../walk/moon/radio.js'
import {hours,kept} from '../walk/moon/hours.js'

// A tape on which somebody speaks for three seconds, every ten seconds.
function tape(){
  const at=[],calls=[]
  const row=(code,k)=>({id:code+k,code,desk:code+' desk',start:k*5,end:k*5+5,playable:true,clipSeconds:3,caption:null,
    status:(code==='A'?k%4===0:k%2===0)?'speech':'silence'})
  const head={current:null,
    async seek(code,t){return head.current=row(code,Math.floor(t/5))},
    async step(d){const r=head.current;return head.current=row(r.code,r.start/5+d)},stop(){}}
  const player={stats:{playing:false,pending:false},left:0,
    async play(){player.stats.playing=true;player.left=3;at.push([clock.now,head.current.id,head.current.start]);return true},
    halt(){player.stats.playing=false}}
  const clock={now:0}
  return {head,player,at,calls,clock}
}
async function run(radio,s,seconds,dt=.1){
  for(let t=0;t<seconds;t+=dt){
    s.clock.now+=dt
    if(s.player.stats.playing&&(s.player.left-=dt)<=0)s.player.stats.playing=false
    radio.update(dt,s.clock.now)
    for(let i=0;i<8;i++)await Promise.resolve()
  }
}
test('a voice is heard at its own time and at no other',async()=>{
  const s=tape(),radio=createRadio({...s,desks:['A','B'],kept:[[100,200],[400,500]]})
  s.clock.now=98
  await run(radio,s,6);assert.deepEqual(s.at,[],'switched off')
  radio.enable(true);await run(radio,s,80)
  assert.ok(s.at.length>=6,'heard '+s.at.length)
  for(const [now,id,start] of s.at)assert.ok(now>=start-.11&&now-start<2.5,id+' started '+(now-start)+' s late')
  const ids=s.at.map(a=>a[1]);assert.equal(new Set(ids).size,ids.length,'nothing is heard twice')
})
test('where nothing was kept, nothing is played',async()=>{
  const s=tape(),radio=createRadio({...s,desks:['A'],kept:[[100,200]]})
  s.clock.now=210;radio.enable(true);await run(radio,s,60)
  assert.deepEqual(s.at,[]);assert.equal(radio.covered(210),false);assert.equal(radio.covered(150),true)
})
test('a turned clock stops the voice at once, and one chosen cut can be played',async()=>{
  const s=tape(),radio=createRadio({...s,desks:['A'],kept:[[100,200],[400,500]]})
  s.clock.now=100;radio.enable(true);await run(radio,s,2);assert.equal(s.player.stats.playing,true)
  s.clock.now=409;radio.moved();assert.equal(s.player.stats.playing,false);assert.equal(radio.heard,null)
  s.at.length=0;await run(radio,s,25);assert.ok(s.at.every(a=>a[2]>=409-1.3)&&s.at.length>0)
  radio.enable(false);assert.equal(s.player.stats.playing,false)
  assert.equal(await radio.play({code:'A',met:121}),true);assert.equal(radio.heard.at,120)
})

// The table of voices, and the player that joins their cuts.
const table=unfold()
test('every stretch lies inside the hours that were kept, in order, with its words',()=>{
  assert.ok(table.length>70)
  for(let i=0;i<table.length;i++){
    const s=table[i]
    assert.match(s.code,/^HR[12]\.\d\d$/);assert.ok(kept.some(([a,b])=>s.start>=a&&s.start+s.seconds<=b+7),s.title)
    if(i)assert.ok(s.at>=table[i-1].at)
    s.cuts.forEach((c,k)=>{assert.match(c.id,/^radio-[12]-\d\d-\d{6}-\d+$/);assert.ok(k?c.at>s.cuts[k-1].at&&c.at<s.seconds:c.at===0)})
    for(const [t,who,page,text] of s.words){
      assert.ok(t>=0&&t<s.seconds+9&&'ABHPC'.includes(who)&&text.length>3&&text.length<=170,JSON.stringify([s.title,t,who,text]))
      assert.ok(who==='C'?page===0:page>=371&&page<=410,s.title+' '+page)
      assert.ok(!/glossary|'/.test(text),text)
    }
  }
})
test('the first step is on one tape, from the last words on the pad to the leap for mankind',()=>{
  const s=table.find(s=>s.title==='The first step'&&s.cuts.length>3)
  assert.equal(s.words.map(w=>w[3]).join(' '),'I’m going to step off the LM now. That’s one small step for man, one giant leap for mankind.')
  assert.ok(Math.abs(s.at-393852.1)<.2)
})
test('each hour of the clock starts shortly before something is heard, or says that the museum has no tape of it',()=>{
  for(const h of hours){
    if(h.t<table[0].at-40||h.t>table[table.length-1].at+60)continue
    const s=table.find(s=>s.at+s.seconds>h.t+1),c=s.cuts.find(c=>s.at+c.at>=h.t-.3)
    const wait=s.at+(c?.at??0)-h.t
    if(!kept.some(([a,b])=>h.t>=a&&h.t<b))assert.match(h.line,/The museum has no tape of it\.$/)
    else assert.ok(wait<9,h.title+' waits '+wait.toFixed(1)+' s')
  }
})
function deck(){
  const calls=[],deck={calls,left:0,at:0,
    load:async()=>[],
    async play(s,from){calls.push([clock.now,s.title,from]);deck.playing=true;deck.at=s.cuts[from].at;deck.left=s.seconds-deck.at;return true},
    halt(){deck.playing=false},playing:false,get seconds(){return deck.at}}
  const clock={now:0},idle={stats:{playing:false,pending:false},halt(){}},head={stop(){},seek:async()=>null}
  return {deck,clock,idle,head}
}
async function drive(radio,d,seconds,dt=.1){
  const words=new Set()
  for(let t=0;t<seconds;t+=dt){
    d.clock.now+=dt
    if(d.deck.playing){d.deck.left-=dt;d.deck.at+=dt;if(d.deck.left<=0)d.deck.playing=false}
    radio.update(dt,d.clock.now)
    const w=radio.words;if(w)words.add(w.text)
    await new Promise(r=>setImmediate(r))
  }
  return [...words]
}
test('a stretch sounds once, at its second, and brings its words',async()=>{
  const d=deck(),radio=createRadio({head:d.head,player:d.idle,reel:d.deck,desks:[],kept,table})
  d.clock.now=393811;radio.enable(true)
  const words=await drive(radio,d,75)
  assert.deepEqual(d.deck.calls.map(c=>c[1]),['At the foot of the ladder','The first step'])
  for(const [now,title] of d.deck.calls){const s=table.find(s=>s.title===title&&s.cuts.length>3);assert.ok(Math.abs(now-s.at)<.2,title)}
  assert.ok(words.some(w=>w.includes('one small step')))
})
test('where a picture takes two seconds no voice is missed, and it still sounds at its own second',async()=>{
  const s=table.find(s=>s.title==='The President’s call');let good=0
  for(let k=0;k<8;k++){
    const d=deck(),begun=[];d.deck.play=async(s,from,wait)=>{begun.push([d.clock.now+wait,s.at+s.cuts[from].at]);d.deck.playing=true;return true}
    const radio=createRadio({head:d.head,player:d.idle,reel:d.deck,desks:[],kept,table});d.clock.now=s.at+30+k*.7;radio.enable(true)
    for(let i=0;i<12&&!begun.length;i++){d.clock.now+=2;radio.update(2,d.clock.now);await new Promise(r=>setImmediate(r))}
    assert.equal(begun.length,1);const [sounds,at]=begun[0];assert.ok(sounds-at>-1e-6&&sounds-at<.31,(sounds-at)+' s away from its own second');good+=sounds-at<1e-6
  }
  assert.ok(good>5,good+' of 8 begin with their first word')
})
test('while a tape that is due is on its way the visitor is told, and nobody else is',async()=>{
  const d=deck(),s=table.find(s=>s.title==='The President’s call');let come;d.deck.load=()=>new Promise(done=>{come=done})
  const radio=createRadio({head:d.head,player:d.idle,reel:d.deck,desks:[],kept,table:[s]});radio.enable(true)
  d.clock.now=s.at-8;const seen=[];for(let i=0;i<120;i++){await drive(radio,d,.1);if(radio.threading)seen.push(d.clock.now-s.at)}
  assert.ok(seen[0]>-1.2&&seen[0]<-.8,'from a second before it is due: '+seen[0]);assert.ok(seen.at(-1)<6);come();await drive(radio,d,1);assert.equal(radio.threading,false)
  // Later the tape counts as missing, and that is another sentence.
  radio.moved();d.clock.now=s.at+1;await drive(radio,d,20);assert.equal(radio.lost,true);assert.equal(radio.threading,false)
})
test('whoever turns the clock into the middle of a sentence hears it from the next cut',async()=>{
  const d=deck(),radio=createRadio({head:d.head,player:d.idle,reel:d.deck,desks:[],kept,table})
  const s=table.find(s=>s.title==='The President’s call')
  d.clock.now=s.at+40;radio.enable(true);await drive(radio,d,10)
  assert.equal(d.deck.calls.length,1);assert.ok(d.deck.calls[0][2]>0)
  const [now,,from]=d.deck.calls[0];assert.ok(Math.abs(s.at+s.cuts[from].at-now)<.35)
  radio.moved();assert.equal(d.deck.playing,false);assert.equal(radio.heard,null)
})
// The same tape on a slow line: every cut takes so many seconds to arrive.
function slow(seconds){
  const s=tape(),{player,clock}=s;let wait=null
  player.play=()=>{player.stats.pending=true;return new Promise(done=>{wait={at:clock.now+seconds,done}})}
  player.halt=()=>{player.stats.playing=player.stats.pending=false;wait?.done(false);wait=null}
  Object.defineProperty(player.stats,'pending',{writable:true,value:false})
  return {...s,arrive(){if(wait&&clock.now>=wait.at){player.stats.pending=false;player.stats.playing=true;player.left=3;s.at.push([clock.now,s.head.current.id,s.head.current.start]);wait.done(true);wait=null}}}
}
test('a cut that comes too late stays unheard, and does not count as heard',async()=>{
  for(const [seconds,some] of [[1,true],[6,false]]){
    const s=slow(seconds),told=[],radio=createRadio({...s,desks:['A'],kept:[[100,200]],record:(what,id)=>told.push(id)});s.clock.now=100;radio.enable(true)
    for(let t=0;t<70;t+=.1){
      await run(radio,s,.1);if(s.player.stats.pending)assert.equal(radio.heard,null,'nothing is heard yet');s.arrive()
    }
    assert.equal(s.at.length>2,some,seconds+' s');assert.equal(told.length>2,some);assert.equal(radio.lost,!some,'whoever hears none of them is told why')
    for(const [now,id,start] of s.at)assert.ok(now-start<2.6,`${id} sounded ${(now-start).toFixed(1)} s late`)
  }
})
test('a tape that does not come is something else than a minute that nobody recorded',async()=>{
  const s=tape(),told=[],radio=createRadio({...s,head:{...s.head,seek:async()=>{throw Error('offline')}},desks:['A','B'],kept:[[100,200]],issue:t=>told.push(t)})
  s.clock.now=100;radio.enable(true);await run(radio,s,30);assert.equal(radio.lost,true);assert.equal(told.length,1,'told once')
  radio.moved();assert.equal(radio.lost,false);s.clock.now=250;await run(radio,s,20);assert.equal(radio.lost,false)
  // A line that hangs says nothing at all, not even that something went wrong.
  const h=tape(),hangs=createRadio({...h,head:{...h.head,seek:()=>new Promise(()=>{})},desks:['A'],kept:[[100,200]]});h.clock.now=100;hangs.enable(true)
  await run(hangs,h,6);assert.equal(hangs.lost,false);await run(hangs,h,4);assert.equal(hangs.lost,true)
  const d=deck();d.deck.load=()=>new Promise(()=>{});const walk=createRadio({head:d.head,player:d.idle,reel:d.deck,desks:[],kept,table})
  d.clock.now=393811;walk.enable(true);await drive(walk,d,8);assert.equal(walk.lost,false);await drive(walk,d,20);assert.equal(walk.lost,true);assert.equal(walk.heard,null)
})
