import test from 'node:test'
import assert from 'node:assert/strict'
import {abroad,reply} from '../walk/guide-abroad.js'
import {LIFTOFF,hours,spots,things,outsideActions,checkLook,stands,outside} from '../walk/guide-outside.js'
import {isLine,lines} from '../walk/friend-lines.js'

// A stand-in for what walk/moon/scenes.js tells and does. The visitor stands in
// the middle and faces north. Every spot has one place.
const spotsAt={flag:[-7.6,-6.7],ladder:[-3.4,.8],seismometer:[.2,28.3],reflector:[-2.2,21.2],television:[-15.7,-19.2],'solar-wind':[-3.9,-8],
  plaque:[-3.5,.8],'jettison-bag':[-1.1,2],bell:[2.4,2.6],'core-tube':[-3.4,-7],strip:[1.6,22.7],'television-table':[-2.4,-1.3]}
function moonscape(rest={}){
  let clock=hours.door.t
  const done=[],order=Object.keys(hours)
  const place={
    way:1.3,tape:false,done,
    // In Eagle, before the first hour on the ground, there is no hour: see scenes.js.
    look:()=>({hour:order.slice(1).findLast(h=>hours[h].t<=clock+5)??null,clock,near:null,match:null,metres:4,holding:false,done:2}),
    where(id){const at=spotsAt[id];return at&&stands(id,clock)?{metres:Math.hypot(...at),turn:Math.atan2(at[0],-at[1])}:null},
    turn(id){done.push('turn '+id);clock=hours[id].t;return true},
    step(n){done.push('step '+n);const i=order.findLastIndex(h=>hours[h].t<=clock+5);clock=hours[order[Math.max(0,Math.min(order.length-1,i+n))]].t},
    list:()=>'Done outside: jump (3.1 s), see what a camera saw (2 of 14). Still open: take pictures yourself, look closely at six things (2 of 6), throw a stone, shake the seismometer, call the Earth.',
    find(text){done.push('find '+text)},
    get clock(){return clock},set clock(t){clock=t},...rest
  }
  return place
}
function radio(rest={},options={}){
  let t=100
  const place=moonscape(rest),said=[],captions=[],receipts=[],observed=[],recorded=[],floors=[]
  const live={ready:true,receipt:(seq,state,text)=>receipts.push({seq,state,text,at:t}),observe:()=>observed.push(t)}
  const friend=abroad({floor:{abroad:line=>floors.push(line),hush(){floors.push('hush')}},ctx:null,say:text=>said.push([t,text]),
    caption:(text,who='friend')=>captions.push([t,who,text]),link:()=>options.voice?live:null,record:(...a)=>recorded.push(a),now:()=>t,...options})
  const pass=(seconds,rate=60)=>{const from=t;for(let i=1;i<=Math.round(seconds*rate);i++){t=from+i/rate;friend.update()}}
  return {place,friend,said,captions,receipts,observed,recorded,floors,pass,get t(){return t},texts:()=>said.map(([,text])=>text)}
}
const look=place=>checkLook(place.look())

test('every action of the closed list has a short honest answer, at every hour and wherever somebody stands',()=>{
  let n=0
  for(const id of Object.keys(hours))for(const where of [true,false])for(const near of [null,...Object.keys(spots)].filter((_,i)=>i%7===0)){
    const place=moonscape(where?{}:{where:()=>null,list:()=>'',find:undefined})
    place.clock=hours[id].t+(near?700:20)
    for(const action of [...outsideActions,'search_moon'])for(const touch of [false,true]){
      const {text,offer,act}=reply(action,{place,look:{...look(place),near},touch})
      n++
      assert(text.length>4&&text.length<=420,action+' '+text.length)
      assert.doesNotMatch(text,action==='done'?/undefined|NaN/:/undefined|null|NaN|[—–!]|\d\.\d{3}|'| \.|\.\.|\(/,action+': '+text)
      assert.match(text,/^(?:[A-Z“\d])/,action);assert.match(text,/[.?”]$/,action+': '+text)
      if(offer)assert(outsideActions.includes(offer)&&/\?$/.test(text),action+' offers '+offer+': '+text)
      if(act)assert(/^(?:hour|find|search)_|^(?:later|earlier|again|home)$/.test(action),action+' does something')
    }
  }
  assert(n>5000)
})

test('where it is: metres and side, and the truth when it is not there',()=>{
  const place=moonscape(),ask=action=>reply(action,{place,look:look(place)})
  assert.equal(ask('where_flag').text,'The flag is 10 metres away, to your left.')
  place.clock=hours.wish.t
  assert.equal(ask('where_seismometer').text,'The seismometer is 28 metres away, behind you.')
  assert.equal(ask('where_crater').text,'The crater in the east is sixty metres east of Eagle, toward the Sun.','no distance while nobody can measure it')
  assert.match(ask('where_way').text,/^The photograph that leads home is beside Eagle\. Walk into it/)
  place.clock=hours.landed.t
  assert.deepEqual(ask('where_flag'),{text:'The flag isn’t there at this hour. It stood there from 110:09 on. Shall I turn the clock to 110:10?',offer:'hour_flag'})
  const early=moonscape();early.clock=hours.step.t
  assert.deepEqual(reply('where_plaque',{place:early,look:look(early)}),
    {text:'The plaque is still under its cover at this hour. The cover came off at 109:52. Shall I turn the clock to 109:57?',offer:'hour_camera'})
  assert.deepEqual(ask('where_core'),{text:'The core tube isn’t there at this hour. It stood there from 111:14 to 111:15. None of the hours on the clock shows it.'})
  assert.match(ask('where_television').text,/isn’t there at this hour/)
  // Asked to show it, the friend turns the clock. Asked to lead, it can only talk.
  const shown=ask('find_mirror');assert.equal(shown.text,'111:24, the wish for one jump. The mirror for lasers is there now, 21 metres south of Eagle.')
  shown.act();assert.deepEqual(place.done,['turn wish'])
  assert.match(ask('lead_mirror').text,/^You walk alone out there\. I can only talk\. The mirror for lasers is 21 metres away, behind you\.$/)
  assert.equal(ask('lead_mirror').act,undefined)
})

test('the crater and the way back get their distance as soon as the place knows them',()=>{
  const place=moonscape({where:id=>({crater:{metres:61.7,turn:1.5},'way-back':{metres:1.2,turn:3}})[id]??null}),ask=action=>reply(action,{place,look:look(place)})
  assert.equal(ask('where_crater').text,'The crater in the east is 62 metres away, to your right.')
  assert.match(ask('where_way').text,/^The photograph that leads home is right behind you\. Walk into it/)
})

test('what lies before the eyes: the thing, the frame, or the nearest mark',()=>{
  const place=moonscape(),see=rest=>reply('near',{place,look:{...look(place),...rest}}).text
  assert.match(see({near:'flag-pole'}),/^That’s the pole of the flag\. The rod along the top/)
  assert.match(see({near:'bell'}),/^The ground under the engine\. It left no crater/)
  assert.equal(see({match:'as11-40-5872'}),'You see what the camera saw for AS11-40-5872 at about 110:04, laid over the place itself.')
  // “When was this taken?” is about the photograph that is up, and otherwise about the one they came through.
  const when=match=>reply('when_door',{place,look:{...place.look(),match}})
  assert.deepEqual(when('as11-40-5872'),{text:'AS11-40-5872 was taken at about 110:04. The big photograph in Shadow is from about 110:43.'})
  for(const id of [null,'as11-40-5903'])assert.match(when(id).text,/^Frame 5903 was taken at about 110:43\./)
  assert.equal(see({}),'I have no note about what is in front of you. The nearest thing I know is the bag of rubbish, 2 metres away, behind you.')
  assert.match(reply('around',{place,look:look(place)}).text,/^The bag of rubbish, 2 metres behind you\. The ladder, 3 metres to your left\. Eagle, 4 metres to your right\.$/)
  assert.match(reply('side_left',{place,look:look(place)}).text,/^The ladder, 3 metres away\. And farther off /)
})

test('hours turn once, a clock at its end says so, and the list is read as it stands',()=>{
  const place=moonscape(),ask=(action,rest)=>reply(action,{place,look:look(place),...rest})
  assert.match(ask('hour_step').text,/^109:23, the first step\. Find the ladder, and listen\.$/)
  assert.match(ask('hour_door').text,/^You’re there already\./);assert.equal(ask('hour_door').act,undefined)
  place.clock=hours.before.t;assert.equal(ask('later').text,'That’s the last hour on the clock.');assert.equal(ask('next').offer,undefined)
  place.clock=hours.landed.t;assert.match(ask('earlier').text,/^102:42, the last minutes of the landing\. You’ll stand at Eagle’s left window/)
  assert.equal(ask('next').offer,'later')
  assert.equal(ask('done').text,'Ticked off so far: jump (3.1 s), see what a camera saw (2 of 14).')
  assert.equal(ask('todo').text,'You could take pictures yourself, look closely at six things or throw a stone. Or just stand there for a while.')
  assert.equal(ask('todo',{seen:1}).text,'You could shake the seismometer, call the Earth or take pictures yourself. Or just stand there for a while.')
  assert.equal(ask('time').text,'The mission clock says 102:50. In Houston it’s 3:22 in the afternoon, 20 July 1969.')
})

test('on the way down in Eagle the friend answers questions, and does not pretend to help',()=>{
  const place=moonscape();place.clock=hours.coming.t+90
  const ask=(action,rest)=>reply(action,{place,look:look(place),...rest}),seated=/^You’re in Eagle now, on the way down\. I can’t help you fly, because my words come 2\.6 seconds late\. The key \] takes you outside\.$/
  for(const action of ['near','where_ladder','lead_flag','find_seismometer','around','side_left','hour_step','later','earlier','next','now','todo','search_moon']){
    assert.match(ask(action).text,seated,action);assert.equal(ask(action).act,undefined,action)
  }
  assert.match(ask('now',{touch:true}).text,/The arrow after the clock takes you outside\.$/)
  assert.match(ask('when_landed').text,/^Eagle landed at 102:45:40\./);assert.match(ask('tell_black').text,/^A blue sky/);assert.match(ask('about_hatch').text,/^A door/)
  assert.equal(ask('time').text,'The mission clock says 102:44. In Houston it’s 3:16 in the afternoon, 20 July 1969.')
  ask('home').act?.();assert.deepEqual(place.done,[],'there is nothing to do but talk')
})

test('typed words stand there at once, and the answer needs twice the way',()=>{
  const {friend,place,said,captions,pass,t}=radio()
  friend.open(place);pass(5);said.length=captions.length=0
  friend.ask('Show me the first step')
  assert.deepEqual(captions,[[t+5,'you','Show me the first step']])
  assert.deepEqual(said.map(([,text])=>text),['On its way, 1.3 s. The answer needs as long again.'])
  pass(2.55);assert.equal(said.length,1);assert.deepEqual(place.done,[],'the clock waits for the answer as well')
  pass(.1);assert.equal(said[1][1],'109:23, the first step. Find the ladder, and listen.')
  assert(Math.abs(said[1][0]-said[0][0]-2.6)<.02);assert.deepEqual(place.done,['turn step'])
  friend.ask('and the flag?');assert.equal(said.at(-1)[1],'On its way, 1.3 s.','the long version once')
})

test('two questions in a row are answered one after the other, and each can be read',()=>{
  const {friend,place,said,pass}=radio()
  friend.open(place);pass(5);said.length=0
  friend.ask('where is the flag');pass(.3);friend.ask('why is the sky black');pass(6)
  const answers=said.filter(([,text])=>!text.startsWith('On its way'))
  assert.match(answers[0][1],/^The flag is/);assert.match(answers[1][1],/^A blue sky/)
  assert(answers[1][0]-answers[0][0]>=1.59)
})

test('two orders for the clock count on from each other, and do what they say',()=>{
  const {friend,place,said,pass}=radio()
  friend.open(place);place.clock=hours.step.t;pass(5);said.length=0
  friend.ask('later');pass(.5);friend.ask('later');pass(6)
  assert.deepEqual(said.filter(([,text])=>/^1/.test(text)).map(([,text])=>text.slice(0,6)),['109:57','110:10']);assert.deepEqual(place.done,['turn camera','turn flag'])
  // Somebody turns the clock by hand while the words are under way.
  friend.ask('earlier');pass(1);place.clock=hours.inside.t;pass(3)
  assert.match(said.at(-1)[1],/^111:24/);assert.equal(place.done.at(-1),'turn wish')
  friend.ask('where is the core tube');pass(1);place.clock=hours.door.t;pass(3);assert.match(said.at(-1)[1],/^The core tube isn’t there at this hour\./)
})

test('the question keeps what was looked at, the answer knows where it is by now',()=>{
  const {friend,place,said,pass}=radio()
  friend.open(place);pass(5)
  const at=place.look
  place.look=()=>({...at(),near:'flag'});friend.ask('what am I looking at?')
  place.look=()=>({...at(),near:'ladder'});pass(3)
  assert.match(said.at(-1)[1],/^That’s the flag\./)
})

test('a yes takes the offer that has arrived, and never one that is still on its way',()=>{
  const {friend,place,texts,pass}=radio()
  friend.open(place);place.clock=hours.landed.t;pass(5)
  friend.ask('where is the flag?');friend.ask('yes');pass(6)
  assert.deepEqual(place.done,[],'the visitor could not know the offer yet');assert.equal(texts().at(-1),'Good. I’m here.')
  friend.ask('where is the flag?');pass(3);assert.equal(friend.view().offer,'hour_flag')
  friend.ask('yes');pass(3);assert.deepEqual(place.done,['turn flag'])
  assert.equal(friend.view().offer,undefined)
})

test('nothing is ever left without an answer',()=>{
  const {friend,place,texts,pass}=radio()
  friend.open(place);pass(5)
  for(const text of ['purple monkey dishwasher','asdf','🙂']){friend.ask(text);pass(4)}
  const [a,b,c]=texts().filter(text=>/catch|sure what/.test(text))
  assert.match(a,/^I didn’t catch that/);assert.match(b,/^I’m not sure what you mean/);assert.equal(c,a)
  // A question was heard well enough. It only has no answer.
  friend.ask('where is the flag');pass(4)
  for(const text of ['what did they eat','are there aliens?']){friend.ask(text);pass(4)}
  assert.deepEqual(texts().slice(-2).concat(texts().filter(text=>/^I don’t know that/.test(text))).filter((text,i,all)=>/know that/.test(text)&&all.indexOf(text)===i),
    ['I don’t know that either. Try “Where is the flag?” or “Show me the first step.”','I don’t know that one. Ask me about something you see, an hour, or the way home.'])
})

test('a conversation can go on about the same thing, for a minute',()=>{
  const {friend,place,texts,pass}=radio()
  friend.open(place);pass(5);place.clock=hours.wish.t
  friend.ask('what is the seismometer');pass(4);assert.match(texts().at(-1),/^It could feel a footstep/)
  friend.ask('where is it?');pass(4);assert.equal(texts().at(-1),'The seismometer is 28 metres away, behind you.')
  friend.ask('take me there');pass(4);assert.equal(texts().at(-1),'You walk alone out there. I can only talk. The seismometer is 28 metres away, behind you.')
  pass(70);friend.ask('take me there');pass(4);assert.equal(texts().at(-1),'You walk alone out there. I can only talk.','too long ago to be sure')
  // What they look at counts as named, and a new walk begins without a name.
  const look=place.look;place.look=()=>({...look(),near:'ladder'})
  friend.ask('what is this');pass(4);friend.ask('where is it');pass(4);assert.match(texts().at(-1),/^The ladder is /)
  friend.back();friend.open(place);pass(5);friend.ask('where is it');pass(4);assert.match(texts().at(-1),/^I don’t know that/)
})

test('an hour can begin again, and its tape with it',()=>{
  const {friend,place,texts,pass}=radio()
  friend.open(place);pass(5);place.clock=hours.step.t+200
  friend.ask('play it again');pass(1);assert.deepEqual(place.done,[],'not before the answer is there')
  pass(3);assert.equal(texts().at(-1),'Once more. 109:23, the first step. Find the ladder, and listen.');assert.equal(place.done.length,1)
  assert(place.done[0].includes('step'))
})

test('nobody stands there, but the friend knows where the two of them were at this second',()=>{
  const at={armstrong:[-7.1,-7.6],aldrin:[1,-1]},out={}
  const place=moonscape(),where=place.where;place.where=id=>at[id]?out[id]?{metres:Math.hypot(...at[id]),turn:Math.atan2(at[id][0],-at[id][1])}:null:where(id)
  const ask=action=>reply(action,{place,look:look(place)})
  place.clock=hours.washington.t;out.armstrong=out.aldrin=true
  assert.equal(ask('where_neil').text,'At this second Neil Armstrong was about 10 metres from you, to your left. Nobody draws him, but look there and you can read what he did.')
  assert.equal(ask('where_buzz').text,'At this second Buzz Aldrin was right beside you. Nobody draws him, but look there and you can read what he did.')
  assert.equal(ask('lead_neil').text,'You walk alone out there. I can only talk. At this second Neil Armstrong was about 10 metres from you, to your left. Nobody draws him, but look there and you can read what he did.')
  // From farther away nobody can read his label.
  at.armstrong=[58,11];assert.equal(ask('where_neil').text,'At this second Neil Armstrong was about 59 metres from you, to your right. Nobody draws him. Look for his prints.');at.armstrong=[-7.1,-7.6]
  assert.match(ask('tell_alone').text,/^Nobody stands out there\. .* At this second Neil Armstrong was about 10 metres from you, to your left, and Buzz Aldrin right beside you\.$/)
  assert(!ask('find_neil').act,'nobody is shown, so the clock stays');assert.doesNotMatch(ask('about_neil').text,/this hour/)
  // The part of the Moon that knows it can be missing. The clock is right already.
  out.armstrong=false;assert.deepEqual(ask('where_neil'),{text:'I can’t tell you where Neil Armstrong was at this second.'});out.armstrong=true
  // Before he came out, after he went in, and after both had left.
  out.aldrin=false;place.clock=hours.step.t
  assert.deepEqual(ask('where_buzz'),{text:'Buzz Aldrin is still inside Eagle at this hour. Shall I turn the clock to 109:57?',offer:'hour_camera'})
  out.armstrong=false;place.clock=hours.inside.t+600
  assert.deepEqual(ask('find_buzz'),{text:'Buzz Aldrin is back inside Eagle at this hour. Shall I turn the clock to 109:57?',offer:'hour_camera'})
  place.clock=LIFTOFF+20;assert.equal(ask('where_neil').text,'Neil Armstrong has left with Eagle. Shall I turn the clock to 109:23?')
  assert.equal(ask('when_neil').text,'He was outside from 109:19 to 111:38.')
  assert.equal(ask('tell_alone').text,'Nobody stands out there. The people of that day are in the photographs, the footprints and the voices.')
  // Their label is what the eyes rest on.
  assert.equal(reply('near',{place,look:{...look(place),near:'aldrin'}}).text,'The place where Buzz Aldrin was at this second. Nobody draws him here. His prints come at the second in which he made them.')
})

test('coming home while words are in the air: the answer is read at once, an order is dropped',()=>{
  const {friend,place,texts,pass,floors}=radio()
  friend.open(place);pass(5)
  friend.ask('why is the sky black?');pass(1);friend.back()
  assert.match(texts().at(-1),/^You came home before my answer did\. A blue sky is air/)
  friend.open(place);pass(5);friend.ask('show me the first step');pass(1);friend.back()
  assert.equal(texts().at(-1),'You came home before my answer did.');assert.deepEqual(place.done,[],'nobody is out there to turn the clock for')
  pass(5);assert.deepEqual(place.done,[]);assert.equal(texts().at(-1),'You came home before my answer did.')
  // Nobody at home is offered a turn of the clock, or told which key jumps.
  friend.open(place);pass(5);friend.ask('what did he say');pass(1);friend.back()
  assert.match(texts().at(-1),/^You came home before my answer did\. “That’s one small step .* without an “a”\.$/)
  friend.open(place);pass(5);friend.ask('how do I jump higher');friend.ask('how do I walk');pass(1);friend.back()
  assert.match(texts().at(-1),/^You came home before my answer did\. About two metres at best/)
  for(const text of ['how do I walk','tell me a joke','where is the Earth','are you there','go on','where am I','where is everybody','how far can I go','which hours are there','where is north']){
    friend.open(place);pass(5);friend.ask(text);pass(1);friend.back();assert.equal(texts().at(-1),'You came home before my answer did.',text)
  }
  friend.open(place);pass(5);friend.back();assert.equal(texts().at(-1),'You’re home again. My words don’t have to travel now.')
  // The plaque was covered then. At home that does not matter any more.
  friend.open(place);pass(5);place.clock=hours.step.t;friend.ask('tell me about the plaque');pass(4);assert.match(texts().at(-1),/ You won’t see it at this hour\.$/)
  friend.ask('tell me about the plaque');pass(1);friend.back();assert.match(texts().at(-1),/^You came home before my answer did\. Here men .* that we have\.$/)
  // The lamp greets whoever does not walk alone. One hello is enough.
  const two=radio({},{company:()=>true});two.friend.open(two.place);two.pass(5);two.friend.back();assert.equal(two.texts().at(-1),'My words don’t have to travel now.')
  assert.deepEqual(floors.filter(f=>f===null).length>=3,true)
})

test('“bring me home” takes the way of the words first',()=>{
  let home=0
  const {friend,place,texts,pass}=radio({},{home:()=>{home++;friend.back()}})
  friend.open(place);pass(5);friend.ask('I want to go back');pass(2.5);assert.equal(home,0)
  pass(.2);assert.equal(home,1);assert.equal(texts().at(-1),'You’re home again. My words don’t have to travel now.')
  // Without a way to do it the friend says so.
  const lost=radio();lost.friend.open(lost.place);lost.pass(5);lost.friend.ask('bring me home');lost.pass(3)
  assert.match(lost.texts().at(-1),/^I can’t fetch you from here\. Walk into the photograph beside Eagle\.$/)
})

test('a spoken action is answered at once for the voice, and done when its words arrive',()=>{
  const {friend,place,receipts,said,pass}=radio({},{voice:true})
  friend.open(place);pass(5);said.length=0
  friend.execute('hour_flag',7)
  assert.deepEqual(receipts.map(({seq,state,text})=>[seq,state,text]),[[7,'answer','110:10, the flag. It’s up, a short walk from the ladder.']])
  pass(2.5);assert.deepEqual(place.done,[]);assert.equal(said.length,0)
  pass(.2);assert.deepEqual(place.done,['turn flag']);assert.equal(said[0][1],receipts[0].text)
  for(const wrong of ['go_step','constructor','hour_moon','',null,'search_<b>'])friend.execute(wrong,8)
  assert(receipts.slice(1).every(r=>r.state==='cancelled'));assert.equal(receipts.length,7)
  // Home before the words were: nothing happens to the empty Moon.
  friend.execute('hour_step',9);friend.back();pass(4);assert.deepEqual(place.done,['turn flag'])
  friend.execute('hour_step',10);assert.equal(receipts.at(-1).state,'cancelled')
})

test('the voice is told ids and numbers only, and only when something has changed',()=>{
  const {friend,place,observed,pass}=radio({},{voice:true})
  friend.open(place);pass(3);observed.length=0
  const view=friend.view()
  assert.equal(view.room,outside);assert.deepEqual(Object.keys(view).sort(),['cue','focus','frames','kind','outside','revision','room'])
  assert.deepEqual(view.outside,{hour:'door',clock:hours.door.t,near:null,match:null,metres:4,holding:false,done:2})
  place.clock+=100;pass(3);assert.equal(observed.length,0,'time alone is no news')
  const at=place.look;place.look=()=>({...at(),near:'ladder',words:'secret'});pass(1);assert.equal(observed.length,1)
  assert(!JSON.stringify(friend.view()).includes('secret'))
  place.tape=true;pass(1);assert.equal(friend.view().tape,true);assert.equal(observed.length,2)
  // Something that flickers is told at most every .7 seconds.
  let n=0;place.look=()=>({...at(),near:n++%2?'flag':'ladder'});observed.length=0;pass(7);assert(observed.length<=10)
})

test('a place that breaks does not break the radio',()=>{
  const {friend,place,texts,pass}=radio({look(){throw Error('gone')},where(){throw Error('gone')}})
  friend.open(place);pass(5);friend.ask('what time is it');pass(3)
  assert.match(texts().at(-1),/The mission clock says/);assert.equal(friend.view().outside.near,null)
})

test('the first call from outside explains the wait, later ones are short',()=>{
  const {friend,place,texts,pass}=radio()
  friend.open(place,true);assert.deepEqual(texts(),['Calling home. 1.3 s each way.'])
  pass(2.5);assert.equal(texts().length,1);pass(.2);assert.equal(texts()[1],'I’m here. Ask me something, or tell me where to turn the clock.')
  friend.back();friend.open(place,true);pass(3);assert.equal(texts().at(-1),'I’m here.')
  friend.back();friend.open(place);pass(3);assert.equal(texts().at(-1),'You’re out again. I’m on the line.')
  const first=radio();first.friend.open(first.place);first.friend.open(first.place);first.pass(3)
  assert.deepEqual(first.texts(),['I can still hear you. Your words need 1.3 seconds to me, and mine as long back.'])
})

test('what the friend records about a conversation contains none of its words',()=>{
  const {friend,place,recorded,pass}=radio()
  friend.open(place);pass(5);friend.ask('show me photos of my grandmother');pass(3);friend.ask('where is the flag');pass(3)
  assert.deepEqual(new Set(recorded.map(r=>r.join(' '))),new Set(['outside/answer line','outside/answer search','outside/answer where']))
  assert(!JSON.stringify(friend.view()).includes('grandmother'))
})
