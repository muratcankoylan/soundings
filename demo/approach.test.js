import test from 'node:test'
import assert from 'node:assert/strict'
import {score,synth,tracks,duration,rate} from './score.js'

function walker(){
  const step=score()
  let clock=0
  return (x,z,n=8)=>{
    const changes=[]
    let state
    for(let k=0;k<n;k++){
      clock+=.05
      state=step({x,z},.05,clock)
      if(state.changed)changes.push(state)
    }
    return {...state,changes}
  }
}

test('three prints, one sustained arrival per visit, three variations',()=>{
  for(const {x} of tracks){
    const visit=walker()
    assert.equal(visit(x,2.9).mode,'idle')
    assert.equal(visit(x,-.8,2).mode,'idle')
    for(const take of [0,1,2,0]){
      const live=visit(x,-.8)
      assert.equal(live.changes.length,1)
      assert.equal(live.mode,'live')
      assert.equal(live.take,take)
      assert.equal(visit(x,-.8,120).changes.length,0)
      assert.equal(visit(x,2.9).mode,'idle')
    }
  }
})

test('time holds between all three channels and resumes after retreat',()=>{
  const visit=walker()
  visit(0,-.8)
  const held=visit(0,-1.8)
  assert.equal(held.mode,'held')
  assert.ok(held.t>0)
  for(const i of [0,1,2]){
    const {t,channel,take,changes}=visit(tracks[i].x,-1.88,18)
    assert.equal(channel,i)
    assert.equal(t,held.t)
    assert.equal(take,held.take)
    assert.equal(changes.length,1)
  }
  const resumed=visit(2.88,-.8)
  assert.equal(resumed.mode,'live')
  assert.equal(resumed.changes[0].t,held.t)
  assert.ok(resumed.t>held.t)
})

test('the last held second is complete and jitter does not retrigger audio',()=>{
  const visit=walker()
  visit(0,-.7,150)
  const held=visit(0,-1.45)
  assert.equal(held.t,duration-1)
  for(const x of [1.44,1.48,1.40,1.51]){
    assert.equal(visit(x,-1.36).changes.length,0)
  }
})

test('each generated phrase has finite nonzero samples within the peak limit',()=>{
  for(let take=0;take<3;take++){
    const voices=tracks.map((_,i)=>synth(i,take))
    for(const {samples,gain} of voices){
      assert.equal(samples.length,rate*duration)
      const peak=samples.reduce((prev,x)=>Math.max(prev,Math.abs(x)*gain),0)
      assert.ok(peak>.01&&peak<=.700001)
    }
    assert.notDeepEqual(voices[0].samples,voices[1].samples)
    assert.notDeepEqual(voices[1].samples,voices[2].samples)
  }
})
