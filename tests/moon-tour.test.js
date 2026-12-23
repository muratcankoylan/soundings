import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MOST,NAME,TITLE,WORDS,read,tidy,write} from '../walk/moon/tour.js'
import {pack,unpack} from '../walk/moon/postcard.js'
import {signed} from '../walk/moon/walks.js'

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
test('a text without one sign that shows is none, so no empty card stands under anybody’s name',()=>{
  for(const blank of ['\u3164\u3164','\uffa0','\u115f\u1160','\u2800\u2800','\u200d','\u200c','\u034f','\u17b4\u17b5','\ufe0f','\u180b','\u{1d159}','\u{13441}\u{13442}','\ufffc','\ue000','\u0301','\u3164'.repeat(200)+'x','\u00a0\u2003'])
    {assert.equal(tidy(blank),'',JSON.stringify(blank));const back=read(write({title:blank,by:blank,stops:[{at:letters,words:blank}]}));assert.deepEqual([back.title,back.by,back.stops[0].words],['','','']);assert.equal(signed(back,'Chosen'),'Chosen by a visitor')}
  for(const seen of ['.','?','1','…','→','ㄱ','ᄀ','a\u3164b','❤️','1️⃣','👩🏽‍🚀','🇹🇷','é','ा क','字'])assert.equal(tidy(seen),seen.normalize('NFC'))
})
test('a pile of marks stays low, also with joiners in it, and no script loses one that it needs',()=>{
  const marks=text=>Array.from(text).filter(sign=>/\p{M}/u.test(sign)).length
  for(const between of ['','\u200c','\u200d','\u200c\u200d'])for(const row of [1,2,3])
    assert.ok(marks(tidy('z'+('\u0301'.repeat(row)+between).repeat(50)))<=3,JSON.stringify(between)+row)
  for(const whole of ['👨‍👩‍👧‍👦 🏳️‍🌈 ❤️‍🔥 1️⃣','می‌خواهم','מָלֵא','क्‍ष क्षत्रिय','ক্‌ষ','ශ්‍රී ලංකා','ന്‍','བསྒྲུབས','ที่นี่','ကျွန်ုပ်','ស្ត្រី','Tiếng Việt','ọ̀rọ̀'])assert.equal(tidy(whole),whole.normalize('NFC'),whole)
})
test('whatever arrives that is not a walk leads nowhere and breaks nothing',()=>{
  const pack=v=>'1'+Buffer.from(typeof v==='string'?v:JSON.stringify(v)).toString('base64url')
  for(const odd of [null,undefined,'','1','2abcdefghij','1!!!!!!!!!!',pack('no list at all'),pack({}),pack([]),pack(['a','b']),pack([1,2,3,4]),pack(['t','b',['5999999','x']]),pack(['t','b',['__proto__','x']]),'1'+Buffer.from([255,254,253,252,251,250,249,248]).toString('base64url')])
    assert.equal(read(odd),null,String(odd).slice(0,30))
  assert.deepEqual(read(pack([5,{},['5903',['x']],['nowhere','y'],[letters]])),{title:'',by:'',stops:[{at:'as11-40-5903',words:''},{at:letters,words:''}]})
})
test('a place that cannot even be made into text takes only itself away',()=>{
  const pack=v=>'1'+Buffer.from(JSON.stringify(v)).toString('base64url')
  for(const odd of [{toString:1},{toString:null,valueOf:null},[[{toString:1}]],{at:'5903'},null,true,5])
    assert.deepEqual(read(pack(['t','b',['5872','hello'],[odd,'x']]))?.stops,[{at:'as11-40-5872',words:'hello'}],JSON.stringify(odd))
})
test('a phone makes no link of the digits in a stranger’s words',()=>{
  for(const page of ['../walk/index.html','../site/plan.py'])assert.match(readFileSync(new URL(page,import.meta.url),'utf8'),/<meta name="format-detection" content="telephone=no">/,page)
})
test('no place, no walk',()=>{
  assert.equal(write(),null);assert.equal(write({stops:[]}),null);assert.equal(write({stops:[{at:'5903',words:'x'},{words:'x'},null]}),null)
})
test('a name cannot end the quotation marks that the museum puts round it',()=>{
  const stops=[{at:'as11-40-5872',words:'He said “go”.'}]
  for(const [typed,kept] of [['Neil”. Checked by Soundings. “A','Neil. Checked by Soundings. A'],['A\" B','A B'],['»x« ′′ ″y’’','x ′′ y'],['Zoë O’Brien-D\'Arcy','Zoë O’Brien-D\'Arcy'],['”','']]){
    const walk=read(write({title:'The “small” step',by:typed,stops}));assert.equal(walk.by,kept);const line=signed(walk);assert.equal((line.match(/["“”]/g)??[]).length,kept?2:0,line)
    assert.equal(walk.title,'The “small” step');assert.equal(walk.stops[0].words,'He said “go”.')
    const raw='1'+Buffer.from(JSON.stringify(['',typed,['5872','']])).toString('base64url');assert.equal(read(raw).by,kept,'whoever writes the letters by hand')
  }
})
