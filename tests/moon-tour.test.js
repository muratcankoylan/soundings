import test from 'node:test'
import assert from 'node:assert/strict'
import {MOST,NAME,TITLE,WORDS,read,tidy,write} from '../walk/moon/tour.js'
import {pack,unpack} from '../walk/moon/postcard.js'

const letters=pack({clock:398553,position:[-3.2,1.6,-4],quaternion:[0,0,0,1]},()=>0)
const pages=n=>Array.from({length:n},(_,i)=>({at:i%2?letters:'as11-40-5903',words:'Stop '+(i+1)}))

test('a walk comes back from its link as it was written, in any language',()=>{
  const walk={title:'Fünf Minuten mit Neils Kamera',by:'Klasse 8b',stops:[
    {at:'as11-40-5903',words:'“Look at the visor.” Who is in it?'},{at:'as11-40-5882a',words:'月は灰色ですか？'},{at:letters,words:'Ayın üstünde ses yok 👩🏽‍🚀'}]}
  const link=write(walk)
  assert.match(link,/^1[\w-]+$/);assert.deepEqual(read(link),walk)
  assert.ok(unpack(read(link).stops[2].at,()=>0).t===398553)
})
test('the longest walk still fits into a link, and nothing longer is read',()=>{
  for(const sign of ['w','ü','月','👩'])
    {const link=write({title:sign.repeat(200),by:sign.repeat(200),stops:Array.from({length:20},()=>({at:letters,words:sign.repeat(999)}))})
     const back=read(link);assert.equal(back.stops.length,MOST);assert.equal(Array.from(back.stops[0].words).length,WORDS)
     assert.equal(Array.from(back.title).length,TITLE);assert.equal(Array.from(back.by).length,NAME);assert.ok(link.length<8000,sign+' '+link.length)}
  assert.equal(read('1'+'A'.repeat(9000)),null)
})
test('a link with a usual lesson in it is short enough to send',()=>{
  const words='What is missing in this photograph? Look for something that you would expect behind him.'
  assert.ok(write({title:'What do you not see?',by:'Ms K.',stops:pages(6).map(s=>({...s,words}))}).length<1100)
})
test('signs that nobody sees are taken out, and words stay plain words',()=>{
  assert.equal(tidy('  a\u202eb\u2066c\n\n d\u0000\u00ade\u200b '),'a b c d e')
  assert.equal(tidy('<img src=x onerror=alert(1)>'),'<img src=x onerror=alert(1)>')
  assert.equal(Array.from(tidy('z'+'\u0301'.repeat(60))).length,4)
  assert.equal(tidy('half of a sign \ud83d'),'half of a sign \ufffd')
  assert.equal(tidy(null),'');assert.equal(tidy({}),'[object Object]');assert.equal(tidy('👩🏽‍🚀'),'👩🏽‍🚀')
})
test('whatever arrives that is not a walk leads nowhere and breaks nothing',()=>{
  const pack=v=>'1'+Buffer.from(typeof v==='string'?v:JSON.stringify(v)).toString('base64url')
  for(const odd of [null,undefined,'','1','2abcdefghij','1!!!!!!!!!!',pack('no list at all'),pack({}),pack([]),pack(['a','b']),pack([1,2,3,4]),pack(['t','b',['5999999','x']]),pack(['t','b',['__proto__','x']]),'1'+Buffer.from([255,254,253,252,251,250,249,248]).toString('base64url')])
    assert.equal(read(odd),null,String(odd).slice(0,30))
  assert.deepEqual(read(pack([5,{},['5903',['x']],['nowhere','y'],[letters]])),{title:'',by:'',stops:[{at:'as11-40-5903',words:''},{at:letters,words:''}]})
})
test('no place, no walk',()=>{
  assert.equal(write(),null);assert.equal(write({stops:[]}),null);assert.equal(write({stops:[{at:'5903',words:'x'},{words:'x'},null]}),null)
})
