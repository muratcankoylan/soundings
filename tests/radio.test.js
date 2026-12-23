import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {script} from '../walk/script.js'
import {history,itinerary} from '../walk/programme.js'
import {broadcast,reading} from '../walk/radio.js'
import {overheard} from '../walk/friend-talk.js'

test('exported client matches the reviewed source manifest',()=>{
  const hashes=JSON.parse(readFileSync(new URL('./walk-hashes.json',import.meta.url)))
  const client=readdirSync(new URL('../walk/',import.meta.url),{recursive:true})
    .filter(name=>/\.(?:js|css|html)$/.test(name)).map(name=>name.replaceAll('\\','/'))
  assert.deepEqual(Object.keys(hashes).sort(),client.sort())
  for(const [file,hash] of Object.entries(hashes)){
    const bytes=readFileSync(new URL('../walk/'+file,import.meta.url))
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,file)
  }
})

function session(){
  let stored
  return {getItem:()=>stored,setItem:(_,value)=>{stored=value}}
}

test('six chapters play in order with a fresh visitor on every cut',()=>{
  const storage=session()
  assert.equal(new Set(script.map(r=>r.chapter)).size,6)
  assert.equal(script.length,26)
  let end=0
  for(const r of script){
    assert.ok(r.start>=end)
    end=r.start+r.duration
    const plan=itinerary(script,history(storage,'test'),[],77)
    const item=plan.next()
    assert.equal(item.id,r.id)
    plan.commit(item,true)
  }
  assert.equal(itinerary(script,history(storage,'test'),[],77).next(),null)
})

test('the open archive stays with a desk until the exchange is over',()=>{
  const desks=['HR1.01 Fixture A','HR2.02 Fixture B']
  // One desk asks at 0:50, hears the answer in the next minute and talks on.
  const survey={count:8,minutes:[
    [0,[[0,50000,4000,1],[1,51000,900,2]]],
    [60,[[0,1000,2000,3],[0,4000,1000,4],[0,6000,1000,5],[0,8000,1000,6],[1,30000,1000,7]]],
    [120,[[1,1000,1000,8]]]]}
  const plan=itinerary([],history(session(),'test'),desks,77)
  plan.load(survey)
  const heard=[]
  let r
  while(r=plan.next()){heard.push(r.phrase);plan.commit(r,true);if(heard.length===2)assert.equal(plan.reply().wait,1)}
  // Four turns at most, then somewhere else.
  assert.deepEqual(heard.slice(0,4),[1,3,4,5])
  assert.ok(![6].includes(heard[4]))
  const cut=itinerary([],history(session(),'test'),desks,77)
  cut.load(survey);r=cut.next();cut.commit(r,true)
  assert.equal(cut.reply().phrase,3)
  cut.leave()
  assert.equal(cut.reply(),null)
})

test('a failed cut is bypassed, a heard phrase survives reload, and the survey ends',()=>{
  const store=session()
  const desks=['HR1.01 Fixture A','HR2.02 Fixture B']
  const survey={count:4,minutes:[[0,[[0,0,1200,1],[1,12000,3100,2]]],[60,[[1,1000,900,3],[0,22000,900,3]]]]}
  const plan=itinerary([],history(store,'test'),desks,77)
  assert.throws(()=>plan.load({...survey,count:1}))
  plan.load(survey)
  const failed=plan.next()
  plan.commit(failed,false)
  const played=plan.next()
  assert.equal(played.phrase,3)
  plan.commit(played,true)
  const last=plan.next()
  assert.notEqual(last.phrase,failed.phrase)
  plan.commit(last,true)
  assert.equal(plan.next(),null)
  const other=itinerary([],history(store,'test'),desks,77)
  other.load(survey)
  assert.equal(other.next().phrase,failed.phrase)
})

// The real programme and the real player, with a clock that the test turns. 'captions' are
// the words that the archive has for the 26 cuts, by their number in the script.
function wireless({captions={},seen,cuts=script}={}){
  const log=[],nodes=[],ctx={currentTime:0,state:'running',sampleRate:48000,destination:{}}
  const param=()=>({value:0,cancelScheduledValues(){},setValueAtTime(){},setTargetAtTime(v){this.value=v},linearRampToValueAtTime(){}}),part=()=>({connect(){},disconnect(){}})
  Object.assign(ctx,{createGain:()=>({...part(),gain:param()}),createBufferSource(){const node={...part(),start(at,from,long){this.end=at+long},stop(){}};nodes.push(node);return node},
    decodeAudioData:async({seconds})=>({numberOfChannels:1,duration:seconds+.1,getChannelData:()=>new Float32Array([.1,-.1])})})
  let pending
  const head={current:null,stop(){pending?.abort()},
    async seek(code,start){const i=cuts.findIndex(r=>r.start===start&&r.channel.startsWith(code)),r=cuts[i];return this.current={id:r.id,desk:r.channel,start,clipSeconds:r.duration,playable:true,retained:true,status:captions[i]===null?'unclear':'speech',caption:captions[i]??null}},
    async open(){pending=new AbortController();const r=this.current;return {record:r,signal:pending.signal,rights:{record:r.id,channel:r.desk,playable:true,uncertainty:2.5},bytes:{byteLength:1,seconds:r.clipSeconds}}}}
  const state={free:true},radio=broadcast({head,enabled:()=>true,allow:()=>state.free,memory:history(session(),'test'),links:{},listening:{},wings:{bank:{stats:{}},clock:{stats:{}}},seen,
    show:cue=>log.push({t:ctx.currentTime,note:cue}),describe:text=>log.push({t:ctx.currentTime,words:text}),record(){},read:async()=>{throw Error('Only the reviewed cuts')}})
  radio.init(ctx)
  return {radio,log,state,async run(seconds){for(const to=ctx.currentTime+seconds;ctx.currentTime<to;){ctx.currentTime+=.05;for(const n of nodes)if(n.end&&ctx.currentTime>=n.end){n.end=0;n.onended?.()}radio.update();for(let i=0;i<6;i++)await null;await new Promise(setImmediate)}}}
}
const count=text=>text.split(/\s+/).length
test('a note of the radio stays until a slow reader has read it, and the next recording waits for that',async()=>{
  const {log,run}=wireless();await run(330)
  const begun=log.filter(l=>l.note).map(l=>({...l,gone:log.find(m=>m.t>l.t&&m.note===null)?.t??Infinity}));assert.equal(begun.length,26,'all of them within five and a half minutes')
  begun.forEach((l,i)=>{
    const {line,title}=l.note,news=begun[i-1]?.note.title===title?'':title
    assert.ok(l.gone-l.t>=1.5+.6*(count(line)+(news?count(news):0))-.11,`${line} stood ${(l.gone-l.t).toFixed(1)} s`)
    assert.ok(!begun[i+1]||begun[i+1].t>l.gone,'one after the other');assert.ok(!begun[i+1]||begun[i+1].t-l.gone<4,'and no long silence between them')
  })
  assert.equal(reading('How much fuel is left?'),4.5);assert.equal(reading('Approach and descent · CAPCOM R'),4.5)
})
test('a caption begins with the words, says that a machine wrote them, and stays until they are read',async()=>{
  const long='Lift off, we have a lift off, 32 minutes past the hour. Lift off on Apollo 11.',both=(note,words)=>note+' '+words
  const {log,run,state,radio}=wireless({captions:{0:long,1:null},seen:both});await run(40)
  const [first,gone,second]=log.filter(l=>'words' in l).filter((l,i,all)=>l.words!==all[i-1]?.words)
  const [words,origin]=first.words.split('\n');assert.equal(words,`“${long}”`);assert.match(origin,/^Machine caption · HR2\.04 Recovery status · 00:00:03 ±2\.5 s · radio-2-04-0-62976$/)
  assert.equal(gone.words,'');assert.ok(gone.t-first.t>=1.5+.6*(count(script[0].line)+count(script[0].chapter)+count(long))-.11,'the caption counts for whoever has it on')
  assert.match(second.words,/^No machine caption · HR1\.14 CAPCOM L · /);assert.doesNotMatch(second.words,/\n|Machine/)
  // The companion quotes the same words, and still finds the channel and the clock.
  assert.equal(overheard({text:first.words}).text,'That’s HR2.04 Recovery status, tape time 00:00:03. The machine wrote “Lift off, we have a lift off, 32 minutes”. I wouldn’t swear to it.')
  assert.match(overheard({text:second.words,now:false}).text,/^That was HR1\.14 CAPCOM L, tape time .* I know the channel, not the person\.$/)
  // Whatever takes the room's voice away takes the note and its words with it.
  while(!radio.stats.playing)await run(.1)
  state.free=false;await run(.2);assert.equal(log.at(-1).words,'');assert.equal(log.filter(l=>'note' in l).at(-1).note,null)
})
test('what stays of the radio on the screen never wipes out the caption of an exhibit',()=>{
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'),line=code.split('\n').find(l=>l.includes('caption===aired'));assert.ok(line)
  const say=new Function(`let caption='',aired='';const captions=()=>{};const o={${line.trim().replace(/,$/,'')}};return {o,put:t=>{caption=t},get:()=>caption}`)()
  say.o.describe('“Radio.”');assert.equal(say.get(),'“Radio.”');say.put('A tape');say.o.describe('');assert.equal(say.get(),'A tape');say.o.describe('“Next.”');say.o.describe('');assert.equal(say.get(),'')
})
