import test from 'node:test'
import assert from 'node:assert/strict'
import {intent,isIntent} from '../walk/guide-intent.js'
import {story} from '../walk/guide-story.js'
import {visit} from '../walk/guide.js'

const start={x:0,z:3.6,y:1.64,pitch:0,yaw:0}
const empty={frames:[]}
const book=(pose=()=>start,read=()=>null,room=()=>'Shadow')=>story({pose,room,read})

test('side of the room, side of the screen and print choice are distinct',()=>{
  const frames=['S69-39601','S69-39600','S69-39817']
  for(const [words,want,ctx=empty] of [
    ['What’s happening on our right side?','look_right',{frames}],
    ['Tell me more about the film on my left','look_left'],
    ['What if we turned right?','look_right'],
    ['Which door is on my right?','look_right',{frames}],
    ['The one on the right','right',{frames}],
    ['What’s the photograph on the right?','print_right'],
    ['What am I looking at?','inspect'],
    ['What’s directly behind us?','look_behind'],
    ['Where are we?','survey'],['What rooms are there?','layout'],
    ['Go through the door to our left','visit_left'],
    ['Turn towards it','turn_there'],['Take us there','there'],
    ['Go on','more'],['Tell me about 1202','alarm_story'],
    ['What did we just hear?','heard'],['What’s going on around here?','survey'],
    ['The ones on the ground','show_houston',{kind:'team'}],
    ['Show me around','follow_story'],['Next stop','next_stop'],['Stop before the next stop','stop']
  ]){
    assert.equal(intent(words,ctx),want,words)
    assert.ok(isIntent(want))
  }
})

test('a remembered door survives a turn and expires on a new room or end',()=>{
  const pose={...start}
  let room='Shadow'
  const s=book(()=>pose,()=>null,()=>room)
  const ask=q=>s.describe(intent(q,empty),empty)
  assert.match(ask('What’s on our right side?'),/1,361/)
  assert.equal(s.target('there'),'doorPhotos')
  pose.yaw=Math.PI/2
  s.update(9)
  assert.ok(!s.marker())
  assert.equal(s.target('right'),'doorDescent')
  assert.match(ask('Tell me more'),/lander/)
  assert.match(ask('Go on'),/5930/)
  assert.equal(s.target('there'),'doorPhotos')
  room='The First Step'
  s.update(.01)
  assert.equal(s.target('there'),null)
  room='Shadow';pose.yaw=0
  s.end()
  assert.match(ask('What’s on my right?'),/1,361/)
  assert.match(ask('And on the other side?'),/52 dials/)
})

test('a surface hit takes precedence over the sector and has its own follow-up',()=>{
  const hit={id:'test',kind:'photo',name:'Print A',detail:'A detail',more:'A second detail'}
  const pose={...start}
  const s=book(()=>pose,(_,side)=>side==='left'?hit:null)
  assert.match(s.describe('print_left',empty),/Print A/)
  assert.equal(s.describe('more',empty),hit.more)
  assert.notEqual(s.describe('more',empty),hit.more)
  pose.pitch=1.2
  assert.match(s.describe('inspect',empty),/look down/i)
  assert.equal(s.target('there'),null)
})

test('a visitor controls the pace of the trail and each fact is new',()=>{
  const s=book()
  const lines=['alarm_story','more','more','more'].map(a=>s.describe(a,empty))
  assert.equal(new Set(lines).size,4)
  assert.match(lines[1],/five seconds/i)
  assert.match(lines[2],/23 seconds/)
  assert.deepEqual([true,false,false,false,false].map(start=>s.advance(start,empty)),
    ['show_houston','go_descent','request','reply',undefined])
  s.end()
  assert.match(s.describe('story',empty),/visor/)
  assert.equal(s.advance(true,empty),'show_visor')
  s.end()
  assert.deepEqual([true,false,false,false,false].map(start=>s.advance(start,empty)),
    ['show_houston','go_descent','request','reply',undefined])
  s.end()
  assert.equal(s.describe('alarm_story',empty),lines[0])
})

test('directions identify the near doorway and preserve the distant destination',()=>{
  const s=book(()=>({...start,x:12,yaw:-Math.PI/2}),()=>null,()=>'The Photographs')
  const q=intent('Which way do we go to The missing voice?',empty)
  assert.equal(q,'way_tapes')
  const directions=s.describe(q,empty)
  assert.match(directions,/Behind you.+Shadow.+Investigations.+The missing voice/)
  assert.equal(s.target('there'),'fromPhotos')
  s.indicate('fromPhotos')
  assert.equal(s.destination(),'tapes')
  s.describe('look_left',empty)
  assert.equal(s.destination(),null)
})

test('a second request for a detail picks a different exhibit in Shadow',()=>{
  const s=book()
  assert.match(s.describe(intent('What am I missing?',empty),empty),/taking the picture/)
  assert.equal(s.target('there'),'portrait')
  assert.match(s.describe(intent('Show me something easy to miss',empty),empty),/5906/)
  assert.equal(s.target('there'),'prints')
})

test('an already aligned arrival cannot overwrite an immediate question on the next frame',()=>{
  let answer,state='idle'
  const route={lead(){state='moving';return true},face(){return true},snapshot:()=>({state})}
  const v=visit({route,room:()=>'Shadow',pose:()=>start,display:t=>answer=t,
    read:()=>({kind:'photo',name:'AS11-40-5903',detail:'Aldrin'}),
    catalog:{snapshot:()=>empty,stop(){},update(){}},floor:{stop(){}}})
  v.ask('What am I missing?')
  v.ask('Take me there')
  state='arrived'
  v.after(.016)
  v.ask('What am I looking at?')
  v.after(.016)
  assert.match(answer,/AS11-40-5903/)
})

test('a question while walking cannot replace the destination, steer or play media',()=>{
  let dest,mode,target,answer
  const route={lead(d,m,p){dest=d;mode=m;target=p;return true},snapshot:()=>({state:'moving'})}
  const v=visit({route,room:()=>'Shadow',pose:()=>start,display:t=>answer=t,
    catalog:{snapshot:()=>empty,stop(){}},floor:{stop(){}}})
  v.ask('Go to The First Step')
  assert.equal(dest,'step')
  v.ask('What’s happening on our right side?')
  assert.match(answer,/The Photographs/)
  assert.equal(v.view().destination,'step')
  assert.equal(dest,'step')
  v.ask('Take me there')
  assert.equal(dest,'photographs')
  assert.equal(mode,'walk')
  assert.equal(target.name,'the door to The Photographs')
  v.ask('What am I missing?')
  v.ask('Take me there')
  assert.equal(dest,'shadow')
  assert.match(answer,/portrait of Buzz Aldrin/)
})
