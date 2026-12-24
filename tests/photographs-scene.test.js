import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
globalThis.document??={body:{classList:{add(){},remove(){},toggle(){}}}}
import {createFriend} from '../walk/friend.js'
import {lines} from '../walk/friend-lines.js'
import {judges} from '../walk/asking.js'
import {intent} from '../walk/guide-intent.js'
import {lexicon} from '../walk/words.js'
import {scene,roomWord,question,verdict,ahead} from '../walk/scene-photographs.js'

const raw=readFileSync(new URL('../site/words.bin',import.meta.url))
const book=lexicon(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))

test('a word goes to the prints only when everything in it is known',()=>{
  for(const [text,word] of [['peace','peace'],['Show me something lonely','lonely'],['loneliness','loneliness'],
    ['can you find a footprint?','footprint'],['silence','silence'],['Bring me the lunar module','lunar module'],['show me something about home','home']])
    assert.equal(roomWord(text,book),word,text)
  for(const text of ['show me a purple zzyzx','I don’t like peace','no people','show me peace but not war','don’t play the tape','do not turn left',
    'what is this?','why is the moon grey','take me to Shadow','stop','go left','play the alarm','Michael Collins','the rover please and thank you','fake','compare 5930',''])
    assert.equal(roomWord(text,book),null,text)
  assert.equal(roomWord('peace',null),null)
  // Straight after the question even a room name is only a word.
  assert.equal(roomWord('shadow',book),null)
  assert.equal(roomWord('shadow',book,{asked:true}),'shadow')
  assert.equal(roomWord('take me to shadow',book,{asked:true}),null)
})

test('plain sentences decide about a print',()=>{
  for(const text of ['yes','it fits','That one fits','this one','perfect','yeah it does'])assert.equal(verdict(text),'yes',text)
  for(const text of ['no','it doesn’t fit','That’s not it'.replace('That’s','That is'),'not this one','another one','not really'])assert.equal(verdict(text),'no',text)
  for(const text of ['maybe','home','what is this','take me to Shadow'])assert.equal(verdict(text),null,text)
})

test('a sentence with a denial moves nothing',()=>{
  for(const text of ['don’t play the tape','do not turn left','no people','Do not take me to 5930'])assert.equal(intent(text),'refuse',text)
  for(const text of ['I don’t know who is missing','not Collins'])assert.notEqual(intent(text),'seek_collins',text)
})

test('the man no title names is found by name and by his absence',()=>{
  for(const text of ['Michael Collins','find Collins','Collins','Where is Michael Collins?','Who is missing?','who’s missing','Who was the third astronaut?','where is the third man','who stayed in orbit'])
    assert.equal(intent(text),'seek_collins',text)
  assert.equal(intent('What am I missing?'),'notice')
  assert.equal(intent('play Collins'),'hear_columbia')
})

test('the room does not judge who a person is, for men and women alike',()=>{
  const rows=[{label:'An astronaut on the Moon'},{label:'A crew member at work on the outward flight'}]
  for(const word of ['woman','women','man','men','girl','mother','lady'])assert.equal(judges(book.find(word),rows),word,word)
  for(const word of ['astronaut','moon','peace','human'])assert.equal(judges(book.find(word),rows),null,word)
  assert.equal(judges(book.find('man on the moon'),rows),'man')
  assert.equal(judges(book.find('woman on the moon'),rows),'woman')
  // A title that says so is a source.
  assert.equal(judges(book.find('woman'),[{label:'A woman at a console'}]),null)
})

test('nobody is told that they chose what somebody else chose',()=>{
  const answer={feeling:true,before:new Set([4])}
  assert.equal(question(answer,4),'photographs.before')
  assert.equal(question(answer,5),'photographs.fits')
  assert.equal(question({feeling:false},5),'photographs.is')
  assert.equal(question(answer,5,{lone:true}),'photographs.lone')
  assert.match(lines['photographs.before'].text,/^Someone/)
  for(const id of Object.keys(lines).filter(id=>/^photographs\./.test(id)&&/you kept/i.test(lines[id].text)))assert.equal(id,'photographs.return')
})

test('every line is short, sourced and says nothing it cannot know',()=>{
  for(const [id,line] of Object.entries(lines).filter(([id])=>id.startsWith('photographs.'))){
    assert.ok(line.source,id)
    assert.doesNotMatch(line.text,/[!;—]/,id)
    assert.doesNotMatch(line.text,/\b(?:took|felt|feels|thought|lonely man)\b/i,id)
    for(const sentence of line.text.split(/(?<=[.?]) /))assert.ok(sentence.split(' ').length<=14,id+': '+sentence)
  }
})

// A room without pictures. The prints hang in a row two metres ahead.
function visit({room='The Photographs',guided=false}={}){
  let me={x:20,z:3.6,yaw:-Math.PI/2,pitch:0},place=room,alone=false
  const log=[],answers=[]
  const spots=new Map([[7,{x:21.6,y:1.6,z:3.6}],[8,{x:21.4,y:1.6,z:2.4}],[9,{x:21.4,y:1.6,z:4.8}]])
  const asked={rows:Array.from({length:12},(_,i)=>({id:'p'+i,frame:'AS11-40-59'+String(i).padStart(2,'0'),label:'Print '+i})),
    book,out:false,parted:false,settled:true,age:9,lone:-1,kept:-1,order:[7,8,9],held:null,roll:null,
    get first(){return asked.order[0]??-1},get frames(){return asked.rows.map(r=>r.frame)},
    front:i=>log.push(['front',i]),mark:i=>log.push(['mark',i]),gather(i){asked.kept=i;log.push(['gather',i]);return []},
    chance:()=>.6,at:i=>spots.get(i)??null,async load(){return book},
    part(){asked.out=asked.parted=true;asked.roll={mode:'held',index:-1,metres:0,turn:0,over:false,side:0,bearing:0,arrived:true,frames:[],place:{x:0,y:1.6,z:-12},say:s=>log.push(['plate',s])};log.push(['part']);return asked.roll}}
  const wish={current:null,typing:false,get out(){return asked.out},hand:v=>log.push(['hand',v]),greet(){},
    async take({text}){wish.current={heard:text,text,feeling:true,before:new Set()};asked.out=true;asked.kept=-1;log.push(['take',text]);return true},
    reply(yes,i){answers.push([i,yes]);if(!yes)asked.order=asked.order.filter(k=>k!==i);return true},
    say:text=>log.push(['sign',text]),
    dismiss(){wish.current=null;asked.out=asked.parted=false;asked.kept=-1;log.push(['dismiss'])},
    present(label,seats){wish.current={heard:label,seats};asked.out=true;log.push(['present',label,...seats]);return true}}
  const walker={pose:()=>me,passable:()=>true,assist(){}}
  const friend=createFriend({walker,where:()=>place,running:()=>true,enabled:()=>!alone,busy:()=>asked.out})
  const kit={friend,wish,walker,camera:{},wings:{vault:{asked},name:()=>place},annex:{active:false},record(){},sounding:()=>false,
    links:{stats:{playing:null},stop(){},async cue(id){log.push(['cue',id]);return true}},escort:{active:guided,moving:false,visit:d=>log.push(['visit',d])},
    el:()=>({checked:false,hidden:true})}
  friend.add(scene(kit))
  return {friend,asked,wish,log,answers,spots,walk:p=>{me={...me,...p}},go:name=>{place=name},
    async run(seconds){for(let t=0;t<seconds;t+=1/30){friend.update(1/30,me);if(Math.round(t*30)%15===0)await null}},
    said:()=>[...friend.walk.said].filter(id=>id.startsWith('photographs.'))}
}

test('the companion asks for a word, says which print came first, and a yes is the visitor’s own',async()=>{
  const v=visit()
  await v.run(4)
  assert.equal(v.friend.asking.id,'photographs.word')
  assert.equal(v.friend.hear('loneliness'),'')
  await v.run(4)
  assert.equal(v.friend.asking.id,'photographs.fits')
  assert.ok(v.log.some(e=>e[0]==='front'&&e[1]===7))
  // The guide's own sets have no word, and it explains those itself.
  assert.equal(v.friend.hear('why that one?'),lines['photographs.how'].text)
  assert.equal(v.friend.hear('it fits'),lines['photographs.agree'].text)
  assert.deepEqual(v.answers,[[7,true]])
  assert.deepEqual(v.friend.walk.kept,{word:'loneliness',frame:'AS11-40-5907'})
  assert.ok(v.log.some(e=>e[0]==='gather'&&e[1]===7))
})

test('a no brings the next one, and after three the room gives up gracefully',async()=>{
  const v=visit()
  await v.run(4);v.friend.hear('home');await v.run(4)
  v.friend.answer(false);await v.run(6)
  assert.equal(v.friend.asking.id,'photographs.next')
  v.friend.answer(false);await v.run(6)
  assert.equal(v.friend.asking.id,'photographs.third')
  v.friend.answer(false);await v.run(6)
  assert.deepEqual(v.answers,[[7,false],[8,false],[9,false]])
  assert.ok(v.said().includes('photographs.none'))
  assert.equal(v.asked.out,false)
  assert.equal(v.friend.walk.kept,null)
})

test('walking up to another print chooses it',async()=>{
  const v=visit()
  await v.run(4);v.friend.hear('home');await v.run(4)
  v.asked.held={index:8,frame:'AS11-40-5908'}
  await v.run(2)
  assert.deepEqual(v.answers,[],'a look is not a choice')
  v.walk({x:20.9,z:2.8});await v.run(1.5)
  assert.deepEqual(v.answers,[[8,true]])
  assert.ok(v.said().includes('photographs.yours'))
})

test('with the guide closed, a sentence typed after / answers the open question',async()=>{
  const v=visit()
  await v.run(4);v.friend.hear('home');await v.run(4)
  assert.equal(v.wish.seek('a footprint'),false)
  // Asking why keeps the prints and the question.
  assert.equal(v.wish.seek('Why that one?'),true)
  assert.deepEqual(v.log.at(-1),['sign',lines['photographs.how'].text])
  assert.ok(v.friend.asking)
  assert.equal(v.wish.seek('it doesn’t fit'),true)
  assert.deepEqual(v.answers,[[7,false]])
  await v.run(5)
  assert.equal(v.wish.seek('yes'),true)
  assert.deepEqual(v.answers.at(-1),[8,true])
})

test('an answer given on the sign after the question has lapsed still counts',async()=>{
  const v=visit()
  await v.run(4);v.friend.hear('home');await v.run(4)
  await v.run(40)
  assert.equal(v.friend.asking,null)
  assert.ok(v.said().includes('photographs.time'))
  v.wish.answered(true,9)
  assert.equal(v.friend.walk.kept.frame,'AS11-40-5909')
  assert.equal(v.asked.kept,9)
})

test('the kept print comes back once, and only once',async()=>{
  const v=visit()
  await v.run(4);v.friend.hear('home');await v.run(4);v.friend.answer(true)
  await v.run(20)
  assert.equal(v.asked.out,false,'the prints went home again')
  // It is still on its way down the room, so there is nothing to ask about.
  const near={x:21.6,y:1.6,z:3.6}
  v.spots.set(7,{x:40,y:1.6,z:3.6})
  v.go('Shadow');await v.run(45);v.go('The Photographs');await v.run(6)
  assert.equal(v.friend.asking,null)
  assert.ok(v.friend.claim.radio)
  v.spots.set(7,near);await v.run(1)
  assert.equal(v.friend.asking.id,'photographs.return')
  assert.deepEqual(v.log.filter(e=>e[0]==='present'),[['present','“home”',7]])
  v.friend.answer(true);await v.run(8)
  assert.equal(v.asked.out,false)
  assert.equal(v.friend.claim.radio,undefined)
  v.go('Shadow');await v.run(50);v.go('The Photographs');await v.run(20)
  assert.equal(v.log.filter(e=>e[0]==='present').length,1)
})

test('nobody is asked about a kept print behind their back',async()=>{
  const v=visit()
  await v.run(4);v.friend.hear('home');await v.run(4);v.friend.answer(true);await v.run(20)
  const yaw=-Math.PI/2
  v.go('Shadow');await v.run(45);v.walk({yaw:yaw+Math.PI});v.go('The Photographs');await v.run(16)
  assert.deepEqual(v.log.filter(e=>e[0]==='present').length,1);assert.equal(v.friend.asking,null)
  // Whoever turns round in time is asked.
  v.walk({yaw});await v.run(1);assert.equal(v.friend.asking.id,'photographs.return')
  // For whoever does not, the print goes home by itself.
  const w=visit()
  await w.run(4);w.friend.hear('home');await w.run(4);w.friend.answer(true);await w.run(20)
  w.go('Shadow');await w.run(45);w.walk({yaw:yaw+Math.PI});w.go('The Photographs');await w.run(30)
  assert.equal(w.friend.asking,null);assert.equal(w.asked.out,false);assert.equal(w.friend.claim.radio,undefined)
})

test('a set the guide puts up while the kept print is out is left alone',async()=>{
  const v=visit()
  await v.run(4);v.friend.hear('home');await v.run(4);v.friend.answer(true);await v.run(20)
  v.go('Shadow');await v.run(45);v.go('The Photographs');await v.run(4)
  assert.equal(v.friend.asking.id,'photographs.return')
  const gone=()=>v.log.filter(e=>e[0]==='dismiss').length,before=gone()
  v.wish.current={heard:'Apollo 11 crew',seats:[1]}
  await v.run(25)
  assert.equal(v.friend.asking,null)
  assert.equal(gone(),before)
  assert.equal(v.wish.current.heard,'Apollo 11 crew')
})

test('one word names one of the prints that the guide has brought, while the question for a word is still open',async()=>{
  const v=visit()
  await v.run(4)
  assert.equal(v.friend.asking.id,'photographs.word')
  v.wish.current={heard:'Apollo 11 crew',seats:[1,2,3]};v.asked.out=true
  const taken=()=>v.log.filter(e=>e[0]==='take').length
  for(const text of ['middle','left','the right one','first one'])assert.equal(v.friend.hear(text),null,text)
  assert.equal(taken(),0)
  // What the article and the README tell a reader to ask the guide reaches the guide.
  for(const text of ['Show me photographs of the team','Show me photographs of the team in Houston','Show me the connections','Show me the crew','Find frame 5930'])assert.equal(v.friend.hear(text),null,text)
  assert.equal(taken(),0)
  // Any other word is still the answer, and so are these when nothing hangs there to choose from.
  assert.equal(v.friend.hear('home'),'')
  assert.equal(taken(),1)
  for(const [text,word] of [['middle','middle'],['crew','crew'],['Show me something lonely','lonely'],['bring me the lunar module','lunar module']]){
    const w=visit()
    await w.run(4)
    assert.equal(w.friend.hear(text),'',text)
    assert.deepEqual(w.log.find(e=>e[0]==='take'),['take',word])
  }
})

test('the same search starts from the / key and from the guide, and the companion speaks three times at most',async()=>{
  for(const start of [v=>v.wish.seek('who is missing'),v=>v.friend.seekCollins()]){
    const v=visit()
    await v.run(4)
    assert.ok(start(v))
    await v.run(8)
    assert.ok(v.log.some(e=>e[0]==='part'))
    assert.ok(v.log.some(e=>e[0]==='cue'&&e[1]==='radio-2-13-370200-7001088'))
    assert.ok(v.friend.claim.radio&&v.friend.claim.exhibits)
    v.asked.roll.frames=[{number:6610,dated:false}];v.asked.roll.index=0;v.asked.roll.unsure=true
    await v.run(8)
    v.asked.roll.mode='left';v.asked.out=v.asked.parted=false
    await v.run(5)
    assert.ok(v.friend.claim.radio,'the radio waits for the last sentence')
    await v.run(7)
    assert.deepEqual(v.said().filter(id=>!/word$/.test(id)),['photographs.empty','photographs.gap','photographs.out'])
    assert.equal(v.friend.claim.radio,undefined)
  }
})

test('asked from another room, the search offers a walk first and starts on arrival',async()=>{
  const v=visit({room:'The Descent',guided:true})
  v.go('Shadow');await v.run(1)
  v.friend.say({id:'other',text:'Come and stand in the light with me.'})
  assert.equal(v.friend.seekCollins(),lines['photographs.walk'].text)
  assert.deepEqual(v.friend.asking,{id:'photographs.walk',text:null})
  assert.equal(v.friend.saying,null,'no other line stands over the two buttons')
  // When the guide is closed now, the companion can say the question.
  assert.equal(v.friend.say('photographs.walk'),true)
  assert.equal(v.friend.saying,lines['photographs.walk'].text)
  v.friend.hear('yes please')
  assert.deepEqual(v.log.filter(e=>e[0]==='visit'),[['visit','photographs']])
  assert.ok(!v.log.some(e=>e[0]==='part'))
  v.go('The Photographs')
  // The guide reports its arrival in the very frame in which the search starts.
  let asked=null
  v.asked.load=()=>new Promise(done=>{asked=done})
  await v.run(1);assert.ok(asked)
  // Whoever is first, the panel or the frame, it is said once.
  assert.equal(v.friend.arriving('photographs'),lines['photographs.empty'].text)
  assert.equal(v.friend.arriving('photographs'),null)
  asked(book);await v.run(1)
  assert.ok(v.log.some(e=>e[0]==='part'))
  await v.run(4)
  assert.equal(v.friend.saying,null)
})

test('an interrupted trip still explains the empty frame',async()=>{
  const v=visit({room:'The Descent',guided:true})
  v.go('Shadow');await v.run(1);v.friend.seekCollins();v.friend.hear('yes')
  v.go('The Photographs');await v.run(1)
  assert.equal(v.friend.saying,null)
  await v.run(1.5)
  assert.equal(v.friend.saying,lines['photographs.empty'].text)
  assert.equal(v.friend.arriving('photographs'),null)
})

test('the leading light stays in view until the visitor has turned',()=>{
  const me={x:1.4,z:4.7,yaw:0}
  const seen=p=>{const a=Math.atan2(-(p.x-me.x),-(p.z-me.z))-me.yaw;return Math.atan2(Math.sin(a),Math.cos(a))}
  for(const [dx,dz,side] of [[3,0,-1],[-3,0,1],[.5,3,-1]]){
    const p=ahead(me,dx,dz)
    assert.ok(Math.abs(seen(p))<.45&&Math.sign(seen(p))===side,[dx,dz,seen(p)].join(' '))
  }
  assert.equal(ahead(me,.3,-3),null,'already ahead')
  me.yaw=-Math.PI/2
  assert.equal(ahead(me,3,0),null)
})
