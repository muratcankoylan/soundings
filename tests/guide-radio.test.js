import test from 'node:test'
import assert from 'node:assert/strict'
import {visit} from '../walk/guide.js'
import {rooms,intent} from '../walk/guide-intent.js'

// Exercise the walk controller at the audio boundary. The floor tests cover
// the mixer itself. Here we can delay or supersede individual tape receipts.
function fixture(start='shadow',enabled=true){
  let room=rooms[start],state='idle'
  const trips=[],messages=[],receipts=[],clips=[]
  const route={
    snapshot:()=>({state}),
    lead(dest,mode){trips.push(dest);state=mode==='walk'?'moving':'pointing';return true},
    cancel(){state='cancelled'}
  }
  const audio={state:'idle',background:enabled}
  const floor={
    enter(){this.active=true},stop(){audio.state='idle'},
    snapshot:()=>audio,
    background(on){return audio.background=on&&enabled},
    listen(which){
      const {promise,resolve}=Promise.withResolvers()
      audio.state='loading'
      clips.push({which,resolve})
      return promise
    }
  }
  const tour=visit({floor,route,room:()=>room,display:text=>messages.push(text),
    catalog:{snapshot:()=>({frames:[]}),update(){},stop(){},steer(){}}})
  tour.link(null,(seq,status)=>receipts.push([seq,status]))
  tour.enter('walk')
  return {tour,trips,messages,receipts,clips,
    move(dest){room=rooms[dest];tour.after(.1)},
    async play(cue){
      Object.assign(audio,{state:'started',cue,channel:'HR2.13',duration:2.56})
      clips.at(-1).resolve({...audio})
      await Promise.resolve()
    },
    end(){audio.state='ended';tour.after(.1)}
  }
}

test('listing radio clips answers the visitor in place without selecting a tape',()=>{
  const {tour,trips,messages,clips}=fixture('photographs')
  for(const words of ['Can you list the recordings?', 'What can I listen to?']){
    tour.ask(words)
    for(const topic of [/1202/,/Houston/,/Earth/,/relay/i])assert.match(messages.at(-1),topic)
  }
  assert.deepEqual(trips,[])
  assert.deepEqual(clips,[])
  assert.equal(tour.view().cue,null)
})

test('direct listening and replay keep the walk intact and report actual playback',async()=>{
  const {tour,trips,messages,clips,receipts,play,end}=fixture()
  tour.execute('go_step',1)
  for(const [words,cue] of [
    ['Could you play the 1202 alarm?', 'request'],
    ['Can I hear Houston’s reply?', 'reply'],
    ['Let me hear the Earth call', 'earth'],
    ['Play the other channel', 'echo'],
    ['Play it again', 'again']
  ]){
    const seq=clips.length+2
    tour.execute(intent(words,tour.view()),seq)
    assert.equal(clips.at(-1)?.which,cue,words)
    assert.equal(receipts.some(([i])=>i===seq),false)
    await play(cue==='again'?'echo':cue)
    assert.deepEqual(receipts.at(-1),[seq,'started'])
    end()
    assert.deepEqual(receipts.at(-1),[seq,'ended'])
    assert.equal(tour.view().destination,'step')
  }
  tour.ask('What did we just hear?')
  assert.match(messages.at(-1),/relay/)
  assert.deepEqual(trips,['step'])
})

test('an obsolete or unavailable clip cannot replace the last confirmed cue',async()=>{
  const {tour,clips,receipts,play,end}=fixture()
  tour.execute('hear_request',1)
  await play('request')
  end()
  tour.execute('hear_earth',2)
  tour.execute('hear_echo',3)
  clips[1].resolve({state:'interrupted'})
  clips[2].resolve({state:'unavailable'})
  await Promise.resolve()
  assert.equal(tour.view().cue,'request')
  assert.deepEqual(receipts,[[1,'started'],[1,'ended'],[3,'failed']])
})

test('muting the room radio preserves the walk and respects disabled sound',()=>{
  const {tour,trips,clips}=fixture()
  tour.execute('go_descent')
  assert.equal(tour.view().background,true)
  tour.ask('Stop the background radio')
  assert.equal(tour.view().background,false)
  tour.ask('Bring back the room radio')
  assert.equal(tour.view().background,true)
  assert.equal(tour.view().destination,'descent')
  assert.deepEqual(trips,['descent'])
  assert.deepEqual(clips,[])
  const silent=fixture('shadow',false)
  silent.tour.execute('radio_on')
  assert.equal(silent.tour.view().background,false)
  assert.match(silent.messages.at(-1),/disabled/)
})

test('another room honours manual visits and never selects the current room',()=>{
  const {tour,move,trips}=fixture()
  move('photographs')
  move('shadow')
  tour.ask('Let’s go to another room')
  assert.equal(trips[0],'descent')
  const full=fixture()
  for(const dest of Object.keys(rooms))full.move(dest)
  full.move('shadow')
  full.tour.execute('another')
  assert.ok(full.trips[0]&&full.trips[0]!=='shadow')
})
