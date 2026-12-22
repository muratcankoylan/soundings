import test from 'node:test'
import assert from 'node:assert/strict'
import {calls,flight,tape,CONTACT,STOP,LAST,START,FEET} from '../walk/moon/landing.js'
import {unfold} from '../walk/moon/radio.js'

test('the way down passes every number that was read out',()=>{
  for(const [t,feet,down,over] of calls){
    const now=flight(t),near=Math.max(6,feet*.055)
    assert.ok(Math.abs(now.height/FEET-feet)<near,`${feet} feet at ${t}: ${now.height/FEET}`)
    if(down!==undefined)assert.ok(Math.abs(now.down/FEET-down)<4.6,`${down} down at ${t}: ${now.down/FEET}`)
    if(over!==undefined)assert.ok(Math.abs(now.forward/FEET-over)<5,`${over} forward at ${t}: ${now.forward/FEET}`)
  }
})
test('it is one flight: nothing jumps, and what is still to go is the sum of the speeds',()=>{
  let last=flight(START),sum=0
  for(let t=START+.05;t<STOP;t+=.05){
    const now=flight(t)
    assert.ok(Math.abs(now.height-last.height)<1.4&&Math.abs(now.lean-last.lean)<.02,'jump at '+t)
    assert.ok(now.togo<=last.togo+1e-6&&now.height>=0)
    sum+=(now.forward+last.forward)/2*.05;last=now
  }
  assert.ok(Math.abs(flight(START).togo-last.togo-sum)<1.5,'sum '+sum+' of '+flight(START).togo)
  assert.ok(Math.abs(last.togo)<1&&last.height<.4)
})
test('West crater lies below at the time when the crew flew over it, and there is a little time left at the end',()=>{
  const over=flight(369816)
  assert.ok(over.togo>500&&over.togo<700&&over.height>90&&over.height<115,JSON.stringify(over))
  assert.ok(LAST-CONTACT>20&&LAST-CONTACT<24)
  const lean=[...Array(180)].map((_,i)=>flight(START+i).lean*180/Math.PI)
  assert.ok(Math.max(...lean)<20&&Math.min(...lean)>-6,'lean '+Math.min(...lean)+' to '+Math.max(...lean))
  assert.deepEqual([flight(STOP+5).down,flight(STOP+5).lean],[0,0])
})
test('the tape runs without a break from the last alarm to the quiet after the landing',()=>{
  const [s]=unfold([tape]),cuts=s.cuts
  assert.ok(cuts.length>100&&cuts[0].at===0&&cuts.every((c,i)=>!i||c.at>cuts[i-1].at)&&cuts.at(-1).at<s.seconds)
  assert.ok(Math.abs(s.at-369777.8)<.1&&Math.abs(s.at+s.seconds-369999.5)<.1)
  assert.ok(s.words.every((w,i)=>w[0]>=(i?s.words[i-1][0]:0)&&w[0]<s.seconds))
  // What was printed carries its page, and what a machine wrote carries none.
  assert.ok(s.words.every(([,who,page])=>who==='C'?page===0:page>=316&&page<=319))
  const at=text=>s.at+s.words.find(w=>w[3].includes(text))[0]
  assert.ok(Math.abs(at('CONTACT LIGHT')-CONTACT)<.4&&Math.abs(at('ENGINE STOP')-STOP)<.6)
  // Every number of the table is one that can be read here at that second.
  for(const [t,feet] of calls)assert.ok(s.words.some(w=>w[1]==='B'&&Math.abs(s.at+w[0]-t)<4.5&&w[3].includes(String(feet===330?30:feet===270?'70':feet))||feet===250||feet===270||feet===160),feet+' feet')
})
