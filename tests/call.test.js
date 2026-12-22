import test from 'node:test'
import assert from 'node:assert/strict'
import {createFriend} from '../walk/friend.js'
import {lines,answers} from '../walk/friend-lines.js'
import {converse,tidy} from '../walk/friend-talk.js'
import {intent} from '../walk/guide-intent.js'
import {verdict,lamps,witness,deskNear,facing,yourCall} from '../walk/call.js'
import {walkOff,blankLabel} from '../walk/scene-investigations.js'
import {place,fit,fold} from '../walk/lab/board.js'
import {zOf} from '../walk/passage.js'

test('a visitor can answer Houston’s way, and a question about the alarm is not an answer',()=>{
  for(const text of ['go','Go!','We’re go','We are GO on that alarm','that’s a go','keep going','go go go','I’d say go','Eagle, you’re go for landing','um, go'])
    assert.equal(verdict(text),'go',text)
  for(const text of ['no go','No-go.','It’s a no go','abort','Abort, abort!','turn back','don’t land','I say no go, Houston','too risky'])
    assert.equal(verdict(text),'no go',text)
  for(const text of ['what is a 1202?','go to Shadow','why','what did Houston say?','','going home soon maybe','is it a go or a no go','yes','stop'])
    assert.equal(verdict(text),null,text)
  // The spoken route understands the two words only while they are asked for.
  assert.equal(intent('no go',{asking:'call.ask'}),'answer_no')
  assert.equal(intent('We’re go on that alarm',{asking:'call.second'}),'answer_yes')
  assert.notEqual(intent('go',{asking:'edge.gold'}),'answer_yes')
})

test('five lamps go out on the second, and the desks only show words near their own time',()=>{
  assert.deepEqual([0,.99,1,2.5,4.99,5].map(t=>lamps(t).join('')),['11111','11111','01111','00111','00001','00000'])
  assert.deepEqual([4.3,1.4,-1.4,-4.3].map(deskNear),[0,1,2,3])
  assert.match(witness(1,8.5).lines[0].text,/What’s a 1202/)
  assert.match(witness(1,8.5).head,/MACHINE.*HR1\.08.*102:38:38/)
  const [first,second]=witness(0,10.7).lines
  assert.ok(first.lit===1&&second.lit<1)
  assert.equal(witness(0,12).lines[1].lit,1)
  assert.ok(witness(3,10).silent&&!witness(3,10).lines.length)
})

test('the board fills the part of the bay in front of the visitor',()=>{
  const span=2.05
  for(const x of [-5.6,-4.2,0,1.4,5.6])for(const z of [3.5,6.2,14]){
    const [scale,centre]=place(x,z,span)
    const reach=(z-.5)*span/2
    assert.ok(centre-5.1*scale>=Math.max(-5.42,x-reach)-.35&&centre+5.1*scale<=Math.min(5.42,x+reach)+.35,[x,z,scale,centre].join())
  }
  assert.ok(fit([{text:'1202.'}])===138&&fit([{text:'x'.repeat(76)}])<64)
  // On a phone the board is a column, and a long line breaks once.
  const [wide]=place(0,6.2,.62),[tall]=place(0,6.2,.62,.56)
  assert.ok(tall>wide*1.7)
  const rows=fold([{text:'Give us a reading on the 1202 PROGRAM ALARM.',lit:1}])
  assert.deepEqual(rows.map(r=>r.text),['Give us a reading on','the 1202 PROGRAM ALARM.'])
  assert.ok(fit(rows,1220)>1.7*fit([{text:rows.map(r=>r.text).join(' ')}],1220))
  assert.deepEqual(fold([{text:'1202.'}]),[{text:'1202.'}])
})

// The real companion with a wall, a tape deck and a clock that can be moved.
function hall(t,{sound=true,at=8,echo=null}={}){
  const pose={x:0,z:at,yaw:Math.PI,pitch:0}
  const log=[],shown=[],cues=[],marks=new Map()
  let clock=100,open='',sealed=true,met=null,ran=0,room='Investigations',steered=false,free=true,reveal=0
  const clip={duration:2.944,envelope:Array(96).fill(120)}
  const stage={
    marks:{hold:(i,v)=>marks.set(i,v),flare(i){log.push('flare '+i)},clear:()=>marks.clear()},
    get free(){return free},get clock(){return clock},get heard(){return 0},get met(){return met==null?null:met+(clock-ran)},
    open(name='time'){open=name},close(){open='';met=null},settle(){},
    show(state){shown.push(state)},cue(name,list){cues.push([name,list.map(c=>c.id)]);return Promise.resolve(sound?clock+.055:null)},
    run(from){if(sound){met=from;ran=clock}},mix(){},stop(){met=null},clip:()=>clip,
    seal(v){sealed=v},get sealed(){return sealed},page(i,on){log.push('page '+i+' '+on)},get reveal(){return reveal}
  }
  let answering=null
  const friend=createFriend({walker:{pose:()=>pose,passable:()=>true},where:()=>room,running:()=>true,question:q=>{answering=q},
    show:text=>{if(text)log.push(text)}})
  const act={rooms:['Investigations','Twenty-three seconds','The missing voice','Beyond the photograph'],
    enter(again,previous){act.on.enter(room,previous)},leave(){},update(dt,me){act.on.update(dt,me)}}
  act.on=yourCall({stage,friend,echo,where:()=>room,asking:()=>friend.asking?.id,steered:()=>steered})
  friend.add(act)
  const settle=()=>new Promise(resolve=>setImmediate(resolve))
  // Twenty frames a second. `walk` is metres per second along [x,z].
  async function step(seconds,[vx,vz]=[0,0]){
    for(let i=0;i<Math.round(seconds*20);i++){
      clock+=.05;pose.x+=vx*.05;pose.z+=vz*.05
      if(act.on.phase!==undefined&&room!=='Beyond the photograph'&&room!=='The missing voice')room=pose.z>13.52?'Twenty-three seconds':pose.z>7.26?'Investigations':'Shadow'
      friend.update(.05,{...pose})
      if(i%4===0)await settle()
    }
    await settle()
  }
  const until=async(test,max=60)=>{for(let i=0;i<max*2;i++){if(test())return;await step(.5)}assert.fail('never: '+test+' '+JSON.stringify(act.on.snapshot())+' '+log.slice(-4).join(' | '))}
  return {friend,act,stage,pose,log,shown,cues,marks,step,until,settle,
    get sealed(){return sealed},get open(){return open},get question(){return answering},
    set room(v){room=v},set steered(v){steered=v},set free(v){free=v},set reveal(v){reveal=v},get reveal(){return reveal}}
}
const text=v=>v.shown.at(-1).lines?.map(l=>l.text).join(' ')??''

test('Your call: the marks ask, the visitor answers twice, and only then does the reply sound',async t=>{
  const v=hall(t)
  await v.step(.2)
  assert.equal(v.open,'')
  await v.step(.8,[0,1.2])
  assert.equal(v.act.on.phase,'pair')
  assert.deepEqual(v.cues[0],['call pair',['radio-2-13-369000-8168448','radio-2-13-369000-8198656']])
  await v.step(3.6)
  assert.match(text(v),/^1202\.$/)
  // Nothing is asked until the visitor has walked to the mark.
  await v.step(4)
  assert.equal(v.act.on.phase,'wait')
  await v.step(2.2,[0,1.6])
  assert.deepEqual(v.cues[1],['call request',['radio-2-13-369000-8456192']])
  assert.ok(!v.friend.asking,'the companion is silent while the tape speaks')
  await v.until(()=>v.friend.asking?.id==='call.ask',4)
  assert.deepEqual(v.question.choices,['go','no go'])
  assert.ok(v.act.on.snapshot().since>=2.56&&v.act.on.snapshot().since<3.4)
  assert.ok(v.shown.at(-1).lamps.includes(1))
  await v.step(3)
  assert.deepEqual(v.shown.at(-1).lamps,[0,0,0,0,0])
  assert.equal(v.friend.asking.id,'call.ask','the question outlives the five seconds')
  assert.ok(v.sealed)
  assert.equal(v.friend.hear('no go'),lines['call.taken'].text)
  await v.step(5,[0,1])
  await v.until(()=>v.act.on.phase==='tapes')
  await v.until(()=>v.act.on.snapshot().pass===1)
  assert.ok(v.shown.every(s=>!s.lines?.some(l=>/GO on that alarm/.test(l.text))))
  await v.step(1,[1.4,0])
  await v.until(()=>v.log.includes(lines['call.guidance'].text))
  await v.step(2.1,[1.4,0])
  await v.until(()=>v.friend.asking?.id==='call.second')
  assert.ok(v.sealed,'the answer still waits')
  v.friend.answer(true,'key')
  await v.until(()=>v.act.on.phase==='reply')
  assert.deepEqual(v.cues.at(-1),['call reply',['radio-2-13-369000-8535552']])
  await v.step(3)
  assert.ok(!v.sealed)
  assert.match(text(v),/We’re GO on that alarm/)
  assert.match(v.shown.at(-1).calls,/NO GO.*THEN.*GO/)
  await v.until(()=>v.log.includes(lines['call.back'].text))
  assert.ok(v.log.includes('page 0 true'))
  assert.ok(!v.log.includes(lines['call.page'].text))
  v.pose.yaw=0
  await v.until(()=>v.log.includes(lines['call.page'].text))
  await v.until(()=>v.act.on.phase==='done',40)
  assert.equal(v.open,'')
  for(const said of v.log)assert.doesNotMatch(said,/\b(?:correct|right answer|well done|good job|you were)\b/i)
})

test('walking on counts as a go, but only once the question has been asked and the lamps are out',async t=>{
  const v=hall(t)
  await v.step(.2)
  await v.step(3.2,[0,1.68])
  assert.ok(!v.act.on.snapshot().calls.length)
  await v.until(()=>v.act.on.phase==='request',6)
  await v.until(()=>v.friend.asking?.id==='call.ask',6)
  await v.step(2,[0,1.4])
  assert.equal(v.act.on.snapshot().calls.length,0)
  await v.step(1.6,[0,1.4])
  assert.deepEqual(v.act.on.snapshot().calls,[['go','walk']])
  assert.ok(v.log.includes(lines['call.walked'].text))
})

test('leaving, silence, the guide and a missing tape all end or carry the call without holding anybody',async t=>{
  // Turning back before the request leaves it ready for the next time.
  const back=hall(t)
  await back.step(.2);await back.step(1,[0,1]);assert.equal(back.act.on.phase,'pair')
  await back.step(1.6,[0,-1.4])
  back.act.on.lapse()
  assert.equal(back.act.on.phase,'armed');assert.equal(back.open,'')
  // Saying nothing is allowed, and nobody comments on it.
  const still=hall(t)
  await still.step(.2);await still.step(3,[0,1.6])
  await still.until(()=>still.friend.asking?.id==='call.ask',12)
  await still.until(()=>still.act.on.phase==='lapsed',70)
  assert.ok(still.sealed&&still.open==='')
  assert.ok(still.log.at(-1)===lines['call.fresh'].text)
  // A guide tape, a replay or a guided walk takes the hall at once.
  const taken=hall(t)
  await taken.step(.2);await taken.step(3,[0,1.6])
  taken.free=false;await taken.step(.1)
  assert.ok(!taken.act.on.live&&!taken.friend.asking)
  // Without sound the page still asks, on the frame clock.
  const mute=hall(t,{sound:false})
  await mute.step(.2);await mute.step(3,[0,1.6])
  await mute.until(()=>mute.friend.asking?.id==='call.ask',20)
  mute.friend.answer(true,'key')
  await mute.step(3,[0,1])
  await mute.until(()=>mute.friend.asking?.id==='call.second',90)
  mute.friend.answer(false,'key')
  await mute.until(()=>!mute.sealed)
  // Somebody the guide is steering is not stopped in the passage.
  const led=hall(t);led.steered=true
  await led.step(.2);await led.step(3,[0,1.6])
  assert.equal(led.act.on.phase,'armed')
})

test('in the hall the call is offered once, and a visitor who walks on is left alone',async t=>{
  const v=hall(t,{at:15})
  await v.until(()=>v.friend.asking?.id==='call.offer',6)
  assert.ok(v.shown.at(-1).blank)
  await v.step(2.6,[0,1.6])
  assert.equal(v.act.on.phase,'declined');assert.equal(v.open,'')
  await v.step(3,[0,-1.2]);await v.step(4)
  assert.equal(v.friend.asking,null)
  const yes=hall(t,{at:15})
  await yes.until(()=>yes.friend.asking?.id==='call.offer',6)
  yes.friend.answer(true,'button')
  await yes.until(()=>yes.friend.asking?.id==='call.ask',14)
  // Both answers in the question count, in its own words.
  assert.match(lines['call.ask'].text,/Keep landing, or turn back\?/)
  assert.equal(yes.friend.hear('Keep landing'),lines['call.taken'].text)
  const no=hall(t,{at:15})
  await no.until(()=>no.friend.asking?.id==='call.offer',6)
  no.friend.dismiss();await no.step(.3)
  assert.deepEqual([no.act.on.phase,no.open],['declined',''])
})

test('Walk off the edge: the step to the right works at any time and the proof comes after the picture',async t=>{
  const v=hall(t,{at:18.5});v.room='Beyond the photograph';v.pose.x=-13
  let after=0
  v.act.on=walkOff({stage:v.stage,friend:v.friend,after:()=>after++})
  const act=v.act.on,enter=act.enter
  act.enter=()=>enter()
  await v.step(.2)
  assert.equal(v.open,'photo')
  await v.until(()=>v.friend.asking?.id==='edge.gold',8)
  assert.equal(v.friend.hear('what is DINOv2?'),null,'a question goes on to the guide')
  assert.equal(v.friend.hear('a piece of foil'),lines['edge.look'].text)
  await v.until(()=>v.shown.at(-1).side==='image')
  await v.until(()=>v.shown.at(-1).side==='mixed')
  await v.until(()=>v.log.includes(lines['edge.feet'].text))
  assert.ok(!v.shown.some(s=>s.proof))
  v.reveal=.5;await v.step(3);assert.equal(act.snapshot().phase,'out')
  v.reveal=1;await v.until(()=>v.log.includes(lines['edge.next'].text))
  assert.ok(!v.shown.some(s=>s.proof))
  await v.until(()=>v.shown.some(s=>s.proof))
  await v.until(()=>after===1)
  assert.ok(v.log.indexOf(lines['edge.next'].text)<v.log.indexOf(lines['edge.proof'].text))
  assert.equal(v.open,'')
  // Somebody who never answers can still take the step.
  const w=hall(t,{at:18.5});w.room='Beyond the photograph';w.pose.x=-13
  w.act.on=walkOff({stage:w.stage,friend:w.friend})
  await w.until(()=>w.friend.asking?.id==='edge.gold',8)
  w.reveal=.4;await w.step(.2)
  assert.equal(w.friend.asking,null);assert.equal(w.act.on.snapshot().phase,'out')
  // Walking up to the small prints ends it at once, question and all.
  const u=hall(t,{at:18.5});u.room='Beyond the photograph';u.pose.x=-13
  u.act.on=walkOff({stage:u.stage,friend:u.friend})
  await u.until(()=>u.friend.asking?.id==='edge.gold',8)
  u.pose.x=-9;u.pose.z=21.2;await u.step(.2)
  assert.equal(u.friend.asking,null);assert.equal(u.open,'')
  // One step too many to the right still gets the end of the story.
  const far=hall(t,{at:18.5});far.room='Beyond the photograph';far.pose.x=-13
  far.act.on=walkOff({stage:far.stage,friend:far.friend})
  await far.until(()=>far.friend.asking?.id==='edge.gold',8)
  far.pose.x=-16.1;far.pose.z=22;far.reveal=1;await far.step(.2)
  await far.until(()=>far.log.includes(lines['edge.next'].text))
  // Along the wall nothing begins. In front of the picture it does.
  const wall=hall(t,{at:18.5});wall.room='Beyond the photograph';wall.pose.x=-6.5;wall.pose.z=21.5
  const off=walkOff({stage:wall.stage,friend:wall.friend})
  off.enter(wall.pose);assert.equal(off.fresh,true)
  wall.pose.x=-13;off.enter(wall.pose);assert.equal(off.fresh,false)
})

test('a question that is sent away gives the wall and the room back',async t=>{
  const c=hall(t)
  await c.step(.8,[0,1.2]);await c.step(7);await c.step(2.2,[0,1.6])
  await c.until(()=>c.friend.asking?.id==='call.ask',6)
  c.friend.dismiss();await c.step(.4)
  assert.deepEqual([c.open,c.friend.claim],['',{}])
  for(const [room,make,x,id] of [['Beyond the photograph',walkOff,-13,'edge.gold'],['The missing voice',blankLabel,14,'ear.offer']]){
    const v=hall(t,{at:18.5});v.room=room;v.pose.x=x
    v.act.on=make({stage:v.stage,friend:v.friend})
    await v.until(()=>v.friend.asking?.id===id,12)
    assert.equal(v.friend.claim.radio,true)
    v.friend.dismiss();await v.step(.3)
    assert.deepEqual([v.open,v.friend.claim],['',{}],room)
  }
})

test('“I heard some” opens a line to write on, and a tape that never sounds is not asked about',async t=>{
  const v=hall(t,{at:18.5});v.room='The missing voice';v.pose.x=14
  let page=null
  v.act.on=blankLabel({stage:v.stage,friend:v.friend,sheet:{open(job){page=job},close(){page=null}}})
  await v.until(()=>v.friend.asking?.id==='ear.offer',8)
  v.friend.answer(true,'key')
  await v.until(()=>v.friend.asking?.id==='ear.words',10)
  v.friend.answer(true,'button')
  assert.equal(v.friend.asking.id,'ear.write')
  // The guide's box still takes a question. The sheet takes everything.
  v.friend.hear('who is speaking?')
  assert.equal(v.friend.asking.id,'ear.write')
  // A nod that goes on, a second yes and a request to repeat keep the line open.
  v.friend.answer(true,'head');v.friend.answer(false,'head');v.friend.hear('yes');v.friend.hear('say that again')
  assert.equal(v.friend.asking.id,'ear.write')
  assert.equal(page.most,64)
  page.done('what’s that, the Earth?')
  await v.until(()=>v.friend.asking?.id==='ear.same',40)
  assert.match(text(v),/what’s that, the Earth/)
  assert.equal(page,null)

  const lost=hall(t,{at:18.5,sound:false});lost.room='The missing voice';lost.pose.x=14
  lost.act.on=blankLabel({stage:lost.stage,friend:lost.friend})
  await lost.until(()=>lost.friend.asking?.id==='ear.offer',8)
  lost.friend.answer(true,'key')
  await lost.until(()=>lost.open==='',4)
  assert.ok(lost.log.includes(lines['ear.lost'].text)&&!lost.log.includes(lines['ear.words'].text))
})

test('The blank label takes the visitor’s own words and never says whether they were right',async t=>{
  const v=hall(t,{at:18.5});v.room='The missing voice';v.pose.x=14
  v.act.on=blankLabel({stage:v.stage,friend:v.friend})
  await v.until(()=>v.friend.asking?.id==='ear.offer',8)
  v.friend.answer(true,'key')
  await v.until(()=>v.friend.asking?.id==='ear.words',10)
  v.friend.answer(false,'button')
  await v.until(()=>v.friend.asking?.id==='ear.words',10)
  assert.equal(v.friend.hear('“out our front window”'),lines['ear.yours'].text)
  assert.ok(v.shown.every(s=>!s.lines?.some(l=>/Roger/.test(l.text))),'the captioned tape comes later')
  await v.until(()=>v.friend.asking?.id==='ear.same',40)
  assert.match(text(v),/^“out our front window”$/)
  assert.ok(v.shown.at(-1).lines[0].mine&&v.shown.at(-1).calls==='YOUR WORDS')
  assert.ok(v.shown.some(s=>/YOUR WORDS.*out our front window/.test(s.calls)&&/Roger, we copy/.test(s.lines[0].text)))
  v.friend.answer(true,'key')
  await v.until(()=>v.open==='',30)
  assert.deepEqual(v.cues.map(c=>c[1][0].slice(6,10)),['2-28','2-28','1-15','2-28'])
})

test('the lines of this hall keep to the house style and name their sources',()=>{
  const own=Object.entries(lines).filter(([id])=>/^(?:call|edge|ear)\./.test(id))
  assert.ok(own.length>40)
  for(const [id,line] of own){
    assert.ok(line.source,id)
    assert.doesNotMatch(line.text,/[!—;]/,id)
    for(const sentence of line.text.split(/(?<=[.?])\s/))assert.ok(sentence.split(/\s+/).length<=16,id+': '+sentence)
    // Scan numbers are two higher than the printed ones.
    const pages=/scan (\d+) \(printed page (\d+)\)/.exec(line.source)
    if(pages)assert.equal(pages[1]-pages[2],2,id)
  }
  // Only the answer itself, or a direct question, may give the answer away.
  for(const [id,line] of own)if(!['call.beside','call.page312','call.page','call.back'].includes(id))
    assert.doesNotMatch(line.text,/we’re go|gave (?:them )?(?:a|the) go/i,id)
  for(const {id} of answers)assert.ok(lines[id],id)
  const room='Twenty-three seconds'
  assert.equal(converse('What is a 1202?',{room}).id,'call.why')
  assert.equal(converse('ask me again',{room}).id,'call.redo')
  assert.equal(converse('Who was listening?',{room}).id,'call.who')
  assert.equal(converse('What did Guidance say?',{room}).id,'call.said')
  assert.equal(converse('next desk',{room}).id,'call.desks')
  assert.equal(converse('Why?',{room:'Beyond the photograph'}).id,'edge.why')
  assert.notEqual(converse('Why?',{room:'Shadow'})?.id,'edge.why')
  assert.equal(converse('Why didn’t the search find it?',{room:'Beyond the photograph'}).id,'edge.why')
  assert.equal(tidy('No go!'),'no go')
})

test('turning round to the page is a matter of angle and distance',()=>{
  assert.ok(facing({x:4,z:18,yaw:0},4.04,13.4))
  assert.ok(!facing({x:4,z:18,yaw:Math.PI},4.04,13.4))
  assert.ok(!facing({x:4,z:23,yaw:0},4.04,13.4))
  assert.ok(zOf(0)<zOf(23))
})
