import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {reader,phrase,period,phaseAt,pause,beside,strip,common,neighbour,shelve,plain,excerpt,singer,cuts,runtime,lineAt,alarmAt,rule} from '../walk/chorus.js'
import {command,inquiry,awaiting,blank,unlike,written} from '../walk/scene-descent.js'
import descent from '../walk/lines-descent.js'
import {intent} from '../walk/guide-intent.js'

const plan={count:98,rail:1.736,start:3.22,pitch:.399}
const front={x:0,dx:0,dz:-1}

test('the sentence keeps one clock and falls silent only between two passes',()=>{
  const zero=12.5
  assert.ok(Math.abs(phaseAt(zero+3*period+.4,zero)-.4)<1e-9)
  assert.ok(phaseAt(zero-1,zero)>=0)
  for(const t of [.2,1.9,phrase.spoken-.001,phrase.spoken+.1,7.7,31]){
    const gap=pause(zero+t,zero,3)
    assert.ok(gap.from>=zero+t-1e-9)
    // Never inside the words, always back on the first of them.
    const p=phaseAt(gap.from,zero)
    assert.ok(p>=phrase.spoken-1e-6||p<1e-6,String(p))
    assert.ok(gap.until-gap.from>=3-1e-6)
    const back=phaseAt(gap.until+1e-7,zero)
    assert.ok(back<1e-4||period-back<1e-4)
  }
})

test('no end of the paper goes in behind the shelf over the tapes',t=>{
  const pen=new Proxy({},{get:(_,k)=>k==='measureText'?s=>({width:20*s.length}):()=>({addColorStop(){}}),set:()=>true})
  globalThis.document={createElement:()=>({getContext:()=>pen})}
  t.after(()=>{delete globalThis.document})
  const {group,update}=reader(T,new T.Group(),{x:1.775,y:1.45,build(){}}),end=new T.Vector3()
  for(const side of [0,1])for(const narrow of [false,true])for(let x=-1.1;x<1.2;x+=.2)for(let z=-4;z<=4;z+=.25){
    for(let i=0;i<9;i++)update(.05,{to:0,side,phase:null,eye:{x,z},still:true,narrow,glide:false})
    group.updateMatrixWorld(true)
    // The shelf begins 2.1 m from the middle of the room, and the paper is 1.32 m long.
    for(const u of [-.66,.66])assert.ok(Math.abs(end.set(u,0,0).applyMatrix4(group.matrixWorld).x)<2.1001,`${x} ${z}`)
  }
})

test('an excerpt keeps the archived samples and takes the same place on every tape',()=>{
  const hz=16000,tape=new Float32Array(3*hz)
  tape[Math.round(1.2*hz)]=.5
  const cut=excerpt(tape,hz,1.2)
  assert.equal(cut.samples.length,Math.round(period*hz))
  assert.equal(cut.samples.findIndex(v=>v===.5),Math.round(phrase.before*hz))
  assert.ok(cut.samples.subarray(Math.round(phrase.spoken*hz)).every(v=>v===0))
  assert.ok(cut.gain>0&&cut.gain<=4)
  // A cut that starts too late is padded, never shifted.
  const late=new Float32Array(hz);late[Math.round(.3*hz)]=.5
  assert.equal(excerpt(late,hz,.3).samples.findIndex(v=>v===.5),Math.round(phrase.before*hz))
})

test('a visitor carries the sleeve they face, or one ahead of them, on their own rail',()=>{
  assert.equal(beside({...front,x:.4,z:-1},null,plan),null)
  assert.equal(beside({x:.6,z:-3.22,dx:1,dz:0},null,plan),1)
  assert.equal(beside({x:.6,z:-3.22,dx:-1,dz:0},null,plan),0)
  assert.equal(beside({x:.6,z:-3.22-.399*10,dx:1,dz:0},null,plan),21)
  const ahead=beside({...front,x:.6,z:-6},null,plan),behind=beside({x:.6,z:-6,dx:0,dz:1},null,plan)
  assert.ok(ahead%2===1&&behind%2===1&&ahead>behind)
  // The last sleeve ends the rail. Nothing speaks beyond it.
  assert.equal(beside({x:.6,z:-24.05,dx:1,dz:0},null,plan),null)
  // Standing on a boundary does not flicker.
  const edge=-3.22-.399*4.5
  const a=beside({x:.6,z:edge+.02,dx:1,dz:0},null,plan),b=beside({x:.6,z:edge-.02,dx:1,dz:0},a,plan)
  assert.equal(a,b)
  // Walking down the middle keeps the rail that was speaking.
  assert.equal(beside({...front,x:-.1,z:-6},9,plan)%2,1)
  assert.equal(beside({...front,x:-.8,z:-6},9,plan)%2,0)
})

test('the paper breaks after Earth so both ends of the sentence hold still',()=>{
  assert.deepEqual(strip('Raja week copy at the earth radar upfront window'),['Raja week copy at the earth','radar upfront window'])
  assert.deepEqual(strip('Roger, we copy. At the earth, right out our front window.'),['Roger, we copy. At the earth,','right out our front window.'])
  assert.deepEqual(strip(null),['',''])
  assert.deepEqual(strip('Straight out our front window.'),['','Straight out our front window.'])
  const long='Copy that '+'you are looking good to us here '.repeat(8)
  for(const line of strip(long))assert.ok(line.length<=38,line)
  assert.match(strip(long)[1],/…$/)
})

test('a visitor’s tape hangs beside the caption with the most of the same words in order',()=>{
  const captions={a:'Roger, we copy. At the earth, right out our front window.',b:'Rod your weak copy. That’s the earth. Right out our front window.',
    c:'we can’t see earth right out our personal car',d:null,e:null}
  const shelf=Object.keys(captions).map(id=>({id})),read=r=>captions[r.id]
  assert.equal(common(plain('got the earth right out our front window'),plain(captions.a)),7)
  const found=neighbour('Got the Earth right out our front window!',shelf,read)
  assert.deepEqual([found.id,found.shared,found.words],['a',7,8])
  assert.equal(neighbour('our personal car',shelf,read).id,'c')
  // One word in common is an accident and not a match.
  assert.deepEqual(neighbour('window',shelf,read),{id:null,shared:0,words:1})
  assert.equal(neighbour('…',shelf,read).id,null)
  // Written on, but not carried back yet. It still hangs with the silent ones.
  assert.deepEqual(shelve(shelf,new Map([['e',{beside:'a',hung:false}]])).map(r=>r.id),['a','b','c','d','e'])
  const order=shelve(shelf,new Map([['e',{beside:'a',hung:true}],['d',{beside:null,hung:true}]]))
  assert.deepEqual(order.map(r=>r.id),['a','b','e','c','d'])
  assert.equal(order.length,shelf.length)
  // The archive's own order is never rewritten.
  assert.deepEqual(shelf.map(r=>r.id),['a','b','c','d','e'])
})

test('the paper and the label state the same rule in plain words',()=>{
  assert.equal(rule({beside:'a',code:'HR2.19',shared:7}),'It hangs beside HR2.19. Most same words, in the same order: 7.')
  assert.match(rule({beside:null}),/with the blanks/)
})

test('the uncut run is five neighbouring cuts, and the lamp waits for the words',()=>{
  let end=0
  for(const [id,,begin,seconds] of cuts){
    assert.match(id,/^radio-1-15-369000-\d+$/)
    assert.ok(Math.abs(begin-end)<1e-9,id)
    end=begin+seconds
  }
  assert.ok(Math.abs(end-runtime)<1e-9)
  // The same offsets are written in the archive's own identifiers, 16 samples to the millisecond.
  const at=cuts.map(([id])=>Number(id.split('-').at(-1))/16000)
  cuts.forEach(([,,begin],i)=>assert.ok(Math.abs(at[i]-at[0]-begin)<.001))
  // Cut three opens with another question. The alarm comes nearly three seconds in.
  assert.ok(alarmAt>cuts[2][2]+2.5)
  assert.equal(lineAt(0),1017)
  assert.equal(lineAt(alarmAt),1174)
  let last=0
  for(let t=0;t<=runtime;t+=.05){assert.ok(lineAt(t)>=last);last=lineAt(t)}
})

test('the first silent sleeve in reach is the one the companion waits at',()=>{
  const order=Array.from({length:12},(_,i)=>({id:'t'+i,match:i<10,captioned:![3,7].includes(i),line:i===5?.5:.8}))
  const none=new Map()
  assert.equal(awaiting(order,1,1,none,new Set()),3)
  assert.equal(awaiting(order,5,1,none,new Set()),7)
  assert.equal(awaiting(order,5,1,none,new Set(['t7'])),3)
  assert.equal(awaiting(order,5,1,new Map([['t7',{}]]),new Set(['t3'])),null)
  assert.equal(awaiting(order,2,1,none,new Set()),null)
  assert.ok(blank(order[3],none)&&!blank(order[4],none)&&!blank(order[11],none))
  assert.equal(unlike(order[4]),0)
  assert.ok(unlike(order[5])>.5)
  assert.equal(unlike(order[3]),0)
})

test('the room answers its own requests and leaves the rest to the guide',()=>{
  for(const [text,want] of [['Play this tape','play'],['Play the nearest tape','play'],['Can I hear this one again?','play'],
    ['Sort the tapes by sound','sort sound'],['Sort them by the words','sort line'],['Switch the tapes to captions','sort line'],['Sort the tapes','sort'],
    ['Which tape has no caption?','blank'],['Take me to a blank tape','blank'],['Take me to the far end','far'],['Walk to the end of the room','far'],
    ['Play the alarm',null],['Play the program alarm tape',null],['Go to The Photographs',null],['Tell me the story',null],['What is this?',null]])
    assert.equal(command(text),want,text)
  // The words the guide itself suggests in this room still mean something.
  assert.equal(intent('Can I hear what they heard?',{room:'The Descent'}),'linked')
})

test('what a visitor writes is short, plain and never empty',()=>{
  // Typed in the guide's box, a question stays a question.
  for(const s of ['Who is speaking?','what is this','sort the tapes by sound'])assert.ok(inquiry(s),s)
  for(const s of ['got the earth right out our front window','that’s the earth','what’s the earth right out our front window','roger, we copy'])assert.ok(!inquiry(s),s)
  assert.equal(written('  got   the\nearth '),'got the earth')
  assert.equal(written('<b>hi</b>').includes('<'),false)
  assert.equal(written('x'.repeat(300)).length,90)
  assert.equal(written(' \n '),'')
})

test('the companion’s lines are short and sourced',()=>{
  for(const [id,line] of Object.entries(descent.lines)){
    assert.match(id,/^descent\./)
    assert.ok(line.source,id)
    assert.doesNotMatch(line.text,/[!—–;]/,id)
    for(const sentence of line.text.split(/(?<=[.?])\s/))assert.ok(sentence.split(/\s+/).length<=18,id+': '+sentence)
  }
  for(const {ask,id} of descent.answers){assert.ok(ask instanceof RegExp);assert.ok(descent.lines[id],id)}
})

test('a dropped line costs a tape a few seconds and not the visit',async t=>{
  t.mock.timers.enable({apis:['Date']})
  let line=false,asked=0
  const context={currentTime:5,createGain:()=>({gain:{value:0},connect(){}}),
    createBuffer:(_,n,hz)=>({duration:n/hz,copyToChannel(){}}),
    decodeAudioData:async()=>({duration:3,sampleRate:16000,getChannelData:()=>new Float32Array(48000).fill(.1)})}
  const voice=singer({notify:()=>({context,destination:{}}),read:async()=>{asked++;if(!line)throw Error('offline');return new ArrayBuffer(8)}})
  const row={id:'a',hash:'a',begin:0,end:2.94,sync:1}
  assert.equal(voice.failed('a'),false)
  await voice.prepare(row);await voice.prepare(row)
  assert.equal(asked,1);assert.ok(voice.failed('a'))
  line=true;t.mock.timers.tick(7000)
  assert.equal(voice.failed('a'),false)
  // The label keeps its words until the tape is there.
  assert.equal(voice.missing('a'),true)
  await voice.prepare(row)
  assert.ok(voice.ready('a'));assert.equal(voice.missing('a'),false)
})

test('while the line is down all tapes wait together, and one damaged tape holds up nobody',async t=>{
  t.mock.timers.enable({apis:['Date']})
  let error=null
  const voice=singer({notify:()=>({context:{currentTime:5,createGain:()=>({gain:{value:0},connect(){}})},destination:{}}),read:async()=>{throw error}})
  const row=id=>({id,hash:id,begin:0,end:2.94,sync:1})
  error=Error('Checksum mismatch');await voice.prepare(row('a'))
  assert.deepEqual([voice.failed('a'),voice.failed('b')],[true,false])
  for(const cause of [new TypeError('fetch failed'),Object.assign(Error('HTTP 503'),{status:503})]){
    t.mock.timers.tick(7000)
    error=Error('Could not load',{cause});await voice.prepare(row('b'))
    assert.deepEqual([voice.failed('b'),voice.failed('c')],[true,true])
  }
  t.mock.timers.tick(7000);assert.equal(voice.failed('c'),false)
})

test('changing tapes never restarts the sentence, and leaving stops it once',async()=>{
  const events=[],nodes=[]
  const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}})
  const context={currentTime:5,
    createGain:()=>({gain:param(),connect(){},disconnect(){}}),
    createBuffer:(_,n,hz)=>({duration:n/hz,copyToChannel(){}}),
    decodeAudioData:async()=>({duration:3,sampleRate:16000,getChannelData:()=>new Float32Array(48000).fill(.1)}),
    createBufferSource(){const node={connect(){},disconnect(){},start(when,offset){this.at=[when,offset]},stop(t){this.end=t}};nodes.push(node);return node}}
  const voice=singer({notify(e){events.push(e.type+' '+e.id);return {context,destination:{}}},read:async()=>new ArrayBuffer(8)})
  const rows=['a','b'].map(id=>({id,hash:id,begin:0,end:2.94,sync:1}))
  assert.equal(voice.sing(rows[0],[0,0,0],1),false)
  await voice.prepare(rows[0]);await voice.prepare(rows[1])
  assert.ok(voice.sing(rows[0],[0,0,0],1))
  context.currentTime+=1.3
  assert.ok(voice.sing(rows[1],[0,0,0],1))
  const [first,second]=nodes
  assert.ok(Math.abs(second.at[1]-(second.at[0]-first.at[0]))<1e-6)
  assert.ok(first.end>second.at[0])
  voice.sing(rows[1],[0,0,0],1)
  assert.equal(nodes.length,2)
  voice.rest();voice.rest()
  assert.deepEqual(events,['ready chorus','play a','play b','stop b'])
})
