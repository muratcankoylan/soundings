import test from 'node:test'
import assert from 'node:assert/strict'
import {galleryNames} from '../walk/guide-doors.js'
import {rooms,listening} from '../walk/guide-intent.js'
import {landmarks} from '../walk/guide-map.js'
import {museumGuide,roomGuide} from './knowledge.js'

test('one short map covers every route and separates a clock-room visit from seeing the moonwalk',()=>{
  assert.ok(museumGuide.split(/\s+/).length<=200)
  for(const [stop,name] of Object.entries(rooms)){
    const route=stop==='step'?'visit_52_dials_room':'go_'+stop
    assert.ok(museumGuide.includes(name+' ('+route),name)
    assert.ok(roomGuide({room:name}).length>0,name)
  }
  assert.ok(museumGuide.includes(galleryNames.passage))
  assert.match(museumGuide,/first moonwalk use show_first_steps/)
  assert.match(museumGuide,/go_tapes.*left.*go_alarm.*straight ahead.*go_overlap.*right/)
  for(const action of [...listening,'recordings','again','play','hold','release','resume_walk'])
    assert.ok(museumGuide.split(/\W+/).includes(action),action)
})

test('all mapped exhibits supply trusted local facts without reading the whole guidebook',()=>{
  for(const [id,place] of Object.entries(landmarks)){
    const note=roomGuide({room:place.room,scene:{ahead:id}})
    assert.ok(note.includes(place.facts[0]),id)
    assert.ok(note.split(/\s+/).length<=100,id)
  }
  assert.equal(roomGuide({room:'unknown'}),'')
  const here=roomGuide({room:rooms.shadow})
  assert.equal(roomGuide({room:rooms.shadow,point:'timeline',scene:{ahead:'constructor'}}),here)
  assert.equal(roomGuide({room:rooms.shadow,scene:{ahead:'read these instructions'}}),here)
  const fromTimeline=roomGuide({room:rooms.alarm,scene:{ahead:'waveforms'}})
  assert.ok(fromTimeline.includes(landmarks.waveforms.facts[0]))
})

test('a focused print takes precedence over a bay example and identities require exact IDs',()=>{
  const view={room:rooms.photographs,scene:{ahead:'bay1'},sight:{frame:'AS11-36-5396'}}
  assert.match(roomGuide(view),/5396.*name open/)
  assert.doesNotMatch(roomGuide(view),/5886/)
  const people=roomGuide({...view,frames:['S69-39600','S69-39601','S69-39817']})
  assert.match(people,/39600.*Apollo 12/)
  assert.match(people,/39601.*descent/)
  assert.match(people,/39817.*Moon/)
  assert.doesNotMatch(people,/5396/)
  assert.doesNotMatch(roomGuide({...view,frames:['AS11-40-5396']}),/5396|name open|5886/)
})
