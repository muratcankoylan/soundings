import test from 'node:test'
import assert from 'node:assert/strict'
import {createFriend} from '../walk/friend.js'
import {converse,overheard,reply,unwell} from '../walk/friend-talk.js'
import {sharedWalk} from '../walk/friend-walk.js'
import {lines,answers,isLine} from '../walk/friend-lines.js'
import {inLight} from '../walk/scene-shadow.js'
import {visor} from '../walk/scene-visor.js'
import {intent,isIntent,rooms,typed} from '../walk/guide-intent.js'
import {proximity} from '../walk/proximity.js'
import {landmarks} from '../walk/guide-map.js'

function company(options={}){
  const pose={x:0,z:0,yaw:0,pitch:0},shown=[],questions=[],moves=[]
  let room='Shadow',on=true,wall=null
  const friend=createFriend({
    walker:{pose:()=>pose,passable:(from,to)=>!wall||!wall(to)},
    where:()=>room,running:()=>true,enabled:()=>on,
    show:(text,sure)=>shown.push([text,sure]),question:q=>questions.push(q?.id??null),
    body:{prints(){},reveal(){moves.push('reveal')},wave(){moves.push('wave')},gesture(kind){moves.push(kind)},update(){},lit:1},
    ...options
  })
  const run=(seconds,dt=.05)=>{for(let t=0;t<seconds-1e-9;t+=dt)friend.update(dt,pose)}
  return {friend,pose,shown,questions,moves,run,
    go(name){room=name},alone(value){on=!value},block(test){wall=test}}
}

test('on a narrow screen the light walks where the visitor sees it',()=>{
  for(const [angle,yaw] of [[.6,0],[.6,2],[.27,0],[.27,-1.3]]){
    const v=company({aside:()=>angle});v.pose.yaw=yaw;v.run(20)
    const off=Math.atan2(v.pose.x-v.friend.at.x,v.pose.z-v.friend.at.z)-yaw
    assert.ok(Math.abs(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))-angle)<.09,`${angle} ${off}`)
  }
})

test('somebody who is not well is heard first, whatever was asked',()=>{
  const person='I’m only a program, and this needs a person. Please tell somebody near you, or call the emergency number where you are.'
  for(const text of ['I hate my life','my dad hits me','someone is hurting me','im being bullied','I feel worthless'])assert.match(unwell(text),/this needs a person\. Please tell somebody you trust\./,text)
  // A question about the page is answered before the museum looks for a tape in it.
  for(const [text,start] of Object.entries({'Is this a video game?':'It’s a museum about','How do I win?':'It’s a museum about','Can I use my VR headset?':'Not with a headset','Does a controller work?':'Yes, if your browser',
    'My computer is slow':'If your device','My screen went black':'I can’t see your screen','Where do I get an access code?':'The code is only for',
    'How do I move?':'W, A, S and D walk','I can’t move':'W, A, S and D walk','What are the controls?':'W, A, S and D walk','Which keys can I use?':'W, A, S and D walk','What do I press to walk?':'W, A, S and D walk','How do I zoom in?':'W, A, S and D walk','Turn on subtitles':'Press Escape, or hold','I’m deaf':'Press Escape, or hold',
    'There is no sound':'Most sounds begin','How do I leave?':'Just close this window','exit':'Just close this window','Can I change the language?':'This museum is in English','Do you speak German?':'This museum is in English',
    'Are there other visitors?':'It’s only you and me','Can other people see me?':'It’s only you and me','I am blind':'You hear me, or a screen reader','The text is too small':'Hold Space','I lost my mouse pointer':'Press Escape, and','How do I go full screen?':'Your browser can',
    'How do I play this game?':'One thing at a time','What do I have to do?':'One thing at a time','How long does this take?':'It’s a museum about','I fell through the floor':'I can’t see your screen'}))assert(converse(text,{})?.text.startsWith(start),text)
  for(const text of ['what was the alarm code','what did the flight controllers do','a man with a headset','headset','is the film frozen','what is this','jump','buttons','keys','controls','leave','close','stop','show me the caption','the title','are there people in the photographs','what language do they speak','how do I get to the Descent','how do I go back'])
    assert.doesNotMatch(converse(text,{})?.text??'',/headset|browser|device|your screen|live voice|to win|this window|English|S and D|only you and me/,text)
  for(const text of ['is it safe for people with epilepsy','does this flash','are there flashing lights'])assert.match(unwell(text),/^I can’t promise you that\./,text)
  for(const text of ['i took too many pills','he is not breathing','my friend passed out','there is a fire','I want to jump off a bridge','what is the point of living','life is pointless','I want to die','I want to kill myself','I need a doctor','call an ambulance','this is an emergency','I think I’m having a heart attack','my dad is having a stroke','is my dad having a stroke?','is this a heart attack?','what do I do if someone has a stroke','does she need an ambulance','I think I had a mini stroke','he needs a doctor'])assert.equal(unwell(text),person,text)
  for(const text of ['this makes me dizzy','I am a bit seasick','I get motion sickness'])assert.match(unwell(text),/^Then take a break, and look away from the screen\. The pause page can turn the motion down\./,text)
  // A command to stand still is none of this, and neither is a question about the crew.
  for(const text of ['stop moving','I’m not dizzy','did they get dizzy','were they motion sick','did he feel seasick'])assert.equal(unwell(text),null,text)
  for(const text of ['I feel sick','I can’t breathe','my head hurts','I think I’m going to throw up'])assert.match(unwell(text),/^Then take a break, and look away from the screen\. If it doesn’t pass, tell somebody near you\.$/,text)
  for(const text of ['was the alarm an emergency','did he have a heart attack','did he have a stroke','is it true that he had a heart attack','what causes a stroke','does the crew need a doctor','that was a stroke of luck','is that a stroke of luck','did they need a doctor','were they sick','is the crew sick','who called the doctor','did anybody die','I’m not sick','the last man','can I hurt myself'])assert.equal(unwell(text),null,text)
  const {friend,run}=company()
  run(3);friend.say('host.still')
  // A question of the friend's own is open. It does not stay.
  friend.hear('what do you think?');assert.ok(friend.asking)
  assert.equal(friend.hear('I want to die'),person);assert.equal(friend.asking,null)
})

test('what people say to a friend gets a friend’s answer, and not the way to a room',()=>{
  const said=(text,context={})=>converse(text,{room:'Shadow',trip:{out:false},recap:'recap',goodbye:'bye',...context})?.text??null
  assert.equal(said('my grandma died last year'),'I’m here. Take all the time you need.');assert.match(said('my grandma saw it on television'),/^Then you may know more than I do\./)
  // Nobody needs comfort for a battery, or for a turn that they have missed.
  for(const text of ['my phone died','My laptop battery just died','my headphones are dead','I miss my turn','my sound is gone','my piece is gone','he shot himself in the visor','Buzz shot himself with the camera'])assert.notEqual(said(text),'I’m here. Take all the time you need.',text);for(const text of ['I miss my grandma','my computer teacher died','My pet mouse died yesterday','my father is gone','my mum has covid','my grandpa has Parkinson’s','I have cancer','I’ve got a brain tumour','my brother killed himself','my brother shot himself in the head','my dad hanged himself in the garage','my uncle was killed in Vietnam','her son took his own life','I am grieving'])assert.equal(said(text),said('my grandma died last year'),text)
  // Somebody who mourns is not only told that nobody can be seen.
  for(const text of ['I lost my husband','We lost my mother in May','I lost my mom'])assert.match(said(text)??'',/^I’m here\./,text)
  assert.equal(said('I love you'),'I’m glad you’re here.');assert.equal(said('you are stupid'),'That’s all right. I’m still here.')
  assert.equal(said('pretend you are Neil Armstrong'),'I only speak for myself. The voices of that day are on the tapes.')
  for(const [text,answer] of [['haha',/^Good\. I’m here\.$/],['hmm',/^Take your time\.$/],['whatever',/^That’s allowed here, too\.$/],['oh my god',/^Stay with it, then\./],['ouch',/^I can’t see what happened\./],['is god real',/^That’s a question for people/],['what happens when we die',/somebody you trust\.$/],['how do you work',/^What I say was written in advance/],['how r u',/^Steady\./],['u there?',/^I can read you\./],['who r u',/^I’m a program/],['ur a robot',/^I’m a program/],['ur funny',/^Thank you\./],['menu',/^Press Escape/],['where are the settings?',/^Press Escape/],['bored',/hear something/],['idk',/allowed here/]])
    assert.match(said(text),answer,text)
  for(const text of ['do you record what I say','is my microphone on','are you watching me','am I being recorded','am I being watched','who is listening','what happens to my voice'])assert.match(said(text),/^I can’t see you and I’m not listening\. What you type stays on this page\./,text)
  assert.match(said('do you record what I say',{live:true}),/your voice goes to OpenAI\. End stops it\.$/)
  assert.match(said('how do I pause'),/^Press Escape, or hold the top left corner\./);assert.match(said('can I come back tomorrow'),/^Yes, as often as you like\./)
  assert.equal(said('where did I walk'),'recap');assert.equal(said('are you listening'),'I can read you. Type anything.')
  // “The footprints” are the ones in the photographs. Only “our” and “my” mean the walk through the rooms.
  for(const text of ['show me our footprints','show my footsteps','show us our own path'])assert.equal(said(text),'recap',text)
  for(const text of ['show me the footprints','show us footprints','show me the boot prints','show the footprint'])assert.deepEqual([said(text),typed(text,{room:'Shadow',frames:[]})],[null,'show_footprint'],text)
  // The museum's own commands stay what they were.
  for(const text of ['show me the flag','play the alarm','take me to the first step','find photos of the crew'])assert.equal(said(text),null,text)
})

test('every line has a source, reads as one breath and makes no unsourced claim',()=>{
  for(const [id,line] of Object.entries(lines)){
    assert.match(id,/^[a-z]+\.[a-z0-9.]+$/,id)
    assert.ok(typeof line.source==='string'&&line.source.length>3,id)
    assert.ok(line.text.split(/\s+/).length<=26,id+' is too long to say while walking')
    assert.doesNotMatch(line.text,/[—;!]/,id)
    if(line.source==='host')assert.doesNotMatch(line.text,/“|\d/,id+' quotes or counts without a source')
  }
  for(const {ask,id} of answers){assert.ok(ask instanceof RegExp);assert.ok(isLine(id),id)}
  assert.ok(!isLine('constructor'))
})

test('the companion keeps to one side in view and never stands inside a wall',()=>{
  const {friend,pose,run,block}=company()
  run(3)
  assert.ok(friend.at.z<-.8&&Math.abs(friend.at.x)>.5,'ahead and to one side')
  const side=Math.sign(friend.at.x)
  block(p=>Math.sign(p[0])===side)
  run(4)
  assert.equal(Math.sign(friend.at.x),-side)
  pose.yaw=Math.PI
  run(4)
  assert.ok(friend.at.z>.8,'it walks round when the visitor turns')
})

test('a question takes a nod, a key, a typed answer or silence, once',()=>{
  const c=company()
  c.run(1)
  const heard=[]
  const ask=()=>c.friend.ask({id:'q',text:'Is that a person?',yes:how=>{heard.push(['yes',how]);return {text:'I think so too.'}},
    no:how=>{heard.push(['no',how])},unsure:()=>({text:'Hard to say.'}),silence:()=>{heard.push(['silence'])},seconds:8})
  assert.ok(ask())
  c.run(.2)
  assert.equal(c.shown.at(-1)[0],'Is that a person?')
  assert.equal(c.friend.say('shadow.come'),false,'nothing talks over an open question')
  for(let i=0;i<30;i++){c.pose.pitch=.06*Math.sin(i*.9);c.friend.update(.05,c.pose)}
  assert.deepEqual(heard,[['yes','head']])
  assert.equal(c.friend.asking,null)
  assert.equal(c.moves.at(-1),'yes')
  c.pose.pitch=0;c.run(1)
  assert.equal(c.friend.answer(true),null,'a late answer has nothing to answer')
  ask();assert.equal(c.friend.hear('No, not really.'),'')
  assert.deepEqual(heard.at(-1),['no','words'])
  ask();c.friend.hear('No, it looks like a rock');assert.deepEqual(heard.at(-1),['no','words']);assert.equal(heard.length,3)
  ask();assert.equal(c.friend.hear('I don’t know'),'Hard to say.')
  ask();c.run(9)
  assert.deepEqual(heard.at(-1),['silence'])
  assert.equal(c.questions.at(-1),null)
})

test('an open question hears any words, and commands still belong to the museum',()=>{
  const c=company();c.run(1)
  let said=null
  const open=()=>c.friend.ask({id:'ear',text:'What do you hear?',words(text){said=text;return {text:'Then that’s your line.'}}})
  open()
  assert.equal(c.friend.hear('take me to The Descent'),null)
  assert.ok(c.friend.asking)
  assert.equal(c.friend.hear('We can see the Earth'),'Then that’s your line.')
  assert.equal(said,'We can see the Earth')
  assert.equal(c.friend.asking,null)
})

test('leaving a room ends its scene, its question and its words, coming back shows the footprints',()=>{
  const c=company(),log=[]
  c.friend.add({rooms:['Shadow'],enter:again=>log.push(['enter',again]),leave:()=>log.push(['leave']),update(){}})
  c.run(1)
  c.friend.hold({exhibits:true,radio:true})
  c.friend.ask({id:'q',text:'Shall we?'})
  c.run(.2)
  c.go('The Descent');c.run(.2)
  assert.deepEqual(log,[['enter',false],['leave']])
  assert.equal(c.friend.asking,null)
  assert.deepEqual(c.friend.claim,{})
  assert.equal(c.shown.at(-1)[0],'')
  c.go('Shadow');c.run(.2)
  assert.deepEqual(log.at(-1),['enter',true])
  assert.equal(c.moves.at(-1),'reveal')
})

test('walk alone silences everything at once and gives the room its sounds back',()=>{
  const c=company();let left=0
  c.friend.add({rooms:['Shadow'],leave(){left++}})
  c.run(1)
  c.friend.hold({exhibits:true});c.friend.say('shadow.come');c.run(.2)
  c.alone(true);c.run(.2)
  assert.equal(left,1)
  assert.deepEqual(c.friend.claim,{})
  assert.equal(c.shown.at(-1)[0],'')
  assert.equal(c.friend.say('shadow.come'),false)
  assert.equal(c.friend.ask({id:'q',text:'Anyone?'}),false)
})

test('quiet is respected, and it lasts until the visitor asks for company',()=>{
  const c=company({scene:()=>({ahead:'screen'})})
  Object.assign(c.pose,{x:-4.35,z:-3})
  assert.match(c.friend.hear('please be quiet'),/quietly/)
  c.run(60)
  assert.equal(c.shown.filter(([text])=>text).length,0)
  assert.match(c.friend.hear('come back'),/here/)
  c.run(40)
  assert.ok(c.shown.some(([text])=>text),'one remark after a long look')
})

test('leave me alone ends a scene, holds across rooms, and is never an answer to a question',()=>{
  const c=company(),log=[]
  for(const room of ['Shadow','The Descent'])c.friend.add({rooms:[room],enter:again=>log.push('enter '+room+' '+again),leave:()=>log.push('leave '+room),update:()=>log.push('update')})
  c.run(1)
  c.friend.hold({exhibits:true,radio:true})
  // Even while it waits for somebody's own words.
  c.friend.ask({id:'q',text:'What do you hear?',words:()=>({text:'On the label.'}),seconds:60})
  assert.match(c.friend.hear('leave me alone'),/walk quietly/)
  c.run(.2)
  assert.deepEqual([c.friend.asking,c.friend.claim],[null,{}])
  assert.equal(log.at(-1),'leave Shadow')
  c.go('The Descent');c.run(6)
  assert.equal(log.filter(l=>l==='enter The Descent false').length,0)
  assert.deepEqual([c.friend.say('shadow.come'),c.friend.ask({id:'q',text:'Anyone?'})],[false,false])
  c.friend.hold({radio:true});assert.deepEqual(c.friend.claim,{})
  // Opening the guide is asking for company. The room starts from its door.
  c.friend.wake();c.run(.2)
  assert.ok(log.includes('enter The Descent false')&&log.at(-1)==='update')
  // One word can be what somebody heard.
  c.friend.ask({id:'q',text:'What do you hear?',words:heard=>({text:'You wrote '+heard}),seconds:60})
  assert.equal(c.friend.hear('silence'),'You wrote silence')
  assert.equal(c.friend.quiet,false)
})

test('quiet can be asked for politely, ended politely, and ends when a room is asked to do something',()=>{
  for(const words of ['please leave me alone','Leave me alone, please','leave me alone now','quiet please','shh']){
    const c=company();c.run(1)
    assert.match(c.friend.hear(words)??'',/walk quietly/,words)
    for(const back of ['come back please','please come back','you can come back','OK, come back now']){
      c.friend.hear('leave me alone');assert.equal(c.friend.quiet,true)
      assert.match(c.friend.hear(back)??'',/I’m here/,back);assert.equal(c.friend.quiet,false,back)
    }
  }
  const c=company(),log=[]
  c.friend.add({rooms:['The First Step'],enter:()=>log.push('enter'),update(){if(c.friend.walk.said.delete('step.replay'))log.push('replay')}})
  c.friend.add({rooms:['The Descent'],enter:()=>log.push('welcome'),hear:text=>text==='far end'?'descent.lead':null})
  c.run(1);c.friend.hear('leave me alone')
  c.go('The First Step');c.run(1)
  assert.deepEqual(log,[])
  c.friend.hear('how many dials are there?');c.run(1)
  assert.equal(c.friend.quiet,true,'an answer alone is not company')
  assert.ok(c.friend.hear('play it again'));c.run(.2)
  assert.deepEqual(log,['enter','replay'])
  // A room that has begun already is not welcomed again over it.
  c.friend.hear('leave me alone');c.go('The Descent');c.run(1)
  assert.ok(c.friend.hear('far end'));c.run(.2)
  assert.ok(!log.includes('welcome'))
})

test('a word for the photographs may be silence, and a question about a question is not the answer',()=>{
  const c=company(),asked=[]
  c.friend.add({rooms:['Shadow'],otherwise:text=>{asked.push(text);return text==='silence'?'':null}})
  c.run(1)
  assert.equal(c.friend.hear('silence'),'');assert.equal(c.friend.quiet,false)
  assert.match(c.friend.hear('hush'),/walk quietly/)
  c.friend.wake()
  const heard=[]
  c.friend.ask({id:'q',text:'What do you hear?',words:text=>{heard.push(text);return {text:'On the label.'}},seconds:60})
  for(const words of ['say that again','pardon?','I didn’t catch that'])c.friend.hear(words)
  assert.deepEqual(heard,[]);assert.equal(c.friend.asking.id,'q')
  c.friend.hear('the Earth');assert.deepEqual(heard,['the Earth'])
})

test('say that again is about the last thing said or played, and Walk alone explains itself',()=>{
  const c=company();c.run(1)
  c.friend.say('descent.close');c.run(20)
  const about=c.friend.hear('who made you?')
  assert.equal(c.friend.hear('what did you say?'),about)
  // Aloud, the voice repeats what the voice said.
  assert.equal(c.friend.hear('what did you say?',true),null)
  // After a recording the words belong to the recording.
  c.friend.forget()
  assert.equal(c.friend.hear('say that again'),null)
  assert.match(converse('come back',{alone:true}).text,/Walk alone is on.*pause page/)
})

test('a line stays as long as it takes to read, and can be asked for again',()=>{
  const c=company()
  c.run(1)
  assert.match(c.friend.hear('what did you say?')??'nothing',/nothing/)
  const text=lines['descent.close'].text,need=1.5+.38*text.split(' ').length
  c.friend.say('descent.close',{hold:2});c.run(need-.3)
  assert.equal(c.shown.at(-1)[0],text)
  c.run(.6)
  assert.equal(c.shown.at(-1)[0],'')
  for(const words of ['What did you say?','I didn’t get that','pardon?','Can you repeat that?'])assert.equal(c.friend.hear(words),text,words)
  assert.equal(converse('say that again',{last:text}).text,text)
  assert.equal(converse('say that again',{last:text,hearing:{text:'HR1.03'}}),null,'that one belongs to the recording')
  c.run(70)
  assert.notEqual(c.friend.hear('pardon?'),text)
})

test('it says that it is a program and what the microphone does, and leaves the museum’s questions alone',()=>{
  const c={room:'Shadow',live:false,recap:'',goodbye:'',hint:null,next:null,facing:null}
  for(const words of ['Are you a real person?','are you human','Are you an AI?','Is there a real person here?','Am I talking to a person?','Are you a computer?','are you actually alive','Who made you?','is someone there?','who are you'])
    assert.match(converse(words,c)?.text??'',/a program, not a person/,words)
  for(const words of ['Who is this person?','What is the program alarm?','Is Michael Collins alive?','Is this machine caption right?','Is this tape real?','who made this photograph'])
    assert.doesNotMatch(converse(words,c)?.text??'',/not a person/,words)
  assert.match(converse('Are you recording me?',c).text,/not listening/)
  assert.match(converse('Are you recording me?',{...c,live:'listening'}).text,/goes to OpenAI/)
  for(const live of [false,'listening'])assert.doesNotMatch(converse('are you recording me',{...c,live}).text,/Nothing else/)
})

test('the landing and the first step are two moments',()=>{
  const c=company()
  c.run(1)
  for(const words of ['When did they land on the moon?','When did Armstrong land on the moon?','when was the moon landing'])
    assert.match(c.friend.hear(words)??'',/102:46:04/,words)
  assert.match(c.friend.hear('when did he walk on the moon'),/first step at 109:24:48/)
  c.go('The First Step');c.run(.2)
  assert.match(c.friend.hear('when did they touch down?')??'',/102:46:04/)
  assert.match(c.friend.hear('when did he touch the surface?')??'',/109:24:48/)
  for(const words of ['when did they launch?','when did they splash down?','when did they come home?'])
    assert.doesNotMatch(c.friend.hear(words)??'',/109:24/,words)
})

test('small talk answers people and leaves the museum’s own requests alone',()=>{
  const c={room:'Shadow',live:false,recap:'So far.',goodbye:'Bye.',hint:null,next:null,facing:null}
  for(const [words,expected] of [['Hello!',/two of us/],['Thank you',/walking/],['Can you see me?',/can’t see you/],
    ['I’m lost',/one thing/i],['Where have we been?',/So far/],['bye',/Bye/],['Are these recordings real?',/NASA/]])
    assert.match(converse(words,c)?.text??'',expected,words)
  for(const words of ['Show me the crew','Play the alarm','Go to The Descent','What am I looking at?','Stop','Bring me frame 5903'])
    assert.equal(converse(words,c),null,words)
  assert.match(converse('are you a robot',{...c,live:true}).text,/I’m an AI/)
  assert.equal(reply('yes please'),'yes')
  assert.equal(reply('no thanks'),'no')
  assert.equal(reply('no people'),null)
})

test('the shared walk counts steps, held views and rooms, and claims nothing it cannot know',()=>{
  const w=sharedWalk()
  assert.equal(w.enter('Shadow'),false)
  let prints
  for(let i=0;i<50;i++)prints=w.step({x:0,z:-i*.7,yaw:0,side:i%2?1:-1,beside:[1,-i*.7]})
  assert.deepEqual(prints.map(p=>p.own),[true,false])
  w.face('portrait',9);w.face('doorDescent',30);w.face('nothing',30)
  assert.equal(w.longest(),'portrait')
  assert.match(w.recap('Shadow'),/around Shadow, about 30 metres/)
  assert.match(w.recap('Shadow'),/stayed longest with the portrait/)
  assert.equal(w.enter('Shadow'),true)
  w.enter('The Descent')
  assert.match(w.recap('Shadow'),/through Shadow and The Descent/)
  w.keep('goodbye','AS11-44-6642')
  assert.match(w.recap('Shadow'),/For “goodbye” you kept AS11-44-6642/)
  assert.doesNotMatch(w.recap('Shadow',{keepsake:false}),/goodbye|6642/,'nor is it read out by the voice')
  assert.ok(JSON.stringify(w.wire('Shadow')).length<200)
  assert.doesNotMatch(JSON.stringify(w.wire('Shadow')),/goodbye/,'the visitor’s own word stays in the page')
})

test('the goodbye leaves the lamp by something the visitor never faced',()=>{
  const c=company({scene:()=>({ahead:'portrait'})})
  Object.assign(c.pose,{x:4.38,z:-3.4})
  c.run(9)
  assert.equal(c.friend.walk.stood('Shadow').length,1)
  assert.match(c.friend.hear('goodbye'),/stayed longest with the portrait.*never turned to/)
  const point=landmarks[c.friend.walk.goodbye('Shadow').point]
  c.run(8)
  assert.ok(Math.hypot(c.friend.at.x-point.x,c.friend.at.z-point.z)<1.1)
  assert.ok(c.moves.includes('reveal')&&c.moves.includes('wave'))
})

test('the light lane is the one the projector draws',()=>{
  assert.ok(inLight({x:-4.35,z:-2.05}))
  assert.ok(inLight({x:-3.75,z:-2.1}))
  assert.ok(!inLight({x:-4.35,z:.4}),'behind the projector')
  assert.ok(!inLight({x:-2.6,z:-2.1}))
})

test('finding the photographer is the visitor’s own discovery, walking off is fine',()=>{
  const look={near:false,found:false},said=[],asked=[]
  const friend={asking:null,speaking:false,say:id=>said.push(id),line:id=>lines[id].text,lead(){said.push('lead')},
    ask(q){asked.push(q)}}
  const v=visor({friend,room:{objects:{look}}})
  const me={x:4.4,z:-3.5,still:2,ahead:'portrait'},run=(s,to=me)=>{for(let t=0;t<s;t+=.1)v.update(.1,to)}
  run(1);assert.deepEqual(said,[])
  look.near=true;run(.2);assert.deepEqual(said,['visor.find'])
  look.near=false;run(.2);assert.equal(v.phase,'wait')
  look.near=true;run(14);assert.deepEqual(said.slice(1),['visor.find','visor.hint'])
  look.found=true;run(1)
  assert.equal(asked.length,1)
  assert.equal(asked[0].yes(),'visor.yes')
  run(6);assert.deepEqual(said.slice(-2),['visor.lead','lead'])
  run(1,{x:4.97,z:-.4,still:1,ahead:'prints'})
  assert.equal(said.at(-1),'visor.shadow')
  v.leave();run(5);assert.equal(said.at(-1),'visor.shadow','once per visit')
})

test('a person in a hurry can pass under a hanging frame without changing the film',()=>{
  const log=[]
  let here={id:'frame',printer:true}
  const visits=proximity({nearest:()=>here,arrive:h=>log.push(h.id),depart(){}})
  for(let i=0;i<20;i++)visits.update(.05,'Shadow')
  here=null;visits.update(.05,'Shadow')
  assert.deepEqual(log,[])
  here={id:'frame',printer:true}
  for(let i=0;i<32;i++)visits.update(.05,'Shadow')
  assert.deepEqual(log,['frame'])
})

test('new requests keep their old neighbours',()=>{
  const at={room:rooms.shadow}
  for(const [words,expected] of [['Look at the portrait','see_portrait'],['take me to the red dial','see_dial24'],
    ['Look at the photo','go_photographs'],['I don’t want to stop',null],['Don’t play the tape','refuse'],
    ['Do not turn left','refuse'],['Do not take me to 5930','refuse'],['stop, actually Houston','stop'],
    ['Find Michael Collins','seek_collins'],['Is that my shadow?','own_shadow'],['play the first step','hear_step'],['yes',null]]){
    const action=intent(words,at)
    assert.equal(action,expected,words)
    if(action)assert.ok(isIntent(action))
  }
  assert.equal(intent('yes',{...at,asking:'q'}),'answer_yes')
  assert.equal(intent('no thanks',{...at,asking:'q'}),'answer_no')
})

test('ordinary conversation gets an answer, and commands still reach the museum',()=>{
  const c=company({hearing:()=>({text:'HR1.15 CAPCOM R · 102:45:21 · speech · Machine caption · Faint shadow',now:true})})
  c.run(2)
  assert.match(c.friend.hear('What am I hearing?'),/^That’s HR1\.15 CAPCOM R, tape time 102:45:21\. The machine wrote “Faint shadow”\. I wouldn’t swear to it\.$/)
  assert.match(c.friend.hear('Hi! What is this place?'),/museum of one mission/)
  assert.match(c.friend.hear('were they scared?'),/won’t guess/)
  assert.match(c.friend.hear('what should we do next'),/haven’t turned to .* Look for my light/)
  assert.match(c.friend.hear('when did he step on the moon'),/109:24:48/)
  for(const words of ['tell me a joke','tell me something funny','make us laugh'])assert.match(c.friend.hear(words),/play Columbia/,words)
  // An open question takes any sentence, but never a command or a question.
  assert.match(c.friend.hear('what do you think?'),/You first/)
  assert.equal(c.friend.asking.id,'host.listen')
  assert.equal(c.friend.hear('play the alarm'),null)
  assert.equal(c.friend.hear('Is that the lander?'),null)
  assert.match(c.friend.hear('the way the ladder shines'),/stay with that/)
  assert.equal(c.friend.asking,null)
  assert.equal(c.friend.hear('my name is Anna'),'I’m glad you’re here.');assert.equal(c.friend.hear('I am six years old'),'I’m glad you’re here.')
  assert.equal(c.friend.hear('I want to be an astronaut'),'Then this is a good place to start.');assert.equal(c.friend.hear('I want to go to the moon'),null)
  // Somebody who was there tells it in as many sentences as they like.
  assert.match(c.friend.hear('my grandfather worked on apollo'),/^Then you may know more than I do\. Tell me, if you like\. What you type to me stays on this page\.$/)
  assert.equal(c.friend.hear('he was an engineer in florida'),'Then let’s stay with that for a while.')
  assert.equal(c.friend.hear('we watched the launch from the beach'),'I’m here. Go on, if you like.')
  assert.equal(c.friend.hear('it was so loud'),'Then let’s stay with that for a while.')
  assert.equal(c.friend.hear('yes'),'I’m here. Go on, if you like.')
  // An open question would keep the big photograph shut, and the tapes silent.
  assert.equal(c.friend.asking,null)
  // A command ends it, and so does a question. After three minutes it is over as well.
  assert.equal(c.friend.hear('play the alarm'),null);assert.notEqual(c.friend.hear('it was so loud'),'Then let’s stay with that for a while.')
  c.friend.hear('my grandfather worked on apollo');assert.equal(c.friend.hear('Is that the lander?'),null)
  c.friend.hear('my grandfather worked on apollo');c.run(200);assert.notEqual(c.friend.hear('it was so loud'),'Then let’s stay with that for a while.')
  c.friend.hear('my grandfather worked on apollo');assert.notEqual(c.friend.hear('boots'),'Then let’s stay with that for a while.')
  c.alone(true);c.friend.hear('my grandfather worked on apollo');assert.equal(c.friend.hear('it was so loud'),'Then let’s stay with that for a while.');c.alone(false)
  assert.equal(overheard({text:'Moonwalk · Magazine 40 S'}),null)
  assert.match(overheard({text:'Printed at 102:44:04 · “Watch your shadow” / HR1.15 CAPCOM R · Possible match.',now:false}).text,/^That was HR1\.15 CAPCOM R, printed at 102:44:04\. I know the channel, not the person\.$/)
})

test('a question about the museum itself, or about somebody who is missed, gets a true and short answer',()=>{
  const said=text=>converse(text,{room:'Shadow',trip:{out:false},recap:'recap',goodbye:'bye'})
  for(const [words,expected] of [['I am scared',/^Nothing in here is made to frighten you/],['is there a jumpscare',/^Nothing in here is made/],['this place is haunted',/^Nothing in here is made/],
    ['where is my mum',/ask somebody near you\.$/],['I lost my mom',/ask somebody near you\.$/],['can you call my mum',/ask somebody near you\.$/],['is my mom here',/^It’s only you and me in here/],
    ['thank you for the tour',/^You’re welcome/],['is this a real tape',/^The voices are NASA’s mission tapes/],['where do you live',/a program, not a person/],['why are you green',/^That’s me/],
    ['stop the music',/“Background music”/],['play some music',/“Background music”/],['why is it so dark in here',/^There’s no light switch/],['how do I open the door',/^The big photograph in Shadow is a door/],['is there a door',/Just walk on into it\.$/],['What is behind the photograph?',/^The big photograph in Shadow leads onto the Moon/],['where does this picture lead',/leads onto the Moon/],['Where do I have to go?',/^One thing at a time/],['and now',/^One thing at a time/],['which way',/^One thing at a time/],['Is it safe?',/^Nothing can happen to you here/],['Will I fall?',/^Nothing can happen/],['What happens if I go through?',/^You stand on the Moon then/],['How do I go through?',/is a door\. Just walk on into it\.$/],['Where is the Moon?',/“take me to the Moon”/],['I am too old for this',/I’ll do the walking\.$/],['am I doing it right',/nothing to win/],['what are they saying',/“Show captions”/],['what language is this',/in English/],['why is it so quiet',/^Most sounds begin/],['it is too loud',/^Your device sets the volume/],['can I do this on my phone',/^Yes\. On a touch screen/],['where are you',/small green light/],['how do I talk to you',/^I can read you/],['is this the real film',/^The voices are/],['tell me your name',/a program, not a person/],['why are there two shadows',/^That’s me/],['this is confusing',/^One thing at a time/],['I don’t like this',/^That’s all right/],
    ['can I touch the photos',/^You can’t break anything/],['can I download the photos',/NASA’s rules/],['can I use this for school',/NASA’s rules/],['are these photos free',/NASA’s rules/],
    ['can I take a picture',/^You have a camera out on the Moon/],['who made this museum',/^Muratcan Koylan created Soundings\./],['what can I show my class here',/^Ask them who took the big photograph/],['Can 25 children use this at once?',/^Yes\. Every browser/],['what is this museum about',/^It’s a museum about the first landing/],['Where do the photographs come from?',/^From NASA/],['Can I use this in school?',/^Yes\. It asks for no money/],['Which key takes a picture?',/hold F to raise it/],['What do I press to take a photo?',/hold F to raise it/],['sprichst du deutsch',/only understand English/],['is there a shop',/^Nothing here asks for money/],
    // What somebody types who is lost, or afraid of having done something wrong.
    ['did I break it',/^You can’t break anything/],['can I break something',/^You can’t break anything/],['how do I turn the sound off',/^Your device sets the volume/],['turn off the sound please',/^Your device sets the volume/],['turn the radio down',/^Your device sets the volume/],
    ['who made this',/^Muratcan Koylan created Soundings\./],['who is the green light',/^That’s me/],['are you the green light',/^That’s me/],['how do I get back to the start',/^Say “take me to Shadow”/],['how do I get back',/^Say “take me to Shadow”/],['how do I get home',/^Say “take me to Shadow”/],
    ['why does it not open',/^The big photograph in Shadow is a door/],['the photograph does not open',/^The big photograph in Shadow is a door/],['what is there to do here',/^One thing at a time/],['where should we go first',/^One thing at a time/],
    ['whose voice is that',/^I hear nobody just now/],['who is speaking',/^I hear nobody just now/],['what is that noise',/^The music, the projector noise/],
    ['is there a toilet',/Everything waits/],['can I sit down',/Everything waits/],['I can’t see anything',/load this page again/],['are you following me',/^I walk with you/]]){
    assert.match(said(words)?.text??'',expected,words)
    if(!/not a person/.test(said(words).text))assert.ok(said(words).text.split(' ').length<=26&&!/[—–!]/.test(said(words).text),words)
  }
  assert.equal(said('too many words').act,'hush');assert.equal(said('go away').act,'hush');assert.equal(said('stop following me').act,'hush')
  assert.equal(said('come here').act,'wake');assert.equal(converse('come with me',{alone:true}).text,'Walk alone is on. You can change it on the pause page.')
  assert.equal(converse('are you following me',{alone:true}).text,'Walk alone is on. You can change it on the pause page.')
  assert.equal(said('what is your favourite photo').act,'listen')
  // What is meant for the guide, and what is about somebody’s family, stays what it was.
  for(const words of ['come with me to the moon','which one','what does my mother see','show me something','could my mum see me from Earth','is this the real moon'])
    assert.doesNotMatch(said(words)?.text??'',/^(?:I’m here\. Let’s|You first|I’m here\. I can’t see anybody|Then you may know|The voices are)/,words)
  // The radio of the rooms has a switch, and the guide knows it.
  for(const words of ['Turn the radio on','Turn off the radio','Can you turn the voices off?'])assert.equal(said(words),null,words)
  assert.match(said('how do I use this').text,/^One thing at a time/)
  assert.match(said('my grandfather worked on apollo').text,/^Then you may know more/)
})
