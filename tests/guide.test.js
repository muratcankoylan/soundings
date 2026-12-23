import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {intent,nearly,typed,isIntent,subjects,acceptsViewChange,candidates,rooms} from '../walk/guide-intent.js'
import {endpoint,liveVisit} from '../walk/guide-live.js'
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
    ['No people','refuse'],['the rover','refuse'],['Michael Collins','seek_collins'],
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

test('the two requests on the homepage lead to opposite doors even after visiting the dials',()=>{
  assert.equal(intent('Go to The First Step',{room:'Shadow',frames:[]}), 'go_step')
  assert.equal(intent('Show me the first steps.',{room:'The First Step',frames:[]}), 'show_first_steps')
})

test('a request about listeners in an unrelated photo cannot trigger the alarm tape',()=>{
  let message
  const tour=visit({catalog:{snapshot:()=>({carried:'AS11-36-5396'})},display:text=>message=text})
  tour.execute('linked')
  assert.match(message,/can’t verify a tape/)
})

test('requests for photographs invoke retrieval instead of a room, a lecture or a replay',()=>{
  const ctx={room:'The Photographs',frames:[],sight:{frame:'AS11-40-5903'}}
  for(const [words,expected] of [
    ['Show me the photos','show_related'],
    ['Use embeddings','show_related'],
    ['Use embeddings and bring me the closest photos','show_related'],
    ['Show me photographs that look like that one','show_related'],
    ['Can you bring me the image and title matches?','show_related'],
    ['Show me other photographs like this','show_related'],
    ['Find me the most similar images','show_related'],
    ['Find me the most similar images to this one','show_related'],
    ['Use embeddings to bring me frame 5903','bring_5903'],
    ['Bring me frame 5903','bring_5903'],
    ['Show me photo 5903','bring_5903'],
    ['Float AS11-40-5903 in front of me','bring_AS11-40-5903'],
    ['Show me five nine oh three','bring_5903'],
    ['Show S69-39601','bring_S69-39601'],
    ['Take us to frame 5903','locate_5903'],
    ['Show me 1202','go_alarm'],
    ['Show me 5930 and 5931','clarify'],
    ['Show me pictures of the crew','show_crew'],
    ['Show me some related images','show_related'],
    ['Can you bring me the closest photographs?','show_related'],
    ['More like this one','show_related'],
    ['Bring the pictures to me','show_related'],
    ['Use the embeddings to find pictures like this','show_related'],
    ['Bring up the most similar images in front of me','show_related'],
    ['Show me the connections','links'],
    ['Take me to the nearest image','image_peer'],
    ['Bring me floating photographs of Earth','show_earth'],
    ['Use the image embeddings to show us the lunar module','show_lunar module'],
    ['Show me photos of the flag using embeddings','show_flag'],
    ['Float a few photos of the lunar surface in front of us','show_surface'],
    ['Can you bring the crew photos over here?','show_crew'],
    ['Show me the team again','team'],
    ['Bring me photos of the team on the ground','show_houston'],
    ['Show me Earthrise again','show_earthrise'],
    ['How do you use the embeddings?','why'],
    ['I saw a photo of the crew','clarify'],
    ['Don’t show me similar photographs','refuse'],
    ['Show me photos of a rover','refuse'],
    ['Instead show me pictures of the craters','show_craters']
  ]){
    assert.equal(intent(words,ctx),expected,words)
    assert.ok(isIntent(expected))
  }
  for(const invalid of ['bring_','bring_5930 and 5931','bring_../../','bring_AS11-40-5903x','bring_123456'])
    assert.ok(!isIntent(invalid))
  assert.equal(intent('What about the crew?',{...ctx,kind:'related'}),'show_crew')
  assert.equal(intent('How about the ground team?',{...ctx,kind:'crew'}),'show_houston')
  assert.equal(intent('No people',{...ctx,kind:'team'}),'refuse')
  assert.equal(intent('No, the crew',{...ctx,kind:'team'}),'show_crew')
})

test('a follow-up about a crew print cannot silently open the fixed 5930 comparison',()=>{
  const ctx={room:'The Photographs',kind:'crew',frames:['AS11-36-5396'],focus:'AS11-36-5396'}
  for(const text of ['Compare this one','Show me similar images for this one',
    'Bring up the most similar images by using the embeddings','Compare the titles'])
    assert.equal(intent(text,ctx),'show_related',text)
  assert.equal(intent('Can you show me how these were picked?',ctx),'why')
  assert.equal(intent('What about the next frame?',ctx),'next_exposure')
  assert.equal(intent('Compare 5930',ctx),'show_image')
  assert.ok(candidates(ctx).includes('show_related'))
  assert.ok(!candidates(ctx).some(a=>['show_image','show_next','show_title'].includes(a)))
})

test('walking, directions, resuming a route and resuming the projector are distinct',()=>{
  for(const words of ['Take me to the embeddings room','Walk us to the image embedding gallery',
    'Take me to the hall of embeddings','Can we visit the photo room?', 'Can you take me back to the vector space?']){
    assert.equal(intent(words),'go_photographs',words)
  }
  assert.equal(intent('Where is the embedding room?'),'way_photographs')
  assert.equal(intent('Walk me through this room'),'follow_story')
  assert.equal(intent('Take us around the museum'),'follow_story')
  // Typed in a hurry. A slip of the finger only counts where nothing else was understood.
  for(const [words,action] of [['1st step','go_step'],['wanna go 2 the moon','go_outside'],['take me to the photographs pls','go_photographs'],['show me the frist step','show_first_steps'],['colins','seek_collins'],['asdf qwer','clarify'],['take me to the decent','go_descent']])
    assert.equal(typed(words,{room:'Shadow'}),action,words)
  // What has nothing to do with the pictures gets no answer about pictures.
  for(const [words,action] of [['how did they pee','clarify'],['When do people go to the Moon again?','clarify'],['why was neil first','clarify'],['who won the race','clarify'],['whats the weather','clarify'],['how do i cheat','clarify'],['what is a crater','clarify'],['how did the engine work','clarify'],['what went wrong','alarm_story'],['was there a problem on the way down','alarm_story'],['how does the search work','why'],['why did they stop going to the moon','clarify'],['will we go back to the moon','clarify'],['how did they get to the moon','clarify'],['take me back to the moon','go_outside'],['stop the tour','stop'],['how do I get to the other rooms','layout'],['why that one','why'],['why did they pick this photo','why'],['how do you use the embeddings','why'],['who are the crew','detail'],['what is the red line','detail']])
    assert.equal(typed(words,{room:'Shadow'}),action,words)
  assert.equal(nearly('take me to the first step'),null)
  // Words that only sound like a direction.
  for(const words of ['What did they leave behind?','What was left behind?','How much fuel was left?','What are they saying right now?','Is there anything left on the Moon?','We left the room'])
    assert.doesNotMatch(String(intent(words,{room:'Shadow'})),/left|right|behind|ahead/,words)
  for(const [words,action] of [['What is on my left?','look_left'],['Turn left','turn_left'],['The left one','left'],['What is behind me?','look_behind'],['Take me to the Moon right now','go_outside'],['Where is the door to the Moon?','go_outside'],['Can I really walk on the Moon here?','go_outside'],['Is there a way outside?','go_outside'],['Can you turn the voices off?','radio_off'],['Turn the radio on','radio_on'],['How big is this museum?','layout'],['Play it again','again'],['What was the most dangerous moment?','alarm_story'],['Show me the Moon as it is today','go_outside'],['Show me the Moon','show_moon'],['Who was left behind?','seek_collins'],['How long does it take to get to the next room?','layout']])
    assert.equal(intent(words,{room:'Shadow'}),action,words)
  for(const words of ['Resume','Continue','Let’s continue','Keep going','Continue the tour','Pick up where we left off',
    'Continue where we left off','Keep walking','Can we keep walking?','Keep walking from here',
    'Can you continue to guide me?', 'Continue walking me through the museum']){
    assert.equal(intent(words,{paused:true}),'resume_walk',words)
  }
  assert.ok(isIntent('resume_walk'))
  assert.equal(intent('Resume our walk'),'resume_walk')
  assert.equal(intent('Resume the film',{paused:true}),'release')
  assert.equal(intent('Continue the tour'),'next_stop')
  assert.equal(intent('Keep going'),'more')
  assert.equal(intent('Stop, continue the tour',{paused:true}),'stop')
  assert.equal(intent('Don’t continue',{paused:true}),'refuse')
})

test('a new view invalidates placement-dependent actions but keeps absolute destinations and subjects',()=>{
  for(const action of ['go_photographs','bring_5903','locate_5903','show_crew','team','show_earth','look_ahead','stop'])
    assert.ok(acceptsViewChange(action),action)
  for(const action of ['there','left','resume_walk','show_related','links','show_next','show_title','play','again',
    'go_elsewhere','bring_nope','show_unknown','locate_123','constructor',null])
    assert.ok(!acceptsViewChange(action),action)
})

test('neither a question about the visitor’s own voice nor one about the Moon starts a tape',()=>{
  for(const text of ['did you hear me?','could you hear me out there','can they hear us','what did they say on the Moon?','what did they say out there'])
    for(const room of Object.values(rooms))assert.equal(intent(text,{room}),null,text+' in '+room)
  assert.equal(intent('what did they say?',{room:rooms.descent}),'reply');assert.equal(intent('let me hear the 1202 alarm',{room:rooms.descent}),'hear_request')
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
  assert.equal(tour.view().kind,'team')
  assert.equal(tour.view().destination,'photographs')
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

test('nobody is greeted with a model comparison, and one subject goes the way of a typed word',async()=>{
  let place='Shadow',state='idle',answer='',away=0,known=true
  const issued=[],words=[],seen=[]
  const route={lead(){state='moving';return true},cancel(){state='cancelled'},snapshot:()=>({state}),update(){}}
  const floor={enter(){},leave(){},stop(){},update(){},snapshot:()=>({})}
  const catalog={update(){},steer(){},stop(){},snapshot:()=>({ready:false,frames:[],failed:[]}),async present(kind){issued.push(kind);return true}}
  const friend={word(text){words.push(text);return known},putAway(){away++;return true},seekCollins:()=>'No title here has his name.'}
  const tour=visit({route,catalog,floor,friend,room:()=>place,display:text=>{answer=text;seen.push(text)}})
  tour.enter('walk')
  tour.ask('Take me to The Photographs')
  place='The Photographs';state='arrived'
  tour.after(.04);await tick()
  assert.deepEqual(issued,[])
  assert.match(answer,/way home/)
  tour.ask('go to the photographs')
  assert.deepEqual(issued,[])
  assert.doesNotMatch(seen.join(' '),/DINO|SigLIP|5930/)
  tour.ask('Show me loneliness');await tick()
  assert.deepEqual([words,issued],[['loneliness'],[]])
  assert.match(answer,/loneliness/)
  // Groups of named people still come from the reviewed selection.
  tour.ask('Show me the crew');await tick()
  assert.deepEqual([words,issued],[['loneliness'],['crew']])
  // A word the room does not know falls back to the catalogue.
  known=false
  tour.ask('Show me earthrise');await tick()
  assert.deepEqual(issued,['crew','earthrise'])
  tour.ask('put them away')
  assert.equal(away,0,'a pending catalogue set is the guide’s own')
  tour.ask('put them away')
  assert.equal(away,1);assert.match(answer,/going back/)
  tour.ask('stop')
  assert.equal(away,2)
  tour.ask('who is missing')
  assert.equal(answer,'No title here has his name.')
})

test('a preview cannot steer, play audio, replace a trip or fetch outside a clear gallery position',()=>{
  let room='Shadow',space=true
  const tour=visit({room:()=>room,route:{spaceForPrints:()=>space},floor:{snapshot:()=>({owner:'guide'})}})
  const refused=[]
  tour.link(null,(id,state)=>refused.push([id,state]))
  tour.execute('show_crew',1,true)
  room='The Photographs'
  tour.execute('go_alarm',2,true)
  tour.execute('play',3,true)
  space=false
  tour.execute('team',4,true)
  assert.deepEqual(refused,[1,2,3,4].map(i=>[i,'cancelled']))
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

test('Live accepts a named search across a glance, never across a local takeover',async t=>{
  const sent=[],actions=[]
  let transcript,caption,terminal,micStopped=0,peerClosed=0
  const socket={readyState:1,send:data=>sent.push(JSON.parse(data)),close(){}}
  const receive=event=>socket.onmessage({data:JSON.stringify(event)})
  const mic={addEventListener(){},stop(){micStopped++}}
  class Peer{
    peerConnection={addTrack(){},addEventListener(){}}
    on(type,fn){
      if(type==='session.output_transcript.delta')transcript=fn
      if(type==='session.closed')terminal=fn
    }
    onConnectionEvent(){}
    connect({exchangeSdp}){return exchangeSdp('offer')}
    close(){peerClosed++}
  }
  let revision=1
  const live=liveVisit({code:'demo',floor:{connect(){},snapshot:()=>({owner:'guide'})},view:()=>({revision}),
    caption(text){caption=text},status(){},ended(){},action:(name,seq)=>actions.push([name,seq])},
    {socket:()=>socket,sdk:async()=>({OpenAILiveWebRTC:Peer}),
      capture:async()=>({getAudioTracks:()=>[mic],getTracks:()=>[mic]})})
  t.after(()=>live.close())
  socket.onopen()
  receive({type:'ticket',ticket:'ticket'})
  await tick()
  assert.equal(sent.at(-1).type,'offer')
  receive({type:'answer',sdp:'answer'})
  await tick()
  assert.ok(live.ready)
  const say=delta=>transcript({delta,start_ms:40,end_ms:80})
  say('That frame.')
  say('The visual match')
  assert.equal(caption,'That frame. The visual match')
  say(' is next to the source. Look at the direction of the light across the floor of the cabin.')
  assert.ok(caption.length<=96&&caption.endsWith('the cabin.'))
  const issue=(seq,action,expected=revision)=>receive({type:'action',seq,action,expected})
  revision++
  issue(1,'show_earth',1)
  issue(1,'show_earth',1)
  issue(2,'show_related',1)
  assert.deepEqual(actions,[['show_earth',1]])
  assert.equal(sent.at(-1).state,'cancelled')
  live.cancel()
  live.cancel()
  assert.deepEqual(sent.slice(-2),[{type:'cancel'},{type:'cancel'}])
  issue(3,'go_photographs')
  receive({type:'cancelled'})
  issue(4,'show_crew')
  assert.equal(actions.length,1)
  receive({type:'cancelled'})
  issue(5,'bring_5903')
  assert.deepEqual(actions,[['show_earth',1],['bring_5903',5]])
  issue(6,'progress')
  live.receipt(5,'visible','The prints arrived.')
  assert.equal(sent.at(-1).seq,5)
  live.close()
  assert.equal(micStopped,1)
  assert.equal(peerClosed,0)
  terminal()
  assert.equal(peerClosed,1)
  assert.equal(sent.filter(m=>m.type==='end').length,1)
})

test('the visitor can only join the explicitly configured service in a secure top-level page',()=>{
  const shared={hostname:'museum.example.org',host:'museum.example.org',protocol:'https:'}
  const local={hostname:'127.0.0.1',host:'127.0.0.1:8079',protocol:'http:'}
  const origin='https://voice.example.org'
  assert.deepEqual(endpoint(origin,shared,true,true),{url:'wss://voice.example.org/visit',shared:true})
  assert.deepEqual(endpoint('loopback',local,true,true),{url:'ws://127.0.0.1:8079/visit',shared:false})
  for(const bad of [undefined,'','loopback','http://voice.example.org',origin+'/path',origin+'?code=x',
    'https://voice.localhost','https://192.168.0.1','https://a@voice.example.org',origin+':8443']){
    assert.equal(endpoint(bad,shared,true,true),null)
  }
  assert.equal(endpoint(origin,shared,true,false),null)
  assert.equal(endpoint(origin,shared,false,true),null)
  assert.equal(endpoint(origin,local,true,true),null)
  assert.equal(endpoint('loopback',{...shared,protocol:'http:'},true,true),null)
})
