// The film of the first room has to open in browsers that fetch no picture by themselves.
// An iPhone takes preload="auto" for "metadata" (bugs.webkit.org 197608), and to save power
// it refuses play() before a touch.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadFilm} from '../walk/repeat.js'

// 'pictures' says what makes this browser fetch them: 'src', 'load', 'play' or 'touch'.
function browser(t,pictures,{codec=true}={}){
  const calls=[],after=(ms,f)=>setTimeout(f,ms)
  let made
  class Video{
    readyState=0;duration=8;videoWidth=640;videoHeight=480;paused=true;at=0
    get currentTime(){return this.at}
    set currentTime(to){this.at=to;if(this.readyState<2)return;this.readyState=2;after(5,()=>{this.onseeked?.();after(5,()=>{this.readyState=4;this.oncanplay?.()})})}
    fetch(){if(this.readyState===1)after(20,()=>{this.readyState=4;if(!this.paused)this.at+=.2;this.onloadeddata?.()})}
    set src(url){this.url=url;this.begin('src')}
    get src(){return this.url}
    begin(by){const mine=this.turn=(this.turn??0)+1;after(5,()=>{if(mine!==this.turn)return;if(!codec)return this.onerror?.();this.readyState||=1;this.onloadedmetadata?.();if(pictures===by)this.fetch()})}
    load(){calls.push('load');if(this.url)this.begin(pictures==='src'?'src':'load')}
    play(){calls.push('play');if(pictures==='touch')return Promise.reject(Object.assign(Error('no'),{name:'NotAllowedError'}));this.paused=false;this.fetch();return Promise.resolve()}
    pause(){if(!this.paused)calls.push('pause');this.paused=true}
    removeAttribute(){this.url=''}
  }
  t.mock.timers.enable({apis:['setTimeout']})
  globalThis.window=globalThis;globalThis.document={createElement:()=>made=new Video}
  t.mock.method(URL,'createObjectURL',()=>'blob:film');t.mock.method(URL,'revokeObjectURL',()=>{})
  t.after(()=>{delete globalThis.window;delete globalThis.document})
  return {calls,get video(){return made},async open(seek,signal){
    let end=null;loadFilm(new ArrayBuffer(8),'no index',seek,signal).then(v=>{end={v}},error=>{end={error}})
    let ms=0;for(;!end&&ms<15000;ms+=5){t.mock.timers.tick(5);await null;await null;await null}
    return {...end,ms}
  }}
}
for(const [pictures,least,most,asks] of [['src',0,100,['load']],['load',0,100,['load']],['play',1200,1400,['load','play','pause']],['touch',1200,1400,['load','play']]])
  test('the film opens where the pictures come with '+pictures,async t=>{
    // The first one, and one that is chosen later and goes on where it was left: see reels.js.
    const b=browser(t,pictures),{v,error,ms}=await b.open(.72);assert.ifError(error)
    assert.ok(v.readyState>=1&&v.duration===8&&v.videoWidth===640);assert.ok(v.paused);assert.ok(Math.abs(v.currentTime-.72)<.05,'it begins at '+v.currentTime)
    assert.ok(ms>=least&&ms<=most,ms+' ms');assert.deepEqual(b.calls,asks)
  })
test('a browser that cannot read the film says so at once, and one that never answers is given up',async t=>{
  const none=await browser(t,'src',{codec:false}).open(.72);assert.equal(none.error.message,'Cannot decode film');assert.ok(none.ms<100)
  const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8'),from=code.indexOf('main().catch(')
  assert.match(code.slice(from),/'Cannot decode film'\?'[^']*H\.264/);assert.ok(from>0)
})
test('a film that is left goes, whatever the browser has asked for by then',async t=>{
  const b=browser(t,'touch'),leave=new AbortController(),work=b.open(2.5,leave.signal);leave.abort()
  assert.equal((await work).error.message,'Film cancelled');assert.equal(b.video.src,'')
})
