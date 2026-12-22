import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as radio from '../walk/guide-outside.js'
import {hours as grounded,coming} from '../walk/moon/hours.js'
import {poses,portrait} from '../walk/moon/poses.js'
import {LANDING,LIFTOFF,RADIUS} from '../walk/moon/frame.js'
import {sky,FIRST,LAST} from '../walk/moon/ephemeris.js'
import {NOTES,LAND} from '../walk/moon/ride.js'
import {EYE} from '../walk/moon/gait.js'
import {moon} from './robot-moon.mjs'

const at=(h,m=0,s=0)=>h*3600+m*60+s
const {hours,spots,things,people,topics,told,outsideActions,isOutside,moves,checkLook,outsideIntent,present,hourOf,beside,aboard,houston,since,nameOf,frames}=radio
const facts=[{way:1.28,clock:hours.landed.t,touch:false},{way:1.3,clock:hours.before.t,touch:true}]
// Everything the companion can say about the place, as [where it stands, text, source].
const lines=[
  ...Object.entries(hours).flatMap(([id,h])=>[['say '+id,h.say,h.source],['when '+id,h.when,h.source],['name '+id,h.name,h.source]]),
  ...Object.entries(things).flatMap(([id,t])=>[['about '+id,t.about,t.source],['since '+id,since(id),t.source],['name '+id,t.name,t.source]]),
  ...Object.entries(topics).flatMap(([id,t])=>facts.map(f=>['tell '+id,told(id,f),t.source]))
]

test('the hours of the radio are the hours of the clock outside',()=>{
  assert.deepEqual(Object.entries(hours).map(([id,h])=>[id,h.t]),[coming,...grounded].map(h=>[h.id,h.t]))
  assert.deepEqual([radio.LANDING,radio.LIFTOFF],[LANDING,LIFTOFF])
  // The places of the cameras come from the Moon itself, each with its second.
  assert.equal(frames.size,new Set([portrait,...poses].map(p=>p.id)).size)
  for(const [id,t] of frames)assert(/^as11-\d\d-\d{4}$/.test(id)&&t>LANDING&&t<LIFTOFF,id+' '+t)
})

test('every thing that the friend can name stands on the rebuilt Moon, and comes and goes when the friend says',async t=>{
  const place=await moon('none'),real=new Map(place.world.parts.flatMap(p=>p.spots??[]).map(s=>[s.id,s]))
  // These two are asked for and may still be missing. Then nobody hears a distance.
  const awaited=new Set(['crater','way-back'])
  // The friend speaks in minutes. A time that is measured better is told here, and
  // fails only when it has moved by more than most of a minute.
  const most=45,same=(a,b)=>a===b||Math.abs(a-b)<=most,moved=[]
  for(const [id,[of,,from=0,until=Infinity]] of Object.entries(spots)){
    assert(things[of],id+' belongs to '+of)
    const spot=real.get(id)
    if(awaited.has(id)&&!spot||people.includes(of))continue
    assert(spot,id+' is not on the Moon')
    const there=[spot.from??0,spot.until??Infinity]
    assert(same(there[0],from)&&same(there[1],until),id+' stands there from '+there.join(' until ')+', and the friend says '+from+' until '+until)
    if(there[0]!==from||there[1]!==until)moved.push(id+' '+there.join('-'))
  }
  for(const [id,thing] of Object.entries(things))for(const of of thing.of)assert(spots[of],id+' looks for '+of)
  // The two of them are outside exactly as long as the table says, and nobody else is.
  const company=place.world.parts.find(p=>p.at),there=people.map(id=>things[id].of[0])
  assert(company,'nobody knows where they were')
  for(let t=LANDING;t<LIFTOFF+60;t+=t>at(109,15)&&t<at(111,42)?1:60)
    if(!there.some(id=>spots[id].slice(2).some(edge=>Math.abs(t-edge)<=most)))assert.deepEqual(company.at(t).map(p=>p.id),there.filter(id=>t>=spots[id][2]&&t<spots[id][3]),radio.print(t))
  // A thing that is new out there has no words here yet. It stays unnamed.
  const unnamed=[...real.keys()].filter(id=>!spots[id]);if(unnamed.length)t.diagnostic('not in guide-outside.js: '+unnamed.join(', '))
  if(moved.length)t.diagnostic('measured better in walk/moon: '+moved.join(', '))
  // The words about a place agree with the place.
  const words={nine:9,ten:10,thirteen:13,21:21,25:25,28:28,sixty:62},winds=['north','north-east','east','south-east','south','south-west','west','north-west']
  for(const [id,thing] of Object.entries(things)){
    const said=/^(\w+) metres ([\w-]+) of Eagle/.exec(thing.lies);if(!said)continue
    const {x,z}=real.get(thing.of[0])??(id==='crater'?place.world.ground.craters.find(c=>c.name==='Little West'):{})
    assert(Math.abs(Math.hypot(x,z)-words[said[1]])<1,id+' '+Math.hypot(x,z))
    assert.equal(winds[Math.round(((Math.atan2(x,-z)*180/Math.PI+360)%360)/45)%8],said[2],id)
  }
  // “What they set up stood within thirty metres of Eagle.”
  for(const [id,s] of real)if(['flag','sheet','seismometer','mirror','television'].includes(spots[id]?.[0]))assert(Math.hypot(s.x,s.z)<30,id+' '+Math.hypot(s.x,s.z))
})

test('every line has a source, fits into one answer and keeps the voice of the museum',()=>{
  for(const [where,text,source] of lines){
    assert.equal(typeof text,'string',where)
    assert(text.length>1&&text.length<=230,where+' '+text.length)
    assert(source?.length>3,where+' has no source')
    assert.doesNotMatch(text,/[—–!]|undefined|NaN|\bamazing|unforgettable|breathtaking/i,where)
    assert.doesNotMatch(text,/'/,where+' uses a typewriter apostrophe')
  }
  // What the archive did not keep is never offered.
  for(const id of ['missing','radio'])assert.match(told(id,facts[0]),/isn’t on the tapes|nothing to play/)
  assert.doesNotMatch(told('said',facts[0]),/step for a man/)
  assert.match(told('who',facts[0]),/a program, not a person/)
  assert.match(told('houston',facts[0]),/not Houston/)
})

test('time and light are calculated, not remembered',()=>{
  assert.equal(houston(LANDING),'3:17 in the afternoon, 20 July 1969')
  assert.equal(houston(hours.step.t),'9:55 at night, 20 July 1969')
  assert.match(told('far',{way:389000/radio.LIGHT,clock:0,touch:false}),/^About 389,000 kilometres\. Light takes 1\.3 seconds/)
  assert.match(told('there',{way:1.3}),/2\.6 seconds ago/)
  assert.equal(Math.round(radio.sunHeight(hours.step.t)),14)
  assert.equal(Math.round(radio.sunHeight(LIFTOFF)),22)
  assert.equal(nameOf('door'),'110:43, the big photograph in Shadow')
  // The Sun comes up in the east and climbs evenly, so a day can be read off it.
  const [a,b]=[LANDING,LIFTOFF].map(t=>sky(t).sun),day=360/(b.elevation-a.elevation)*(LIFTOFF-LANDING)/86400
  assert(Math.abs(day-29.5)<.2,'a day of '+day);assert.match(told('day',facts[0]),/29 and a half\.$/)
  for(const [t,days] of [[LANDING,14],[LIFTOFF,13]]){
    assert(Math.abs((180-sky(t).sun.elevation)/360*day-days)<.5);assert.match(told('day',{clock:t}),new RegExp('in about '+days+' days'))
  }
  assert(Math.abs(a.azimuth-90)<2&&Math.abs(b.azimuth-90)<2,'whoever looks at the Sun has north to the left')
  // The last call for fuel, and how long it still took.
  const [left]=NOTES.find(([,text])=>/^Five percent of the fuel/.test(text)),before=LANDING-(LAND.at+left)
  assert(before>50&&before<70,before+' seconds');assert(NOTES.some(([,text])=>/^An alarm\. The computer has more to do than it has time for/.test(text)))
  // What the Earth turns toward them, at every hour of the clock and as long as somebody might stay in it.
  const faces={'South America':x=>x>-75&&x<-45,'the Pacific':x=>x<-120||x>150,'The Atlantic':x=>x>-20&&x<0}
  let named=0
  for(const h of Object.values(hours))for(let t=h.t;t<h.t+1500&&t<LAST;t+=100){
    const said=told('globe',{clock:t}),[place,there]=Object.entries(faces).find(([name])=>said.includes(name))??[]
    if(place){named++;assert(there(sky(t).earth.longitude),place+' at '+t+': '+sky(t).earth.longitude)}
    else{assert.match(said,/^I can’t tell you/);assert(t>h.t,'every hour of the clock has a side to name')}
  }
  assert(named>150);assert.match(told('globe',{clock:at(105)}),/^I can’t tell you/)
  // It hangs where it is, so nobody out there ever waited for an earthrise.
  const [e,f]=[FIRST,LAST].map(t=>sky(t).earth)
  assert(Math.hypot(f.elevation-e.elevation,(f.azimuth-e.azimuth)*Math.cos(e.elevation*Math.PI/180))<2)
  assert.equal(Math.round((at(109,43,16)-at(109,24,12))/60),19)
  // Some things say in their own words when they were there, with the same minutes.
  const own=Object.entries(things).filter(([,t])=>t.when);assert.deepEqual(own.map(([id])=>id),['stick','plaque','ring','strip'])
  for(const [id,t] of own)for(const second of [spots[t.of[0]][2],spots[t.of.at(-1)][3]])
    if(second&&second<LIFTOFF)assert(t.when.includes(radio.print(second).slice(0,-3)),id+' '+radio.print(second)+': '+t.when)
  // The keys that the friend names are on the page: see 'keys' and 'seen'.
  const page=readFileSync(new URL('../walk/index.html',import.meta.url),'utf8')
  for(const [id,key] of [['earlier','['],['later',']'],['seen','P'],['cuff','Q']])assert(page.includes('id="'+id+'"')&&page.includes('aria-keyshortcuts="'+key+'"'),id)
  // What is measured in other files is repeated here as it stands there.
  const horizon=Math.sqrt(2*EYE*RADIUS);assert(horizon<2500&&horizon>2250,'the horizon at '+horizon)
  const flag=readFileSync(new URL('../walk/moon/flag.js',import.meta.url),'utf8');assert.match(flag,/TOP=2\.18\b/);assert.match(flag,/1\.52 m wide/)
  assert.match(told('cloth',facts[0]),/one and a half metres wide, .* a little over two metres up/)
})

test('the friend knows what stands there at which hour',()=>{
  assert(!present('flag',hours.landed.t));assert(present('flag',hours.door.t));assert(present('flag',LIFTOFF+60),'the place where it stood')
  assert.equal(hourOf('flag'),'flag');assert.equal(hourOf('seismometer'),'wish');assert.equal(hourOf('ladder'),'landed')
  assert.equal(hourOf('case'),'landed');assert.equal(hourOf('television'),'flag')
  assert.equal(beside({clock:hours.door.t},1),'instruments');assert.equal(beside({clock:hours.door.t},-1),'washington')
  assert.equal(beside({clock:hours.door.t+300},-1),'door','back to the beginning of this hour first')
  // The clock is on its way: forward to the camera, and back to the first step.
  assert.equal(beside({hour:'camera',clock:hours.step.t+600},1),'flag');assert.equal(beside({hour:'step',clock:hours.camera.t+100},-1),'landed')
  assert.equal(beside({hour:'step',clock:hours.step.t+300},-1),'step');assert.equal(beside({hour:'before',clock:hours.before.t+60},1),null)
  assert.equal(beside({clock:LIFTOFF},1),null);assert.equal(beside({clock:hours.landed.t},-1),'coming');assert.equal(beside({clock:hours.coming.t},-1),null)
  assert(aboard({hour:null,clock:hours.coming.t})&&!aboard({hour:'landed',clock:hours.landed.t}),'before the first hour on the ground they sit in Eagle')
  assert(!aboard({hour:'landed',clock:hours.coming.t+200}),'the clock is on its way out already')
  for(const id of Object.keys(things))if(!['crater','way'].includes(id))assert(hourOf(id)||things[id].of.some(s=>spots[s][2]>0),id)
})

// Typed or spoken, as people say it. The part before the colon is the action.
const table=`
hour_step: show me the first step | take me to the first step | the first step | first step please | go to the first step | turn the clock to the first step | can you show me the first step | can I see the first step | I want to see the first step | one small step | play one small step | let me hear one small step | the giant leap | go back to the first step | show me when they came down the ladder | take me to when Armstrong stepped onto the moon | hear the first step | listen to the first words | play the first step again | turn it to the first step
hour_coming: take me to the landing | show me the landing | go back to the landing | turn the clock to the landing | I want to land Eagle myself | let me fly the landing | can I fly the lander | the last minutes | show me the last minutes before they landed | I want to land | take me to the cockpit | show me how they were coming down
hour_landed: just after the landing | right after the landing | back to the beginning | from the start | start at the beginning | when Eagle landed show me | take me to when they had landed
hour_camera: show me the television camera being carried out | when they carried the tv camera out show me | take me to when the camera was set up
hour_flag: show me the flag going up | show me when they put up the flag | take me to the raising of the flag | show me the flag being raised | turn to the flag raising | I'd really like to see the moment they raised the flag
hour_ways: show me the ways to walk | show me the kangaroo hop | let me see how they walked | show me the different paces | show me the jumping
hour_washington: play the call from the president | let me hear Nixon | take me to the call from Washington | show me the president's call | go to the phone call | turn the clock to the president
hour_door: show me the famous photo | take me to the minute of the photograph I came through | show me the picture I came through | go to the photograph I walked through
hour_instruments: show me the instruments | take me to the experiments | show me when they set up the instruments
hour_wish: take me to the jump Houston wanted | show me one jump please | go to the end of the moon walk
hour_inside: show me the hatch closing | take me to when they went back inside | show me them going back in
hour_before: take me to liftoff | show me the lift off | show me the takeoff | I want to see them leave | take me to the end | show me the launch | when they left the moon show me | go to the last hour | let me see Eagle leave
when_flag: when was the flag put up | when did they put up the flag | what time was the flag raised | when does the flag go up
when_step: when was the first step | when did Armstrong step onto the moon | at what time was the first step | when did they set foot on the moon
when_landed: the eagle has landed | when did they land | when was the landing | what time did Eagle land
when_coming: how did they steer | how did they land | how did Eagle come down | tell me about the landing | what happened during the landing | how long did the landing take
when_before: when did they leave | when was liftoff | when did they take off | when does Eagle leave | when did they leave the moon
when_washington: when did the president call | when was the call from Washington
when_inside: when did they go back inside | when was the hatch closed
when_door: when was the photo I came through taken | when was this picture taken | what's in the visor | when was this taken | when was that one taken | which photo did I come through
later: later | go later | an hour later | next hour | turn the clock forward | forward | go forward in time | next | move the clock ahead | later please | to the next hour | skip ahead | skip this | half an hour later
earlier: earlier | go earlier | previous hour | turn the clock back | back in time | go back in time | go back an hour | rewind | one hour earlier | turn back the clock | earlier please | turn the time back | go back one
time: what time is it | what's the time | what is the mission time | what hour is it | which hour is this | what does the clock say | what day is it today | is it night in Houston
hours: which hours are there | what hours can I turn to | list the hours | what can I see on the clock | what moments are there | show me the hours | can we skip to the good part | take me to the best moment | show me everything
near: what am I looking at | what is this | what's that | what is that thing | what is this thing here | what are these | tell me about this | what do I see here | describe this | what is in front of me | what's this called | explain this | what am I standing next to | is that a mountain | what are those hills | is that the flag | what is the big black thing | what is that hole | I think I see something shiny over there, what could it be | I can't see anything | what am I seeing here
where_flag: where is the flag | where's the flag | which way is the flag | how far is the flag | how do I get to the flag | find the flag | I can't see the flag | flag | the flag | where did they put the flag
where_seismometer: where is the seismometer | wheres the seismometer | where can I find the seismograph | how far away is the seismometer | which direction is the seismometer | where is the moonquake detector | seismometer
where_mirror: where is the mirror | where is the laser reflector | where's the reflector | where are the lasers | where is the laser mirror
where_television: where is the television camera | where's the tv camera | where is the TV | television camera | how far is the tv camera
where_plaque: where is the plaque | where's the plaque | how do I find the plaque | which way to the plaque
where_crater: where is the crater | where's the big crater | how far is the crater | where is little west | which way is the crater | is it possible to walk all the way to the crater | how long would it take to walk to the crater
where_ladder: where is the ladder | how far is the ladder
where_eagle: where is the lander | where is Eagle | how far is the lunar module | which way is the lander | where's the spaceship | how far did I walk
where_sheet: where is the solar wind experiment | where is the foil | where's the solar wind sheet
where_way: how do I get back | where is the way back | how do I get home | where is the exit | how do I get out of here | where is the photograph I came through | where did I come in | how can I go back
find_flag: show me the flag | let me see the flag
find_seismometer: show me the seismometer
find_mirror: show me the mirror
find_plaque: show me the plaque | can I see the plaque
find_crater: show me the crater
find_television: show me the tv camera
lead_flag: take me to the flag | lead me to the flag | walk me to the flag | bring me to the flag | go to the flag | guide me to the flag | bring me the flag | teleport me to the flag | closer to the flag
lead_seismometer: take me to the seismometer
lead_mirror: walk me to the mirror
lead_crater: take me to the crater | lets go to the crater
lead_plaque: take me to the plaque
lead_eagle: take me to the lander | put me next to Eagle
about_flag: why is the flag waving | tell me about the flag | what about the flag | why does the flag look like that | is the flag moving | why does the flag have wrinkles
about_seismometer: what is the seismometer | tell me about the seismometer | what does the seismometer do | how does the seismometer work | what is a seismometer for
about_mirror: what is the mirror for | what does the laser reflector do | tell me about the mirror | is the mirror still used
about_plaque: what does the plaque say | what is written on the plaque | tell me about the plaque | read the plaque to me
about_television: tell me about the tv camera | what did the television camera show
about_crater: how big is the crater | tell me about the crater | how wide is the crater
about_sheet: what is the solar wind experiment | what is the foil for
about_eagle: tell me about the lander | what is the lunar module | what happened to Eagle
about_ladder: how many rungs does the ladder have | tell me about the ladder
about_hatch: how big is the hatch | tell me about the hatch
todo: give me a tip | is there something to see | what can I do here | what can I do | what now | what should I do | what is there to do | what else can I do | I'm bored | give me an idea | anything else to see | what should I look at | something to do | what's left | what do you recommend | where should I go | anything I should not miss | what have I missed | is there more to see | what do most people look at
done: what have I done | what did I do | what have I seen | show me my list | read me my list | how much have I done | how am I doing | did I win | what's the record | how high did I jump | what's my best throw | how many things have I done
tell_far: how far is home | how far is the Earth | how far away is the Earth | how far away am I | what is the distance to Earth | how many kilometres is it home | how far am I from home
tell_quiet: why is it so quiet | why is it silent | why can't I hear anything | why is there no sound | it is so quiet | why do I hear nothing | can you hear anything on the moon | is there sound on the moon
tell_black: why is the sky black | why is it so dark up there | why is the sky dark | why is it black in daytime | what colour is the sky | how come it's dark but sunny
tell_stars: where are the stars | why are there no stars | I can't see any stars | why can't I see stars | are there stars | no stars
tell_dust: why does the dust fall like that | why does the dust fly so far | why is the dust so strange
tell_jump: how high can I jump | how far can I jump | can I jump here | how do I jump higher | why can I jump so high | can I fly
tell_weight: why am I so light | how strong is the gravity | what is the gravity here | how much do I weigh here | why is it so hard to stop
tell_columbia: where is Columbia | where is Collins | where is Michael Collins | where is the command module | who is in orbit | what is Collins doing
tell_there: keep talking | say something | are you there | are you still there | can you hear me | do you read me | do you copy | hello are you there | is anyone there | are you here | talk to me | are you still talking | are you at home | friend | is that you up there
tell_alone: am I alone | am I alone here | where is everybody | where are the astronauts | is anybody here | is there anyone else here | why is nobody here | where are Neil and Buzz | who is inside the lander | is somebody in Eagle | what are Neil and Buzz doing
tell_missing: play magnificent desolation | can I hear Aldrin on the ladder | play the plaque being read | let me hear the flag being raised
tell_radio: what is on the radio | what tapes are there | why is there no radio | are there recordings
tell_prints: whose footprints are these | are these my footprints | tell me about the footprints | do my footprints stay | who made these tracks | will my footprints stay forever | what are the tracks on the ground
tell_pictures: how do I take a picture | can I take a photo | take a picture of me | how does the camera work | can I take pictures here
tell_stone: can I throw a stone | how do I pick up a rock | what are these rocks | pick up a stone | can I take a rock home
tell_sun: where is the Sun | how high is the sun | what time of day is it | is it morning here
tell_earth: where is the Earth | where's home | can I see the Earth | which one is the Earth | show me the Earth | where is Houston | what's that blue thing | what's that bright thing in the sky | what is that light up there
tell_real: who built this | is this real | is it real | is this fake | was it a hoax | how accurate is this | is this a simulation | did they really land here | is everything here real | how many craters are there | are the rocks real | is the flag real | is this the real lander
tell_stay: how long did they stay | how long were they on the moon | how long was the walk | how long did they walk
tell_where: where am I | what place is this | where are we | what is this place | where did they land | hey can you tell me where I am right now
tell_houston: are you Houston | is this mission control | can I talk to Houston | Houston do you read
tell_who: who are you | what are you | are you a robot | are you real | are you an AI | what is your name | are you human | tell me about yourself | have you ever been here
tell_hello: hello | hi | hey there | hello friend | hello from the moon | good evening
tell_thanks: thank you | thanks | thanks a lot | thank you very much
tell_wonder: I feel so small | wow | this is amazing | beautiful | it is so beautiful | that is incredible | I love this
tell_feel: is it dangerous out here | I'm stuck | I'm scared | this is scary | I feel lonely | I'm lost | I feel dizzy | what if I fall | SOS
tell_shadow: why are the shadows so dark | why are the shadows so long | why is the shadow black | what about my shadow | too dark | turn on the light | where does the light come from
tell_lead: come with me | will you come with me | walk with me | show me around | lead the way | give me a tour | can you come here | why don't you come | follow me | take me around | come outside | can you turn me around | can we go together | do you want to come here
tell_delay: why does it take so long | why are you so slow | why is there a delay | how long does it take for a message to arrive | why do you answer so late
tell_museum: go to the photo room | take me to the descent | show me the projector | show me the big screen | take me to investigations | go to the first step room
home: bring me home | take me home | I want to go home | I want to go back | go home | let's go home | back to the museum | take me back | bring me back to the museum | home | I'm done here take me home | get me out of here | I want to go back to Earth | beam me up | return to Earth | take me back inside | let me out | I want to leave | leave the moon | can we go back now | time to go home | I'd like to come home now | bring me back | I'm finished here
stay: don't bring me home | I don't want to go home | no | not now | never mind | don't turn the clock | don't go back
stop: stop | be quiet | stop talking | quiet | shut up | leave me alone | cancel | enough | hush
repeat: say that again | repeat that | what did you say | again | pardon | I didn't hear you | can you repeat that please | sorry what | come again
end_visit: hang up | end the call | end call | close the radio
help: help | how does this work | what can I ask you | what do you know | what can you help me with | I have a question | can I ask you something
search_footprint: show me photographs of a footprint | find pictures of the footprint
search_earth: show me photos of the Earth | is there a photo of the Earth
search_loneliness: search for pictures of loneliness
tell_pins: where did they take the famous photo | how do I match a photo | what is that pin | where was 5872 taken | where can I see what a camera saw | where did Neil take the picture from | what is a panorama | what is this panorama | why are there photos all around me | what are the photographs around me | how do I get out of this view | why am I standing in a photograph | why did the photo appear
tell_keys: what does E do | what is on my left cuff | how do I see the list | what are the controls | how do I turn the clock | what keys are there | which button do I press | controls
tell_legs: can I run | can I sit down | how do I move | how do I look up | how do I turn around | how do I walk
tell_said: what did Neil Armstrong say | what were his first words | did he forget the a | why did he say one small step for man
tell_crew: who went first | who was the first man on the moon | tell me about the crew | how many people were on the moon | who is Neil Armstrong
tell_did: did they leave anything behind | what did they do here | what did they leave behind | what did they put on the ground | how many stones did they collect
tell_air: what would happen without a suit | is there air | is there any wind | can I take off my helmet
tell_beep: what was that beep | why do I hear breathing
tell_mute: turn off the radio | stop the tape | too loud | turn it down | can you turn the radio down | turn up the volume
tell_line: why does your voice sound so strange | I can hear you
tell_bye: goodbye | that's all | see you
tell_with: I miss you | stay with me | how are you | how is everyone at home
tell_see: what do you see | look at me | can you see me | are you watching | can you see the flag
tell_warm: how hot is it | is it cold here
around: what's over there | how far is it | what is around me | what is nearby
side_left: what is on my left
side_right: what's to the right
side_ahead: what is ahead of me
side_behind: what is behind me
now: what is happening | what are they doing now | nothing is happening | what are they doing | what are the astronauts doing
next: what happens next | and then what | when is the next thing happening
again: play it again | can I hear that again | replay that | start again | I missed it | did I miss something | play the tape again | from the beginning of this hour
tell_more: more | tell me more | go on | and then | is there anything else | you already said that
tell_joke: tell me a joke | make me laugh
tell_face: who is in the photo | is that Neil | is that Buzz in the picture | who is the man in this picture | is Neil in this picture
tell_fell: is the flag still standing | what happened to the flag | did the flag fall
tell_size: how tall is Eagle | how big is the lander
tell_cabin: can I climb the ladder | can I go inside Eagle | open the hatch | what does it look like inside the lander | can I see inside
tell_alarm: what was the alarm | what was the 1202 alarm
tell_fuel: how much fuel was left
tell_farthest: how far did they walk | how far did Armstrong go from Eagle
tell_limit: how much air do I have left | am I going to run out of oxygen | when do I have to go back | how much longer can I stay | how much longer | can I stay here forever
tell_bright: why is the ground so bright | why is everything so grey | what colour is the moon
tell_soil: what is the ground made of | what is the dust | tell me about the dust | is this sand | is the moon made of cheese | does the dust stick to my suit
tell_day: how long is a day here | when does the sun set | when does it get dark
tell_north: which way is north | which direction am I facing
about_foil: what is the gold stuff on the legs | why is it wrapped in gold foil | is there gold on the moon | is that gold real
tell_words: what are they saying | what is he saying | I can't understand them | what did he just say | are there subtitles | who is that on the radio | whose voice is that | who is talking | who is speaking
tell_second: when did Aldrin come out | when did Buzz step on the moon | show me Aldrin stepping out | did Buzz follow him out
tell_crosses: what are the crosses in the photo | what are those crosses | why are there crosses
tell_globe: can I see the USA from here | which country is that on Earth | can I see my house from here | where is Africa
tell_nearside: is this the dark side of the moon | where is the far side | why does the Earth not move | does the Earth set here
tell_photographer: who took this photograph | why is there no photo of Armstrong | who is behind the camera | who was the photographer | where are the photographers
where_neil: where is Neil Armstrong | where was Neil standing | show me Neil | Neil Armstrong | what is Neil doing | what is Neil Armstrong doing right now
where_buzz: where is Buzz | where's Buzz Aldrin now | find Aldrin | what is Buzz doing
lead_buzz: take me to Buzz | follow Buzz
when_neil: when did Neil come out
tell_source: how do you know | are you sure | where did you get that from | can I trust you | that's not true | prove it | really
tell_message: tell my mum I'm on the moon | say hi to everyone
tell_original: are these real voices | is this the original sound | is this really what they said
tell_clock: what is the mission clock | what does 110:43 mean | what do the numbers mean | why does the clock start at 102 | why did the clock move | why did the clock jump | why did the time change | why does the clock change by itself
tell_cloth: how big is the flag | how tall is the flag
tell_edge: how far can I go | is there an edge | where does the world end | how far is the horizon
tell_close: how do I hang up | how do I end this
about_engine: what's under Eagle
tell_seen: what does Seen mean | what does the Seen button do | what does P do | what do the photographs show | what do the photos really show | which part of this was photographed | how much of the ground was photographed | why did everything go dark | what are these lines | show me only what was photographed | why is the ground dark | why is most of the ground black | why did it go dark | what is the bright part of the ground | turn the lights back on
about_ring: what is the ring | what did Armstrong throw | what did he throw
where_ring: where is the ring | where is the ring Armstrong threw
find_ring: show me the ring he threw
about_stick: what is the camera on the stick
lead_way: take me back to the photo
null: how old is this rock | how heavy is the lander | why did Armstrong go first | what did they eat | are there aliens | is there water here | where did they pee | how is the weather in Paris | what is two plus two | my dog likes cheese | purple monkey dishwasher | who won the football | can I plant my own flag | what made the craters | where is the rover | who owns the moon | when did they come back to Earth | what's the weather like at home | who paid for this | why America | can I swim | can I see the space station | what did it smell like | did they sleep on the moon | was anyone hurt | were they scared | why did they go to the moon | how much did it cost | what's the weather in Houston | how much did the flag cost | what color is the flag now`.trim().split('\n').map(row=>{const at=row.indexOf(': ');return [row.slice(0,at),row.slice(at+2).split(' | ')]})

test('more than five hundred ways to say it lead to one closed list',()=>{
  const wrong=[];let n=0
  for(const [action,phrases] of table)for(const text of phrases){
    n++
    const got=outsideIntent(text)
    if(String(got)!==action)wrong.push(`${text}: ${got}, not ${action}`)
    assert(got===null||isOutside(got),got)
  }
  assert.deepEqual(wrong,[])
  assert(n>500)
  assert.equal(new Set(table.flatMap(([,phrases])=>phrases)).size,n,'every phrase is another one')
  // Every kind of question has at least one phrase in the table.
  const kinds=a=>a.replace(/^(hour|when|where|find|lead|about|search|side)_.*/,'$1'),tried=new Set(table.map(([a])=>kinds(a)))
  assert.deepEqual([...new Set(outsideActions.map(kinds))].filter(k=>!tried.has(k)).sort(),['clarify','tell_fine'])
})

test('a bare yes means the last offer, and nothing without one',()=>{
  assert.equal(outsideIntent('yes please','hour_step'),'hour_step')
  assert.equal(outsideIntent('ok do it','later'),'later')
  assert.equal(outsideIntent('yes'),'tell_fine')
  assert.equal(outsideIntent('no thanks','hour_step'),'stay')
  assert.equal(outsideIntent('where is the flag','hour_step'),'where_flag','a new question is a new question')
})

test('“it” and “there” mean what was named last, and nothing without a name',()=>{
  const thing={where_:['where is it','how far is it','and where is it now','where is that'],lead_:['take me there','bring me to it','let’s go there'],find_:['show me that','can I see it','let me see it'],
    when_:['when was that','when was it put there','and when was it'],about_:['what is it','tell me more about it','what is it for','what does it do','how does it work','what was it used for']}
  for(const [kind,list] of Object.entries(thing))for(const text of list){
    assert.equal(outsideIntent(text,null,'mirror'),kind+'mirror',text)
    assert.equal(outsideIntent(text,null,'washington'),{where_:null,lead_:'hour_washington',find_:'hour_washington',when_:'when_washington',about_:'when_washington'}[kind]??outsideIntent(text),text)
    for(const odd of [null,'nobody','__proto__','constructor',7,{}])assert.equal(outsideIntent(text,null,odd),outsideIntent(text),text)
  }
  // Whatever lies before the eyes is “that” and “this”, and an offer comes first.
  assert.equal(outsideIntent('what is that',null,'mirror'),'near');assert.equal(outsideIntent('tell me about this',null,'mirror'),'near')
  assert.equal(outsideIntent('take me there','hour_flag','mirror'),'hour_flag');assert.equal(outsideIntent('where is the ladder',null,'mirror'),'where_ladder')
  assert.equal(outsideIntent('don’t take me there',null,'washington'),'stay')
  // “He” is one of the two, and only if his name was the last one.
  const he={where_neil:['where is he','where is he now','what is he doing','is he still there','where did he go','how far away is he'],find_neil:['show me him','can I see him'],
    lead_neil:['take me to him','follow him'],when_neil:['when did he come out','when did he go back in'],tell_crew:['who is he'],tell_did:['what did he do']}
  for(const [action,list] of Object.entries(he))for(const text of list){
    assert.equal(outsideIntent(text,null,'neil'),action,text)
    assert.equal(outsideIntent(text,null,'mirror'),outsideIntent(text),text)
  }
  // A size or an age that is written down, and nothing for one that is not.
  for(const [text,it,action] of [['how big is it','flag','tell_cloth'],['how tall is it','eagle','tell_size'],['how deep is it','crater','about_crater'],['how old is it','crater','when_crater'],
    ['how big is it','mirror',null],['how old is it','flag',null],['how heavy is it','eagle',null],['how much did it cost','flag',null],['how long did it last','washington','when_washington'],
    ['is it far','flag','where_flag'],['is it still there','flag','where_flag'],['show me','flag','find_flag'],['show me','step','hour_step'],['show me',null,null]])
    assert.equal(outsideIntent(text,null,it),action,text+' '+it)
})

test('a denied order and a question about an hour turn nothing',()=>{
  for(const text of ['don’t bring me home','please do not turn the clock','I don’t want to go home','never take me to liftoff'])assert(!moves(outsideIntent(text)),text)
  for(const text of ['when was liftoff','what happened at the landing','tell me about the first step','who made the first step'])assert(!moves(outsideIntent(text)),text)
  assert(!isOutside('constructor'));assert(!isOutside('hour_moon'));assert(!isOutside('go_step'));assert(!isOutside('__proto__'));assert(!isOutside(null))
  assert(isOutside('search_moon'));assert(!isOutside('search_<b>'))
})

test('nothing that a visitor types gets out of the closed list or takes long',()=>{
  const words=[...new Set(table.flatMap(([,p])=>p).join(' ').split(' ')),'110:10','999:99','<b>','__proto__','constructor','%00','🙂','—'],pick=()=>words[Math.floor(Math.random()*words.length)]
  outsideIntent('warm up')
  const from=performance.now()
  for(let i=0;i<4000;i++){
    const text=Array.from({length:1+Math.floor(Math.random()*12)},pick).join(' '),got=outsideIntent(text)
    assert(got===null||isOutside(got),text+' → '+got)
  }
  assert(performance.now()-from<6000)
  for(const odd of ['',' ','?!',null,undefined,42,{},[],'a'.repeat(1e5),'why '.repeat(5000)])assert(outsideIntent(odd)===null||isOutside(outsideIntent(odd)),String(odd).slice(0,20))
})

test('a look carries ids and numbers from closed lists, whatever arrives',()=>{
  const good={hour:'flag',clock:396601.4,near:'flag-pole',match:'as11-40-5872',metres:12.4,holding:true,done:3}
  assert.deepEqual(checkLook(good),{hour:'flag',clock:396601,near:'flag-pole',match:'as11-40-5872',metres:12,holding:true,done:3})
  for(const raw of [null,undefined,'x',5,[],()=>{},true])assert.equal(checkLook(raw),null)
  const bad=checkLook({hour:'constructor',clock:'now',near:'<b>',match:'../../etc',metres:-4,holding:'yes',done:1e9,name:'Ann',words:'where is it'})
  assert.deepEqual(bad,{hour:null,clock:369000,near:null,match:null,metres:0,holding:false,done:99})
  assert.deepEqual(Object.keys(checkLook({near:'stone-17',clock:NaN,metres:Infinity})),['hour','clock','near','match','metres','holding','done'])
  assert.equal(checkLook({near:'__proto__'}).near,null)
  assert.equal(checkLook({hour:{toString:()=>'flag'}}).hour,null)
})
