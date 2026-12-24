import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createVoice,table} from '../walk/friend-aloud.js'
import {createFriend} from '../walk/friend.js'
import {createFloor} from '../walk/guide-floor.js'
import {lines} from '../walk/friend-lines.js'
import {unwell} from '../walk/friend-talk.js'
import {sharedWalk} from '../walk/friend-walk.js'
import {walkOff,blankLabel} from '../walk/scene-investigations.js'
import {quoted,spoken,texts} from '../companion/texts.mjs'

const folder=new URL('../museum/companion/',import.meta.url),sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const list=readFileSync(new URL('lines.json',folder)),book=JSON.parse(list),all=texts()

test('every sentence of the companion has a recording, or a reason why it stays writing',()=>{
  assert.equal(sha(list),table,'the museum only reads the table it was built with')
  const clips=new Set(Object.keys(book.clips))
  for(const {id,text,silent} of all)assert.equal(clips.delete(text),!silent,id+(silent?' must not be spoken: '+silent:' has no recording. Run companion/record.py'))
  assert.deepEqual([...clips],[],'a recording of a sentence that nobody says any more')
  assert.ok(all.filter(t=>!t.silent).length>400)
})

test('nobody’s words are spoken anew',()=>{
  for(const text of Object.keys(book.clips))assert.ok(!quoted(text),text)
  assert.ok(quoted(lines['descent.close']?.text??'')===false)
  for(const text of ['It says “Got the shadow” here.','The page has “Go on that alarm”.','It wrote “shadow” four times and “battle” six.'])assert.ok(quoted(text),text)
  for(const text of ['Here the machine wrote “battle”.','Say “play Columbia”.','“Reduce motion” is on that page.','Press “Pause”, and choose “Show captions”.'])assert.ok(!quoted(text),text)
  for(const {text,silent} of all)if(/confided/.test(silent??''))assert.ok(!(text in book.clips))
  // Somebody who needs a person does not hear a machine.
  for(const words of ['I want to die','I hate my life','my chest hurts','this makes me dizzy'])assert.ok(unwell(words)&&!(unwell(words) in book.clips),words)
  for(const text of Object.keys(book.clips))assert.doesNotMatch(text,/tell somebody|ask somebody near you|emergency/)
})

test('every recording is there once, whole and of a sensible length',()=>{
  const files=new Set(readdirSync(folder).filter(f=>f.endsWith('.mp3')))
  for(const [text,[digest,seconds]] of Object.entries(book.clips)){
    const name=digest.slice(0,16)+'.mp3',bytes=existsSync(new URL(name,folder))&&readFileSync(new URL(name,folder))
    assert.ok(bytes&&sha(bytes)===digest,text)
    files.delete(name)
    const words=text.split(/\s+/).length
    assert.ok(seconds>.5&&seconds<2+words*.95&&bytes.length/6000>seconds-.1,text+' '+seconds)
  }
  assert.deepEqual([...files],[])
})

test('numbers, call signs and names are written out for the voice',()=>{
  assert.equal(spoken('The page prints it at 109:24:48.'),'The page prints it at one oh nine, twenty-four, forty-eight.')
  assert.equal(spoken('The image search had it 725th.'),'The image search had it seven hundred twenty-fifth.')
  assert.equal(spoken('That’s one tape, HR1.03.'),"That's one tape, HR one point oh three.".replace('HR','H R'))
  for(const {spoken:words,silent,id} of all)if(!silent&&!/F11/.test(words))assert.doesNotMatch(words,/\d|[“”’—·]/,id)
})

const param=()=>({value:1,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},cancelScheduledValues(){},linearRampToValueAtTime(v){this.value=v}})
// A stand-in for the browser's sound, and for a line that can be slow or broken.
function room({slow=0,broken=()=>false,wanted=()=>true,hushed,choose=()=>{},taken=()=>false}={}){
  const played=[],asked=[],late=[],node=more=>({connect(){},disconnect(){},...more})
  const ctx={currentTime:0,state:'running',createGain:()=>node({gain:param()}),
    createBufferSource(){const n=node({buffer:null,start(){n.at=ctx.currentTime;n.end=n.at+n.buffer.duration;played.push(n)},stop(at){n.cut=at;n.end=Math.min(n.end,at)}});return n},
    async decodeAudioData(bytes){return {duration:bytes.byteLength/6000}}}
  let loud=0
  const voice=createVoice({context:()=>ctx,output:()=>({input:node(),active(){},move(){},level:.05}),recordings:()=>loud,wanted,hushed,choose,taken,
    async read(url,digest){
      const name=String(url).split('/').at(-1)
      if(name!=='lines.json')asked.push(name)
      if(name!=='lines.json'&&broken(name))throw Error('refused')
      if(slow&&name!=='lines.json')await new Promise(come=>late.push({at:ctx.currentTime+slow,come}))
      const bytes=readFileSync(new URL(name,folder));assert.equal(sha(bytes),digest)
      return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)
    }})
  const settle=async()=>{for(let i=0;i<6;i++)await new Promise(setImmediate)}
  async function tick(seconds,each=()=>{}){
    for(let t=0;t<seconds-1e-9;t+=.05){
      ctx.currentTime+=.05
      for(const n of played)if(!n.over&&n.end<=ctx.currentTime){n.over=true;n.onended?.()}
      for(const file of late)if(file.at<=ctx.currentTime)file.come()
      each(voice.update({x:0,z:0}))
      await settle()
    }
  }
  return {ctx,voice,played,asked,tick,settle,tape(level){loud=level}}
}
const hello=lines['shadow.come'].text,yours=lines['shadow.yours'].text

test('a sentence is heard once it is there, and its place is found by its words',async()=>{
  const {voice,played,asked,tick}=room()
  voice.room('Shadow');await tick(.5)
  assert.ok(asked.length>=3&&voice.able,'the first sentences of a room come before they are said')
  let seconds=null
  await tick(.6,()=>{seconds??=voice.begin(hello)})
  assert.equal(played.length,1);assert.ok(Math.abs(seconds-book.clips[hello][1])<.6);assert.equal(voice.text,hello)
  assert.equal(voice.begin('Nobody ever recorded this.'),0,'what has no recording is only written')
  await tick(seconds+.2);assert.equal(voice.playing,false)
})

test('a tape is never talked over, and nobody waits for it for ever',async()=>{
  const {voice,played,tick,tape}=room()
  voice.room('Shadow');await tick(.5);tape(.03)
  const said=[]
  await tick(2,()=>said.push(voice.begin(hello)))
  assert.ok(said.every(s=>s===null)&&!played.length,'while it sounds, the companion waits')
  tape(0);await tick(1,()=>{if(!played.length)voice.begin(hello)})
  assert.equal(played.length,1,'after it, and after a breath, the sentence comes')
  tape(.03);let cut=false
  await tick(.3,stopped=>{cut||=stopped})
  assert.ok(cut&&played[0].cut!=null&&!voice.playing,'a tape that begins takes the floor')
  let last=null,waited=0
  await tick(6,()=>{if(last===null){last=voice.begin(yours);waited+=.05}})
  assert.equal(last,0);assert.ok(waited>3.8&&waited<4.4,'then the sentence is only written')
})

test('whoever would rather read, or has a bad line, only reads',async()=>{
  let on=false
  const off=room({wanted:()=>on})
  off.voice.room('Shadow');await off.tick(.4)
  assert.deepEqual(off.asked,[],'nothing is fetched for somebody who does not want it');assert.equal(off.voice.begin(hello),0)
  on=true;off.voice.room('Shadow');await off.tick(.4);assert.ok(off.voice.able)
  const bad=room({broken:()=>true})
  bad.voice.room('Shadow');await bad.tick(.4)
  assert.equal(bad.voice.able,false,'after two files that did not come it asks for no more');assert.ok(bad.asked.length<=3)
  assert.equal(bad.voice.begin(hello),0)
  // One file that does not come is missed, and costs nothing else.
  const gone=book.clips[hello][0].slice(0,16)+'.mp3',holed=room({broken:name=>name===gone})
  holed.voice.room('Shadow');await holed.tick(1)
  let said=null
  await holed.tick(1.6,()=>{said??=holed.voice.begin(hello)})
  assert.equal(said,0);assert.equal(holed.asked.filter(name=>name===gone).length,1);assert.ok(holed.voice.able)
  // Whoever switches the voice on again gets another try.
  let shut=true
  const again=room({broken:()=>shut})
  again.voice.room('Shadow');await again.tick(.4);assert.equal(again.voice.able,false)
  shut=false;again.voice.choose(true);again.voice.room('Shadow');await again.tick(.5)
  said=null;await again.tick(.6,()=>{said??=again.voice.begin(hello)})
  assert.ok(said>1&&again.played.length===1)
  // Whoever came with the voice switched off hears the first answer after switching it on: the table comes with the switch.
  let wants=false
  const mind=room({wanted:()=>wants});mind.voice.room('Shadow');await mind.tick(.2);assert.equal(mind.voice.seconds(hello),0)
  wants=true;mind.voice.choose(true);await mind.settle();assert.ok(mind.voice.seconds(hello)>1);assert.deepEqual(mind.asked,[])
  // A file that is late does not keep the words back for long, and those of an answer hardly at all.
  for(const [keen,most] of [[true,.95],[false,1.7]]){
    const slow=room({slow:3})
    slow.voice.room('The Descent');await slow.tick(.1)
    let answer=null,waited=0
    await slow.tick(2.5,()=>{if(answer===null){answer=slow.voice.begin(hello,keen);waited+=.05}})
    assert.equal(answer,0);assert.ok(waited<most&&waited>most/2,keen+' '+waited)
  }
  // Where a picture takes half a second, a file that comes at once is not late.
  const heavy=room();heavy.voice.room('Shadow');await heavy.tick(.2)
  for(let i=0;i<8&&!heavy.played.length;i++){heavy.ctx.currentTime+=.5;heavy.voice.update({x:0,z:0});heavy.voice.begin(hello,true);await heavy.settle()}
  assert.equal(heavy.played.length,1)
})

function company(options){
  const here=room(options),pose={x:0,z:0,yaw:0,pitch:0},shown=[],open=[]
  const friend=createFriend({walker:{pose:()=>pose,passable:()=>true},where:options?.where??(()=>'Shadow'),running:()=>true,voice:here.voice,walk:sharedWalk(),
    show:(text,sure,heard=false)=>shown.push([here.ctx.currentTime,text,heard]),question:job=>open.push([here.ctx.currentTime,job]),live:options?.live,hearing:options?.hearing,body:{prints(){},reveal(){},wave(){},gesture(){},update(){},lit:1}})
  async function run(seconds){
    for(let t=0;t<seconds-1e-9;t+=.05){
      here.ctx.currentTime+=.05
      for(const n of here.played)if(!n.over&&n.end<=here.ctx.currentTime){n.over=true;n.onended?.()}
      friend.update(.05,pose);await here.settle()
    }
  }
  return {...here,friend,shown,open,pose,run}
}

test('the words stand there from the moment they are heard, and one sentence follows the other',async()=>{
  const {friend,shown,played,run}=company()
  await run(1);friend.say('shadow.come');await run(1)
  const [at,text,heard]=shown.at(-1)
  assert.ok(text===hello&&heard&&Math.abs(played[0].at-at)<.06)
  assert.ok(friend.voicing&&friend.heard)
  friend.say('shadow.yours');await run(.5)
  assert.equal(shown.at(-1)[1],hello,'the next one waits until the first has been said');assert.equal(played.length,1)
  await run(book.clips[hello][1]+.6)
  assert.equal(shown.at(-1)[1],yours);assert.equal(played.length,2);assert.ok(played[1].at>=played[0].end)
  await run(12);assert.equal(shown.at(-1)[1],'','and it goes when it has been read')
})

test('a scene that waits for silence does not talk into the breath between two sentences',async()=>{
  const {friend,shown,run}=company()
  await run(1);friend.say('shadow.come');await run(.6);friend.say('shadow.yours')
  // As a scene does it: the next line as soon as nobody speaks.
  let then=0
  for(let i=0;i<400&&!then;i++){await run(.05);if(!friend.speaking){friend.say('shadow.mine');then=i}}
  await run(1)
  assert.deepEqual([...new Set(shown.map(s=>s[1]).filter(Boolean))],[hello,yours,lines['shadow.mine'].text],'every line has its turn')
  // What has stopped being true while it waited is not said.
  let lit=true
  friend.say('shadow.come');await run(.6);friend.say('shadow.yours',{valid:()=>lit})
  lit=false;const before=shown.length
  await run(book.clips[hello][1]+2)
  assert.ok(!shown.slice(before).some(s=>s[1]===yours));assert.equal(friend.speaking,false)
})

test('nobody can answer a question before it has been asked, and then there is time for it',async()=>{
  const text=lines['visor.person'].text,answers=[],nod=async c=>{for(let i=0;i<30;i++){c.pose.pitch=.06*Math.sin(i*.9);await c.run(.05)}c.pose.pitch=0;await c.run(.5)}
  const c=company(),{friend,shown,open,run}=c
  const put=()=>friend.ask({id:'visor.person',text,seconds:16,yes(how){answers.push(how)},no(){answers.push('no')},silence(){answers.push('silence')}})
  await run(1);friend.say('shadow.come');await run(.3);put();await run(.2)
  assert.equal(shown.at(-1)[1],hello,'the sentence before it is still being said')
  assert.ok(friend.asking&&!open.at(-1)?.[1],'so there is no button yet')
  await nod(c);friend.answer(true)
  assert.deepEqual(answers,[],'and who nods along answers nothing')
  await run(book.clips[hello][1])
  const [asked]=shown.find(s=>s[1]===text),[buttons]=open.find(o=>o[1])
  assert.equal(asked,buttons,'words and buttons come together')
  await nod(c);assert.deepEqual(answers,['head'])
  // The time to answer begins when the question has been read out.
  answers.length=0;friend.say('shadow.come');await run(.3);put()
  const from=c.ctx.currentTime
  while(!answers.length&&c.ctx.currentTime<from+60)await run(.25)
  const heard=shown.findLast(s=>s[1]===text)[0]+book.clips[text][1]
  assert.deepEqual(answers,['silence']);assert.ok(Math.abs(c.ctx.currentTime-heard-16)<.6,String(c.ctx.currentTime-heard))
  // Without a voice nothing of this changes.
  const quiet=company({wanted:()=>false})
  await quiet.run(1);quiet.friend.ask({id:'visor.person',text,yes(){answers.push('yes')}});await quiet.run(.05)
  assert.ok(quiet.open.at(-1)[1]);quiet.friend.answer(true);assert.equal(answers.at(-1),'yes')
})

test('a question that takes no nod for an answer stays where it is, and is read out once',async()=>{
  const text=lines['descent.ask']?.text??'The machine wrote nothing here. What do you hear?'
  for(const level of [0,.03]){
    const c=company(),{friend,shown,open,played,run}=c;let nods=0
    // As the sleeve in The Descent asks it.
    const put=()=>friend.ask({id:'descent.ask',text,seconds:80,yes(){nods++;put();return null}})
    await run(1);put();await run(book.clips[text][1]+2);assert.equal(played.length,1)
    c.tape(level);await run(1);const from=shown.length,at=c.ctx.currentTime
    friend.answer(true,'head');await run(.1)
    assert.equal(nods,1);assert.equal(shown.at(-1)[1],text);assert.ok(open.at(-1)[1],'its buttons are there again')
    await run(6)
    assert.equal(played.length,1,'and nobody reads it out again');assert.ok(shown.slice(from).filter(s=>s[1]===text).length<=2)
    assert.ok(friend.asking&&c.ctx.currentTime>at)
    // Asked again later, it is heard again.
    c.tape(0);friend.dismiss();await run(20);put();await run(1);assert.equal(played.length,2)
  }
})

test('a welcome is said to its end, however soon somebody stands where it called them',async()=>{
  const stage={free:true,reveal:0,open(){},show(){},settle(){},close(){},clip:()=>({}),say(){},label(){},print(){}}
  for(const [make,pose,first,then] of [
    [friend=>walkOff({stage,friend}),{x:-13,z:18,yaw:Math.PI},'edge.come','edge.gold'],
    [friend=>blankLabel({stage,friend}),{x:13,z:20,yaw:Math.PI},'ear.come','ear.offer']]){
    const c=company({where:()=>'Beyond the photograph'}),it=make(c.friend);Object.assign(c.pose,pose)
    c.friend.add({rooms:['Beyond the photograph'],enter(){it.enter(c.pose)},update:(dt,me)=>it.update(dt,me),leave(){it.lapse()}})
    await c.run(9)
    assert.equal(c.played.length,2,first);assert.ok(c.played.every(n=>n.cut==null),first+' is broken off')
    assert.equal(c.friend.asking?.id,then)
    const [asked]=c.shown.find(s=>s[1]===lines[then].text);assert.ok(asked>=c.played[0].end)
  }
})

test('the words are written again when a tape or the live voice cuts the sentence off',async()=>{
  let live=false
  const {friend,shown,played,tape,run}=company({live:()=>live})
  await run(1);friend.say('shadow.come');await run(1);assert.equal(shown.at(-1)[2],true)
  tape(.05);await run(.3)
  assert.deepEqual(shown.at(-1).slice(1),[hello,false],'a screen reader gets them after all')
  tape(0);await run(14);friend.say('shadow.come');await run(1);assert.ok(friend.heard)
  live='listening';await run(.1)
  assert.ok(!friend.heard&&played.at(-1).cut!=null);assert.deepEqual(shown.at(-1).slice(1),[hello,false])
})

test('an answer does not wait for the end of a sentence, and a tape leaves the words standing',async()=>{
  const {friend,shown,played,run,tape}=company()
  await run(1);friend.say('shadow.come');await run(1)
  friend.hear('hello');await run(1.2)
  assert.ok(played[0].cut!=null,'the old sentence stops');assert.match(shown.at(-1)[1],/^Hello\. I’m glad there are two of us/)
  assert.equal(played.length,2)
  tape(.05);await run(.4)
  assert.ok(!friend.heard&&/^Hello\./.test(shown.at(-1)[1]),'what a tape cut off can still be read')
  tape(0);friend.say('shadow.battle',{behind:()=>true});await run(3)
  assert.doesNotMatch(shown.at(-1)[1],/battle/,'a line about a recording comes after it')
  await run(1.3);assert.match(shown.at(-1)[1],/battle/);assert.equal(shown.at(-1)[2],false,'nor does it wait for ever')
})

test('somebody who may be in trouble, or confides something, gets the answer in writing',async()=>{
  const {friend,played,run}=company()
  await run(1)
  for(const words of ['my father is in hospital','my mum is dying','I miss my dad','my grandma has cancer','my dog died','I feel lonely','I am all alone','my father is gone','my mum has covid','I have cancer','my brother killed himself','my uncle was killed in Vietnam','we are in mourning'])assert.equal(friend.hear(words),'I’m here. Take all the time you need.',words)
  for(const words of ['I am lost','help me','I feel lost','I’m scared','this is frightening','I am very ill',
    'My father watched the landing with me','he was so quiet that night','he passed it on to me']){
    assert.ok(friend.hear(words),words);await run(7);assert.equal(played.length,0,words)
  }
  // Everybody else still hears it, and “I’ll” is not “ill”.
  await run(200)
  for(const words of ['thank you','hello','what do you think?','I’ll remember this'])friend.hear(words),await run(9)
  assert.ok(played.length>=2,played.length+'')
})

test('with the panel of the guide open, the radio of the room is quiet while the companion is heard',()=>{
  // As guide.js builds it: with the companion, which it has taken out of the options for itself.
  const source=readFileSync(new URL('../walk/guide.js',import.meta.url),'utf8')
  const make=/const floor=createFloor\((.*)\)\n/.exec(source)[1],levels=[],friend={heard:false},ctx={currentTime:0,state:'running',createGain:()=>({gain:param(),connect(){},disconnect(){}}),destination:{}}
  const options={radio:{level:v=>levels.push(v),stats:{},enabled:()=>true},ctx,audio:{guide(){}},read(){},bench:{rendered(){},releaseGuide(){}},record(){},describe(){},interrupt(){}}
  const floor=createFloor(new Function('options','friend','return '+make)(options,friend))
  floor.enter();floor.update();const before=levels.at(-1)
  friend.heard=true;ctx.currentTime=1;floor.update()
  assert.ok(before>.5&&levels.at(-1)<.1,before+' '+levels.at(-1))
})

test('it says whose voice that is, and plain words switch it off and on',async()=>{
  let on=true,caption=null
  const {friend,shown,played,run}=company({wanted:()=>on,choose:v=>{on=v},hearing:()=>caption})
  await run(1);friend.say('shadow.come');await run(1)
  for(const words of ['whose voice is that?','Who’s talking?','is that voice real'])assert.match(friend.hear(words)??'',/^That’s me\. A computer’s voice/,words)
  assert.doesNotMatch(friend.hear('who is that')??'',/^That’s me/,'that may be somebody in a photograph')
  for(const words of ['is that a real person?','what voice is that','was that a machine?'])assert.match(friend.hear(words)??'',/^That’s me/,words)
  // The caption of the radio still stands there. The voice that is heard is the companion's all the same.
  await run(12);friend.say('shadow.come');await run(1);caption={text:'“Roger.”\nMachine caption · HR1.15 CAPCOM R',now:true}
  assert.match(friend.hear('whose voice is that?'),/^That’s me/);await run(1);assert.match(friend.hear('say that again'),/^That’s me/)
  await run(34);assert.doesNotMatch(friend.hear('whose voice is that?')??'',/^That’s me/);caption=null
  await run(34);assert.match(friend.hear('whose voice is that?'),/^I hear nobody/);assert.match(friend.hear('is your voice real?'),/^That’s me/)
  await run(12)
  for(const words of ['stop reading to me','Please don’t read aloud','I’d rather read','mute your voice','turn your voice off','turn off voice']){
    on=true;assert.match(friend.hear(words)??'',/^All right\. From now on I only write/,words);assert.equal(on,false,words)
  }
  await run(1);assert.ok(!friend.heard)
  const before=played.length
  friend.say('shadow.yours');await run(1)
  assert.deepEqual(shown.at(-1).slice(1),[yours,false]);assert.equal(played.length,before)
  for(const words of ['read to me','can I hear you?','Turn your voice on, please','read it aloud']){
    on=false;assert.match(friend.hear(words)??'',/^Good\. You’ll hear what I say/,words);assert.equal(on,true,words)
  }
  await run(1.5);assert.ok(friend.heard&&shown.at(-1)[2]);assert.equal(played.length,before+1)
  // What the museum does itself, it says in the panel. The sentence before that is over.
  await run(12);friend.say('shadow.come');await run(1);assert.ok(friend.heard)
  assert.equal(friend.hear('take me to The Descent'),null);await run(.3)
  assert.ok(!friend.heard);assert.deepEqual(shown.at(-1).slice(1),[hello,false])
  // Somebody who wants to be left alone is, and reads that in the panel.
  assert.match(friend.hear('stop talking'),/^I’ll walk quietly/);assert.equal(on,true)
  assert.equal(friend.saying,null);await run(1);assert.ok(!friend.heard)
  // Another setting keeps it silent. Then it does not promise to be heard.
  const kept=company({hushed:()=>'Listen to exhibits only'})
  await kept.run(1);assert.equal(kept.friend.hear('read to me'),'“Listen to exhibits only” is ticked on the pause page. As long as it is, I only write.')
  await kept.run(1);assert.equal(kept.played.length,0)
})
