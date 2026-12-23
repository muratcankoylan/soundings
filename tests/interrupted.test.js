// A call, an alarm or another program takes the sound away. Some browsers then say
// 'interrupted' and wait for resume(): developer.mozilla.org, BaseAudioContext.state.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createScore} from '../walk/music.js'

test('the next key or tap brings the sound back, whatever the browser calls its state',()=>{
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'),from=code.indexOf('  function wake(){'),to=code.indexOf('\n  }',from)+4;assert.ok(from>0)
  for(const [state,asks] of [['running',0],['suspended',1],['interrupted',1],['closed',0]]){
    let asked=0,music
    const bus={state,resume(){++asked;return Promise.resolve()}}
    new Function('document','pause','context','last','musicRoom','score',`let shut=0;${code.slice(from,to)};return wake`)({hidden:false},{open:false},()=>bus,null,()=>'Shadow',{gesture(_,resume){music=resume}})()
    assert.equal(asked,asks,state);assert.equal(!!music,!!asks,state)
  }
})
test('music that a tap has started again is not stopped by the frame that comes before the sound',async t=>{
  const before=globalThis.Audio;t.after(()=>{globalThis.Audio=before})
  let player;globalThis.Audio=class{paused=true;currentTime=0;duration=240;constructor(){player=this}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
  const gain=()=>({gain:{value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}},connect(){}}),ctx={state:'interrupted',currentTime:0,createGain:gain,createMediaElementSource:gain},score=createScore(ctx,()=>{})
  score.enable(true);let back;score.gesture('Shadow',new Promise(done=>{back=done}));assert.equal(player.paused,false)
  score.update('Shadow',1);assert.equal(player.paused,false)
  ctx.state='running';back();await null;score.update('Shadow',1);assert.equal(player.paused,false);assert.ok(score.snapshot().playing)
})
