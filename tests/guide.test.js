import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {intent,isIntent,subjects} from '../walk/guide-intent.js'
import {liveVisit} from '../walk/guide-live.js'
import {lexicon} from '../walk/words.js'
import {selectPrints} from '../walk/guide-catalog.js'
import {visit} from '../walk/guide.js'

const tick=()=>new Promise(resolve=>setImmediate(resolve))

test('first walk, correction and grounded alternatives',()=>{
  for(const [question,expected] of [
    ['Show me photographs of the team','team'],['Houston','show_houston'],
    ['Actually, the crew','show_crew'],['Can you show me photographs of the team in Houston?','show_houston'],
    ['What’s interesting about that one?','detail'],['Where else is this?','carry'],
    ['Can I hear what they heard?','linked'],['What did Houston say?','reply'],
    ['Show me the 1202 timeline','go_alarm'],['Can you show us the infographic?','go_alarm'],
    ['Stay here. Play it again.','again'],['Let’s go to another room','another'],
    ['Hold that frame','hold'],['Compare 5930','show_image'],['The title','show_title'],
    ['The bottom print','right'],['What was the next picture?','show_next'],
    ['No people','refuse'],['the rover','refuse'],['Michael Collins','refuse'],
    ['I saw Houston in the film','clarify'],['stop, actually Houston','stop'],
    ['Tell me about that film','detail'],['Show all three together','refuse']
  ]){
    assert.equal(intent(question),expected,question)
    assert(isIntent(expected))
  }
  assert.equal(intent('Who are the crew?'),'detail')
  assert.equal(intent('How about the crew?',{kind:'houston'}),'show_crew')
  assert.equal(intent('I was in Houston yesterday'),null)
  assert(!isIntent('constructor'))
})

test('a request about listeners in an unrelated photo cannot trigger the alarm tape',()=>{
  let message
  const tour=visit({catalog:{snapshot:()=>({carried:'AS11-36-5396'})},display:text=>message=text})
  tour.execute('linked')
  assert.match(message,/can’t verify a tape/)
})

test('every guide subject retrieves real records via the installed word table',()=>{
  const file=name=>readFileSync(new URL('../site/'+name,import.meta.url))
  const bytes=file('words.bin')
  const book=lexicon(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
  const rows=JSON.parse(file('projection.json')).map(([frame])=>({frame}))
  for(const word of subjects){
    assert.equal(intent('Show me photographs of the '+word),'show_'+word)
    const {seats}=selectPrints(word,book,rows)
    assert.equal(new Set(seats).size,3,word)
    if(word==='earthrise')assert.equal(rows[seats[0]].frame,'AS11-44-6561')
  }
})

test('the latest subject wins, interaction is in place, stale loads cannot publish',async()=>{
  let room='Shadow',state='idle',trips=0,frames=[],pending,answer
  const issued=[]
  const route={
    lead(){if(state==='idle'){trips++;state='moving'}return true},
    cancel(){state='cancelled'},snapshot:()=>({state}),update(){}
  }
  const floor={enter(){},leave(){},stop(){},update(){},snapshot:()=>({})}
  const catalog={
    update(){},steer(){},stop(){frames=[]},snapshot:()=>({ready:!!frames.length,frames,failed:[]}),
    async present(kind,signal){
      issued.push(kind)
      if(kind!=='crew')await new Promise(resolve=>pending=resolve)
      if(signal.aborted)return false
      frames=[kind]
      return true
    }
  }
  const tour=visit({route,catalog,floor,room:()=>room,display:text=>answer=text})
  tour.enter('walk')
  tour.ask('Show me photos of the team')
  assert.match(answer,/Houston/)
  tour.ask('Houston')
  assert.equal(trips,1)
  room='The Photographs';state='arrived'
  tour.after(.04)
  tour.ask('Actually the crew')
  tour.after(.04);await tick();tour.after(.04)
  assert.match(answer,/5291/)
  pending();await tick();tour.after(.04)
  assert.deepEqual(issued,['houston','crew'])
  assert.deepEqual(frames,['crew'])
  tour.ask('Houston');tour.after(.04)
  tour.ask('stop');pending();await tick();tour.after(.04)
  assert.deepEqual(frames,[])
  assert.equal(tour.snapshot().last,'cancelled')
})

test('close during microphone grant stops a late track without negotiating',async()=>{
  let release,stopped=0,count=0
  const link={send(){},close(){},readyState:1}
  const live=liveVisit({code:'demo',caption(){},ended(){count++},status(){}},
    {socket:()=>link,capture:()=>new Promise(resolve=>release=resolve),sdk:async()=>({})})
  link.onmessage({data:JSON.stringify({type:'ticket',ticket:'A'})})
  await tick()
  live.close()
  release({getTracks:()=>[{stop:()=>stopped++}]})
  await tick()
  assert.equal(count,1);assert.equal(stopped,1)
  assert(!live.ready)
})
