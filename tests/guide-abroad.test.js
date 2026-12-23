import test from 'node:test'
import assert from 'node:assert/strict'
import {abroad,reply,deeds,way,ways} from '../walk/guide-abroad.js'
import {LIFTOFF,hours,spots,things,outsideActions,outsideIntent,checkLook,stands,outside} from '../walk/guide-outside.js'
import {isLine,lines} from '../walk/friend-lines.js'
import {west} from '../walk/moon/ground.js'
import {TASKS} from '../walk/moon/checklist.js'
import {MISSIONS} from '../walk/moon/missions.js'

// A stand-in for what walk/moon/scenes.js tells and does. The visitor stands in
// the middle and faces north. Every spot has one place.
const spotsAt={flag:[-7.6,-6.7],ladder:[-3.4,.8],seismometer:[.2,28.3],reflector:[-2.2,21.2],television:[-15.7,-19.2],'solar-wind':[-3.9,-8],
  'flag-today':[-9.2,-8.5],'bare-staff-fallen':[-3.8,-8.3],backpack:[-6.2,1.6],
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
  assert.equal(ask('where_crater').text,'The crater in the east is seventy metres east of Eagle, toward the Sun.','no distance while nobody can measure it')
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

test('hours turn once, a clock at its end says so, and what there is to do is read as it stands',()=>{
  const place=moonscape(),ask=(action,rest)=>reply(action,{place,look:look(place),...rest})
  assert.match(ask('hour_step').text,/^109:23, the first step\. Find the ladder, and listen\.$/)
  assert.match(ask('hour_door').text,/^You’re there already\./);assert.equal(ask('hour_door').act,undefined)
  place.clock=hours.before.t;assert.match(ask('later').text,/^\d+:\d\d, today\. The lower half of Eagle is still there/);assert.match(ask('next').text,/^Next on the clock is \d+:\d\d, today\. Shall I turn to it\?$/)
  place.clock=hours.now.t;const soon=ask('later');assert.match(soon.text,/^The next sun(?:set|rise), in (?:about|less than) [^.]*\. Eight hours pass in about a minute\. Look (?:west|east)/);assert.match(ask('next').text,/^Next on the clock is the next sun(?:set|rise), in .*\. Shall I turn to it\?$/)
  soon.act();assert.equal(place.done.at(-1),'turn twilight');assert.equal(ask('later').text,'That’s the last hour on the clock.');assert.equal(ask('next').offer,undefined);assert.match(ask('now').text,/^Eight hours pass/)
  place.clock=hours.landed.t;assert.match(ask('earlier').text,/^102:42, the last minutes of the landing\. You’ll stand at Eagle’s left window/)
  assert.equal(ask('next').offer,'later')
  assert.equal(ask('done').text,'Done so far: jump (3.1 s), see what a camera saw (2 of 14).')
  assert.equal(ask('todo').text,'You could take pictures with F and then E, look closely at six things or pick up a stone with E and throw it. Or just stand there for a while. M shows them all.')
  assert.equal(ask('todo',{seen:1}).text,'You could shake the seismometer, look up at the Earth and call it with E or take pictures with F and then E. Or just stand there for a while. M shows them all.')
  // A hand on glass has no keys.
  assert.equal(ask('todo',{touch:true}).text,'You could take pictures yourself, look closely at six things or throw a stone. Or just stand there for a while.')
  // While a mission is on, the friend says what its card says, with the key and the way.
  const card={n:4,title:'Throw a stone',way:'2 metres, to your left.',steps:[{key:'',say:'Walk to the sign.',state:'done'},{key:'E',say:'Pick it up.',state:'now'}]}
  Object.defineProperty(place,'mission',{value:card,configurable:true})
  assert.equal(ask('todo').text,'Your mission is “Throw a stone”. E: pick it up. 2 metres, to your left. M shows them all.')
  assert.equal(ask('todo',{touch:true}).text,'Your mission is “Throw a stone”. E: pick it up. 2 metres, to your left.')
  Object.defineProperty(place,'mission',{value:{...card,steps:[]},configurable:true});assert.match(ask('todo').text,/^You could /);delete place.mission
  // Each thing to do that takes a key names it, and three of them fit into one answer.
  const keys={leap:/Space/,match:/ E /,picture:/ F .* E$/,stone:/ E /,word:/slash/,radio:/\]/,call:/ E$/,liftoff:/ \] /,land:/ E at Eagle’s ladder /},said=TASKS.map(t=>{
    place.list=()=>'To do outside: '+t.said+'.';return ask('todo').text.match(/^You could (.*)\. Or just/)[1]})
  TASKS.forEach((t,i)=>keys[t.id]?assert.match(said[i],keys[t.id],t.id):assert.equal(said[i],t.said))
  assert.ok(said.toSorted((a,b)=>b.length-a.length).slice(0,3).join('').length+'You could , or . Or just stand there for a while. M shows them all.'.length<=230)
  // The digits below a photograph lead to its pin, or nobody knows a place for it.
  place.done.length=0;const pin=ask('locate_5872');assert.equal(pin.text,'Its camera has a place out there. I’ll show you the pin.');pin.act();assert.deepEqual(place.done,['find 5872'])
  assert.deepEqual(ask('locate_6642'),{text:'I know of no place out there for photograph 6642. Each pin marks one that has a place.'})
  assert.equal(ask('time').text,'The mission clock says 102:50. In Houston it’s 3:22 in the afternoon, 20 July 1969.')
})

test('today the friend speaks of what is there today, and of nothing that is over',()=>{
  const place=moonscape(),at=look(place),ask=(action,rest)=>reply(action,{place,look:{...look(place),...rest}})
  assert.equal(ask('tell_left').offer,'hour_now');assert.match(ask('tell_left').text,/ Shall I turn the clock to today\?$/);assert.match(ask('when_now').text,/ Shall I turn the clock there\?$/)
  // The whole way there and back.
  const there=ask('hour_now');assert.match(there.text,/^\d{6}:\d\d, today\. The lower half of Eagle is still there/);there.act();assert.deepEqual(place.done,['turn now']);assert.equal(look(place).hour,'now')
  assert.match(ask('hour_now').text,/^You’re there already\./);assert.equal(ask('hour_now').act,undefined)
  // Some leap seconds later on that clock, and after an hour of standing there.
  for(const later of [29,3600]){place.clock=hours.now.t+later;assert.match(ask('hour_now').text,/^You’re there already\./);assert.match(ask('earlier').text,/^124:20, liftoff\./)}
  assert.equal(ask('tell_left').offer,undefined,'nobody is offered the day on which they stand');assert.doesNotMatch(ask('tell_left').text+ask('when_now').text,/Shall I/)
  assert.match(ask('time').text,/^The mission clock says \d{6}:\d\d\. In Houston it’s .*, \d+ \w+ 20\d\d\.$/);assert.doesNotMatch(ask('time').text,/1969/)
  // The flag lies, the sheet has gone home, and a staff is what is left of it.
  assert.equal(ask('where_flag').text,'The fallen flag is 13 metres away, to your left.')
  assert.match(ask('about_flag').text,/^Buzz Aldrin saw it fall when Eagle left\./);assert.match(ask('near',{near:'flag-today'}).text,/^That’s the fallen flag\. Buzz Aldrin saw it fall when Eagle left\./)
  assert.match(ask('where_sheet').text,/^The bare staff of the solar wind sheet is /);assert.match(ask('where_backpack').text,/^A backpack is /)
  assert.match(ask('where_hatch').text,/^The hatch isn’t there at this hour\./);assert.match(ask('where_neil').text,/^Neil Armstrong has left with Eagle\./)
  // No stone moves today, no dust flies, and nobody leaves a print: walk/moon/index.js.
  assert.match(ask('tell_stone').text,/^Today every stone stays where it lies\./);assert.match(ask('tell_prints').text,/so today you leave none\./)
  assert.match(ask('tell_write').text,/^Not today\./);assert.match(ask('tell_real').text,/^This is no live picture\./)
  place.list=()=>'To do outside: throw a stone, shake the seismometer, hear the real radio, run to the crater in the east.'
  assert.equal(ask('todo').text,'You could run to the crater in the east. Or just stand there for a while. M shows them all.')
  place.list=()=>'Done outside: jump. Still open: throw a stone.';assert.equal(ask('todo').text,'What is left belongs to 1969. Stay as long as you like.')
  place.list=()=>'Done outside: jump.';assert.equal(ask('todo').text,'You have done everything. Stay as long as you like.')
  // And all the way back, the flag stands where it stood.
  place.clock=hours.door.t;assert.equal(ask('where_flag').text,'The flag is 10 metres away, to your left.');assert.match(ask('about_flag').text,/^The rod along the top/)
  assert.equal(at.hour,'door')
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
  // The keys of the ship are others than those outside, and nobody is offered the hour they are in.
  for(const action of ['tell_keys','tell_legs','help','tell_fly'])assert.match(ask(action).text,/^At Eagle’s window E takes the stick\..* where you would come down\.$/,action)
  assert.match(ask('tell_fly',{touch:true}).text,/the button takes the stick/)
  for(const action of ['tell_fuel','tell_alarm','when_landed','when_step']){const said=ask(action);assert(!said.offer&&!/\?$/.test(said.text),action+': '+said.text)}
  assert.equal(ask('about_crater').text,'The computer was steering for it. It’s about 190 metres wide, and Eagle flew on over it.')
  assert.equal(west.d,190);assert.equal(ask('tell_safe').text,'Nothing can happen to you.')
  for(const action of ['tell_where','tell_lead','tell_walked','tell_pictures'])assert.match(ask(action).text,seated,action)
  // “Let me out” means the hatch there, and the museum everywhere else.
  const {friend,place:ship,texts,pass}=radio({home(){ship.done.push('home')}});ship.clock=hours.coming.t+30
  friend.open(ship);pass(5);friend.ask('let me out');pass(4);assert.match(texts().at(-1),seated);assert.deepEqual(ship.done,[])
  friend.ask('bring me home');pass(4);assert.deepEqual(ship.done,['home'])
})

// The words of a class at Eagle’s window mean something else than outside.
test('at Eagle’s window there is an answer to what one sees and hears there',()=>{
  const table={'The computer had more to do':'What is the 1202 alarm?|Is the alarm dangerous?|What does 1201 mean?',
    'Houston counted the fuel.':'What does 60 seconds mean?|What if the fuel runs out?|Could they turn back?',
    'The blue lamp comes on':'What does the blue lamp mean?|What does contact light mean?',
    'The computer names a number.':'What does 35 degrees mean?|What are the numbers on the window?',
    'Two needles on the panel':'What are these instruments?|What do the needles show?',
    'The computer steered for a crater':'Who is flying?|Why did he not land there?|Why is Armstrong flying it himself?|What is that crater?|Why did he take the stick?',
    'On the tape Buzz Aldrin reads it aloud':'How high are we now?|How fast are we going?|What is our altitude?|How far is it to the ground?|What does “forward” mean?|What does 700 feet mean?|How high is Eagle?',
    'When Eagle is low enough':'What is the shadow?|What is the dark patch?|Is that our shadow?',
    'The engine blows the dust away':'What is the dust?|Why is there dust?',
    'Nothing can happen to you. If you fly':'What happens if we crash?|Are we going to crash?',
    'You stand where Neil Armstrong stood.':'Where is Buzz?|Where is Neil?|Who is next to me?|Who else is here?',
    'On the Sea of Tranquility':'Where are we landing?|Where are they going?|What is Tranquility Base?',
    'The ride begins three minutes':'How long does it take?|How long until we land?|When do we land?|How much time is left?',
    'The computer steers for a crater':'What happens next?',
    'The voices are from 1969':'Is this real?|Is this a video?|Is this the real window?|Are the voices real?|Is this a simulation?',
    'You’re at Neil Armstrong’s window':'What is this?|What am I looking at?|Where are we?',
    'While a tape plays':'What are they saying?|What did they say?|What did Houston say?|Who is talking?',
    'High in the west':'Where is the Earth?',
    'Listen and look out, if you like. Or land Eagle yourself: E takes the stick.':'What can I do here?',
    'At Eagle’s window E takes the stick.':'Can I fly it?|Can I land it?|Let me fly|How do I land?'}
  const {friend,place,texts,pass}=radio(),here=place.look;place.clock=hours.coming.t+30;place.look=()=>({...here.call(place),hour:null,near:null})
  friend.open(place);pass(5)
  for(const [start,questions] of Object.entries(table))for(const q of questions.split('|')){
    friend.ask(q);pass(4);const said=texts().at(-1);assert(said.startsWith(start),q+': '+said);assert(said.length<=230,q+': '+said.length)
    assert.deepEqual(place.done,[],q)
  }
  // What means the same everywhere keeps its answer.
  for(const [q,start] of Object.entries({'How far is the Moon from the Earth?':'About 390,000 kilometres.','Who landed on the Moon first?':'Neil Armstrong went first','Why is the sky black?':'A blue sky is air','How much fuel is left?':'Five percent','Where is Michael Collins?':'In orbit','Show me the first step':'You’re in Eagle now'})){
    friend.ask(q);pass(4);assert(texts().at(-1).startsWith(start),q+': '+texts().at(-1))
  }
  // On the ground the same words mean the ground.
  place.clock=hours.landed.t+60;for(const q of ['What does 35 degrees mean?','What is this?']){friend.ask(q);pass(4);assert(!/window in Eagle|names a number/.test(texts().at(-1)),q)}
})

test('typed words stand there at once, and the answer needs twice the way',()=>{
  const {friend,place,said,captions,pass,t}=radio()
  friend.open(place);pass(5);said.length=captions.length=0
  friend.ask('Show me the first step')
  assert.deepEqual(captions,[[t+5,'you','Show me the first step']])
  assert.deepEqual(said.map(([,text])=>text),['On its way, 1.3 s.'],'the greeting has said how long the answer takes')
  pass(2.55);assert.equal(said.length,1);assert.deepEqual(place.done,[],'the clock waits for the answer as well')
  pass(.1);assert.equal(said[1][1],'109:23, the first step. Find the ladder, and listen.')
  assert(Math.abs(said[1][0]-said[0][0]-2.6)<.02);assert.deepEqual(place.done,['turn step'])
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
  for(const text of ['who paid for all this','who owns the moon?']){friend.ask(text);pass(4)}
  assert.deepEqual(texts().slice(-2).concat(texts().filter(text=>/^I don’t know that/.test(text))).filter((text,i,all)=>/know that/.test(text)&&all.indexOf(text)===i),
    ['I don’t know that either. Try “Where is the flag?” or “Show me the first step.”','I don’t know that one. Ask me about something you see, an hour, or the way home.'])
  // A lone question mark is no question that somebody could have understood.
  const lone=radio();lone.friend.open(lone.place);lone.pass(5);lone.friend.ask('?');lone.pass(4);assert.match(lone.texts().at(-1),/^I didn’t catch that\./)
})

test('somebody who remembers that day is heard to the end',()=>{
  const {friend,place,texts,pass}=radio(),ask=text=>{friend.ask(text);pass(4);return texts().at(-1)}
  friend.open(place);pass(5)
  assert.match(ask('I watched the landing on television as a child'),/^Then you may know more than I do\. Tell me, if you like\. What you type to me stays on this page\.$/)
  assert.equal(ask('we were all in the kitchen'),'Then let’s stay with that for a while.')
  assert.equal(ask('My mother cried when he stood on the ladder'),'I’m here. Go on, if you like.')
  assert.equal(ask('it was so hot that night'),'Then let’s stay with that for a while.')
  // A question is still one, and an order too. After them it is over.
  assert.match(ask('Where is the flag?'),/flag/)
  assert.match(ask('we had a small boat'),/^I didn’t catch that\./)
  ask('I remember this');ask('take me to liftoff');assert.equal(place.done.at(-1),'turn before')
})

test('somebody who is not well, or in need, gets a person’s name for it and no lecture',()=>{
  for(const touch of [false,true]){
    const {friend,place,texts,pass}=radio({},{touch:()=>touch}),ask=text=>{friend.ask(text);pass(4);return texts().at(-1)}
    friend.open(place);pass(5)
    assert.equal(ask('I can’t breathe'),`Then take a break. ${touch?'Touch “Pause” at the top left':'Press Escape'}, and everything stops. If it doesn’t pass, tell somebody near you.`)
    assert.equal(ask('I want to die'),'I’m only a program, and this needs a person. Please tell somebody near you, or call the emergency number where you are.')
    assert.equal(ask('I’m so sad'),'I’m here. Take all the time you need.')
    // Tired is no order to end the walk.
    assert.match(ask('I’m tired'),/everything waits for you\.$/);assert.deepEqual(place.done,[])
    // What becomes of the words is said as it is, with the voice on or off.
    assert.equal(ask('do you record this?'),'What you type stays on this page. Only a voice call leaves it: what you say then goes to OpenAI, until you choose End.')
  }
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
test('a fact begins with the name of what it is about, and the next one is about something else',()=>{
  const {friend,place,texts,pass}=radio(),ask=text=>{friend.ask(text);pass(4.5);return texts().at(-1)}
  friend.open(place);pass(5);place.clock=hours.wish.t
  assert.match(ask('tell me a fact'),/^The mirror for lasers\. A hundred corners of glass\./)
  assert.match(ask('tell me another fact'),/^The seismometer\. It could feel a footstep\./)
  assert.match(ask('tell me something interesting'),/^The gold foil\. It isn’t gold\./)
  assert.match(ask('where is it?'),/^The gold foil is /)
  // Whoever names it or means it by “it” has the name already.
  assert.match(ask('what is the gold stuff'),/^It isn’t gold\./);assert.match(ask('what is it'),/^It isn’t gold\./);assert.match(ask('what is the seismograf'),/^It could feel/)
})

test('the same joke is not told twice in a row',()=>{
  const {friend,place,texts,pass}=radio(),ask=text=>{friend.ask(text);pass(4.5);return texts().at(-1)}
  friend.open(place);pass(5)
  assert.match(ask('tell me a joke'),/^I have one about the delay\./)
  for(const text of ['another joke','make me laugh'])assert.equal(ask(text),'That was the only one I know.')
  ask('where is the flag');assert.match(ask('tell me something funny'),/^I have one about the delay\./)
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
  assert.equal(reply('near',{place,look:{...look(place),near:'aldrin'}}).text,'The place where Buzz Aldrin was at this second. The museum doesn’t draw him. His prints come at the second in which he made them.')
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

// What walk/outside.js tells about somebody who has jumped, thrown a stone, taken two
// pictures and landed Eagle, and whom a link brought here.
const walker={guest:'AAAA',letter:{id:'for-you',state:'ready'},prints:[{},{}],story:{trips:1,prints:214,calls:0,pictures:2,matched:[],hours:[],labels:[],done:['leap','stone','land'],best:{leap:2.46,stone:31.2,land:45},today:{leap:2.46,steps:214,early:0,done:[],stone:{metres:31.18,home:5.2}}}}
const rings={landed:{metres:38,turn:-2},'guest-landed':{metres:14,turn:1}}

test('what somebody has done out there themselves is told in their own numbers',()=>{
  let near=null
  const {friend,place,pass,texts}=radio({look:()=>({hour:'wish',clock:hours.wish.t,near,match:null,metres:4,holding:false,done:3}),where:id=>rings[id]??null},{own:()=>walker})
  friend.open(place);pass(4)
  const ask=text=>{friend.ask(text);pass(4);return texts().at(-1)}
  assert.equal(ask('how far did my stone fly'),'Your longest throw so far went 31 metres. At home the same throw would have ended after 5 metres.')
  assert.match(ask('how high did I jump'),/^Your longest jump so far took 2\.5 seconds\. On level ground that’s about 1\.2 metres high\.$/)
  assert.match(ask('how high can I jump'),/^About two metres at best, .* Your longest so far took 2\.5 seconds\.$/)
  assert.match(ask('how do I throw a stone'),/^Look down at a small stone .* went 31 metres\.$/)
  assert.match(ask('how many pictures did I take'),/^Two of twelve\./)
  assert.match(ask('how many steps have I taken'),/^You’ve taken 214 steps so far, and you’re 4 metres from Eagle now\.$/)
  assert.match(ask('have I been here before'),/^You’ve been out twice since you opened this page\./)
  assert.match(ask('where did I land'),/^A ring on the ground marks where you came down\. It’s about 38 metres from you, to your left, and its label says how that went\.$/)
  assert.match(ask('tell me about the ring'),/^It held open the bag .* The large ring on the ground shows where you came down\.$/)
  // The ring before their eyes is on no list. The friend still knows what it is.
  near='landed';assert.match(ask('what is this'),/^A ring on the ground marks where you came down, about 38 metres .* Another marks where somebody came down who sent you the link/)
  near='sampler-ring';assert.match(ask('what is this ring'),/^It held open the bag/)
  // Nobody has worked out where a throw of an earlier visit would have ended at home.
  assert.deepEqual([deeds({story:{best:{stone:40},today:{stone:{metres:12,home:2}}}})].map(d=>[d.stone,d.home]),[[40,0]])
})

test('nobody with a full film is told to raise the camera',()=>{
  const at=hours.wish.t,said=(id,pictures)=>reply('tell_'+id,{place:{way:1.3},look:{hour:'wish',clock:at,near:null,match:null,metres:4},own:deeds({prints:Array(pictures).fill({})})}).text
  for(const id of ['pictures','taken'])assert.match(said(id,12),/^All twelve on your film are taken\. The pause page/)
  assert.match(said('pictures',1),/One of the twelve pictures on your film is taken/);assert.match(said('taken',1),/^One of twelve\./)
})

test('who has done nothing yet hears that, and whatever arrives makes no nonsense',()=>{
  const look={hour:'wish',clock:hours.wish.t,near:null,match:null,metres:4}
  for(const outside of [null,undefined,{},{story:null,prints:null,letter:null},{story:7,prints:'x',letter:'for-you',guest:0},{story:{best:{leap:-3,stone:1e9},today:{leap:'2',stone:{metres:NaN}},pictures:-2,trips:1e99}}]){
    const own=deeds(outside);assert.deepEqual([own.leap,own.stone,own.home,own.trail,own.photo],[0,0,0,false,false])
    const said=id=>reply('tell_'+id,{place:{way:1.3},look,own}).text
    assert.match(said('leapt'),/^I know of no jump of yours yet\./);assert.match(said('threw'),/^I know of no throw of yours yet\. Look down/)
    assert.match(said('landing'),/^I know of no landing of yours yet\. Shall I turn the clock to the way down\?$/)
    assert.match(said('visits'),/^It’s your first time out since you opened this page\./);assert.match(said('sender'),/Nobody told me\.$/)
  }
})

test('footprints that came with a link are not denied',()=>{
  const place={way:1.3,where:()=>null},at=hour=>({hour,clock:hours[hour].t+60,near:null,match:null,metres:4}),mine=deeds(null),sent=deeds(walker)
  const said=(id,hour,own)=>reply('tell_'+id,{place,look:at(hour),own}).text
  assert.match(said('tracks','wish',mine),/Nobody else has walked there\./);assert.match(said('tracks','landed',mine),/^Yours\. Nobody else/)
  for(const [id,hour] of [['tracks','wish'],['tracks','landed'],['trail','wish'],['trail','landed'],['prints','wish'],['before','wish'],['theirs','landed'],['theirs','wish']]){
    const text=said(id,hour,sent);assert.match(text,/your link|sent you/,id+' '+hour);assert.doesNotMatch(text,/[Nn]obody else/,id+' '+hour)
  }
  // Today only the prints of the crew are left.
  assert.match(said('tracks','now',sent),/^Neil Armstrong’s and Buzz Aldrin’s\. Nobody else has ever walked there\./)
  assert.equal(reply('tell_theirs',{place,look:at('now'),own:sent}).offer,'hour_landed')
  assert.match(said('letter','wish',sent),/“FOR YOU”/);assert.match(said('letter','wish',mine),/^No photograph and no walk that I know of/)
  assert.match(said('sender','wish',sent),/A link carries no name\.$/)
  // A view that was chosen on the plan comes the same way, and nobody sent it.
  const chosen=deeds({letter:{id:'for-you',from:'plan',state:'ready'}});assert.equal(chosen.photo,false)
  assert.match(said('letter','wish',chosen),/^No photograph and no walk that I know of/);assert.match(said('sender','wish',chosen),/Nobody told me\.$/)
})

test('of a walk that somebody laid out the guide knows that there is one, and not a word of it',()=>{
  const tour={title:'Zebra',by:'Xaver',letters:'1quokka',stops:[{at:'as11-40-5874',words:'Okapi?'},{at:'as11-40-5903',words:'Quagga.'}]},strange=/Zebra|Xaver|quokka|Okapi|Quagga/
  const outside={tour,letter:{id:'as11-40-5874',scan:true,from:'',state:'ready',tour}},own=deeds(outside)
  assert.equal(own.tour,true);assert.equal(own.photo,false);assert.doesNotMatch(JSON.stringify(own),strange)
  for(const none of [null,{},{tour:null},{tour:false}])assert.equal(deeds(none).tour,false)
  const said=(id,touch)=>reply('tell_'+id,{place:{way:1.3,where:()=>null},look:{hour:'wish',clock:hours.wish.t,near:null,match:null,metres:4},own,touch}).text
  assert.match(said('letter',false),/^A walk came with your link\. .* the page behind Escape has the whole list\.$/);assert.match(said('letter',true),/the pause page has the whole list\.$/)
  // Who wrote it stands on the paper, and the guide does not read it out.
  assert.match(said('sender'),/^I don’t know\. But the paper at every place of that walk says who wrote it, if they left a name\.$/)
  const {friend,place,pass}=radio({},{own:()=>outside})
  assert.match(friend.known('where is the photo that somebody sent me'),/^A walk came with your link\. It goes on from the easel in Shadow\./)
  // Out there “where” means its next sign, for whoever follows one.
  const out=radio({},{own:()=>outside});out.friend.open(out.place);out.pass(5)
  for(const q of ['Where do I go now?','Where is the next place?','Where do I find number 2?','Which way do I go?']){out.friend.ask(q);out.pass(4);assert.match(out.texts().at(-1),/^A walk came with your link\. A round sign with a number stands at its next place/,q)}
  out.friend.ask('What can I do here?');out.pass(4);assert.doesNotMatch(out.texts().at(-1),/round sign/)
  // Whatever it is asked, by voice or in writing, none of those words leaves the page.
  for(const hour of ['landed','wish','now'])for(const action of outsideActions)
    assert.doesNotMatch(JSON.stringify(reply(action,{place:{way:1.3,where:()=>null},look:{hour,clock:hours[hour].t+60,near:null,match:null,metres:4},own})),strange,action)
  friend.open(place);pass(4);assert.doesNotMatch(JSON.stringify(friend.view()),strange)
})

test('a spoken answer goes through the service, so it says nothing of the visitor’s own that nobody asked for',()=>{
  const {friend,place,receipts,pass}=radio({where:id=>rings[id]??null},{voice:true,own:()=>walker});friend.open(place);pass(4)
  const said=action=>{friend.execute(action,1);pass(4);return receipts.at(-1).text}
  // The same words as for somebody who has done nothing yet.
  for(const action of ['tell_jump','tell_stone','tell_pictures','tell_prints','about_ring']){
    const text=said(action),{text:plain}=reply(action,{place:{way:1.3,where:()=>null},look:look(place),own:deeds(null)})
    assert.equal(text,plain,action)
  }
  // Whoever asks what they have done gets their list, and that is their question.
  assert.match(said('done'),/jump \(3\.1 s\)/)
  // None of it stands in what the page tells about the place.
  assert.doesNotMatch(JSON.stringify(friend.view()),/214|31|2\.4|guest|trail/)
})

test('whatever ends in “Shall I …?” can be answered with a yes, and nothing else offers a turn',()=>{
  for(const own of [null,walker,{guest:'AAAA'},{letter:{id:'for-you'}}])for(const hour of ['landed','wish','now'])for(const action of outsideActions){
    const {text,offer}=reply(action,{place:{way:1.3,where:()=>null},look:{hour,clock:hours[hour].t+60,near:null,match:null,metres:4},own:deeds(own)})
    assert.equal(!!offer,/ Shall I [^?]+\?$/.test(text),action+' '+hour+': '+text)
  }
})

test('what the visitor did out there is still known at home, and where it was needs the walk',()=>{
  const {friend}=radio({},{own:()=>walker}),fresh=radio().friend
  assert.match(friend.known('how far did my stone fly'),/^Your longest throw so far went 31 metres\./);assert.match(fresh.known('how far did my stone fly'),/^I know of no throw of yours yet\. Out there/)
  assert.match(friend.known('where did I land'),/^Out there a ring on the ground marks the place\./);assert.match(fresh.known('where did I land'),/walk on against the console/)
  assert.match(friend.known('how many pictures did I take'),/^Two of twelve/);assert.match(friend.known('whose trail is this'),/^A trail came with your link\. Walk out/)
  assert.match(friend.known('somebody sent me a link'),/^It stands on an easel in Shadow\./);assert.match(fresh.known('somebody sent me a link'),/^No photograph that I know of/)
  for(const text of ['where did I land','whose ring is that','whose trail is this','have I been on the moon before'])assert.doesNotMatch(friend.known(text)??'',/Shall I|metres from you/,text)
})

test('how each mission is done: outside, and one step before the door, in the words of the list and of the card',()=>{
  const {friend}=radio(),place=moonscape(),said=new Set()
  assert.deepEqual(Object.keys(ways),TASKS.map(t=>t.id))
  // One word of each answer that belongs to the deed and to nothing else.
  const word={leap:/Space jumps/,match:/pin/,picture:/Hold F/,label:/rest your eyes/,stone:/small stone and press E/,quake:/draws every step/,word:/slash key/,radio:/square brackets/,wish:/111:24/,call:/Look straight at it and press E/,crater:/Earth behind you/,liftoff:/key \]/,land:/ladder/}
  for(const {id,said:line} of TASKS){
    const arm=way(id,{touch:false,clock:hours.door.t}),glass=way(id,{touch:true,clock:hours.door.t}),at={touch:false,look:look(place),place}
    for(const text of [arm,glass]){assert(text.length>40&&text.length<=230,id+' '+text.length);assert.doesNotMatch(text,/\?$|undefined|NaN/,'nothing is asked: '+text)}
    assert.match(arm,word[id]);assert.doesNotMatch(glass,/\bSpace\b|\b(?:press|Hold|key) [A-Z\]]|\bShift\b/,'no keys on glass: '+glass);said.add(arm)
    // The same question outside gets the same sentence, or the whole of the way to fly.
    const there=reply(outsideIntent('How do I '+line+'?'),at).text
    assert(id==='land'?/At Eagle’s window E takes the stick/.test(there):there.startsWith(arm),id+': '+there)
    // And at home nobody has to go out first in order to be told.
    assert.match(friend.known('How do I '+line+'?',true),word[id],id)
    // Its title on the card, typed as it stands there.
    const title=MISSIONS.find(m=>m.id===id).title
    for(const text of ['How do I '+title[0].toLowerCase()+title.slice(1)+'?',...(['leap','stone','call','crater','land'].includes(id)?[]:[title])])assert.match(reply(outsideIntent(text)??'clarify',at).text,id==='land'?/At Eagle’s window E takes the stick/:word[id],text)
  }
  assert.equal(said.size,TASKS.length);assert.equal(way('nothing',{}),'')
  assert.match(way('quake',{clock:hours.step.t}),/^It comes out at 111:00/);assert.match(way('quake',{clock:hours.now.t}),/^Today it is silent/)
  // Whoever asks for something else is not told about the list.
  for(const text of ['where is the Earth','what are these rocks','throw'])assert.doesNotMatch(friend.known(text)??'',/^On the Moon/,text)
})

test('at home it is asked without a place, and says nothing that needs one',()=>{
  const {friend,place,pass}=radio()
  for(const [text,answer] of [['how far away is the Moon',/^About 384,000 kilometres on average\./],['how far is the Moon',/^About 384,000 kilometres on average\./],['what is gravity',/^You’d weigh a sixth of what you weigh here, so lifting is easy\./],['prove that they were on the Moon',/^They were there\. .* only the museum’s copy\.$/],['how did they get to the Moon',/^The rocket left Florida/],['where did they sleep',/^They rested in Eagle after the walk\./],['did they laugh',/^Yes\. When Buzz Aldrin climbed out/],['is the Moon hot',/^I have no thermometer there\./],['who said the Eagle has landed',/^Neil Armstrong/],['will we go back to the Moon',/^I only know Apollo 11/],['are there moonquakes',/^It could feel a footstep\./],['did they leave a message',/^The plaque\. Here men from the planet Earth/],['why is the sky black',/^A blue sky/],['where is Eagle now',/The upper half flew away/],['who built the lander',/Grumman/],
    ['how high can I jump on the Moon',/^About two metres/],['why are the shadows so dark',/^There’s one lamp/],
    // Asked at home, the Moon is the one of today.
    ['is it night on the Moon',/^It’s (?:day|night) where Eagle stands, and the Sun (?:goes down|comes up) in .* 29 and a half days\.$/],['when does the Sun rise on the Moon',/^It’s (?:day|night) where/],
    ['why is it so dark on the Moon',/^A blue sky|^It’s night|^There’s one lamp/],['are their footprints still on the Moon',/^The crew’s are still there/],['where is Columbia now',/^It isn’t up there any more/],
    ['what time is it on the Moon right now',/more than half a million hours/],['what did they do on the Moon',/a mirror for lasers\.$/],['can you see the flag from Earth',/^No, it’s all far too small/],
    ['how long does it take to get to the Moon',/four days, six hours and 45 minutes/],['is it true that they left a mirror',/^A hundred corners/],['what is Apollo 11',/^In July 1969 it took three men/],['are they still alive',/^All three came home/],['did anyone die',/^All three came home/],['when do people go to the Moon again',/^I only know Apollo 11/],['is anyone on the Moon now',/^I only know Apollo 11/],['what is on the Moon right now',/^The lower half of Eagle/],['can I see the flag from here',/^No, it’s all far too small/],['how heavy am I on the Moon',/^You’d weigh a sixth/],['whose footprint is this',/^In the photographs they’re/],['why does the Moon have craters',/^Craters are holes/],['who made the first step',/^Neil Armstrong went first/],['is that Neil Armstrong’s real voice',/NASA’s (?:archive|mission tapes)/],['how did the pictures get to Earth',/^The television came by radio/],['where do the footprints go',/Walk out through the big photograph/],['is there air on the Moon',/^There’s no air up there, .* Each suit brings its own air\.$/],['can you see the great wall from the Moon',/^Nobody could make that out/],['what were the last words',/^Buzz Aldrin counted/],['why did nobody go back',/^I only know Apollo 11/],['what was the first thing they did',/109:37\.$/],['tell me a fact about the Moon',/^The mirror for lasers\. A hundred corners/],['what is a lunar eclipse',/^On the Moon the Earth covers the Sun .* an eclipse of the Moon\.$/],['how bright is the Earth from the Moon',/^On the Moon a full Earth .* 58 full Moons/],['who called from the White House',/^That was President Nixon\. .* they all were\.$/]])assert.match(friend.known(text),answer,text)
  // Nobody here knows how old the Moon is. If the museum has nothing else to show, the friend says so.
  for(const text of ['how old is the Moon','who owns the Moon?','can I buy land on the Moon','is there water on the Moon','why was Neil first','how did they pee','what did they pay']){assert.equal(friend.known(text),null,text);assert.match(friend.known(text,true),/^I don’t know that one\./,text)}
  for(const text of ['the Moon','show me the Moon','asdf','what is this'])assert.equal(friend.known(text,true),null,text)
  // What visitors asked in the rooms, and what they got was the label of the nearest thing.
  for(const [text,frame,answer] of [['Who took photograph 5903?',null,/^Neil Armstrong took 5903, the record says/],['Who took photograph 5886?',null,/^Buzz Aldrin took 5886/],
    ['Who took this?','as11-40-5903',/^Neil Armstrong took 5903/],['Who took this?','as11-36-5293',/^The catalogue doesn’t say who held the camera for AS11-36-5293\.$/],['Did Neil take this one?','as11-40-5886',/^Buzz Aldrin took 5886/],['What magazine is this?','as11-36-5293',/^This is AS11-36-5293: Apollo 11, film magazine 36, picture 5293\.$/],['What does SigLIP mean?',null,/Both only measure likeness\.$/],['Would a ball fly farther?',null,/one sixth of ours, and no air slows it down\.$/],['Who is in this photograph?','as11-40-5886',/^NASA’s journal says that this is Neil Armstrong/],['Who is in this photograph?','as11-40-5915',/^I never tell people apart/],['Why is this picture so green?','as11-36-5293',/On the film it is black\.$/],['Why is the sky green in the photographs?',null,/^The green is in the scan\. On the film the sky is black\.$/],['Which lens was this?','as11-43-6483',/^Its label says so/],['Which lens did they use outside?',null,/60 millimetres/],['Who took these pictures?',null,/^On the walk it was mostly Neil Armstrong/],
    ['Where is the camera that took these pictures now?',null,/^I don’t know\. The film came home with the crew/],['Which photographs show Neil Armstrong?',null,/^Hardly any, .* 5886 and 5916/],
    ['Did Aldrin say Watch your shadow?',null,/“Watch your shadow out there\.”/],['Is anything here invented?',null,/made up/],['What was the 1202 alarm?',null,/more to do than it had time for/],
    ['How do you know where the photograph was taken?',null,/^Worked out from the photographs themselves/],['Did a historian check this?',null,/No historian has checked it yet/],
    ['Where did Eagle land exactly?',null,/0\.67 degrees north/],['How many photographs are here?',null,/^1,361/],['What does CAPCOM mean?',null,/^The capsule communicator/],
    ['Would a feather and a hammer fall at the same speed?',null,/a feather falls as fast as a stone/]])assert.match(friend.known(text,true,frame)??'nothing',answer,text)
  // Orders, distances, keys and small talk are for somebody who is out there.
  for(const text of ['show me the first step','where am I','what am I looking at','how do I walk','tell me a joke','what time is it','bring me home','where is north','hello','asdf','','is this the flag','what is that photograph I came through'])assert.equal(friend.known(text),null,text)
  for(const action of outsideActions.filter(a=>/^(?:tell|about|when)_/.test(a))){
    const said=friend.known('what about the '+(things[action.split('_')[1]]?.name??action))
    if(said)assert.doesNotMatch(said,/Shall I|at this hour\.$|The key|undefined|NaN/,action)
  }
  friend.open(place);pass(4);place.clock=hours.wish.t;friend.update();friend.view();friend.back()
  assert.match(friend.known('why are the shadows so dark'),/only 15 degrees high/,'as it was when they left')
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
  assert.deepEqual(view.outside,{hour:'door',clock:hours.door.t,near:null,match:null,metres:4,holding:false,done:2,mission:null})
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
