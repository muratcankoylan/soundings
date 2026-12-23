// An iPhone on silent mutes Web Audio unless the page says that it plays something
// (bugs.webkit.org 237322), and Safari opens no microphone for a page that only plays.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {liveVisit} from '../walk/guide-live.js'

test('the museum says that it plays, before it makes its first sound, and goes without where nobody asks',()=>{
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'),from=code.indexOf('  function context(){'),to=code.indexOf('\n  }',from)+4;assert.ok(from>0)
  for(const navigator of [{audioSession:{type:'auto'}},{}]){
    let before;class AudioContext{destination={};constructor(){before=navigator.audioSession?.type}createGain(){return {connect(){}}}}
    const made=new Function('navigator','AudioContext',`let standby,last;${code.slice(from,to)};return context()`)(navigator,AudioContext)
    assert.ok(made instanceof AudioContext);assert.equal(before,navigator.audioSession&&'playback')
  }
})
test('a live voice asks for the microphone as a call does, and gives it back',async t=>{
  const session={type:'playback'},seen=[],link={send(){},close(){},readyState:1}
  Object.defineProperty(navigator,'audioSession',{configurable:true,value:session})
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{seen.push(session.type);throw Error('refused')}}})
  t.after(()=>{delete navigator.audioSession;delete navigator.mediaDevices})
  const live=liveVisit({code:'demo',caption(){},ended(){},status(){}},{socket:()=>link,sdk:async()=>({})})
  link.onmessage({data:JSON.stringify({type:'ticket',ticket:'A'})});for(let i=0;i<9;i++)await null
  assert.deepEqual(seen,['play-and-record']);live.close();assert.equal(session.type,'playback')
})
